import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import circle from '../../../public/assets/MainDash/3.svg';
import { useTranslation } from 'next-i18next';
import { getAllComplaints } from '@app/utils/apis/complaints';
import { getDeviceById } from '@app/utils/apis/devices';

const StatBox1 = () => {
  const { t } = useTranslation('dashboard');
  const [complaintCount, setComplaintCount] = useState(0);
  const wsRef = useRef(null);

  useEffect(() => {
    const fetchComplaintCount = async () => {
      try {
        const data = await getAllComplaints();
        const deviceIds = [...new Set(data.map(c => c.deviceId))];

        const userID = localStorage.getItem('userId');
        if (!userID) {
          console.error('No userID found in local storage');
          return;
        }

        let count = 0;
        for (const deviceId of deviceIds) {
          try {
            const device = await getDeviceById(deviceId);
            if (device.adminID === userID) {
              count += data.filter(complaint => complaint.deviceId === deviceId).length;
            }
          } catch (error) {
            console.error(`Error fetching device ${deviceId}:`, error);
          }
        }

        setComplaintCount(count);
      } catch (error) {
        console.error('Error fetching complaints:', error);
      }
    };

    fetchComplaintCount();

    wsRef.current = new WebSocket('ws://162.19.25.155:3004');

    wsRef.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.type === 'newComplaint') {
          setComplaintCount(prevCount => prevCount + 1);
        } else if (message.type === 'updateComplaint') {
        }
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current.onclose = () => {
      console.log('WebSocket connection closed');
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <div className='StatBoxContainer rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
        </div>
        <h1 className='nunito f14 sidebargrey pl-2'>{t('Total Complaints')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{complaintCount}</h1>
      </div>
    </div>
  );
};

export default StatBox1;
