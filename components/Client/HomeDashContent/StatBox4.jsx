import React from 'react';
import circle from '../../../public/assets/MainDash/circlePurple.svg';
import sensor from '../../../public/assets/Sidebar/sensor-w.svg';
import Image from 'next/image';
import { useTranslation } from 'next-i18next';

const StatBox4 = ({ devices }) => {  
  const devicesArray = devices?.devices || [];
  const { t } = useTranslation('dashboard'); 

 const totalSensors = devicesArray.reduce((count, device) => {
    return count + (device.sensors ? device.sensors.length : 0);
  }, 0);

  return (
    <div className='StatBoxContainerClient rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
          <Image src={sensor} alt="sensor" width={20} height={20} className='absolute inset-0 m-auto' />
        </div>
        <h1 className='nunito f24 sidebargrey pl-2'>{t('sensors')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{totalSensors}</h1>
      </div>
    </div>
  );
};

export default StatBox4;
