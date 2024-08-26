import React from 'react';
import Image from 'next/image';
import clear from '@public/assets/popupDeleteModal/clearPop.svg';
import { useTranslation } from 'react-i18next';

const DeleteConfirmation = ({ item, onConfirmDelete, onCancelDelete }) => {
  const { t } = useTranslation('form');

  return (
    <div className="darkgrey delete-confirmation-overlay">
      <div className="delete-confirmation-container">
        <div className='confirmation-message center mb-5'>
          <div className='mb-2 center1'>
            <Image src={clear} alt="delete" width={50} height={50} />
          </div>

          <p>
            <span className='fw600 f20 center'>{t('areYouSure')}</span><br />
            <span className='f14'>{t('You want to delete the sensor')} </span>
            <span className='fw600 f12'>{item.sensorName}</span>
            <span className='f14'>?</span>
          </p>
        </div>

        <div className="button-container">
          <button className="confirm-button" onClick={onConfirmDelete}>{t('yesDelete')}</button>
          <button className="cancel-button" onClick={onCancelDelete}>{t('noCancel')}</button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmation;
