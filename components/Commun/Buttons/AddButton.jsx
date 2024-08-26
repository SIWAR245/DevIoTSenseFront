import React from 'react';
import { useTranslation } from 'next-i18next';

const AddButton = ({ text, onClick }) => {
  const { t } = useTranslation('common');
  const translatedText = t(text);

  return (
    <button className="add-button" onClick={onClick}>
      {translatedText}
    </button>
  );
};

export default AddButton;
