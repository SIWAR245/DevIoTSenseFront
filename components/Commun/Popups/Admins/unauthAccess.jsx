import React from 'react';
import Image from 'next/image';
import lock from '@public/assets/lock.svg';
import { useTranslation } from 'next-i18next';

const UnauthPopup = ({ isOpen, onConfirmReject, onCancelReject }) => {
  const { t } = useTranslation('form');

  if (!isOpen) return null;

  return (
    <div className="darkgrey delete-confirmation-overlay">
      <div className="delete-confirmation-container">
        <div className='confirmation-message center mb-5'>
          <div className='mb-2 center1'>
            <Image src={lock} alt="lock" width={50} height={50} />
          </div>

          <p>
            <span className='fw600 f20 center'>{t('Confirm Subscription Deactivation')}</span><br />
            <span className='f14'>{t('Are you sure you want to deactivate the subscription for this admin?')}</span>
          </p>
        </div>

        <div className="button-container">
          <button className="confirm-button" onClick={onConfirmReject}>{t('Yes, Desactivate')}</button>
          <button className="cancel-button" onClick={onCancelReject}>{t('No, Cancel')}</button>
        </div>
      </div>
    </div>
  );
};

export default UnauthPopup;
