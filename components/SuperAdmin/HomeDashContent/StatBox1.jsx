import React, { useEffect} from 'react';
import Image from 'next/image';
import circle from '../../../public/assets/MainDash/3.svg';
import { useTranslation } from 'next-i18next';

const StatBox1 = ({ admins }) => {    
  const { t } = useTranslation('dashboard');      
  useEffect(() => {
    console.log('Admins array:', admins);
  }, [admins]);

  const adminCount = admins.length;

  return (
    <div className='StatBoxContainer rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'> 
          <Image src={circle} alt="circle" width={30} height={30} />
        </div>
        <h1 className='nunito f14 sidebargrey pl-2'>{t('admins')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{adminCount}</h1>
      </div>
    </div>
  );
};

export default StatBox1;
