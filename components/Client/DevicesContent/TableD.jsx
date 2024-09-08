import React, { useState, useEffect } from 'react';
import TableHeaderD from './TabHeaderD'; 
import TableBodyD from './TabBodyD'; 
import deleteW from '@public/assets/Table/deleteW.svg';
import Pagination from '@components/Commun/Pagination';
import SearchBar from '@components/Commun/search';
import DropdownFilter from '@components/Commun/fliter';
import DeleteAllButton from '@components/Commun/Buttons/DeleteAllButton';
import DeleteConfirmation from '@components/Commun/Popups/DeleteAllConfirmation';
import { getDevicesByClientId, getDeviceById, updateDeviceById } from '@app/utils/apis/devices'; 
import { sendActionableNotification, sendNotification } from '@app/utils/apis/notifications';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

const TableD = () => {
  const { t } = useTranslation('form');
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRows, setSelectedRows] = useState([]);
  const [hovered, setHovered] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 11;
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [refresh, setRefresh] = useState(false);
  const [allSelected, setAllSelected] = useState(false);
  const [filterOption, setFilterOption] = useState('');
  const [error, setError] = useState(null);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = currentPage * rowsPerPage;

  const filterOptions = {
    [t('All devices')]: '',
    [t('Devices under Maintenance')]: 'Maintenance',
    [t('Devices in Use')]: 'In use',
    [t('Devices suspended')]: 'Suspended'
  };

  useEffect(() => {
    const fetchDeviceData = async () => {
      try {
        const userId = localStorage.getItem('userId');
        if (!userId) {
          throw new Error('User ID is not available');
        }
        const data = await getDevicesByClientId(userId);
        setTableData(data);
        filterData(data, searchTerm, filterOption); 
      } catch (error) {
        console.error('Error fetching devices:', error);
        setError('Failed to fetch devices.');
      }
    };

    fetchDeviceData();
    const ws = new WebSocket('ws://162.19.25.155:4002');

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.message === 'Device created' || data.message === 'Device updated' || data.message === 'Device deleted') {
        fetchDeviceData(); 
      }
    };

    return () => {
      ws.close();
    };
  }, [refresh]);

  const filterData = (data, searchTerm, filterOption) => {
    let filtered = data;

    if (searchTerm) {
      filtered = filtered.filter(device =>
        Object.values(device).some(value =>
          String(value).toLowerCase().includes(searchTerm.toLowerCase()) ||
          (typeof value === 'number' && value.toString().includes(searchTerm))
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
  
      const updatedClientsIDs = device.clientsIDs.filter(clientId => clientId !== userId);
      const updatedDevice = { ...device, clientsIDs: updatedClientsIDs };

      await updateDeviceById(id, updatedDevice);

      setRefresh(!refresh);
    } catch (error) {
      console.error('Error removing user from device:', error);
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
    setSelectedRows(allSelected ? [] : filteredData.map(row => row._id));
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
    setShowDeleteConfirmation(true);
  };

  const confirmDelete = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');
  
      const clientName = localStorage.getItem('userName');
      if (!clientName) throw new Error('Client name is not available');
  
      // Log selectedRows for debugging
      console.log('Selected rows:', selectedRows);
  
      const deviceNames = selectedRows.map(deviceId => {
        const deviceToUpdate = tableData.find(item => item._id === deviceId);
        if (!deviceToUpdate) {
          throw new Error(`Device with ID ${deviceId} not found.`);
        }
        return deviceToUpdate.deviceName;
      });
  
      // Log deviceNames for debugging
      console.log('Device names:', deviceNames);
  
      const deviceNamesString = deviceNames.join(', ');
      const timestamp = new Date().toISOString();
  
      const userIds = selectedRows.map(deviceId => {
        const device = tableData.find(item => item._id === deviceId);
        return device ? device.adminID : null;
      }).filter(adminId => adminId !== null);
  
      // Log userIds for debugging
      console.log('User IDs:', userIds);
  
      const notificationDetails = {
        role: 'admin',
        userIds,
        message: `${clientName} ${t('clientRemovalRequest')} ${deviceNamesString}`,
        type: 'Clients',
        timestamp,
        title: t('clientRemovalTitle'),
        actionDetails: JSON.stringify({
          deviceIds: selectedRows,
          userIdToRemove: userId
        }),
      };
  
      // Log notificationDetails for debugging
      console.log('Notification details:', notificationDetails);
  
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

            const { deviceIds, userIdToRemove } = actionData;

            const deviceNames = await fetchDeviceNames(deviceIds);
            if (deviceNames.length === 0) {
                console.error('No device names found.');
                return;
            }

            const deviceList = deviceNames.join(', '); // Ensure this is correct
            console.log('Device list:', deviceList); // Debugging line

            if (notification.actionStatus === 'approved') {
                console.log('Notification approved. Updating devices:', deviceIds);
                for (const deviceId of deviceIds) {
                    const device = await getDeviceById(deviceId);

                    if (device) {
                        const updatedClientsIDs = device.clientsIDs.filter(clientId => clientId !== userIdToRemove);

                        await updateDeviceById(deviceId, { clientsIDs: updatedClientsIDs });
                        console.log('Updated clientsIDs:', updatedClientsIDs);
                    } else {
                        console.error(`Device with ID ${deviceId} not found.`);
                    }
                }

                await sendNotificationToUser(userIdToRemove, t('approvedRemoval', { deviceList }));
                setRefresh(!refresh); 
                return;
            } else if (notification.actionStatus === 'rejected') {
                await sendNotificationToUser(userIdToRemove, t('rejectedRemoval', { deviceList }));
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
               buttonText={t('Delete Selected')}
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
            selectedRows={selectedRows}
            handleCheckboxChange={handleCheckboxChange}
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
        onConfirmDelete={confirmDelete}
        onCancelDelete={cancelDelete}
        />
      )}
    </div>
  );
};

export default TableD;
