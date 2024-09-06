import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import circle from '../../../public/assets/MainDash/3.svg';
import { useTranslation } from 'next-i18next';
import { getAllComplaints } from '@app/utils/apis/complaints'; 

const StatBox1 = () => {          
  const { t } = useTranslation('ComplaintsFilter'); 
  const [complaintCount, setComplaintCount] = useState(0);
  
  useEffect(() => {
    const fetchAndCountComplaints = async () => {
      try {
        const allComplaints = await getAllComplaints();

        const userId = localStorage.getItem('userId'); 
        
        if (userId) {
          const filteredComplaints = allComplaints.filter(complaint => complaint.userId === userId);
          setComplaintCount(filteredComplaints.length);
        } else {
          setComplaintCount(0); 
        }
      } catch (error) {
        console.error('Error fetching or filtering complaints:', error);
      }
    };

    fetchAndCountComplaints();
  }, []);

  return (
    <div className='StatBoxContainerClient rounded-lg shadow-md'>
      <div className='flex pl-3 pt-2 items-center'>
        <div className='relative'>
          <Image src={circle} alt="circle" width={30} height={30} />
        </div>
        <h1 className='nunito f24 sidebargrey pl-2'>{t('totalComplaints')}</h1>
        <h1 className='nunito f20 fw600 white pl-3 text-center'>{complaintCount}</h1>
      </div>
    </div>
  );
};

export default StatBox1;
