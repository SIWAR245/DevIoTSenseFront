import React from 'react';
import StatBox1 from './StatBox1';
import StatBox2 from './StatBox2';
import StatBox3 from './StatBox3';
import StatBox4 from './StatBox4';
import StatBox5 from './StatBox5';
import StatBox6 from './StatBox6';
import StatBox7 from './StatBox7';
import StatBox8 from './StatBox8'; 
import StatBox9 from './StatBox9';
import StatBox10 from './StatBox10'; 
import StatBox11 from './StatBox11';

import { useTranslation } from 'next-i18next';
import{useState, useEffect}  from 'react';

const HomeSA = ({ devices,admins,clients,sensors,sensorTopics}) => {
    const [language, setLanguage] = useState('en'); 
    const { t } = useTranslation('dashboard'); 
  
    useEffect(() => {
      const storedLanguage = localStorage.getItem('language');
      if (storedLanguage) { 
        setLanguage(storedLanguage);
      }
    }, []);
  
    return (
        <>
            <h1 className="pl-2 fw600 nunito  white pt-5 f30 mb-5 ">{t('overview')}</h1>
            <div className='flex'>
                <div className='pl-2 mx-1'>
                    <StatBox1 admins={admins} />
                </div>
                <div className='mx-1'>
                    <StatBox2  clients={clients}/>
                </div>
                <div className='mx-1'>
                    <StatBox3 devices={devices} />
                </div>
                <div className='mx-1'>
                    <StatBox4 sensors={sensors}/>
                </div>
                <div className='mx-1'>
                    <StatBox5 />
                </div>
            </div>

            <div className='mt-2 flex mx-2'>
                <div className='mx-1'>
                <StatBox7 />
                </div>
                <div className='mx-1'>
                <StatBox6 admins={admins} sensorTopics={sensorTopics} />

                </div>
                <div className='mx-1'>
                <StatBox10 />

                </div>
            </div>

            <div className='mt-2 flex mx-2'>
                <div className='mx-1'>
                    <StatBox8 />
                </div>
                <div className='mx-1'>
                    <StatBox11 />
                </div>
                <div className='mx-1'>
                    <StatBox9 devices={devices} />
                </div>
            </div>
        </>
    );
};

export default HomeSA;
