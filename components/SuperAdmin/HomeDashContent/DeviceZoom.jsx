import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import dayjs from 'dayjs';
import returnIcon from '/public/assets/return.svg';
import deviceG from '@public/assets/Sidebar/device-g.svg';
import adminG from '@public/assets/Sidebar/adminG.svg';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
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

  // New Colors
  "#FFC107", // Amber - Adds warmth and brightness
  "#FF5722", // Deep Orange - Provides a vibrant pop
  "#9E9E9E", // Medium Gray - Offers neutrality and balance
  "#3F51B5", // Indigo - A deep, complementary color to the blues
  "#E91E63", // Hot Pink - Adds a striking contrast
];


const Device = ({ admins }) => {
  const router = useRouter();
  const [filter, setFilter] = useState('Journalier');
  const [selectedDevice, setSelectedDevice] = useState('');
  const [devices, setDevices] = useState([]);
  const [devicesData, setDevicesData] = useState([]);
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
      case 'Journalier':
        filteredData = devicesData.filter(data =>
          dayjs(data.timestamp).isSame(now, 'day')
        );
        break;
      case 'Hebdomadaire':
        filteredData = devicesData.filter(data =>
          dayjs(data.timestamp).isSame(now, 'week')
        );
        break;
      case 'Mensuelle':
        filteredData = devicesData.filter(data =>
          dayjs(data.timestamp).isSame(now, 'month')
        );
        break;
      case 'Annuelle':
        filteredData = devicesData.filter(data =>
          dayjs(data.timestamp).isSame(now, 'year')
        );
        break;
      default:
        filteredData = devicesData;
    }

    setDevicesData(filteredData);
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

      const formattedDevicesData = await Promise.all(sensorDataPromises);
      setDevicesData(formattedDevicesData);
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
      <button className='pt-5' onClick={handleReturnClick} style={{ cursor: 'pointer' }}>
        <Image src={returnIcon} alt='return' width={30} height={30} />
      </button>

      <h2 className="text-white font-bold text-center pb-5 f25">Device Sensor Composition</h2>

      <div className='flex justify-between items-start'>
        <div className="flex space-x-4 items-center">
          <div className="relative">
            <select
              value={selectedAdminId || ''}
              onChange={(e) => handleAdminSelect(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>Select an Admin</option>
              {admins.map((admin) => (
                <option key={admin._id} value={admin._id}>
                  {admin.firstName} {admin.lastName} : {admin.email}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={adminG} width={20} height={20} alt='admin' />
            </div>
          </div>

          <div className="relative">
            <select
              value={selectedDevice || ''}
              onChange={(e) => setSelectedDevice(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>Select a device</option>
              {devices.map((device) => (
                <option key={device._id} value={device._id}>
                  {device.deviceName}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={deviceG} width={20} height={20} alt='device' />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end ml-4">
          <div className="notification-filters">
            {['Journalier', 'Hebdomadaire', 'Mensuelle', 'Annuelle'].map(type => (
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

      <div className='SensorReadingsTable mt-5'>
        <div className="ResponsiveChart">
          <ResponsiveContainer width="100%" height={480}>
            <BarChart data={devicesData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="device" />
              <YAxis />
              <Tooltip />
              <Legend />
              {Object.keys(devicesData[0] || {}).filter(key => key !== 'device' && key !== 'timestamp').map((key, index) => (
                <Bar key={key} dataKey={key} fill={colorPalette[index % colorPalette.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
};

export default Device;
