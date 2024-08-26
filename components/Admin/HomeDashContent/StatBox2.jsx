import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import circle from '../../../public/assets/MainDash/circlePurple.svg';
import admin from '../../../public/assets/Sidebar/team-w.svg';
import { useTranslation } from 'next-i18next';
import jwt from 'jsonwebtoken';
import axios from 'axios';

const StatBox2 = () => {
  const { t } = useTranslation('dashboard');
  const [endusers, setEndusers] = useState([]);
  const [error, setError] = useState('');
  const initialLanguage = 'en';

  useEffect(() => {
    const storedLanguage = localStorage.getItem('language') || initialLanguage;
    console.log('Current language:', storedLanguage);

    const fetchEndusers = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          console.error('No token found.');
          return;
        }

        const decodedToken = jwt.decode(token);
        if (!decodedToken || !decodedToken.userId) {
          console.error('Invalid token or unable to extract userId.');
          return;
        }

        const loggedInAdminId = decodedToken.userId;

        const response = await axios.get('http://162.19.25.155:3008/users/role/enduser', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const filteredEndusers = response.data.filter(
          enduser => Array.isArray(enduser.createdByAdmin) && enduser.createdByAdmin.includes(loggedInAdminId)
        );

        setEndusers(filteredEndusers);

      } catch (error) {
        setError('Error fetching clients');
        console.error('Error fetching clients', error);
      }
    };

    fetchEndusers();
  }, []);

  const enduserCount = endusers.length;

  return (
    <div className='StatBoxContainer rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
          <Image src={admin} alt="admin" width={17} height={17} className='absolute inset-0 m-auto' />
        </div>
        <h1 className='nunito f14 sidebargrey pl-2'>{t('clients')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{enduserCount}</h1>
      </div>
    </div>
  );
};

export default StatBox2;
