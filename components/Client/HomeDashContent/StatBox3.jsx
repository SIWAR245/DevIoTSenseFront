import React, { useEffect } from 'react';
import circle from '../../../public/assets/MainDash/circlePurple.svg';
import device from '../../../public/assets/Sidebar/device-w.svg';
import Image from 'next/image';
import { useTranslation } from 'next-i18next';

const StatBox3 = ({ devices }) => {  
  const { t } = useTranslation('dashboard'); 

  useEffect(() => {
    console.log('Received devices:', devices);
  }, [devices]);

  // Ensure devices is an object and extract the array
  const devicesArray = devices?.devices || [];
  const devicesCount = Array.isArray(devicesArray) ? devicesArray.length : 0;

  return (
    <div className='StatBoxContainerClient rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
          <Image src={device} alt="device" width={17} height={17} className='absolute inset-0 m-auto' />
        </div>
        <h1 className='nunito f24 sidebargrey pl-2'>{t('devices')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{devicesCount}</h1>
      </div>
    </div>
  );
};

export default StatBox3;
