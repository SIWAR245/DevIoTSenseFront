import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { useTranslation } from 'next-i18next';
import jwt from 'jsonwebtoken';
import returnIcon from '/public/assets/return.svg';
import deviceG from '@public/assets/Sidebar/device-g.svg';
import adminG from '@public/assets/Sidebar/adminG.svg';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getDevicesByAdminId } from '@app/utils/apis/devices';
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
  "#FFC107", // Amber - Adds warmth and brightness
  "#FF5722", // Deep Orange - Provides a vibrant pop
  "#9E9E9E", // Medium Gray - Offers neutrality and balance
  "#3F51B5", // Indigo - A deep, complementary color to the blues
  "#E91E63", // Hot Pink - Adds a striking contrast
];

const Device = () => {
  const { t } = useTranslation('dashboard');
  const router = useRouter();
  const [selectedDevice, setSelectedDevice] = useState('');
  const [devices, setDevices] = useState([]);
  const [devicesData, setDevicesData] = useState([]);
  const [adminInfo, setAdminInfo] = useState({ firstName: '', lastName: '', email: '' });

  const handleReturnClick = () => {
    router.push('/Admin/Home/home');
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
      console.log("Fetched sensor data for devices:", formattedDevicesData);
    } catch (error) {
      console.error('Error fetching devices or sensor data:', error);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decodedToken = jwt.decode(token);
        console.log("Decoded token:", decodedToken);

        if (decodedToken) {
          const { userId, firstName, lastName, email } = decodedToken;
          setAdminInfo({ firstName, lastName, email });

          const fetchDevicesByAdmin = async () => {
            try {
              const devices = await getDevicesByAdminId(userId);
              console.log("Fetched devices:", devices);
              await fetchDevicesAndSensorData(devices);
              setDevices(devices);
            } catch (error) {
              console.error('Error fetching devices for admin:', error);
            }
          };

          fetchDevicesByAdmin();
        } else {
          console.error('No admin details found in the token');
        }
      } catch (error) {
        console.error('Invalid token:', error);
      }
    } else {
      console.error('No token found in localStorage');
    }
  }, []);

  useEffect(() => {
    if (selectedDevice) {
      const selectedDeviceData = devices.find(dev => dev._id === selectedDevice);
      console.log("Selected device data:", selectedDeviceData);
      if (selectedDeviceData) {
        fetchDevicesAndSensorData([selectedDeviceData]);
      }
    }
  }, [selectedDevice]);

  return (
    <>
      <button className='pt-5' onClick={handleReturnClick} style={{ cursor: 'pointer' }}>
        <Image src={returnIcon} alt='return' width={30} height={30} />
      </button>

      <h2 className="text-white font-bold text-center pb-5 f25">{t('Sensor Data')}</h2>

      <div className='flex justify-between items-start'>
        <div className="flex space-x-4 items-center">
          <div className="relative">
            <input
              type="text"
              value={`${adminInfo.email}`}
              readOnly
              className="inputSensorReadings read-only pl-8"
            />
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
