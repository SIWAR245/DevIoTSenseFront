import React from 'react';
import Image from 'next/image';
import errorIcon from '/public/assets/alert.svg';
import { useTranslation } from 'next-i18next';

const ErrorAlert = ({ message }) => {
  const { t } = useTranslation('form');

  const errorMessage = t('error_message').split(':');

  return (
    <div className="p-3 mb-3 error flex items-center nunito" role="alert">
      <Image src={errorIcon} alt="Error Icon" className="mr-2" height={20}/>
      <span className="font-bold">{errorMessage[0]}:</span>
      <span>{message}</span>
    </div>
  );
};

export default ErrorAlert;
