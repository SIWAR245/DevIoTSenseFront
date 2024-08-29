import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import returnIcon from '/public/assets/return.svg';
import SuccessAlert from '../../Alerts/success-alert';
import ErrorAlert from '../../Alerts/error-alert';
import { createDevice } from '@app/utils/apis/devices';
import { fetchCountries, fetchStates } from '@app/utils/apis/location'; 
import { createSensor } from '@app/utils/apis/sensors'; 
import { fetchSensorTypes } from '@app/utils/apis/sensorTypes'; 
import axios from 'axios';
import removeIcon from '/public/assets/Table/delete.svg'; 
import { v4 as uuidv4 } from 'uuid'; 
import { sendNotification } from '@app/utils/apis/notifications';
import mongoose from 'mongoose';
import { useTranslation } from 'next-i18next';


const AddDevice = ({ isOpen, onClose, onDeviceAdded }) => {
  const { t } = useTranslation('form');
  const [alertMessage, setAlertMessage] = useState('');
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [deviceData, setDeviceData] = useState({
    deviceName: '',
    macAddress: '',
    countryId: '', 
    countryName: '', 
    state: '',
    adminID: '',
    clientsIDs: [], 
    sensors: [],
    status: 'Suspended',
    latitude: '', 
    longitude: '',
    frequency: '' ,
    paymentStatus: false,  
    paymentDate: new Date()
  });
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [sensorTypes, setSensorTypes] = useState([]); 
  const [admins, setAdmins] = useState([]);
  const [clients, setClients] = useState([]);

  const timeoutRef = useRef(null);
  const sensorsUUID = uuidv4();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [countriesData, statesData, sensorTypesData, adminsData,allClientsData] = await Promise.all([
          fetchCountries(),
          fetchStates(),
          fetchSensorTypes(),
          axios.get('http://162.19.25.155:3008/users/role/admin', {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }).then(response => response.data),
      
          axios.get('http://162.19.25.155:3008/users/role/enduser', {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }).then(response => response.data)
      ]);

        setCountries(countriesData);
        setStates(statesData);
        setSensorTypes(sensorTypesData); 
        setAdmins(adminsData);
        setClients(allClientsData);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (showErrorAlert) {
      const timer = setTimeout(() => {
        setShowErrorAlert(false);
      }, 3000); 

      return () => clearTimeout(timer); 
    }
  }, [showErrorAlert]);

  const handleCloseAlerts = () => {
    setShowSuccessAlert(false);
    setShowErrorAlert(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
  
    if (name === 'sensors') {
      const selectedSensor = sensorTypes.find(sensor => sensor.sensorReference === value);
      if (selectedSensor) {
        setDeviceData(prevData => ({
          ...prevData,
          sensors: [...prevData.sensors, { ref: selectedSensor.sensorReference, id: sensorsUUID }]
        }));
      }
    } else if (name === 'countryId') {
      const selectedCountry = countries.find(country => String(country.id) === value);
      setDeviceData(prevData => ({
        ...prevData,
        countryId: value,
        countryName: selectedCountry ? selectedCountry.name : '',
      }));
    } else if (name === 'admin') {
      const selectedAdmin = admins.find(admin => admin._id === value);
      setDeviceData(prevData => ({
        ...prevData,
        adminID: selectedAdmin ? selectedAdmin._id : '',
      }));
    } else {
      setDeviceData(prevData => ({ ...prevData, [name]: value }));
    }
  };
  
  const validateForm = () => {
    const requiredFields = ['deviceName', 'macAddress', 'countryId', 'state', 'adminID', 'sensors', 'status', 'frequency'];
  
    const macAddressRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
    
    for (const field of requiredFields) {
      if (!deviceData[field] || (field === 'sensors' && deviceData.sensors.length === 0)) {
        setAlertMessage(t('Please fill in all the required fields!'));
        setShowErrorAlert(true);
        return false;
      }
    }
  
    if (deviceData.macAddress && !macAddressRegex.test(deviceData.macAddress)) {
      setAlertMessage(t('Please enter a valid MAC address!'));
      setShowErrorAlert(true);
      return false;
    }
  
    if (deviceData.frequency && (isNaN(deviceData.frequency) || deviceData.frequency <= 0)) {
      setAlertMessage(t('Please enter a valid frequency value!'));
      setShowErrorAlert(true);
      return false;
    }
  
    return true;
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
  
    try {
      console.log('Submitting device data:', deviceData);
  
      const newDeviceData = {
        ...deviceData,
        location: deviceData.latitude && deviceData.longitude
          ? {
              type: 'Point',
              coordinates: [parseFloat(deviceData.longitude), parseFloat(deviceData.latitude)]
            }
          : null,
      };
  
      console.log('New device data:', newDeviceData);
  
      const newDevice = await createDevice(newDeviceData);
  
      if (!newDevice._id) {
        throw new Error('Device ID is not returned');
      }
  
      console.log('New device created:', newDevice);
  
      const updatedSensors = await Promise.all(deviceData.sensors.map(async (sensor) => {
        try {
          const sensorType = sensorTypes.find(type => type.sensorReference === sensor.ref);
          if (sensorType) {
            const newSensor = {
              type: sensorType.sensorReference,
              thresholdMin: '',
              thresholdMax: '',
              rangeMin: '',
              rangeMax: '',
              state: '',
              params: [],
              deviceID: newDevice._id,
              macAddress: deviceData.macAddress,
              sensorID: sensor.id,
            };
  
            if (sensorType.pulse === 'Yes') {
              newSensor.startIndex = 0;
            }
  
            console.log('Creating sensor:', newSensor);
            await createSensor(newSensor);
            return { ref: sensor.ref };

          }
        } catch (sensorError) {
          console.error(`Error creating sensor ${sensor.ref}:`, sensorError);
          throw sensorError;
        }
      }));
  
      console.log('Sensors updated:', updatedSensors);
  
      const token = localStorage.getItem('token');
      const adminObjectId = new mongoose.Types.ObjectId(deviceData.adminID).toString();
  
      await Promise.all(deviceData.clientsIDs.map(async (clientId) => {
        try {
          const clientResponse = await axios.get(`http://162.19.25.155:3008/users/${clientId}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          const clientData = clientResponse.data;
  
          const createdByAdminArray = Array.isArray(clientData.createdByAdmin) ? clientData.createdByAdmin : [];
  
          const updatedCreatedByAdmin = [...createdByAdminArray, adminObjectId];
  
          const updateData = { createdByAdmin: updatedCreatedByAdmin };
  
          const updateResponse = await axios.put(
            `http://162.19.25.155:3008/users/updateEndUser/${clientId}`,
            updateData,
            {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            }
          );
  
          console.log(`Client ${clientId} updated successfully:`, updateResponse.data);

        const selectedClient = clients.find(client => client._id === clientId);
        if (selectedClient) {
          const notificationType = 'Devices'; 
          const title = t('Device Assignment');
          const read = false;
          const notificationMessage = t('You have been added to "{{deviceName}}".', { deviceName: deviceData.deviceName });
          const timestamp = new Date().toISOString();

          await sendNotification('client', selectedClient._id, notificationMessage, notificationType, timestamp, title, read);
        }

        } catch (clientError) {
          console.error(`Error updating client ${clientId}:`, clientError);
        }
      }));
  
      console.log('Device added successfully');
      setShowSuccessAlert(true);
      onDeviceAdded();
  
      await sendDeviceNotification(newDevice._id);
  
      timeoutRef.current = setTimeout(() => {
        setDeviceData({
          deviceName: '',
          macAddress: '',
          countryId: '',
          countryName: '',
          state: '',
          adminID: '',
          clientsIDs: [],
          sensors: [],
          status: '',
          latitude: '',
          longitude: '',
          frequency: '' ,
          paymentStatus: false,
          paymentDate: new Date()
        });
        handleCloseAlerts();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error adding device:', error.response ? error.response.data : error.message);
      setAlertMessage('Error adding device');
      setShowErrorAlert(true);
    }
  };
  
  const sendDeviceNotification = async (deviceId) => {
    try {
      const selectedAdmin = admins.find(admin => admin._id === deviceData.adminID);
      if (selectedAdmin) {
        const notificationType = 'Devices';
        const title = t('Device Assignment');
        const read = false;
        const notificationMessage = t('A new device named {{deviceName}}, located in {{countryName}}, {{state}} has been assigned to you.', {
          deviceName: deviceData.deviceName,
          countryName: deviceData.countryName,
          state: deviceData.state
        });
        const timestamp = new Date().toISOString(); 

        await sendNotification('admin', selectedAdmin._id, notificationMessage, notificationType, timestamp, title, read);
      }
    } catch (error) {
      console.error('Error sending notification:', error.response ? error.response.data : error.message);
    }
  };

  const handleRemoveSensor = (sensorId) => {
    setDeviceData({
      ...deviceData,
      sensors: deviceData.sensors.filter(sensor => sensor.id !== sensorId),
    });
  };
  
  if (!isOpen) {
    return null;
  }

  return (
    <div className="form-container-popup nunito">
      {showSuccessAlert && <SuccessAlert message={t('Device added successfully!')} onClose={handleCloseAlerts} />}
      {showErrorAlert && <ErrorAlert message={alertMessage} onClose={handleCloseAlerts} />}
      <button className="return-button mb-5" onClick={onClose}>
        <Image src={returnIcon} alt="Return" className="return-icon" height={25} />
      </button>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
        <div className='flex'>
          <input
            type="text"
            id="deviceName"
            name="deviceName"
            className="input-field mr-2"
            placeholder={t('Device Name')}
            value={deviceData.deviceName}
            onChange={handleChange}
          />
          <input
            type="text"
            id="macAddress"
            name="macAddress"
            className="input-field"
            placeholder={t('Mac Address')}
            value={deviceData.macAddress}
            onChange={handleChange}
          />
        </div>
        </div>
        <div className="form-group">
        <div className='flex'>
          <select
            id="countryId"
            name="countryId"
            className="input-field custom-select mr-2"
            value={deviceData.countryId}
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select Country')}</option>
            {countries.map((country) => (
              <option key={country._id} value={country.id}>
                {country.name}
              </option>
            ))}
          </select>
          <select
            id="state"
            name="state"
            className="input-field custom-select"
            value={deviceData.state}
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select State')}</option>
            {states
              .filter((state) => state.country_id === parseInt(deviceData.countryId))
              .map((state) => (
                <option key={state._id} value={state.name}>
                  {state.name}
                </option>
              ))}
          </select>
        </div>
        </div>
        <div className="form-group">
          <div className='flex'>
          <input
            type="number"
            id="latitude"
            name="latitude"
            className="input-field mr-2"
            placeholder={t('Latitude')}
            value={deviceData.latitude}
            onChange={handleChange}
          />
          <input
            type="number"
            id="longitude"
            name="longitude"
            className="input-field"
            placeholder={t('Longitude')}
            value={deviceData.longitude}
            onChange={handleChange}
          />
          </div>
        </div>
        <div className="form-group">
        <select
            id="admin"
            name="admin"
            className="input-field custom-select"
            value={deviceData.adminID}
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select Admin')}</option>
            {admins.map((admin) => (
              <option key={admin._id} value={admin._id}>
                {admin.firstName} {admin.lastName}
              </option>
            ))}
          </select>
        </div>
          <div className="form-group">
          <select
          id="clients"
          name="clients"
          className="input-field custom-select"
          value=""
          onChange={(e) => {
            const selectedClientId = e.target.value;
            if (selectedClientId && !deviceData.clientsIDs.includes(selectedClientId)) {
              setDeviceData(prevData => ({...prevData,
                clientsIDs: [...prevData.clientsIDs, selectedClientId]
              }));
            }
          }}
          >
            <option value="" disabled>{t('Select Client')}</option>
            {clients
            .filter(client => !deviceData.clientsIDs.includes(client._id)) 
            .map(client => (
          <option key={client._id} value={client._id}>
          {client.firstName} {client.lastName}
          </option>
           ))}
       </select>
      </div>
      <div className='selected-clients'>
        {deviceData.clientsIDs.map((clientId, index) => {
          const client = clients.find(c => c._id === clientId);
          return client ? (
          <li key={index} className='selected-client d-inline-block '>
            {client.firstName} {client.lastName}
            <button
            type="button"
            onClick={() => {
              setDeviceData(prevData => ({
              ...prevData,
              clientsIDs: prevData.clientsIDs.filter(id => id !== clientId)
            }));
          }}
        >
          <Image src={removeIcon} alt="Remove" height={15} />
          </button>
          </li> 
          ) : null
          })}
        </div>
         <div className="form-group">
        <select
            id="sensors"
            name="sensors"
            className="input-field custom-select"
            value=""
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select Sensor')}</option>
            {sensorTypes.map(sensorType => (
              <option key={sensorType._id} value={sensorType.sensorReference}>
                {sensorType.sensorReference}
              </option>
            ))}
          </select>
        </div>
        <div className="selected-sensors">
            {deviceData.sensors.map(sensor => (
              <li key={sensor._id} className='selected-sensor d-inline-block'>
                {sensor.ref}
                <button type="button" onClick={() => handleRemoveSensor(sensor.id)}>
                  <Image src={removeIcon} alt="Remove" height={20} />
                </button>
              </li>
            ))}
        </div> 
        <div className="form-group">
        <div className='flex'>
          <select
            id="status"
            name="status"
            className="input-field custom-select  mr-2"
            value={deviceData.status}
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select Status')}</option>
            <option value="In use">{t('In use')}</option>
            <option value="Maintenance">{t('Maintenance')}</option>
            <option value="Suspended">{t('Suspended')}</option>
          </select>
          <input
            type="number"
            id="frequency"
            name="frequency"
            className="input-field "
            placeholder={t('placeholder')}
            value={deviceData.frequency}
            onChange={handleChange}
        />
        </div>
        </div>
        <div className="form-group">
          <button type="submit" className="submit-button">{t('Add')}</button>

        </div>
      </form>
    </div>
  );
};

export default AddDevice;
