import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import zoom from '../../../public/assets/MainDash/Zoomin.svg';
import zoomBlue from '../../../public/assets/MainDash/ZoominBlue.svg';
import { useRouter } from 'next/router'; 
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';
import io from 'socket.io-client';
import { useTranslation } from 'next-i18next';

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

const StatBox6 = ({ devices }) => {
  const { t } = useTranslation('dashboard');      
  const router = useRouter(); 
  const [devicesData, setDevicesData] = useState([]);
  const [isZoomHovered, setIsZoomHovered] = useState(false);
  const [socket, setSocket] = useState(null);

  const devicesArray = devices?.devices || [];
  const devicesCount = Array.isArray(devicesArray) ? devicesArray.length : 0;

  const fetchDevicesAndSensorData = async (devices) => {
    try {
      console.log('Devices received:', devices);

      if (devicesCount === 0) {
        console.warn('No devices found');
        return;
      }

      const sensorDataPromises = devicesArray.map(async (device) => {
        console.log('Fetching sensor topics for MAC Address:', device.macAddress);

        try {
          const sensorTopics = await getSensorTopicsByMacAddress(device.macAddress);
          console.log('Fetched sensor topics for MAC Address:', device.macAddress, sensorTopics);

          // Assuming sensorTopics is an array with at least one object
          if (!sensorTopics || sensorTopics.length === 0) {
            console.warn('No sensor topics found for MAC Address:', device.macAddress);
            return null;
          }

          // Extract the latest reading from the sensor topics
          const latestReading = sensorTopics[sensorTopics.length - 1]?.payload || {};
          console.log('Latest reading for device:', device.deviceName, latestReading);

          const dynamicKeys = Object.keys(latestReading).filter(key => key !== 'MAC' && key !== 'timestamp');
          console.log('Dynamic keys for device:', device.deviceName, dynamicKeys);

          const dataObject = {
            device: device.deviceName,
            ...Object.fromEntries(dynamicKeys.map(key => [key, latestReading[key] || 0]))
          };

          console.log('Data object for device:', device.deviceName, dataObject);

          return dataObject;
        } catch (error) {
          console.error('Error fetching sensor topics for MAC Address:', device.macAddress, error);
          return null;
        }
      });

      const formattedDevicesData = (await Promise.all(sensorDataPromises)).filter(data => data !== null);
      console.log('Formatted devices data:', formattedDevicesData);

      setDevicesData(formattedDevicesData);
    } catch (error) {
      console.error('Error fetching devices or sensor data:', error);
    }
  };

  useEffect(() => {
    console.log('Devices prop:', devices);
    if (devicesArray.length > 0) {
      fetchDevicesAndSensorData(devicesArray);
    }
  }, [devices]);

  useEffect(() => {
    const socketInstance = io('http://162.19.25.155:3001'); 
    setSocket(socketInstance);

    socketInstance.on('sensorData', (newReading) => {
      console.log('New reading received:', newReading);
    });

    return () => {
      if (socketInstance) socketInstance.disconnect();
    };
  }, []);

  const handleZoomClick = () => {
    router.push('/Client/Home/Devices');
  };

  console.log('Devices data:', devicesData);

  const allKeys = Array.from(new Set(devicesData.flatMap(data => Object.keys(data).filter(key => key !== 'device'))));
  console.log('All keys for chart:', allKeys);

  return (
    <div className='StatBoxContainer4'>
      <div className='relative'>
        <div 
          className='ZoominImageContainer' 
          onClick={handleZoomClick} 
          onMouseEnter={() => setIsZoomHovered(true)}
          onMouseLeave={() => setIsZoomHovered(false)}
        >
          <Image src={isZoomHovered ? zoomBlue : zoom} width={20} height={20} alt='zoom' />
        </div>
     
        <div className="chart-container text-center pb-5 pr-5">
          <h2 className="text-white pt-3 fw600 f14 pt-2 pb-2">
            {t('Admin Device Sensor Composition')}
          </h2>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={devicesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="device" tick={{ fill: 'white', fontSize: 10 }} />
              <YAxis tick={{ fill: 'white', fontSize: 10 }} /> 
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '10px', paddingLeft: '50px' }} />
              {allKeys.map((key, index) => (
                <Bar 
                  key={key} 
                  dataKey={key} 
                  stackId="a" 
                  fill={colorPalette[index % colorPalette.length]} 
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default StatBox6;
