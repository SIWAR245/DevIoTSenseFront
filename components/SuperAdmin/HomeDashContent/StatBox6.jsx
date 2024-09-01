import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import dots from '../../../public/assets/MainDash/dots.svg';
import zoom from '../../../public/assets/MainDash/zoomin.svg';
import zoomBlue from '../../../public/assets/MainDash/zoominBlue.svg';
import { useRouter } from 'next/router'; 
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getDevicesByAdminId, fetchDevices } from '@app/utils/apis/devices';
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
  "#FFC107", // Amber - Adds warmth and brightness
  "#FF5722", // Deep Orange - Provides a vibrant pop
  "#9E9E9E", // Medium Gray - Offers neutrality and balance
  "#3F51B5", // Indigo - A deep, complementary color to the blues
  "#E91E63", // Hot Pink - Adds a striking contrast
];

const StatBox6 = ({ admins }) => {
  const { t } = useTranslation('dashboard');      
  const router = useRouter(); 
  const [isDropdownOpen, setDropdownOpen] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [devicesData, setDevicesData] = useState([]);
  const [isZoomHovered, setIsZoomHovered] = useState(false);
  const [socket, setSocket] = useState(null);

  const fetchDevicesAndSensorData = async (devices) => {
    const formattedDevicesData = await Promise.all(devices.map(async (device) => {
      try {
        console.log('Fetching sensor topic for MAC Address:', device.macAddress);
        const sensorTopics = await getSensorTopicsByMacAddress(device.macAddress);
  
        console.log('Fetched sensor topics for MAC Address:', device.macAddress, sensorTopics);
        const latestReading = sensorTopics[sensorTopics.length - 1]?.payload || {};
        const dynamicKeys = Object.keys(latestReading).filter(key => key !== 'MAC' && key !== 'timestamp');
        const dataObject = {
          device: device.deviceName,
          ...Object.fromEntries(dynamicKeys.map(key => [key, latestReading[key] || 0]))
        };
  
        return dataObject;
      } catch (error) {
        console.error(`Error fetching sensor data for MAC Address ${device.macAddress}:`, error);
        // Return null or an empty object if there's an error, so it doesn't disrupt the rest
        return null;
      }
    }));
  
    // Filter out any null values to avoid adding incomplete data
    const validDevicesData = formattedDevicesData.filter(data => data !== null);
    console.log('Filtered devices data:', validDevicesData);
  
    setDevicesData(validDevicesData);
  };
  
  const fetchAllDevices = async () => {
    try {
      console.log('Fetching all devices');
      const devices = await fetchDevices();
      console.log('Fetched all devices:', devices);
      await fetchDevicesAndSensorData(devices);
    } catch (error) {
      console.error('Error fetching all devices:', error);
    }
  };

  useEffect(() => {
    fetchAllDevices();
  }, []);

  useEffect(() => {
    if (selectedAdminId) {
      const fetchDevicesByAdmin = async () => {
        try {
          console.log('Fetching devices for admin ID:', selectedAdminId);
          const devices = await getDevicesByAdminId(selectedAdminId);
          console.log('Fetched devices:', devices);
          await fetchDevicesAndSensorData(devices);
        } catch (error) {
          console.error('Error fetching devices or sensor data:', error);
        }
      };

      fetchDevicesByAdmin();

      const admin = admins.find(admin => admin._id === selectedAdminId);
      console.log('Selected admin:', admin);
      setSelectedAdmin(admin);
    } else {
      fetchAllDevices(); 
      setSelectedAdmin(null);
    }
  }, [selectedAdminId, admins]);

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

  const toggleDropdown = () => {
    setDropdownOpen(!isDropdownOpen);
  };

  const handleAdminSelect = (adminId) => {
    console.log('Admin selected:', adminId);
    setSelectedAdminId(adminId);
    setDropdownOpen(false);
  };

  const handleZoomClick = () => {
    router.push('/SuperAdmin/Home/Devices');
  };

  const allKeys = Array.from(new Set(devicesData.flatMap(data => Object.keys(data).filter(key => key !== 'device'))));
  
  return (
    <div className='StatBoxContainer4'>
      <div className='relative'>
        <div className='dotsImageContainer' onClick={toggleDropdown}>
          <Image src={dots} width={20} height={20} alt='dots' />
        </div>
        <div 
          className='ZoominImageContainer' 
          onClick={handleZoomClick} 
          onMouseEnter={() => setIsZoomHovered(true)}
          onMouseLeave={() => setIsZoomHovered(false)}
        >
          <Image src={isZoomHovered ? zoomBlue : zoom} width={20} height={20} alt='zoom' />
        </div>
        {isDropdownOpen && (
          <div className='dropdownMenu'>
            <ul>
              <li
                className='p-2 hover:bg-gray-700 cursor-pointer'
                onClick={() => {
                  setSelectedAdminId(null);
                  setDropdownOpen(false);
                }}
              >
                <span className='fw600 f9'>{t('AllDevices')}</span>
              </li>
              {admins.map((admin, index) => (
                <li
                  key={index}
                  className='p-2 hover:bg-gray-700 cursor-pointer'
                  onClick={() => handleAdminSelect(admin._id)}
                >
                  <span className='fw600 f9'>{admin.firstName} {admin.lastName} :</span>
                  <span className='f10'> {admin.email} </span>
                </li>
              ))}
            </ul>
          </div>
        )}
     
        <div className="chart-container text-center pb-5 pr-5">
          <h2 className="text-white pt-3 fw600 f14 pt-2 pb-2">
            {selectedAdmin 
              ? t('Admin Device Sensor Composition', { firstName: selectedAdmin.firstName, lastName: selectedAdmin.lastName }) 
              : t('DeviceSensor')}
          </h2>
          <ResponsiveContainer width="96%" height={210}>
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
