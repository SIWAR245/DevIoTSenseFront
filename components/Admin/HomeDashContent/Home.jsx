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

const HomeA = ({ endusers,devices, sensors}) => {
    
    const { t } = useTranslation('dashboard'); 

    return (
        <>
            <h1 className="pl-3 fw600 f14 nunito white f30 pb-5 ">{t('overview')}</h1>
            <div className='flex'>
                <div className='ml-3 mr-1'>
                    <StatBox1 />
                </div>
                <div className='mx-1'>
                    <StatBox2 endusers={endusers} />
                </div>
                <div className='mx-1'>
                    <StatBox3 devices={devices} />
                </div>
                <div className='mx-1'>
                    <StatBox4  sensors={sensors} devices={devices}/> 
                </div>
                <div className='mx-1'>
                    <StatBox5  />
                </div>
            </div>
            <div className='mt-2 flex mx-2'>
                <div className='mx-1 '>
                     <StatBox7 />
                </div>
                <div className='mx-1 '>
                    <StatBox10 devices={devices} />
                </div>
                <div className='mx-1 '>
                <StatBox6 devices={devices} />

                </div>
            </div>
            <div className='mt-2 flex mx-2'>
                <div className='mx-1 '>
                    <StatBox8 />
                </div>
                <div className='mx-1 '>
                    <StatBox11 devices={devices} />
                </div>
                <div className='mx-1 '>
                    <StatBox9 />
                </div>
            </div>
            
        </>
    );
};

export default HomeA;
