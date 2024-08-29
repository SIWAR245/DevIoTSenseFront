import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Image from 'next/image';
import deleteIcon from '../../../public/assets/Table/delete.svg';
import editIcon from '../../../public/assets/Table/edit.svg';
import exportIcon from '../../../public/assets/Table/export.svg';
import DeleteConfirmation from '@components/Commun/Popups/Devices/DeleteConfirmationModal';
import SensorsPopup from '@components/Commun/Popups/Devices/SensorsPopup';
import EditDevice from './editDevice'; 
import { getDeviceById, updateDeviceById } from '@app/utils/apis/devices';
import { notifySuperadminsWithAction } from '@app/utils/apis/notifications'; 
import ExportConfirmation from '@components/Commun/Popups/Devices/ExportModel';
import { useTranslation } from 'react-i18next';
import { sendNotification } from '@app/utils/apis/notifications';

const TableBodyD = ({ tableData, selectedRows, handleCheckboxChange, refreshData }) => {
  const { t } = useTranslation('form');
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [showExportConfirmation, setShowExportConfirmation] = useState(false); 
  const [deleteItem, setDeleteItem] = useState(null);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [isSensorsPopupVisible, setIsSensorsPopupVisible] = useState(false);
  const [editDeviceData, setEditDeviceData] = useState(null);
  const [exportItem, setExportItem] = useState(null); 
  const [deviceSensors, setDeviceSensors] = useState([]);
  const [clientsData, setClientsData] = useState({}); 
  const [toggleStatus, setToggleStatus] = useState({}); 

  useEffect(() => {
    const fetchClientNames = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No token found in localStorage.');
        }

        const response = await axios.get('http://162.19.25.155:3008/users/role/enduser', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const clients = response.data;
        const clientDataMap = clients.reduce((map, client) => {
          map[client._id] = client.firstName; 
          return map;
        }, {});
        
        setClientsData(clientDataMap);
      } catch (error) {
        console.error('Failed to fetch client names:', error);
      }
    };

    fetchClientNames();
  }, []);

  useEffect(() => {
    const initialToggleStatus = tableData.reduce((map, device) => {
      map[device._id] = device.paymentStatus; 
      return map;
    }, {});
    setToggleStatus(initialToggleStatus);
  }, [tableData]);

  const handleEditClick = (deviceId) => {
    const deviceToEdit = tableData.find((item) => item._id === deviceId);
    const deviceDataWithId = { ...deviceToEdit, id: deviceToEdit._id };
    setEditDeviceData(deviceDataWithId);
    setIsPopupVisible(true);
  };

  const confirmExport = () => {
    console.log(`Exporting data for device ${exportItem}`);
    setShowExportConfirmation(false);
  };
  
  const handleDeleteClick = (deviceId) => {
    setDeleteItem(deviceId);
    setShowDeleteConfirmation(true);
  };

  const handleExportClick = (deviceId) => {
    setExportItem(deviceId);
    setShowExportConfirmation(true); 
  };

  const confirmDelete = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');

      const adminName = localStorage.getItem('userName');
      const deviceToUpdate = tableData.find(item => item._id === deleteItem);
      if (!deviceToUpdate) {
        throw new Error(`Device with ID ${deleteItem} not found.`);
      }

      const deviceName = deviceToUpdate.deviceName;

      const timestamp = new Date().toISOString();
      const notificationDetails = {
        message: `${adminName}${t('clientRemovalRequest')}${deviceName}`,
        type: 'Admins',
        timestamp,
        title: t('adminRemovalRequestTitle'),
        read: false,
        actionDetails: JSON.stringify({ deviceIds: [deleteItem], requestedBy: userId, }),
      };

      const response = await notifySuperadminsWithAction(
        notificationDetails.message,
        notificationDetails.type,
        notificationDetails.timestamp,
        notificationDetails.title,
        notificationDetails.actionDetails,
      );

      if (response.notificationIds && response.notificationIds.length > 0) {
        const notificationId = response.notificationIds[0];
        localStorage.setItem('pendingApprovalNotificationId', notificationId);
        setShowDeleteConfirmation(false);
        checkApprovalStatus(notificationId, refreshData);
      } else {
        throw new Error('No notification ID received.');
      }
    } catch (error) {
      console.error('Error during deletion request:', error);
    }
  };

  const checkApprovalStatus = async (notificationId, refreshData) => {
    try {
      const response = await axios.get(`http://162.19.25.155:3010/api/notifications/${notificationId}/status`);
      const notification = response.data;
  
      if (!notification) {
        console.error('Notification not found.');
        return;
      }
  
      const { actionStatus, actionDetails } = notification;
      let details;
  
      try {
        details = actionDetails ? JSON.parse(actionDetails) : {};
      } catch (parseError) {
        console.error('Error parsing actionDetails:', parseError);
        return;
      }
  
      const { deviceIds, requestedBy } = details;
      if (!deviceIds || deviceIds.length === 0) {
        console.error('No device IDs found in actionDetails.');
        return;
      }
  
      const deviceId = deviceIds[0];
      const device = await getDeviceById(deviceId);

    if (!device) {
      console.error(`Device with ID ${deviceId} not found.`);
      return;
    }

    const deviceName = device.deviceName;

    console.log(`Fetched device name: ${deviceName}`);
      let message;
  
      if (actionStatus === 'approved') {
        await updateDeviceById(deviceId, { adminID: null });
        message = t('approvalMessageM', { deviceName }); // Ensure deviceName is passed
        console.log(`Notification message (approved): ${message}`); // Debugging line
        await sendNotificationToUser(requestedBy, message);
        refreshData();
        return;
      } else if (actionStatus === 'rejected') {
        message = t('rejectionMessageM', { deviceName }); // Ensure deviceName is passed
        console.log(`Notification message (rejected): ${message}`); // Debugging line
        await sendNotificationToUser(requestedBy, message);
        return;
      } else {
        console.log('Notification status is pending or unknown.');
        if (actionStatus === 'pending') {
          setTimeout(() => checkApprovalStatus(notificationId, refreshData), 5000);
        }
      }
    } catch (error) {
      console.error('Error checking approval status:', error.response ? error.response.data : error.message);
    }
  };
  
  

  const sendNotificationToUser = async (userId, message) => {
    try {
      await sendNotification(
        'admin',               
        userId,                 
        message,                
        'Devices',        
        new Date().toISOString(),
        t('adminRemovalStatusTitle'),
        false,                           
      );
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  const closePopup = () => {
    setIsPopupVisible(false);
    setIsSensorsPopupVisible(false);
    setEditDeviceData(null);
    setDeviceSensors([]);
  };

  const handleButtonClick = async (deviceId) => {
    try {
      const device = await getDeviceById(deviceId);
      setDeviceSensors(device.sensors || []);
      setEditDeviceData(device);
      setIsSensorsPopupVisible(true);
    } catch (error) {
      console.error('Failed to fetch device sensors:', error);
    }
  };

  return (
    <>
      <tbody className='darkgrey'>
        {tableData.map((row, index) => (
          <tr key={index} className="table-row-box nunito f12">
            <td>
              <input
                type="checkbox"
                className="custom-checkbox"
                checked={selectedRows.includes(row._id)}
                onChange={() => handleCheckboxChange(row._id)}
              />
            </td>
            <td className='f11 nunito pl23 darkgrey center'>{row.deviceName}</td>
            <td className='f11 nunito fw600 darkgrey center'>{row.macAddress}</td>
            <td className='f11 nunito pl17 center'>
              <div className="box-cell f11">{row.countryName}</div>
            </td>
            <td className='f11 nunito pl17 center'>
              <div className="box-cell f11">{row.state}</div>
            </td>
            <td className='f11 nunito pl23 center'>
            </td>
            <td className='f11 nunito pl50 center'>
              {row.clientsIDs.map(clientID => clientsData[clientID] || clientID).join(', ')}
            </td>
            <td className='f11 nunito pl23 '>
              <button className="box-cell f11 button-like" onClick={() => handleButtonClick(row._id)}>
                {row.sensors.length}
              </button>
            </td>
            <td className="f11 nunito center">
              <div className={
                row.status === 'In use' ? 'box-cellE f11' : 
                row.status === 'Maintenance' ? 'box-cellD f11' : 
                row.status === 'Suspended' ? 'box-cellH f11' : 
                'default-class f11'
              }>
                {row.status}
              </div>
            </td>
            <td className="text-center">
              <div className="flex justify-center ">
                <button onClick={() => handleEditClick(row._id)}>
                  <Image src={editIcon} alt='edit' width={20} height={20} />
                </button>
                <button onClick={() => handleExportClick(row._id)}> 
                  <Image src={exportIcon} alt='export' width={20} height={20} />
                </button>
                <button onClick={() => handleDeleteClick(row._id)}>
                  <Image src={deleteIcon} alt='delete' width={20} height={20} />
                </button>
              </div>
            </td>
          </tr>  
        ))}
      </tbody>
      {isPopupVisible && (
        <>
          <EditDevice
            initialDeviceData={editDeviceData}
            isOpen={isPopupVisible}
            onClose={closePopup}
          />
          <div className="table-overlay"></div>
        </>
      )}
      {showDeleteConfirmation && deleteItem && (
        <DeleteConfirmation
          item={deleteItem}
          onConfirmDelete={confirmDelete}
          onCancelDelete={() => setShowDeleteConfirmation(false)}
        />
      )}
      {showExportConfirmation && exportItem && (
        <ExportConfirmation
          item={{ deviceName: tableData.find(d => d._id === exportItem)?.deviceName }} 
          deviceId={exportItem}
          isOpen={showExportConfirmation}
          onClose={() => setShowExportConfirmation(false)} 
        />
      )}
      {isSensorsPopupVisible && (
        <SensorsPopup
          closePopup={closePopup}
          sensors={deviceSensors}
          deviceId={editDeviceData?._id} 
        />
      )}
    </>
  );
};

export default TableBodyD;
