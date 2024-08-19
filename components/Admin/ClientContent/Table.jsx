import React, { useState, useEffect } from 'react';
import TableHeader from '@components/Commun/clients/TabHeader';
import TableBody from '@components/Commun/clients/TabBody';
import AddButton from '@components/Commun/Buttons/AddButton';
import deleteW from '../../../public/assets/Table/deleteW.svg';
import Pagination from '../../Commun/Pagination';
import SearchBar from '@components/Commun/search';
import DateFilter from '@components/Commun/date-filter';
import DropdownFilter from '../../commun/fliter';
import DeleteAllButton from '@components/Commun/Buttons/DeleteAllButton';
import DeleteConfirmation from '@components/Commun/Popups/DeleteAllConfirmation';
import AddClient from '@components/Commun/Popups/Clients/AddForm';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { notifySuperadminsWithAction, sendNotification } from '@app/utils/apis/notifications';

const Table = () => {
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [hovered, setHovered] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [sortOrder, setSortOrder] = useState('From A to Z');
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = currentPage * rowsPerPage;
  const sortOptions = ['From A to Z', 'From Z to A'];


  const fetchEndusers = async () => {
    try {
      const token = localStorage.getItem('token');
      const decodedToken = jwt.decode(token);
  
      if (!decodedToken || !decodedToken.userId) {
        console.error('Invalid token or unable to extract userId.');
        return;
      }
  
      const loggedInAdminId = decodedToken.userId; 
  
      const response = await axios.get('http://localhost:3008/users/role/enduser', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
  
      // Filter endusers by checking if loggedInAdminId is included in createdByAdmin array
      const filteredEndusers = response.data.filter(enduser => 
        Array.isArray(enduser.createdByAdmin) && enduser.createdByAdmin.includes(loggedInAdminId)
      );
  
      setTableData(filteredEndusers);
      filterData(filteredEndusers, searchQuery, selectedDate, sortOrder);
    } catch (error) {
      setError('Error fetching clients');
      console.error('Error fetching clients', error);
    }
  };

  useEffect(() => {
    fetchEndusers();
    const ws = new WebSocket('ws://localhost:3008');

    ws.onopen = () => {
      console.log('Connected to WebSocket server');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('Received WebSocket message:', data);
      if (data.message === 'Enduser created' || data.message === 'User deleted' || data.message === 'Enduser updated') {
        fetchEndusers();
      }
    };

    ws.onclose = () => {
      console.log('Disconnected from WebSocket server');
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      ws.close();
    };
  }, [refresh]);

  useEffect(() => {
    filterData(tableData, searchQuery, selectedDate, sortOrder);
  }, [searchQuery, tableData, selectedDate, sortOrder]);

  const filterData = (data, searchQuery, selectedDate, sortOrder) => {
    let filtered = [...data];

    if (searchQuery) {
      filtered = filtered.filter(item =>
        Object.values(item).some(val =>
          String(val).toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }

    if (selectedDate) {
      filtered = filtered.filter(item => new Date(item.createdAt).toDateString() === selectedDate.toDateString());
    }

    if (sortOrder === 'From A to Z') {
      filtered.sort((a, b) => a.firstName.localeCompare(b.firstName));
    } else if (sortOrder === 'From Z to A') {
      filtered.sort((a, b) => b.firstName.localeCompare(a.firstName));
    }

    setFilteredData(filtered);
  };

  const toggleForm = () => {
    setIsFormOpen(!isFormOpen);
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const decodedToken = jwt.decode(token);
  
      if (!decodedToken || !decodedToken.userId) {
        console.error('Invalid token or unable to extract userId.');
        return;
      }
  
      const userId = decodedToken.userId;
  
      const clientResponse = await axios.get(`http://localhost:3008/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const clientData = clientResponse.data;
      const clientName = clientData.firstName && clientData.lastName ? `${clientData.firstName} ${clientData.lastName}` : 'Unknown Client';
  
      const userResponse = await axios.get(`http://localhost:3008/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const userData = userResponse.data;
      const userName = userData.firstName && userData.lastName ? `${userData.firstName} ${userData.lastName}` : 'Unknown User';
  
      const adminIds = clientData.createdByAdmin || [];
  
      if (adminIds.includes(userId)) {
        const message = `${userName} has requested removal of ${clientName} from their managed clients.`;
        const timestamp = new Date().toISOString();
        const actionDetails = JSON.stringify({ userName:userName, clientName:clientName, userId:userId, clientId: id });
  
        const notificationDetails = {
          message,
          type: 'Clients',
          timestamp,
          title: 'Client Removal Request',
          read: false,
          actionDetails
        };
  
        // Send notification
        const notificationResponse = await notifySuperadminsWithAction(
          notificationDetails.message,
          notificationDetails.type,
          notificationDetails.timestamp,
          notificationDetails.title,
          notificationDetails.actionDetails
        );
  
        if (notificationResponse.notificationIds && notificationResponse.notificationIds.length > 0) {
          const notificationId = notificationResponse.notificationIds[0];
          localStorage.setItem('pendingApprovalNotificationId', notificationId);
  
          checkApprovalStatus(notificationId, id);
        } else {
          console.error('Failed to send notification to superadmins.');
        }
      } else {
        console.warn('The user does not have permission to delete this client.');
      }
    } catch (error) {
      setError('Error handling delete request');
      console.error('Error handling delete request:', error.response ? error.response.data : error.message);
    }
  };
  
  const checkApprovalStatus = async (notificationId, clientId) => {
    try {
      const response = await axios.get(`http://localhost:3010/api/notifications/${notificationId}/status`);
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
  
      const { userId, clientName } = details;
      if (!userId || !clientName) {
        console.error('User ID or clientName not found in actionDetails.');
        return;
      }
  
      if (actionStatus === 'approved') {
        try {
        
          const userResponse = await axios.get(`http://localhost:3008/users/${clientId}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
          });
          const user = userResponse.data;
  
          if (!user) {
            console.error('End user not found.');
            return;
          }

          const updatedAdmins = user.createdByAdmin.filter(adminId => adminId !== userId);

          const updateResponse = await axios.put(
            `http://localhost:3008/users/updateEndUser/${clientId}`,
            { createdByAdmin: updatedAdmins },
            {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json',
              },
            }
          );
  
          console.log('Client successfully updated with admin removed:', updateResponse.data);
  
          await sendNotificationToUser(userId, `Your request to remove client ${clientName} has been approved.`);
  
          setRefresh(!refresh);
        } catch (updateError) {
          console.error('Error updating end user:', updateError);
        }
      } else if (actionStatus === 'rejected') {
        console.log('Client removal request was rejected.');
        await sendNotificationToUser(userId, `Your request to remove client ${clientName} has been rejected.`);
      } else {
        console.log('Notification status is pending or unknown.');
        if (actionStatus === 'pending') {
          setTimeout(() => checkApprovalStatus(notificationId, clientId), 5000);
        }
      }
    } catch (error) {
      console.error('Error checking approval status:', error.response ? error.response.data : error.message);
    }
  };
  
  const sendNotificationToUser = async (userId, message, actionRequired = false, actionDetails = '') => {
    try {
      await sendNotification(
        'admin',               
        userId,                 
        message,                
        'Clients',        
        new Date().toISOString(),
        'Client Removal Status',  
        false,                  
        actionRequired,         
        actionDetails          
      );
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };
  
  const handleEdit = (id) => {
    console.log('Editing client with id:', id);
  };

  const handleCheckboxChange = (id) => {
    setSelectedRows(prevSelectedRows =>
      prevSelectedRows.includes(id)
        ? prevSelectedRows.filter(rowId => rowId !== id)
        : [...prevSelectedRows, id]
    );
  };
  
  const handleHeaderCheckboxChange = () => {
    setSelectedRows(prevSelectedRows =>
      prevSelectedRows.length === tableData.length
        ? []
        : tableData.map(row => row._id)
    );
  };
  
  const onPageChange = (page) => {
    setCurrentPage(page);
  };

  const handleDeleteSelected = () => {
    setShowDeleteConfirmation(true);
  };

  const confirmDelete = () => {
    setShowDeleteConfirmation(false);
    selectedRows.forEach(id => handleDelete(id));
    setSelectedRows([]);
  };

  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
  };

  const handleDateFilterChange = (date) => {
    setSelectedDate(date);
  };

  const handleSortChange = (order) => {
    setSortOrder(order);
  };

  const handleSearchChange = (query) => {
    setSearchQuery(query);
  };

  return (
    <div className="container-tab">
      <div className="top-container flex justify-between">
        <div className="top-left-text nunito f30 "></div>
        <div className="top-right-container flex">
          <SearchBar onChange={handleSearchChange} /> 
          <AddButton text="Add Client" onClick={toggleForm} />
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
                buttonText="Delete Selected"
                imageSrc={deleteW}
                altText="delete"
              />
            )}
          </div>
          <div className='flex mt-2 mb-1'>
            <DateFilter onChange={handleDateFilterChange} />
            <DropdownFilter
              options={sortOptions}
              onChange={handleSortChange}
            />
          </div>
        </div>
        <table className="table-auto">
          <TableHeader handleHeaderCheckboxChange={handleHeaderCheckboxChange} />
          <TableBody
            tableData={filteredData.slice(startIndex, endIndex)}
            handleDelete={handleDelete}
            handleEdit={handleEdit}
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
        {isFormOpen && <AddClient isOpen={isFormOpen} onClose={toggleForm} />}
        {isFormOpen && <div className="table-overlay"></div>}
      </div>
      {showDeleteConfirmation && (
        <DeleteConfirmation
          item={deleteItem} 
          onConfirmDelete={confirmDelete} 
          onCancelDelete={cancelDelete} 
        />
      )}
    </div>
  );
};

export default Table;
