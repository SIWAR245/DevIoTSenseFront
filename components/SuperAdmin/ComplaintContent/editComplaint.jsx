import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import returnIcon from '/public/assets/return.svg';
import SuccessAlert from '@components/Commun/Alerts/success-alert'; 
import ErrorAlert from '@components/Commun/Alerts/error-alert'; 
import { updateComplaint } from '@app/utils/apis/complaints'; 
import { sendNotification } from '@app/utils/apis/notifications';

const EditComplaint = ({ isOpen, onClose, initialComplaintData, onEditSuccess }) => {
  const [alertMessage, setAlertMessage] = useState('');
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [complaintStatus, setComplaintStatus] = useState('');
  const [notificationMessage, setNotificationMessage] = useState('');

  useEffect(() => {
    if (initialComplaintData) {
      setComplaintStatus(initialComplaintData.complaintStatus || '');
    }
  }, [isOpen, initialComplaintData]);

  useEffect(() => {
    if (showErrorAlert) {
      const timer = setTimeout(() => {
        setShowErrorAlert(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [showErrorAlert]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'complaintStatus') {
      setComplaintStatus(value);
    } else if (name === 'notificationMessage') {
      setNotificationMessage(value);
    }
  };

  const validateForm = () => {
    if (!complaintStatus) {
      setAlertMessage('Please select a complaint status!');
      setShowErrorAlert(true);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await updateComplaint(initialComplaintData._id, { complaintStatus });
      console.log('Complaint updated:', { complaintStatus });

      if (complaintStatus === 'Resolved') {
        await sendNotification(
          'client',               
          initialComplaintData.userId,
          notificationMessage,
          'Complaints',            
          new Date().toISOString(), 
          'Complaint Resolved',   
          false                    
        );
      }

      setShowSuccessAlert(true);
      setTimeout(() => {
        handleCloseAlerts();
        onEditSuccess(); 
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error updating complaint:', error);
      setAlertMessage('Error updating complaint');
      setShowErrorAlert(true);
    }
  };

  const handleCloseAlerts = () => {
    setShowSuccessAlert(false);
    setShowErrorAlert(false);
  };

  if (!isOpen) {
    return null;  
  }

  return (
    <div className="form-container-popup nunito">
      {showSuccessAlert && <SuccessAlert message="Complaint updated successfully!" onClose={handleCloseAlerts} />}
      {showErrorAlert && <ErrorAlert message={alertMessage} onClose={handleCloseAlerts} />}
      <button className="return-button mb-5" onClick={onClose}>
        <Image src={returnIcon} alt="Return" className="return-icon" height={25} />
      </button>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <select
            id="complaintStatus"
            name="complaintStatus"
            className="input-field custom-select"
            value={complaintStatus}
            onChange={handleChange}
          >
            <option value="" disabled>Select Complaint Status</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>
        {complaintStatus === 'Resolved' && (
          <div className="form-group">
            <input
              id="notificationMessage"
              name="notificationMessage"
              className="input-field "
              placeholder="Optional note about the complaint"
              value={notificationMessage}
              onChange={handleChange}
            />
          </div>
        )}
        <button type="submit" className="submit-button">
          Update
        </button>
      </form>
    </div>
  );
};

export default EditComplaint;
