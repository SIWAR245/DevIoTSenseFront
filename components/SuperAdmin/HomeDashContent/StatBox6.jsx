import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import dots from '../../../public/assets/MainDash/dots.svg';
import zoom from '../../../public/assets/MainDash/zoomin.svg';
import zoomBlue from '../../../public/assets/MainDash/zoominBlue.svg';
import { useRouter } from 'next/router'; 
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import io from 'socket.io-client';
import { useTranslation } from 'next-i18next';

const colorPalette = [
  "#4FC3F7", "#03A9F4", "#009688", "#4DB6AC", "#F06292", 
  "#EC407A", "#80E3A4", "#66BB6A", "#FFC107", "#FF5722", 
  "#9E9E9E", "#3F51B5", "#E91E63"
];

const StatBox6 = ({ admins, sensorTopics }) => {
  const { t } = useTranslation('dashboard');
  const router = useRouter();
  const [isDropdownOpen, setDropdownOpen] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [filteredSensorTopics, setFilteredSensorTopics] = useState(sensorTopics || []);
  const [isZoomHovered, setIsZoomHovered] = useState(false);
  const [socket, setSocket] = useState(null);

  // Filter sensorTopics based on selectedAdminId
  useEffect(() => {
    if (selectedAdminId) {
      const adminDevices = admins.find(admin => admin._id === selectedAdminId)?.devices || [];
      const filteredTopics = sensorTopics.filter(topic =>
        adminDevices.some(device => device.macAddress === topic.macAddress)
      );
      setFilteredSensorTopics(filteredTopics);
      setSelectedAdmin(admins.find(admin => admin._id === selectedAdminId));
    } else {
      setFilteredSensorTopics(sensorTopics);  // Show all sensor topics when no admin is selected
      setSelectedAdmin(null);
    }
  }, [selectedAdminId, sensorTopics, admins]);

  // Handle admin selection
  const handleAdminSelect = (adminId) => {
    setSelectedAdminId(adminId);
    setDropdownOpen(false);
  };

  // Fetch all the unique sensor keys from the filtered data
  const allKeys = Array.from(new Set(filteredSensorTopics.flatMap(topic =>
    Object.keys(topic.payload || {}).filter(key => key !== 'MAC' && key !== 'timestamp')
  )));

  // Toggle Dropdown
  const toggleDropdown = () => {
    setDropdownOpen(!isDropdownOpen);
  };

  // Handle Zoom Click
  const handleZoomClick = () => {
    router.push('/SuperAdmin/Home/Devices');
  };

  // Socket setup for real-time updates (if needed)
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
                  setSelectedAdminId(null);  // Show all devices if no admin is selected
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
            <BarChart data={filteredSensorTopics.map(topic => ({ 
              device: topic.deviceName, 
              ...topic.payload 
            }))}>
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
