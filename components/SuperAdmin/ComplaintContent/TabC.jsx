import React, { useState } from 'react';
import HeaderC from './Header';
import deleteW from '../../../public/assets/Table/deleteW.svg';
import Pagination from '../../Commun/Pagination';
import DateFilter from '@components/Commun/date-filter';
import DeleteAllButton from '@components/Commun/Buttons/DeleteAllButton';
import DeleteConfirmation from '@components/Commun/Popups/DeleteAllConfirmation';
import TableBodyC from './TabBodyC';
import { deleteComplaint } from '@app/utils/apis/complaints';
import { useTranslation } from 'react-i18next';

const TabC = ({ tableData, selectedDate, setSelectedDate, onRefresh }) => {
  const { t } = useTranslation('form');
  const [selectedRows, setSelectedRows] = useState([]);
  const [hovered, setHovered] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 11;
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [error, setError] = useState(null);

  const handleCheckboxChange = (id) => {
    setSelectedRows(prevSelectedRows =>
      prevSelectedRows.includes(id)
        ? prevSelectedRows.filter(rowId => rowId !== id)
        : [...prevSelectedRows, id]
    );
  };

  const handleHeaderCheckboxChange = () => {
    const allRowIds = paginatedData.map(row => row._id);
    if (selectedRows.length === allRowIds.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(allRowIds);
    }
  };

  const onPageChange = (page) => {
    setCurrentPage(page);
  };

  const handleDeleteSelected = () => {
    if (selectedRows.length > 0) {
      setShowDeleteConfirmation(true);
    }
  };

  const confirmDelete = async () => {
    try {
      await Promise.all(
        selectedRows.map(async (id) => {
          await deleteComplaint(id);
        })
      );
      onRefresh(); 
      setCurrentPage(1);
      setSelectedRows([]);
      setShowDeleteConfirmation(false);
      setError(null);
    } catch (error) {
      console.error('Error deleting complaints:', error);
      setError('Failed to delete complaints.');
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
  };

  const filteredData = tableData.filter(item => {
    if (!selectedDate) return true;
  
    const actionDueDate = new Date(item.actionDue);
    const selectedDateObj = new Date(selectedDate);
  
    return (
      actionDueDate.getFullYear() === selectedDateObj.getFullYear() &&
      actionDueDate.getMonth() === selectedDateObj.getMonth() &&
      actionDueDate.getDate() === selectedDateObj.getDate()
    );
  });
  

  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = currentPage * rowsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  return (
    <>
      <div className="container-tab">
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
          <div className='flex mr-15'>
            <DateFilter 
              onChange={(date) => setSelectedDate(date)} 
            />
          </div>
        </div>
        <table className="mt table-auto">
          <HeaderC
            handleHeaderCheckboxChange={handleHeaderCheckboxChange}
            isChecked={selectedRows.length === paginatedData.map(row => row._id).length}
          />
          <TableBodyC
            tableData={paginatedData}
            selectedRows={selectedRows}
            handleCheckboxChange={handleCheckboxChange}
            onDataUpdate={onRefresh}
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
      {error && <div className="error-message">{error}</div>}
      {showDeleteConfirmation && (
        <DeleteConfirmation
          onConfirmDelete={confirmDelete}
          onCancelDelete={cancelDelete}
        />
      )}
    </>
  );
};

export default TabC;
