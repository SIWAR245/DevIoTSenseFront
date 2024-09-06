import React, { useState, useEffect } from 'react';
import TableHeader from '@components/Commun/clients/TabHeader';
import TableBody from '@components/Commun/clients/TabBody';
import AddButton from '@components/Commun/Buttons/AddButton';
import deleteW from '../../../public/assets/Table/deleteW.svg';
import Pagination from '../../Commun/Pagination';
import SearchBar from '@components/Commun/search';
import DateFilter from '@components/Commun/date-filter';

import DropdownFilter from '@components/Commun/filter';
import DeleteAllButton from '@components/Commun/Buttons/DeleteAllButton';
import DeleteConfirmation from '@components/Commun/Popups/DeleteAllConfirmation';
import AddClient from '@components/Commun/Popups/Clients/AddForm';
import axios from 'axios';
import { getDevicesByClientId, updateDeviceById } from '@app/utils/apis/devices';
import { useTranslation } from 'react-i18next';

const Table = () => {
  const { t } = useTranslation('form');
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [hovered, setHovered] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 11;
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [sortOrder, setSortOrder] = useState(t('sortOrderAtoZ'));

  const fetchEndusers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://162.19.25.155:3008/users/role/enduser', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setTableData(response.data);
      filterData(response.data, searchQuery, selectedDate, sortOrder);
    } catch (error) {
      setError('Error fetching clients');
      console.error('Error fetching clients', error);
    }
  };

  useEffect(() => {
    fetchEndusers();
    const ws = new WebSocket('ws://162.19.25.155:3008');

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
  }, []);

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

    if (sortOrder === t('sortOrderAtoZ')) {
      filtered = filtered.sort((a, b) => a.firstName.localeCompare(b.firstName));
    } else if (sortOrder === t('sortOrderZtoA')) {
      filtered = filtered.sort((a, b) => b.firstName.localeCompare(a.firstName));
    }


    setFilteredData(filtered);
  };

  const toggleForm = () => {
    setIsFormOpen(!isFormOpen);
  };

  const handleDelete = async (ids) => {
    try {
      const idsArray = Array.isArray(ids) ? ids : [ids];
      
      const token = localStorage.getItem('token');
  
      const deviceUpdates = new Map();
  
      const clientDevicePromises = idsArray.map(id => getDevicesByClientId(id));
      const allDevices = await Promise.all(clientDevicePromises);

      allDevices.flat().forEach(device => {
        if (Array.isArray(device.clientsIDs)) {
          const updatedClientIds = device.clientsIDs.filter(clientId => !idsArray.includes(clientId));
  
          if (updatedClientIds.length !== device.clientsIDs.length) {
            deviceUpdates.set(device._id, { clientsIDs: updatedClientIds });
          }
        }
      });
  
      for (const [deviceId, updateData] of deviceUpdates) {
        await updateDeviceById(deviceId, updateData);
      }
  
      for (const id of idsArray) {
        await axios.delete(`http://162.19.25.155:3008/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
  
      console.log('Clients deleted and devices updated successfully');
      fetchEndusers();
    } catch (error) {
      console.error('Error deleting clients or updating devices:', error);
    }
  };

  const handleEdit = (id) => {
    console.log('Editing client with id:', id);
  };

  const handleCheckboxChange = (id) => {
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter(rowId => rowId !== id));
    } else {
      setSelectedRows([...selectedRows, id]);
    }
  };

  const handleHeaderCheckboxChange = () => {
    if (selectedRows.length === tableData.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(tableData.map(row => row._id));
    }
  };

  const onPageChange = (page) => {
    setCurrentPage(page);
  };

  const handleDeleteSelected = () => {
    setShowDeleteConfirmation(true);
  };

  const confirmDelete = () => {
    setShowDeleteConfirmation(false);
    handleDelete(selectedRows); 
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

  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = currentPage * rowsPerPage;
  const sortOptions = [t('sortOrderAtoZ'), t('sortOrderZtoA')];

  return (
    <div className="container-tab">
      <div className="top-container flex justify-between">
        <div className="top-left-text nunito f30 "></div>
        <div className="top-right-container flex">
          <SearchBar onChange={setSearchQuery} /> 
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
                buttonText={t("Delete Selected")}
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
