import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import export1 from '../../../public/assets/Table/export.svg';
import edit from '../../../public/assets/Table/edit.svg';
import clear from '../../../public/assets/Table/delete.svg';
import DeleteConfirmation from '@components/Commun/Popups/Sensors/DeleteConfirmationModal';
import EditSensor from './editSensor'; 
import { getDevicesByAdminId } from '@app/utils/apis/devices';
import { fetchSensors, deleteSensorById } from '@app/utils/apis/sensors';
import { updateDeviceById } from '@app/utils/apis/devices';

const TableBodyS = ({ tableData, handleEdit, selectedRows, handleCheckboxChange }) => {
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [editSensorData, setEditSensorData] = useState(null);
  const [refresh, setRefresh] = useState(false);
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userId = localStorage.getItem('userId');
        if (!userId) throw new Error('User ID is not available');

        const fetchedDevices = await getDevicesByAdminId(userId);
        setDevices(fetchedDevices);
      } catch (error) {
        console.error('Error fetching devices:', error);
      }
    };

    fetchData();
  }, [refresh]);

  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
    setDeleteItem(null);
  };

  const handleEditClick = (_id) => {
    const sensorToEdit = tableData.find((item) => item._id === _id);
    const sensorDataWithId = { ...sensorToEdit, id: sensorToEdit._id };
    setEditSensorData(sensorDataWithId);
    setIsPopupVisible(true);
  };

  const closePopup = () => {
    setIsPopupVisible(false);
    setEditSensorData(null);
  };

  const handleDeleteClick = (_id) => {
    setShowDeleteConfirmation(true);
    setDeleteItem(_id);
  };

  const handleConfirmDelete = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('User ID is not available');

      const sensors = await fetchSensors();

      const sensorToDelete = sensors.find(sensor => sensor._id === deleteItem);
      if (!sensorToDelete) throw new Error(`Sensor with ID ${deleteItem} not found`);

      const { sensorID, deviceID } = sensorToDelete;

      const device = devices.find(device => device._id === deviceID);
      if (!device) throw new Error(`Device with ID ${deviceID} not found`);

      const updatedSensors = device.sensors.filter(sensor => sensor.id !== sensorID);
      await updateDeviceById(deviceID, { sensors: updatedSensors });

      await deleteSensorById(deleteItem);

      setRefresh(prev => !prev);
      setShowDeleteConfirmation(false);
      setDeleteItem(null);
    } catch (error) {
      console.error('Error deleting sensor:', error);
    }
  };

  const handleExportClick = () => {
    // Export logic here
  };

  const getDeviceName = (deviceID) => {
    const device = devices.find(device => device._id === deviceID);
    return device ? device.deviceName : 'Unknown Device';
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
            <td className='pl23 center'>{getDeviceName(row.deviceID)}</td>
            <td><div className="box-cell f12 center">{row.sensorReference}</div></td>
            <td className='pl23 center'>{row.sensorName}</td>
            <td className='pl23 center'><div className="box-cell f12 center">{row.unit}</div></td>
            <td className='pl23 center'>{row.rangeMin}</td>
            <td className='center'>{row.rangeMax}</td>
            <td className='pl23 center'>{row.thresholdMin}</td>
            <td className='pl23 center'>{row.thresholdMax}</td>
            <td className='pl23 center'>
              <div className={`box-cell f12 ${row.state === 'Enabled' ? 'box-cellE' : 'box-cellD'}`}>{row.state}</div>
            </td>
            <td className='pl23 center'>
              <div className={`box-cell f12 ${row.pulse === 'Yes' ? 'box-cellE' : 'box-cellD'}`}>{row.pulse}</div>
            </td>
            <td className='pl23 center'>{row.startIndex}</td>
            <td className='pl23 center'>{row.coefficient}</td>
            <td className='text-center pl23'>
              <div className="flex justify-center">
                <button onClick={() => handleEditClick(row._id)}>
                  <Image src={edit} alt='edit' width={20} height={20} />
                </button>
                <button onClick={handleExportClick}>
                  <Image src={export1} alt='export' width={20} height={20} />
                </button>
                <button onClick={() => handleDeleteClick(row._id)}>
                  <Image src={clear} alt='delete' width={20} height={20} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
      {isPopupVisible && (
        <>
          <EditSensor
            initialSensorData={editSensorData}
            isOpen={isPopupVisible}
            onClose={closePopup}
          />
          <div className="table-overlay"></div>
        </>
      )}
      {showDeleteConfirmation && (
        <DeleteConfirmation
          item={deleteItem} 
          onConfirmDelete={handleConfirmDelete}
          onCancelDelete={cancelDelete}
        />
      )}
    </>
  );
};

export default TableBodyS;
