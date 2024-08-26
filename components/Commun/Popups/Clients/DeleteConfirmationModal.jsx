import React from 'react';
import Image from 'next/image';
import clear from '@public/assets/popupDeleteModal/clearPop.svg';
import { useTranslation } from 'react-i18next';

const DeleteConfirmation = ({ item, onConfirmDelete, onCancelDelete }) => {
  const { t } = useTranslation('form');

  if (!item) return null;

  return (
    <div className="darkgrey delete-confirmation-overlay">
      <div className="delete-confirmation-container">
        <div className='confirmation-message center mb-5'>
          <div className='mb-2 center1'>
            <Image src={clear} alt="delete" width={50} height={50} />
          </div>

          <p>
            <span className='fw600 f20 center'>{t('confirmationTitle')}</span><br />
            <span className='f14'>{t('confirmationMessage', { 
              firstName: item.firstName,
              lastName: item.lastName,
              email: item.email
            })}</span>
          </p>
        </div>

        <div className="button-container">
          <button className="confirm-button" onClick={onConfirmDelete}>{t('confirmButton')}</button>
          <button className="cancel-button" onClick={onCancelDelete}>{t('cancelButton')}</button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmation;
