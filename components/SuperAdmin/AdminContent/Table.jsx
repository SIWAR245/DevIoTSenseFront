import React, { useState, useEffect } from 'react';
import TableHeader from '@components/Commun/clients/TabHeader';
import TableBody from '@components/Commun/Admins/TabBody';
import AddButton from '@components/Commun/Buttons/AddButton';
import deleteW from '../../../public/assets/Table/deleteW.svg';
import Pagination from '../../Commun/Pagination';
import SearchBar from '@components/Commun/search';
import DateFilter from '@components/Commun/date-filter';

import DropdownFilter from '@components/Commun/filter';
import DeleteAllButton from '@components/Commun/Buttons/DeleteAllButton';
import DeleteConfirmation from '@components/Commun/Popups/DeleteAllConfirmation';
import AddAdmin from '@components/Commun/Popups/Admins/AddForm';
import axios from 'axios';
import { updateDeviceById, getDevicesByAdminId } from '@app/utils/apis/devices';
import { useTranslation } from 'react-i18next';

const Table = () => {
  const { t } = useTranslation('form');
  const [tableData, setTableData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [hovered, setHovered] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDate, setSelectedDate] = useState(null);
  const [filterOption, setFilterOption] = useState('');
  const [sortOrder, setSortOrder] = useState(t('sortOrderAtoZ'));
  const rowsPerPage = 11;
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const sortOptions = [t('sortOrderAtoZ'), t('sortOrderZtoA')];  

  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://162.19.25.155:3008/users/role/admin', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setTableData(response.data);
        setFilteredData(response.data); 
      } catch (error) {
        setError('Error fetching admins');
        console.error('Error fetching admins:', error);
      }
    };

    fetchAdmins();

    const ws = new WebSocket('ws://162.19.25.155:3008');

    ws.onopen = () => {
      console.log('Connected to WebSocket server');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('Received WebSocket message:', data);
      if (data.message === 'Admin created' || data.message === 'User deleted' || data.message === 'Admin updated') {
        fetchAdmins(); 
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
    filterData();
  }, [searchQuery, selectedDate, filterOption, sortOrder, tableData]);

  const filterData = () => {
    let filtered = tableData;

    if (searchQuery) {
      filtered = filtered.filter(admin =>
        Object.values(admin).some(value =>
          String(value).toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }

    if (filterOption) {
      filtered = filtered.filter(admin => admin.status === filterOption);
    }

    if (selectedDate) {
      filtered = filtered.filter(row => new Date(row.createdAt).toDateString() === selectedDate.toDateString());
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

  const handleDelete = async (id) => {
    try {
      const devices = await getDevicesByAdminId(id);
  
      await Promise.all(devices.map(device =>
        updateDeviceById(device._id, { adminID: null })
      ));

      const token = localStorage.getItem('token');
      const response = await axios.get('http://162.19.25.155:3008/users/role/enduser', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
  
      const endusers = response.data;
  
      await Promise.all(endusers.map(async (enduser) => {
        if (enduser.createdByAdmin.includes(id)) {
          const updatedCreatedByAdmin = enduser.createdByAdmin.filter(adminId => adminId !== id);
          await axios.put(
            `http://162.19.25.155:3008/users/updateEndUser/${enduser._id}`,
            { createdByAdmin: updatedCreatedByAdmin },
            {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            }
          );
        }
      }));
  
      await axios.delete(`http://162.19.25.155:3008/users/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
  
    } catch (error) {
      setError('Error deleting admin');
      console.error('Error deleting admin:', error);
    }
  };
  
  const handleEdit = (id) => {
    console.log('Editing admin with id:', id);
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
    selectedRows.forEach(id => handleDelete(id));
    setSelectedRows([]);
  };

  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
  };

  const handleSortChange = (order) => {
    setSortOrder(order);
  };

  return (
    <div className="container-tab">
      <div className="top-container flex justify-between">
        <div className="top-left-text nunito f30 "></div>
        <div className="top-right-container flex">
          <SearchBar onChange={setSearchQuery} />
          <AddButton text="Add Admin" onClick={toggleForm} />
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
            <DateFilter onChange={handleDateChange} />
            <DropdownFilter
              options={sortOptions}
              onChange={handleSortChange}
            />
          </div>
        </div>
        <table className="table-auto">
          <TableHeader handleHeaderCheckboxChange={handleHeaderCheckboxChange} />
          <TableBody
            tableData={filteredData.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)}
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
        {isFormOpen && <AddAdmin isOpen={isFormOpen} onClose={toggleForm} />}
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
