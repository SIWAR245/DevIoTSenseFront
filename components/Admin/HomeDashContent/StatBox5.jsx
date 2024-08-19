import React, { useEffect, useState } from 'react';
import circle from '../../../public/assets/MainDash/circlePurple.svg';
import location from '../../../public/assets/MainDash/locations.svg';
import Image from 'next/image';
import jwt from 'jsonwebtoken';
import { getDevicesByAdminId } from '@app/utils/apis/devices';
import { useTranslation } from 'next-i18next';

const StatBox5 = () => {
  const { t } = useTranslation('dashboard'); 
  const [devices, setDevices] = useState([]);
  const [uniqueCountryCount, setUniqueCountryCount] = useState(0);

  useEffect(() => {
    const loadDevices = async () => {
      // Retrieve the token from localStorage
      const token = localStorage.getItem('token');

      if (!token) {
        console.error('No token found');
        return;
      }

      // Decode the token to get user ID
      const decodedToken = jwt.decode(token);

      if (!decodedToken || !decodedToken.userId) {
        console.error('Invalid token or user ID not found');
        return;
      }

      const userId = decodedToken.userId;

      try {
        // Fetch devices by admin ID
        const devicesData = await getDevicesByAdminId(userId);
        setDevices(devicesData);

        // Calculate unique countries
        const uniqueCountryIds = new Set(devicesData.map(device => device.countryId));
        setUniqueCountryCount(uniqueCountryIds.size);
      } catch (error) {
        console.error('Error fetching devices:', error);
      }
    };

    loadDevices();
  }, []);

  return (
    <div className='StatBoxContainer rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
          <Image src={location} alt="location" width={20} height={20} className='absolute inset-0 m-auto' />
        </div>
        <h1 className='nunito f14 sidebargrey pl-2 pr-2'>{t('located')}</h1>
        <div className='flex justify-center items-center text-center'>
          <h1 className='nunito f20 fw600 white'>{uniqueCountryCount}</h1>
          <p className='nunito f14 pl-2 sidebargrey'>{t('countries')}</p>
        </div>
      </div>
      
      <div className='pl-3 pt-2'>
        <h2 className='nunito f20 white'>Devices</h2>
        <ul className='pl-4 list-disc'>
          {devices.map((device, index) => (
            <li key={index} className='nunito f16 white'>
              {device.deviceName}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default StatBox5;
