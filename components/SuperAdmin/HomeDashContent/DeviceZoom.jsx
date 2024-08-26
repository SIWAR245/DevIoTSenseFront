import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { useTranslation } from 'next-i18next';
import dayjs from 'dayjs';
import returnIcon from '/public/assets/return.svg';
import deviceG from '@public/assets/Sidebar/device-g.svg';
import sensorG from '@public/assets/Sidebar/sensor-g.svg';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getDevicesByAdminId, fetchDevices } from '@app/utils/apis/devices';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';

const colorPalette = [
  "#4FC3F7", // Light Blue
  "#03A9F4", // Sky Blue
  "#009688", // Teal
  "#4DB6AC", // Light Teal
  "#F06292", // Light Pink
  "#EC407A", // Deep Pink
  "#80E3A4", // Mint Green
  "#66BB6A", // Soft Green
  "#FFC107", // Amber 
  "#FF5722", // Deep Orange
  "#9E9E9E", // Medium Gray
  "#3F51B5", // Indigo
  "#E91E63", // Hot Pink
];

const Sensor = ({ admins }) => {
  const { t } = useTranslation('dashboard');
  const router = useRouter();
  const [filter, setFilter] = useState(t('Journalier')); 
  const [selectedDevice, setSelectedDevice] = useState('');
  const [devices, setDevices] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [readings, setReadings] = useState([]);
  const [selectedSensor, setSelectedSensor] = useState('');
  const [selectedAdminId, setSelectedAdminId] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  const handleReturnClick = () => {
    router.push('/SuperAdmin/Home/home');
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    const now = dayjs();
    let filteredData = [];

    switch (newFilter) {
      case t('Journalier'):
        filteredData = readings.filter(data =>
          dayjs(data.timestamp).isSame(now, 'day')
        );
        break;
      case t('Hebdomadaire'):
        filteredData = readings.filter(data =>
          dayjs(data.timestamp).isSame(now, 'week')
        );
        break;
      case t('Mensuelle'):
        filteredData = readings.filter(data =>
          dayjs(data.timestamp).isSame(now, 'month')
        );
        break;
      case t('Annuelle'):
        filteredData = readings.filter(data =>
          dayjs(data.timestamp).isSame(now, 'year')
        );
        break;
      default:
        filteredData = readings;
    }

    setReadings(filteredData);
  };

  const fetchDevicesAndSensorData = async (devices) => {
    try {
      const sensorDataPromises = devices.map(async (device) => {
        const sensorTopics = await getSensorTopicsByMacAddress(device.macAddress);
        const latestReading = sensorTopics[sensorTopics.length - 1]?.payload || {};
        const dynamicKeys = Object.keys(latestReading).filter(key => key !== 'MAC' && key !== 'timestamp');

        return {
          device: device.deviceName,
          ...Object.fromEntries(dynamicKeys.map(key => [key, latestReading[key] || 0])),
          timestamp: latestReading.timestamp || Date.now(),
        };
      });

      const formattedReadings = await Promise.all(sensorDataPromises);
      setReadings(formattedReadings);
    } catch (error) {
      console.error('Error fetching devices or sensor data:', error);
    }
  };

  const fetchAllDevices = async () => {
    try {
      const devices = await fetchDevices();
      await fetchDevicesAndSensorData(devices);
      setDevices(devices);
    } catch (error) {
      console.error('Error fetching all devices:', error);
    }
  };

  useEffect(() => {
    if (selectedAdminId) {
      const fetchDevicesByAdmin = async () => {
        try {
          const devices = await getDevicesByAdminId(selectedAdminId);
          await fetchDevicesAndSensorData(devices);
          setDevices(devices);
          const admin = admins.find(admin => admin._id === selectedAdminId);
          setSelectedAdmin(admin);
        } catch (error) {
          console.error('Error fetching devices for admin:', error);
        }
      };

      fetchDevicesByAdmin();
    } else {
      fetchAllDevices();
      setSelectedAdmin(null);
    }
  }, [selectedAdminId, admins]);

  useEffect(() => {
    if (selectedDevice) {
      const selectedDeviceData = devices.find(dev => dev._id === selectedDevice);
      if (selectedDeviceData) {
        fetchDevicesAndSensorData([selectedDeviceData]);
      }
    } else {
      fetchAllDevices();
    }
  }, [selectedDevice]);

  const handleAdminSelect = (adminId) => {
    setSelectedAdminId(adminId);
    setSelectedDevice(''); // Reset device selection when a new admin is selected
  };

  return (
    <>
      <button className="pt-5" onClick={handleReturnClick} style={{ cursor: 'pointer' }}>
        <Image src={returnIcon} alt={t('return')} width={30} height={30} />
      </button>

      <h2 className="text-white font-bold text-center pb-5 f25">{t('Sensor Data')}</h2>

      <div className="flex justify-between items-start">
        <div className="flex space-x-4 items-center">
          <div className="relative">
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>{t('selectDevice')}</option>
              {devices.map((device) => (
                <option key={device._id} value={device._id}>
                  {device.deviceName}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={deviceG} width={20} height={20} alt={t('devices')} />
            </div>
          </div>
          <div className="relative">
            <select
              value={selectedSensor}
              onChange={(e) => setSelectedSensor(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>{t('selectSensor')}</option>
              {sensors.map((sensor) => (
                <option key={sensor._id} value={sensor._id}>
                  {sensor.type}: ({sensor.state})
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={sensorG} width={20} height={20} alt={t('sensors')} />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end ml-4">
          <div className="notification-filters">
            {[t('Journalier'), t('Hebdomadaire'), t('Mensuelle'), t('Annuelle')].map(type => (
              <button
                key={type}
                onClick={() => handleFilterChange(type)}
                className={`filter-button ${filter === type ? 'active' : ''}`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="SensorReadingsContainer mt-5">
        <div style={{ textAlign: 'center' }}>
          <ResponsiveContainer width="100%" height={500}>
            <LineChart data={readings} margin={{ top: 50, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Legend />
              {Object.keys(readings[0] || {}).filter(key => key !== 'device' && key !== 'timestamp').map((key, index) => (
                <Line key={key} type="monotone" dataKey={key} stroke={colorPalette[index % colorPalette.length]} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
};

export default Sensor;
