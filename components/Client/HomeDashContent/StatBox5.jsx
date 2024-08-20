import React, { useState, useEffect } from 'react';
import circle from '../../../public/assets/MainDash/circlePurple.svg';
import location from '../../../public/assets/MainDash/locations.svg';
import Image from 'next/image';
import { useTranslation } from 'next-i18next';

const StatBox5 = ({ devices }) => {
  const { t } = useTranslation('dashboard');
  const [uniqueCountryCount, setUniqueCountryCount] = useState(0);

  useEffect(() => {
    if (devices && Array.isArray(devices.devices)) {
      const devicesArray = devices.devices;
      
      const uniqueCountryIds = new Set(devicesArray.map(device => device.countryId));
      setUniqueCountryCount(uniqueCountryIds.size);
    }
  }, [devices]);

  return (
    <div className='StatBoxContainerClient rounded-lg shadow-md'>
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
    </div>
  );
};

export default StatBox5;
