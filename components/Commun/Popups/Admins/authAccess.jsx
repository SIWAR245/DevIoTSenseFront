import React from 'react';
import Image from 'next/image';
import unlock from '@public/assets/unlock.svg';
import { useTranslation } from 'next-i18next';

const AuthPopup = ({ isOpen, onConfirmDelete, onCancelDelete }) => {
  const { t } = useTranslation('form');

  if (!isOpen) return null;

  return (
    <div className="darkgrey delete-confirmation-overlay">
      <div className="delete-confirmation-container">
        <div className='confirmation-message center mb-5'>
          <div className='mb-2 center1'>
            <Image src={unlock} alt="unlock" width={50} height={50} />
          </div>

          <p>
            <span className='fw600 f20 center'>{t('Confirm Subscription Activation')}</span><br />
            <span className='f14'>{t('Are you sure you want to activate the subscription for this admin?')}</span>
          </p>
        </div>

        <div className="button-container">
          <button className="confirm-button" onClick={onConfirmDelete}>{t('Yes, Activate')}</button>
          <button className="cancel-button" onClick={onCancelDelete}>{t('No, Cancel')}</button>
        </div>
      </div>
    </div>
  );
};

export default AuthPopup;
