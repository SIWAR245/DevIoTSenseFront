import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import dots from '../../../public/assets/MainDash/dots.svg';
import zoom from '../../../public/assets/MainDash/Zoomin.svg';
import zoomBlue from '../../../public/assets/MainDash/ZoominBlue.svg';
import { useRouter } from 'next/router'; 
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getDevicesByAdminId } from '@app/utils/apis/devices';
import { getSensorTopicByMacAddress } from '@app/utils/apis/sensorTopic';
import io from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { useTranslation } from 'next-i18next';

const StatBox8 = ({ admins }) => {
  const { t } = useTranslation('dashboard');
  const router = useRouter();
  const [isDropdownOpen, setDropdownOpen] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [devicesData, setDevicesData] = useState([]);
  const [isZoomHovered, setIsZoomHovered] = useState(false);
  const [socket, setSocket] = useState(null);

  const fetchDevicesAndSensorData = async (devices) => {
    try {
      const sensorDataPromises = devices.map(async (device) => {
        const sensorTopic = await getSensorTopicByMacAddress(device.macAddress);
        const latestReading = sensorTopic.readings[sensorTopic.readings.length - 1] || {};

        return {
          device: device.deviceName,
          Temperature: latestReading.Temperature || 0,
          Salinity: latestReading.Salinity || 0,
          PH: latestReading.PH || 0,
          ORP: latestReading.ORP || 0,
          Oxygen_Percent: latestReading.Oxygen_Percent || 0,
          Oxygen_mgL: latestReading.Oxygen_mgL || 0,
          Battery: latestReading.Battery || 0,
        };
      });

      const formattedDevicesData = await Promise.all(sensorDataPromises);
      setDevicesData(formattedDevicesData);
    } catch (error) {
      console.error('Error fetching devices or sensor data:', error);
    }
  };

  useEffect(() => {
    const fetchDevicesByAdmin = async () => {
      const token = localStorage.getItem('token');
      const decodedToken = jwt.decode(token);
      const loggedInAdminId = decodedToken?.userId;

      if (loggedInAdminId) {
        try {
          const devices = await getDevicesByAdminId(loggedInAdminId);
          await fetchDevicesAndSensorData(devices);
        } catch (error) {
          console.error('Error fetching devices or sensor data:', error);
        }
      } else {
        console.error('Invalid token or user ID not found');
      }
    };

    fetchDevicesByAdmin();
  }, []);

  useEffect(() => {
    const socketInstance = io('http://localhost:3001'); 
    setSocket(socketInstance);

    socketInstance.on('sensorData', (newReading) => {
      console.log('New reading received:', newReading);
      // Handle new sensor data received via WebSocket
    });

    return () => {
      if (socketInstance) socketInstance.disconnect();
    };
  }, []);

  const toggleDropdown = () => {
    setDropdownOpen(!isDropdownOpen);
  };

  const handleAdminSelect = (adminId) => {
    const admin = admins.find(admin => admin._id === adminId);
    setSelectedAdminId(adminId);
    setSelectedAdmin(admin);
    setDropdownOpen(false);

    // Refetch devices and sensor data based on the selected admin ID
    if (adminId) {
      getDevicesByAdminId(adminId).then(fetchDevicesAndSensorData);
    }
  };

  const handleZoomClick = () => {
    router.push('/SuperAdmin/Home/Devices');
  };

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
                  setSelectedAdmin(null);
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
      </div>
      <div className="chart-container text-center pb-5 pr-5">
        <h2 className="text-white pt-3 fw600 f14 pt-2 pb-2">
          {selectedAdmin 
            ? `${selectedAdmin.firstName} ${selectedAdmin.lastName}'s Devices`
            : t('DeviceSensor')}
        </h2>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={devicesData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="device" tick={{ fill: 'white', fontSize: 10 }} />
            <YAxis tick={{ fill: 'white', fontSize: 10 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: '10px', paddingLeft: '50px' }} />
            <Bar dataKey="Temperature" stackId="a" fill="#5D69F3" />
            <Bar dataKey="Salinity" stackId="a" fill="#04D5C7" />
            <Bar dataKey="PH" stackId="a" fill="#FFBB28" />
            <Bar dataKey="ORP" stackId="a" fill="#30b0c4" />
            <Bar dataKey="Oxygen_Percent" stackId="a" fill="#8a2be2" />
            <Bar dataKey="Oxygen_mgL" stackId="a" fill="#CE2D4F" />
            <Bar dataKey="Battery" stackId="a" fill="#ff1493" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default StatBox8;
