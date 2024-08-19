import React from 'react';
import Image from 'next/image';
import export1 from '@public/assets/popupDeleteModal/exportTeal.svg'; 

const ExportConfirmation = ({ item, onConfirmDelete, onCancelDelete }) => {
  if (!item) return null;

  return (
    <div className="darkgrey delete-confirmation-overlay">
      <div className="delete-confirmation-container">
        <div className='confirmation-message center mb-5'>
          <div className='mb-2 center1'>
            <Image src={export1} alt="export" width={50} height={50} />
          </div>

          <p>
            <span className='fw600 f20 center'>Are you sure?</span><br />
            <span className='f14'>You want to export all the data of the selected device?</span>
            <span className='fw600 f12'> {item.deviceName}</span>
          </p>
        </div>
        
        <div className="button-container">
          <button className="confirm-button" onClick={onConfirmDelete}>Yes, Export All</button>
          <button className="cancel-button" onClick={onCancelDelete}>No, Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default ExportConfirmation;
