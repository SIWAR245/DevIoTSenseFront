import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import returnIcon from '/public/assets/return.svg';
import SuccessAlert from '@components/Commun/Alerts/success-alert'; 
import ErrorAlert from '@components/Commun/Alerts/error-alert'; 
import { updateDeviceById } from '@app/utils/apis/devices'; 
import { fetchSensors, createSensor, deleteSensorById } from '@app/utils/apis/sensors'; 
import { fetchCountries, fetchStates } from '@app/utils/apis/location';
import removeIcon from '/public/assets/Table/delete.svg';
import axios from 'axios';
import { fetchSensorTypes } from '@app/utils/apis/sensorTypes';
import { v4 as uuidv4 } from 'uuid'; 
import { sendNotification } from '@app/utils/apis/notifications';
import { useTranslation } from 'next-i18next';

const EditDevice = ({ isOpen, onClose, initialDeviceData }) => {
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
    sensors: [],
    clientsIDs: [], 
    status: '',
    latitude: '',
    longitude: '',
    paymentStatus: false,  
    paymentDate: '',
    frequency: '',
  });
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [sensorTypes, setSensorTypes] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [clients, setClients] = useState([]);
  const [initialAdminID, setInitialAdminID] = useState('');


  useEffect(() => {
    if (initialDeviceData) {
      console.log('Initial Device Data:', initialDeviceData);
      const { location } = initialDeviceData;
      setDeviceData({
        ...initialDeviceData,
        latitude: location?.coordinates[1] || '', 
        longitude: location?.coordinates[0] || '',
        paymentStatus: initialDeviceData.paymentStatus || false,  
        paymentDate: initialDeviceData.paymentDate || '', 
        frequency: initialDeviceData.frequency || '', 
      });
      setInitialAdminID(initialDeviceData.adminID);
    } else {
      setDeviceData({
        deviceName: '',
        macAddress: '',
        countryId: '',
        countryName: '',
        state: '',
        adminID: '',
        sensors: [],
        clientsIDs: [], 
        status: '',
        latitude: '',
        longitude: '',
        paymentStatus: false,
        paymentDate: '',
        frequency: '',
        
      });
      setInitialAdminID('');
    }
  
    fetchInitialData();
  }, [isOpen, initialDeviceData]);

  useEffect(() => {
    if (showErrorAlert) {
      const timer = setTimeout(() => {
        setShowErrorAlert(false);
      }, 3000); 

      return () => clearTimeout(timer); 
    }
  }, [showErrorAlert]);
  
  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('No token found in localStorage.');
      }
      
      const [countriesData, statesData, sensorsData, sensorTypesData, adminsData,allClientsData] = await Promise.all([
        fetchCountries(),
        fetchStates(),
        fetchSensors(),
        fetchSensorTypes(),
        
        axios.get('http://162.19.25.155:3008/users/role/admin', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }).then(response => response.data),
    
        axios.get('http://162.19.25.155:3008/users/role/enduser', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }).then(response => response.data)
    ]);

      setCountries(countriesData);
      setStates(statesData);
      setSensors(sensorsData);
      setSensorTypes(sensorTypesData);
      setAdmins(adminsData);
      setClients(allClientsData);
    } catch (error) {
      console.error('Error fetching initial data:', error);
      setAlertMessage(t('Error fetching initial data'));
      setShowErrorAlert(true);
    }
  };

  const handleCloseAlerts = () => {
    setShowSuccessAlert(false);
    setShowErrorAlert(false);
  };

  const handleChange = async (e) => {
  const { name, value } = e.target;

  if (name === 'countryId') {
    const selectedCountry = countries.find(country => String(country.id) === value);
    setDeviceData({
      ...deviceData,
      countryId: value,
      countryName: selectedCountry ? selectedCountry.name : ''
    });
  } else if (name === 'adminID') {
    setDeviceData({
      ...deviceData,
      adminID: value,
      admin: admins.find(admin => admin._id === value)?.firstName || ''
    });
  } else if (name === 'frequency') {
    setDeviceData({
      ...deviceData,
      frequency: value,
    });
  } else if (name === 'sensors') {
    const sensorsUUID = uuidv4();
    const selectedSensor = sensorTypes.find(sensor => sensor._id === value);
    if (selectedSensor && !deviceData.sensors.find(sensor => sensor.id === value)) {
      setDeviceData(prevData => ({
        ...prevData,
        sensors: [...prevData.sensors, { ref: selectedSensor.sensorReference, id: sensorsUUID }]
      }));

      try {
        await createSensor({
          type: selectedSensor.sensorReference,
          thresholdMin: '',
          thresholdMax: '',
          state: '',
          params: [],
          deviceID: deviceData._id,
          macAddress: deviceData.macAddress,
          sensorID: sensorsUUID,
        });
      } catch (error) {
        console.error('Error creating sensor:', error);
        setAlertMessage('Error creating sensor');
        setShowErrorAlert(true);
      }
    }
  } else if (name === 'status' && value === 'In use' && deviceData.status !== 'In use') {
    setDeviceData(prevData => ({
      ...prevData,
      status: value,
      paymentStatus: true,
      paymentDate: new Date().toISOString(),
    }));
  } else {
    setDeviceData({ ...deviceData, [name]: value });
  }
  };
 
  const handleRemoveSensor = async (sensorId) => {
    console.log('Attempting to remove sensor with ID:', sensorId);

    try {
      const updatedSensors = deviceData.sensors.filter(sensor => sensor.id !== sensorId);
      setDeviceData(prevData => ({
        ...prevData,
        sensors: updatedSensors,
      }));
  
      const sensorToDelete = sensors.find(sensor => {
        const isMatch = sensor.sensorID === sensorId;
        console.log('Comparing:', sensor.sensorID, 'with', sensorId, 'Match:', isMatch);
        return isMatch;
      });
  
      console.log('Sensor to delete:', sensorToDelete);
  
      if (sensorToDelete && sensorToDelete._id) {  

        await deleteSensorById(sensorToDelete._id);  
        console.log('Sensor successfully deleted');
      } else {
        console.log('Sensor not found in sensors collection or _id is missing');
      }
    } catch (error) {
      console.error('Error removing sensor:', error.response ? error.response.data : error.message);
      setAlertMessage(t('Error removing sensor'));
      setShowErrorAlert(true);
    }
  };
  
  const validateForm = () => {
    const requiredFields = ['deviceName', 'macAddress', 'countryId', 'state', 'adminID', 'sensors', 'status', 'frequency'];

    
    const macAddressRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;

    for (const field of requiredFields) {
      if (!deviceData[field]) {
        setAlertMessage(t('Please fill in all the required fields !'));
        setShowErrorAlert(true);
        return false;
      }
    }
    if (deviceData.macAddress && !macAddressRegex.test(deviceData.macAddress)) {
      setAlertMessage(t('Please enter a valid MAC address !'));
      setShowErrorAlert(true);
      return false;
    }
    return true;
  };

  const getChangesMessage = (deviceName, initialData, updatedData) => {
    const fieldsToCheck = ['deviceName', 'macAddress', 'countryName', 'state', 'status','frequency'];
    const changes = [];

    for (const key of fieldsToCheck) {
        const initialValue = initialData?.[key];
        const updatedValue = updatedData?.[key];

        if (updatedValue !== initialValue &&
            (updatedValue !== '' && updatedValue != null && !Number.isNaN(updatedValue))) {
            const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
            changes.push(
              `${t('In')} ${deviceName}, ${t('the')} ${t(formattedKey)} ${t('is changed to')} ${updatedValue}`
          );
        }
    }

    const initialSensors = initialData?.sensors || [];
    const updatedSensors = updatedData?.sensors || [];

    const initialSensorsMap = new Map(initialSensors.map(sensor => [sensor._id, sensor]));
    const addedSensors = updatedSensors.filter(sensor => !initialSensorsMap.has(sensor._id));

    if (addedSensors.length > 0) {
        const addedSensorRefsCount = {};

        addedSensors.forEach(sensor => {
            const sensorRef = sensor.ref;
            if (addedSensorRefsCount[sensorRef]) {
                addedSensorRefsCount[sensorRef]++;
            } else {
                addedSensorRefsCount[sensorRef] = 1;
            }
        });

        const sensorsMessageParts = [];
        for (const [ref, count] of Object.entries(addedSensorRefsCount)) {
            if (count === 1) {
                sensorsMessageParts.push(`"${ref}"`);
            } else {
                sensorsMessageParts.push(`"${ref}" (x${count})`);
            }
        }

       
        const sensorsMessage = sensorsMessageParts.length === 1
        ? `${t('In device')} ${deviceName}, ${t('a new sensor added')} ${sensorsMessageParts[0]}`
        : `${t('In device')} ${deviceName}, ${t('new sensors added')}: ${sensorsMessageParts.join(', ')}`;
        
        changes.push(sensorsMessage);
    }

    return changes.length > 0
        ? `\n${changes.join('\n')}`
        : 'No changes detected';
};

  const sendDeviceNotification = async (initialDeviceData, updatedDeviceData) => {
  try {
      const selectedAdmin = admins.find(admin => admin._id === deviceData.adminID);
      if (selectedAdmin) {
          const notificationType = t('Devices');
          const title = t('Device Update');
          const read = false;
          const changesMessage = getChangesMessage(deviceData.deviceName, initialDeviceData, updatedDeviceData);
          const notificationMessage = `\n${changesMessage}`;
          const timestamp = new Date().toISOString(); 

          await sendNotification('admin', selectedAdmin._id, notificationMessage, notificationType, timestamp, title, read);
      }
  } catch (error) {
      console.error('Error sending notification:', error.response ? error.response.data : error.message);
  }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const updatedDeviceData = Object.keys(deviceData).reduce((result, key) => {
        if (deviceData[key] !== initialDeviceData[key]) {
          result[key] = deviceData[key];
        }
        return result;
      }, {});

      await updateDeviceById(deviceData._id, updatedDeviceData);
      console.log('Device updated:', updatedDeviceData);

      await Promise.all(deviceData.sensors.map(async (sensor) => {
        const sensorType = sensorTypes.find(type => type._id === sensor.id);
        if (sensorType) {
          console.log('Creating sensor with type:', sensorType.sensorReference);
          await createSensor({
            type: sensorType.sensorReference,
            thresholdMin: '',
            thresholdMax: '',
            state: '',
            params: [],
            deviceID: deviceData._id,
            macAddress: deviceData.macAddress,
            sensorID: sensor.id,
          });
        } else {
          console.log('Sensor type not found for sensor ID:', sensor.id);
        }
      }));

      const token = localStorage.getItem('token');
      const adminObjectId = deviceData.adminID;

      await Promise.all(deviceData.clientsIDs.map(async (clientId) => {
        try {
          const clientResponse = await axios.get(`http://162.19.25.155:3008/users/${clientId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          const clientData = clientResponse.data;
          const updatedCreatedByAdmin = Array.isArray(clientData.createdByAdmin) ? clientData.createdByAdmin : [];

          if (!updatedCreatedByAdmin.includes(adminObjectId)) {
            await axios.put(
              `http://162.19.25.155:3008/users/updateEndUser/${clientId}`,
              { createdByAdmin: [...updatedCreatedByAdmin, adminObjectId] },
              { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
            );
          }
        } catch (error) {
          console.error('Error updating client createdByAdmin:', error.response ? error.response.data : error.message);
          setAlertMessage(t('Error updating client'));
          setShowErrorAlert(true);
        }
      }));

      const addedClients = deviceData.clientsIDs.filter(id => !initialDeviceData.clientsIDs.includes(id));
      const removedClients = initialDeviceData.clientsIDs.filter(id => !deviceData.clientsIDs.includes(id));

      await Promise.all(addedClients.map(async (clientId) => {
        try {
          const selectedClient = clients.find(client => client._id === clientId);
          const selectedAdmin = admins.find(admin => admin._id === deviceData.adminID);

          if (selectedClient && selectedAdmin) {
            const notificationType = t('Devices');
            const title = t('Client Added');
            const titleClient = t('Device Assignement Update');
            const read = false;
            const notificationMessage = `${t('In')} ${deviceData.deviceName}, ${t('a new client is added')}: "${selectedClient.firstName} ${selectedClient.lastName}"`;
            const notificationMessageClient = `${t('You have been added to')} "${deviceData.deviceName}"`;
            const timestamp = new Date().toISOString();

            await sendNotification('client', clientId, notificationMessageClient, notificationType, timestamp, titleClient, read);
            await sendNotification('admin', selectedAdmin._id, notificationMessage, notificationType, timestamp, title, read);
          }
        } catch (error) {
          console.error('Error sending client added notification:', error.response ? error.response.data : error.message);
        }
      }));

      await Promise.all(removedClients.map(async (clientId) => {
        try {
          const selectedClient = clients.find(client => client._id === clientId);
          const selectedAdmin = admins.find(admin => admin._id === deviceData.adminID);

          if (selectedClient && selectedAdmin) {
            const notificationType = t('Devices');
            const title = t('Client Removed');
            const titleClient = t('Device Assignment');
            const read = false;
            const notificationMessageClient = `${t('You have been removed from')} "${deviceData.deviceName}"`;
            const notificationMessage = `${t('In')} ${deviceData.deviceName}, ${t('a client is removed')}: "${selectedClient.firstName} ${selectedClient.lastName}"`;
            const timestamp = new Date().toISOString();
    
            await sendNotification('client', clientId, notificationMessageClient, notificationType, timestamp, titleClient, read);
            await sendNotification('admin', selectedAdmin._id, notificationMessage, notificationType, timestamp, title, read);
          }
        } catch (error) {
          console.error('Error sending client removed notification:', error.response ? error.response.data : error.message);
        }
      }));

      const changesMessage = getChangesMessage(deviceData.deviceName, initialDeviceData, updatedDeviceData);
      if (changesMessage !== 'No changes detected') {
        await sendDeviceNotification(initialDeviceData, updatedDeviceData);
      }

      if (initialAdminID !== deviceData.adminID) {
        const oldAdmin = admins.find(admin => admin._id === initialAdminID);
        const newAdmin = admins.find(admin => admin._id === deviceData.adminID);

        if (oldAdmin) {
          await sendAdminNotification(oldAdmin._id, t('Devices'),  `${t('You have been removed from')} "${deviceData.deviceName}".`);
        }

        if (newAdmin) {
          await sendAdminNotification(newAdmin._id, t('Devices'),`${t('You have been assigned to')} "${deviceData.deviceName}".`);
        }
      }

      setShowSuccessAlert(true);
      setTimeout(() => {
        handleCloseAlerts();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error updating device:', error);
      setAlertMessage(t('Error updating device'));
      setShowErrorAlert(true);
    }
  };


  const sendAdminNotification = async (adminId, title, message) => {
    try {
      const token = localStorage.getItem('token');
      const timestamp = new Date().toISOString();
  
      await sendNotification('admin', adminId, message, t('Devices'), timestamp, title, false);
      console.log(`Notification sent to admin ${adminId}`);
    } catch (error) {
      console.error('Error sending admin notification:', error);
    }
  };
  
  const updateClientCreatedByAdmin = async (clientId, adminId) => {
    try {
      const token = localStorage.getItem('token');
      const clientResponse = await axios.get(`http://162.19.25.155:3008/users/${clientId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const clientData = clientResponse.data;

      const updatedCreatedByAdmin = clientData.createdByAdmin.filter(id => id !== adminId);

      await axios.put(
        `http://162.19.25.155:3008/users/updateEndUser/${clientId}`,
        { createdByAdmin: updatedCreatedByAdmin },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );

      console.log('Client successfully updated');
    } catch (error) {
      console.error('Error updating client createdByAdmin:', error.response ? error.response.data : error.message);
      setAlertMessage(t('Error updating client'));
      setShowErrorAlert(true);
    }
  };

  const handleRemoveClient = async (clientId) => {
    try {
      const updatedClientsIDs = deviceData.clientsIDs.filter(id => id !== clientId);
      setDeviceData(prevData => ({
        ...prevData,
        clientsIDs: updatedClientsIDs,
      }));

      await updateClientCreatedByAdmin(clientId, deviceData.adminID);

      console.log('Client successfully removed');
    } catch (error) {
      console.error('Error removing client:', error.response ? error.response.data : error.message);
      setAlertMessage('Error removing client');
      setShowErrorAlert(true);
    }
  };
  
  if (!isOpen) {
    return null;  
  }

  return (
    <div className="form-container-popup nunito">
      {showSuccessAlert && <SuccessAlert message={t('Device updated successfully!')} onClose={handleCloseAlerts} />}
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
                <option key={country.id} value={country.id}>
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
            id="adminID"
            name="adminID"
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
             onClick={() => handleRemoveClient(clientId)}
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
            onChange={handleChange}
            value=""
          >
            <option value="" disabled>{t('Select Sensor')}</option>
            {sensorTypes.map((sensor) => (
              <option key={sensor._id} value={sensor._id}>
                {sensor.sensorReference}
              </option>
            ))}
          </select>
          </div>
          <div className="selected-sensors">
            {deviceData.sensors.map(sensor => (
              <li key={sensor.id} className="selected-sensor d-inline-block">
                {sensor.ref}
                <button type="button"  onClick={() => handleRemoveSensor(sensor.id)}>
                  <Image src={removeIcon} alt="Remove" height={20} />
                </button>
              </li>
            ))}
        </div>
        <div className="form-group">
          <select
            id="status"
            name="status"
            className="input-field custom-select"
            value={deviceData.status}
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select Status')}</option>
            <option value="In use">{t('In use')}</option>
            <option value="Maintenance">{t('Maintenance')}</option>
            <option value="Suspended">{t('Suspended')}</option>
          </select>
        </div>
        <div className='form-group' >
          <input
            type="text"
            id="frequency"
            name="frequency"
            value={deviceData.frequency}
            onChange={handleChange}
            className='input-field'
            placeholder='Frequency (seconds)'
          />
      </div>
        <button type="submit" className="submit-button">
        {t('Update')}
        </button>
      </form>
    </div>
  );
};

export default EditDevice;
