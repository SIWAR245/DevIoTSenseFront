import React, { useState } from 'react';
import { useTranslation } from 'next-i18next';

const HeaderC = ({ handleHeaderCheckboxChange }) => {
  const [language, setLanguage] = useState('en'); 
  const { t } = useTranslation('HeaderComplaintsTab'); 
  return (
    <thead className="table-header darkgrey">
      <tr className="table-header-row">
        <th>
          <input 
           type="checkbox" 
           className="custom-checkbox" 
           onChange={handleHeaderCheckboxChange} 
          />
        </th>
          <th className='f9 nunito center'>{t('clientName')}</th>
          <th className='f9 nunito center'>{t('ComplaintSubject')}</th>
          <th className='f9 nunito center'>{t('complaintDetails')}</th>
          <th className='f9 nunito center'>{t('category')}</th>
          <th className='f9 nunito center'>{t('urgency')}</th>
          <th className='f9 nunito center'>{t('deviceName')}</th>
          <th className='f9 nunito center'>{t('MacAdress')}</th>
          <th className='f9 nunito center'>{t('status')}</th>
          <th className='f9 nunito center'>{t('sensor')}</th>
          <th className='f9 nunito center'>{t('sensorStatus')}</th>
          <th className='f9 nunito center'>{t('actionDue')}</th>
          <th className='f9 nunito center'>{t('lastRecordedData')}</th>
          <th className='f9 nunito center'>{t('lastCommunication')}</th>
          <th className='f9 nunito center'>{t('ComplaintStatus')}</th>     
      </tr>
    </thead>
  );
};

export default HeaderC;
