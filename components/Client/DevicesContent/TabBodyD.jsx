import React, { useState } from 'react';
import Image from 'next/image';
import deleteIcon from '../../../public/assets/Table/delete.svg';
import exportIcon from '../../../public/assets/Table/export.svg';
import DeleteConfirmation from '@components/Commun/Popups/Devices/DeleteConfirmationModal';
import SensorsPopup from '@components/Commun/Popups/Devices/SensorsPopup';
import { getDeviceById, updateDeviceById } from '@app/utils/apis/devices';
import ExportConfirmation from '@components/Commun/Popups/Devices/ExportModel';
import { useTranslation } from 'react-i18next';
import { sendActionableNotification, sendNotification } from '@app/utils/apis/notifications';
import axios from 'axios';

const TableBodyD = ({ tableData, selectedRows, handleCheckboxChange }) => {
  const { t } = useTranslation('form');
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [isSensorsPopupVisible, setIsSensorsPopupVisible] = useState(false);
  const [deviceSensors, setDeviceSensors] = useState([]);
  const [showExportConfirmation, setShowExportConfirmation] = useState(false); 
  const [exportItem, setExportItem] = useState(null); 
  const [refresh, setRefresh] = useState(false); // Added state to trigger refresh

  const handleDeleteClick = (deviceId) => {
    setShowDeleteConfirmation(true);
    setDeleteItem(deviceId);
  };

  const confirmDelete = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');
  
      const clientName = localStorage.getItem('userName');
      if (!clientName) throw new Error('Client name is not available');
  
      const device = tableData.find(item => item._id === deleteItem);
      if (!device) throw new Error(`Device with ID ${deleteItem} not found.`);
  
      const deviceName = device.deviceName;
      const userIds = [device.adminID];
      
      console.log('Extracted userIds:', userIds);
  
      if (userIds.length === 0) {
        console.error('No user IDs found for notification.');
        return; 
      }
  
      const notificationDetails = {
        role: 'admin',
        userIds,
        message: `${clientName} ${t('clientRemovalRequest')} ${deviceName}`,
        type: 'Clients',
        timestamp: new Date().toISOString(),
        title: t('clientRemovalTitle'),
        actionDetails: JSON.stringify({
          deviceId: deleteItem,
          deviceName,
          userIdToRemove: userId
        }),
      };
  
      const response = await sendActionableNotification(
        notificationDetails.role,
        notificationDetails.userIds,
        notificationDetails.message,
        notificationDetails.type,
        notificationDetails.timestamp,
        notificationDetails.title,
        notificationDetails.actionDetails
      );
  
      console.log('Notification response:', response); 
  
      if (response.notificationIds && response.notificationIds.length > 0) {
        const notificationId = response.notificationIds[0];
        localStorage.setItem('pendingApprovalNotificationId', notificationId);
        setShowDeleteConfirmation(false);
        checkApprovalStatus(notificationId);
        setRefresh(!refresh); 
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
      setIsSensorsPopupVisible(true);
    } catch (error) {
      console.error('Failed to fetch device sensors:', error);
    }
  };

  const checkApprovalStatus = async (notificationId) => {
    try {
      const response = await axios.get(`http://162.19.25.155:3010/api/notifications/${notificationId}/status`);
      console.log('Notification response:', response.data);
      const notification = response.data;

      if (notification) {
        const { actionDetails } = notification;
        let actionData;
        try {
          actionData = JSON.parse(actionDetails);
        } catch (parseError) {
          console.error('Error parsing actionDetails:', parseError);
          return;
        }

        const { deviceId, userIdToRemove, deviceName } = actionData;

        if (notification.actionStatus === 'approved') {
          console.log('Notification approved. Updating device:', deviceId);
          const device = await getDeviceById(deviceId);

          if (device) {
            const updatedClientsIDs = device.clientsIDs.filter(clientId => clientId !== userIdToRemove);

            await updateDeviceById(deviceId, { clientsIDs: updatedClientsIDs });

            console.log('Updated clientsIDs:', updatedClientsIDs);
          } else {
            console.error(`Device with ID ${deviceId} not found.`);
          }

          await sendNotificationToUser(userIdToRemove, t('approvedRemovalm', { deviceName }));
          setRefresh(!refresh); 
          return;
        } else if (notification.actionStatus === 'rejected') {
          await sendNotificationToUser(userIdToRemove, t('rejectedRemovalm', { deviceName }));
          return;
        } else {
          console.log('Notification status is pending or unknown.');
        }
      } else {
        console.error('Notification not found.');
      }

      setTimeout(() => checkApprovalStatus(notificationId), 5000);

    } catch (error) {
      console.error('Error checking approval status:', error);
    }
  };

  const sendNotificationToUser = async (userId, message) => {
    try {
      await sendNotification(
        'enduser',
        userId,
        message,
        'Devices',
        new Date().toISOString(),
        t('clientRemovalStatus'),
        false,
      );
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  return (
    <>
      <tbody className='darkgrey'>
        {tableData.map((row) => (
          <tr key={row._id} className="table-row-box nunito f12">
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
            <td className='f11 nunito pl17 center'>
              <button className="box-cell f11 button-like" onClick={() => handleButtonClick(row._id)}>
                {row.sensors.length}
              </button>
            </td>
            <td className="f11 nunito pl17 center">
              <div className={ row.status === 'In use' ? 'box-cellE f11' : row.status === 'Maintenance' ? 'box-cellD f11' : row.status === 'Suspended' ? 'box-cellH f11' : 'default-class f11'}>
                {row.status}
              </div>
            </td>
            <td className="f11 nunito pl17 center">
              <div className="flex justify-center">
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
      {showDeleteConfirmation && (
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
