import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import deleteIcon from '../../../public/assets/Table/delete.svg';
import editIcon from '../../../public/assets/Table/edit.svg';
import exportIcon from '../../../public/assets/Table/export.svg';
import DeleteConfirmation from './DeleteConfirmationModal'; 
import SensorsPopup from '@components/Commun/Popups/Devices/SensorsPopup';
import EditDevice from './editDevice';
import axios from 'axios';
import { notifySuperadminsWithAction, sendNotification } from '@app/utils/apis/notifications';
import { getDeviceById, updateDeviceById } from '@app/utils/apis/devices';
import ExportConfirmation from '@components/Commun/Popups/Devices/ExportModel';

const TableBodyD = ({ tableData, selectedRows, handleCheckboxChange, refreshData, token }) => {
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [isSensorsPopupVisible, setIsSensorsPopupVisible] = useState(false);
  const [editDeviceData, setEditDeviceData] = useState(null);
  const [deviceSensors, setDeviceSensors] = useState([]);
  const [clients, setClients] = useState({});
  const [exportItem, setExportItem] = useState(null); 
  const [showExportConfirmation, setShowExportConfirmation] = useState(false); 



  useEffect(() => {
    const fetchClients = async () => {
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
        const clientsData = response.data;
        const clientsMap = clientsData.reduce((acc, client) => {
          acc[client._id] = client.firstName;
          return acc;
        }, {});
        setClients(clientsMap);
      } catch (error) {
        console.error('Failed to fetch clients:', error);
      }
    };

    fetchClients();
  }, [token]);

  const handleEditClick = (deviceId) => {
    const deviceToEdit = tableData.find((item) => item._id === deviceId);
    if (deviceToEdit) {
      const deviceDataWithId = { ...deviceToEdit, id: deviceToEdit._id };
      setEditDeviceData(deviceDataWithId);
      setIsPopupVisible(true);
    }
  };

  const handleDeleteClick = (deviceId) => {
    setShowDeleteConfirmation(true);
    setDeleteItem(deviceId);
  };

  const sendNotificationToUser = async (userId, message) => {
    try {
      await sendNotification(
        'admin',               
        userId,                 
        message,                
        'Devices',        
        new Date().toISOString(),
        'Admin Removal Status', 
        false,                      
      );
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  const checkApprovalStatus = async (notificationId) => {
    try {
      const response = await axios.get(`http://162.19.25.155:3010/api/notifications/${notificationId}/status`);
      const notification = response.data;
  
      if (!notification) {
        console.error('Notification not found.');
        return;
      }
  
      const { actionDetails } = notification;
      const { userId, deviceIds } = JSON.parse(actionDetails);
      if (!userId) throw new Error('User ID is not available.');
  
      let message;
  
      if (notification.actionStatus === 'approved') {
        for (const deviceId of deviceIds) {
          const deviceToUpdate = tableData.find(item => item._id === deviceId);
          if (!deviceToUpdate) {
            console.error(`Device with ID ${deviceId} not found.`);
            continue;
          }
  
          const updatedDevice = {
            ...deviceToUpdate,
            adminID: null
          };
  
          await updateDeviceById(deviceId, updatedDevice);
        }
  
        message = `Your request to be removed from the selected devices has been approved.`;
        console.log('Admin ID successfully removed from devices.');
      } else if (notification.actionStatus === 'rejected') {
        message = `Your request to be removed from the selected devices has been rejected.`;
        console.log('Removal request was rejected.');
      } else {
        console.log('Notification status is pending or unknown.');
        setTimeout(() => checkApprovalStatus(notificationId), 5000);
        return; 
      }
  
      await sendNotificationToUser(userId, message);
    } catch (error) {
      console.error('Error checking approval status:', error.message);
    }
  };
  
  const confirmDelete = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');
  
      const adminName = localStorage.getItem('userName');
  
      const deviceToUpdate = tableData.find((item) => item._id === deleteItem);
      if (!deviceToUpdate) {
        throw new Error('Device not found.');
      }
      const deviceName = deviceToUpdate.deviceName;
      const deviceMac = deviceToUpdate.macAddress;
  
      const timestamp = new Date().toISOString();
      const notificationDetails = {
        message: `${adminName} requested to be removed from the ${deviceName} with Mac Address ${deviceMac}.`,
        type: 'Admins',
        timestamp,
        title: 'Admin Removal Request',
        actionDetails: JSON.stringify({ deviceId: deleteItem, requestedBy: userId }),
      };

  
      const response = await notifySuperadminsWithAction(
        notificationDetails.message,
        notificationDetails.type,
        notificationDetails.timestamp,
        notificationDetails.title,
        notificationDetails.actionDetails,
      );
      console.log ( notificationDetails.actionDetails,);
  
      if (response.notificationIds && response.notificationIds.length > 0) {
        const notificationId = response.notificationIds[0];
        localStorage.setItem('pendingApprovalNotificationId', notificationId);
  
        setShowDeleteConfirmation(false);
  
        checkApprovalStatus(notificationId);
        refreshData();
      } else {
        throw new Error('No notification ID received.');
      }
    } catch (error) {
      console.error('Error during deletion request:', error);
    }
  };
  
  const closePopup = () => {
    setIsPopupVisible(false);
    setIsSensorsPopupVisible(false);
    setEditDeviceData(null);
    setDeviceSensors([]);
  };

  const handleExportClick = (deviceId) => {
    setExportItem(deviceId);
    setShowExportConfirmation(true); 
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
            <td className='f11 nunito pl23 center'>{}</td>
            <td className='f11 nunito pl50 center'>
              {(row.clientsIDs.length > 0 ? row.clientsIDs.map(index => clients[index] || index).join(', ') : 'No Clients')}
            </td>
            <td className='f11 nunito pl23'>
              <button className="box-cell f11 button-like" onClick={() => handleButtonClick(row._id)}>
                {row.sensors.length}
              </button>
            </td>
            <td className="f11 nunito center">
              <div className={row.status === 'In use' ? 'box-cellE f11' : row.status === 'Maintenance' ? 'box-cellD f11' : row.status === 'Suspended' ? 'box-cellH f11' : 'default-class f11'}>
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
      {showDeleteConfirmation  && (
        <DeleteConfirmation
          item={deleteItem}
          onConfirmDelete={confirmDelete}
          onCancelDelete={() => setShowDeleteConfirmation(false)}
        />
      )}
      
      {isSensorsPopupVisible && (
        <SensorsPopup
          closePopup={closePopup}
          sensors={deviceSensors}
          deviceId={editDeviceData?._id} 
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
    </>
  );
};

export default TableBodyD;
