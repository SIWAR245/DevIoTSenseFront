import React, { useState, useEffect } from 'react';
import TableHeaderD from '@components/Commun/Devices/TabHeaderD';
import TableBodyD from './TabBodyD'; 
import deleteW from '@public/assets/Table/deleteW.svg';
import Pagination from '@components/Commun/Pagination';
import SearchBar from '@components/Commun/search';
import DropdownFilter from '@components/Commun/fliter';
import DeleteAllButton from '@components/Commun/Buttons/DeleteAllButton';
import DeleteConfirmation from '@components/Commun/Popups/DeleteAllConfirmation';
import { getDevicesByAdminId, updateDeviceById, getDeviceById } from '@app/utils/apis/devices';
import { notifySuperadminsWithAction, sendNotification } from '@app/utils/apis/notifications';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

const TableD = () => {
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRows, setSelectedRows] = useState([]);
  const [hovered, setHovered] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 8;
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [refresh, setRefresh] = useState(false);
  const [deleteItems, setDeleteItems] = useState([]);
  const [allSelected, setAllSelected] = useState(false);
  const [filterOption, setFilterOption] = useState('');
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = currentPage * rowsPerPage;
  const { t } = useTranslation('form');

  const filterOptions = {
    [t('All devices')]: '',
    [t('Devices under Maintenance')]: 'Maintenance',
    [t('Devices in Use')]: 'In use',
    [t('Devices suspended')]: 'Suspended'
  };

  useEffect(() => {
    fetchDeviceData(); 
    console.log("Setting up payment reminder check...");
    setupPaymentReminderCheck();
  
    const ws = new WebSocket('ws://162.19.25.155:4002');
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (['Device created', 'Device updated', 'Device deleted'].includes(data.message)) {
        fetchDeviceData(); 
      }
    };
  
    return () => {
      ws.close();
    };
  }, [refresh]);

  const setupPaymentReminderCheck = () => {
    const oneDay = 24 * 60 * 60 * 1000; 
    console.log("Setting up payment reminder check every day");
  
    const checkReminder = async () => {
      console.log("Executing payment reminder check...");
      await checkPaymentDates();
    };
  
    checkReminder(); 
    setInterval(checkReminder, oneDay); 
  };
  
  const checkPaymentDates = async () => {
    console.log("Starting payment date check");
  
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        throw new Error('User ID is not available');
      }
      console.log('Retrieved userId:', userId);
  
      const lastReminderDate = localStorage.getItem('lastReminderDate');
      const today = new Date();
      const todayString = today.toISOString().split('T')[0]; 
  
      if (lastReminderDate === todayString) {
        console.log('Reminder already sent today');
        return; 
      }
  
      const allDevices = await getDevicesByAdminId(userId);
      console.log('Fetched devices:', allDevices);
  
      for (const device of allDevices) {
        if (device.paymentStatus) {
          const paymentDate = new Date(device.paymentDate);
          const timeDiff = today - paymentDate;
          const diffDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
          const daysLeft = 365 - diffDays;
  
          console.log(`Device ${device.deviceName}: paymentDate=${paymentDate}, today=${today}, daysLeft=${daysLeft}`);
  
          if (daysLeft <= 0) {
            const updatedDevice = {
              ...device,
              paymentStatus: false,
              status: 'Suspended'
            };
  
            await updateDeviceById(device._id, updatedDevice);
            console.log(`Device ${device.deviceName} payment status updated to false and status set to Suspended.`);
          } else if (daysLeft > 0 && daysLeft <= 30) {
            await sendPaymentReminder(device, userId, daysLeft);
          } else if (daysLeft === 0) {
            await sendPaymentDueReminder(device, userId);
          }
        }
      }

      localStorage.setItem('lastReminderDate', todayString);
      console.log("Payment date check completed");
    } catch (error) {
      console.error('Error checking payment dates:', error);
    }
  };  

  const sendPaymentReminder = async (device, userId, daysLeft) => {
    try {
      const message = t('paymentReminderMessage', { deviceName: device.deviceName, daysLeft });
      const title = t('paymentReminderTitle');
      await sendNotification(
        'admin',
        userId,
        message,
        'Devices',
        new Date().toISOString(),
        title,
        false,
      );
      console.log(`Reminder sent for device ${device.deviceName} with ${daysLeft} days left.`);
    } catch (error) {
      console.error('Error sending payment reminder:', error);
    }
  };

  const sendPaymentDueReminder = async (device, userId) => {
    try {
      const message = t('paymentDueMessage', { deviceName: device.deviceName });
      const title = t('paymentDueTitle');
      await sendNotification(
        'admin',
        userId,
        message,
        'Devices',
        new Date().toISOString(),
        title,
        false,
      );
      console.log(`Payment due reminder sent for device ${device.deviceName}.`);
    } catch (error) {
      console.error('Error sending payment due reminder:', error);
    }
  };

  const fetchDeviceData = async () => {
    try {
      const userId = localStorage.getItem('userId');
      console.log('Retrieved userId:', userId);
      if (!userId) {
        throw new Error('User ID is not available');
      }
  
      const allDevices = await getDevicesByAdminId(userId);
  
      const filteredDevices = allDevices.filter(device => device.paymentStatus === true);
  
      setTableData(filteredDevices);
  
      filterData(filteredDevices, searchTerm, filterOption);
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };
  
  const filterData = (data, searchTerm, filterOption) => {
    let filtered = data;

    if (searchTerm) {
      filtered = filtered.filter(device =>
        Object.values(device).some(value =>
          String(value).toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    if (filterOption) {
      filtered = filtered.filter(device => device.status === filterOption);
    }

    setFilteredData(filtered);
  };

  const handleDelete = async (id) => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');
      
      const device = await getDeviceById(id);
  
      if (device.adminID === userId) {
        const updatedDevice = {
          ...device,
          adminID: null 
        };

        await updateDeviceById(id, updatedDevice);
      } else {
        console.warn(`Device with ID ${id} does not belong to the current user.`);
      }
  
      setRefresh(!refresh);
    } catch (error) {
      console.error('Error handling delete:', error);
    }
  };

  const handleEdit = async (id, updatedData) => {
    try {
      await updateDeviceById(id, updatedData);
      setRefresh(!refresh);
    } catch (error) {
      console.error('Error updating device:', error);
    }
  };

  const handleCheckboxChange = (id) => {
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter(rowId => rowId !== id));
    } else {
      setSelectedRows([...selectedRows, id]);
    }
  };

  const handleHeaderCheckboxChange = () => {
    setAllSelected(!allSelected);
    setSelectedRows(allSelected ? [] : tableData.map((row) => row._id));
  };

  const onPageChange = (page) => {
    setCurrentPage(page);
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    filterData(tableData, value, filterOption);
  };

  const handleFilterChange = (description) => {
    const internalValue = filterOptions[description] || '';
    setFilterOption(internalValue);
    filterData(tableData, searchTerm, internalValue);
  };

  const handleDeleteSelected = () => {
    if (selectedRows.length > 0) {
      setDeleteItems(selectedRows);
      setShowDeleteConfirmation(true);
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

  const checkApprovalStatus = async (notificationId) => {
    try {
      const response = await axios.get(`http://162.19.25.155:3010/api/notifications/${notificationId}/status`);
      const notification = response.data;
  
      if (!notification) {
        console.error('Notification not found.');
        return;
      }
  
      console.log("Notification action status: ", notification.actionStatus);
      const { actionDetails } = notification;
  
      let actionData;
      try {
        actionData = actionDetails ? JSON.parse(actionDetails) : {};
        console.log("Parsed action details: ", actionData);
      } catch (parseError) {
        console.error('Error parsing actionDetails:', parseError);
        return;
      }
  
      const { deviceIds, requestedBy } = actionData;
  
      if (!deviceIds || deviceIds.length === 0) {
        console.error('No device IDs found in actionDetails.');
        return;
      }
  
      // Fetch device names
      const deviceNames = await fetchDeviceNames(deviceIds);
      if (deviceNames.length === 0) {
        console.error('No device names found.');
        return;
      }
  
      const deviceList = deviceNames.join(', ');
      let message;
  
      if (notification.actionStatus === 'approved') {
        for (const deviceId of deviceIds) {
          console.log("Updating device with ID: ", deviceId);
          await updateDeviceById(deviceId, { adminID: null });
        }
        message = t('approvalMessage', { deviceList });
        console.log(`Notification message (approved): ${message}`);
        await sendNotificationToUser(requestedBy, message);
        setRefresh(!refresh);
      } else if (notification.actionStatus === 'rejected') {
        message = t('rejectionMessage', { deviceList });
        console.log(`Notification message (rejected): ${message}`);
        await sendNotificationToUser(requestedBy, message);
      } else {
        console.log('Notification status is pending or unknown.');
        if (notification.actionStatus === 'pending') {
          setTimeout(() => checkApprovalStatus(notificationId), 5000);
        }
      }
    } catch (error) {
      console.error('Error checking approval status:', error);
    }
  };
  
  const fetchDeviceNames = async (deviceIds) => {
    const deviceNames = [];
    for (const deviceId of deviceIds) {
      try {
        const device = await getDeviceById(deviceId);
        if (device && device.deviceName) {
          deviceNames.push(device.deviceName);
        } else {
          console.error(`Device with ID ${deviceId} not found or missing name.`);
        }
      } catch (error) {
        console.error(`Error fetching device with ID ${deviceId}:`, error);
      }
    }
    return deviceNames;
  };
  

  const confirmDelete = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');

      const adminName = localStorage.getItem('userName');
      const deviceNames = deleteItems.map(deviceId => {
        const deviceToUpdate = tableData.find(item => item._id === deviceId);
        if (!deviceToUpdate) {
          throw new Error(`Device with ID ${deviceId} not found.`);
        }
        return deviceToUpdate.deviceName;
      });

      const deviceNamesString = deviceNames.join(', ');
      const timestamp = new Date().toISOString();
      const notificationDetails = {
        message: `${adminName}${t('clientRemovalRequest')}${deviceNamesString}`,
        type: 'Admins',
        timestamp,
        title: t('adminRemovalRequestTitle'),
        read: false,
        actionDetails: JSON.stringify({ deviceIds: deleteItems, requestedBy: userId }),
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
        setSelectedRows([]);
        checkApprovalStatus(notificationId);
        setRefresh(!refresh);
      } else {
        throw new Error('No notification ID received.');
      }
    } catch (error) {
      console.error('Error during deletion request:', error);
    }
  };
  
  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
  };

  return (
    <div className="container-tab">
      <div className="top-container flex justify-between">
        <div className="top-left-text nunito f30 "></div>
        <div className="top-right-container flex">
          <SearchBar onChange={handleSearchChange} />
        </div>
      </div>
      <div className='mt-5 table-container'>
        <div className="filters-container flex justify-between">
          <div className="delete-button-container">
            {selectedRows.length > 0 && (
              <DeleteAllButton
                onClick={handleDeleteSelected}
                hovered={hovered}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                buttonText={t("Delete Selected")}
                imageSrc={deleteW}
                altText="delete"
              />
            )}
          </div>
          <div className=''>
            <DropdownFilter 
              options={Object.keys(filterOptions)} 
              onChange={handleFilterChange}  
            />
          </div>
        </div>
        <table className="table-auto">
          <TableHeaderD handleHeaderCheckboxChange={handleHeaderCheckboxChange} />
          <TableBodyD
            tableData={filteredData.slice(startIndex, endIndex)}
            handleDelete={handleDelete}
            handleEdit={handleEdit}
            selectedRows={selectedRows}
            handleCheckboxChange={handleCheckboxChange}
            refreshData={() => setRefresh(!refresh)} 
          />
        </table>
        <div className='pagination-container'>
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(filteredData.length / rowsPerPage)}
            onPageChange={onPageChange}
          />
        </div>
      </div>
      {showDeleteConfirmation && (
        <DeleteConfirmation
          item={deleteItems}
          onConfirmDelete={confirmDelete}
          onCancelDelete={cancelDelete}
        />
      )}
    </div>
  );
};

export default TableD;
