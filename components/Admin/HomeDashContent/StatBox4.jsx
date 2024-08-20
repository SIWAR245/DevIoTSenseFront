import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import circle from '../../../public/assets/MainDash/circlePurple.svg';
import sensor from '../../../public/assets/Sidebar/sensor-w.svg';
import { useTranslation } from 'next-i18next';

const StatBox4 = ({ devices }) => {
  const { t } = useTranslation('dashboard');

  // Assuming devices is an array of objects, each containing a sensors array.
  const sensorsCount = devices?.reduce((acc, device) => acc + (device.sensors?.length || 0), 0) || 0;

  useEffect(() => {
    console.log('devices', devices);
  }, [devices]);

  return (
    <div className='StatBoxContainer rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
          <Image src={sensor} alt="sensor" width={20} height={20} className='absolute inset-0 m-auto' />
        </div>
        <h1 className='nunito f14 sidebargrey pl-2'>{t('sensors')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{sensorsCount}</h1>
      </div>
    </div>
  );
};

export default StatBox4;
