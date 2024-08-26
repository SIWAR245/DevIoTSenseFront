import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import returnIcon from '/public/assets/return.svg';
import SuccessAlert from '@components/Commun/Alerts/success-alert'; 
import ErrorAlert from '@components/Commun/Alerts/error-alert'; 
import { updateSensorById } from '@app/utils/apis/sensors'; 
import { fetchUnits } from '@app/utils/apis/units'; 
import { useTranslation } from 'react-i18next';

const EditSensor = ({ isOpen, onClose, initialSensorData }) => {
  const { t } = useTranslation('form');
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [errorAlertMessage, setErrorAlertMessage] = useState('');
  const [sensorData, setSensorData] = useState(initialSensorData || {});
  const [units, setUnits] = useState([]); 
  const [showAdditionalFields, setShowAdditionalFields] = useState(initialSensorData && initialSensorData.pulse === 'Yes');
  const timeoutRef = useRef(null);

  const closeSuccessAlert = () => setShowSuccessAlert(false);
  const closeErrorAlert = () => setShowErrorAlert(false);

  useEffect(() => {
    if (showErrorAlert) {
      const timer = setTimeout(() => {
        setShowErrorAlert(false);
      }, 3000); 

      return () => clearTimeout(timer); 
    }
  }, [showErrorAlert]);

  const validateForm = () => {
    const requiredFields = ['rangeMin', 'rangeMax', 'thresholdMin', 'thresholdMax', 'state'];
    
    for (const field of requiredFields) {
      if (!sensorData[field]) {
        setErrorAlertMessage(t('Please fill in all the required fields !'));
        setShowErrorAlert(true);
        return false;
      }
    }

    if (parseFloat(sensorData.rangeMin) >= parseFloat(sensorData.rangeMax)) {
      setErrorAlertMessage(t('Range Min must be less than Range Max!'));
      setShowErrorAlert(true);
      return false;
    }
    
    if (parseFloat(sensorData.thresholdMin) >= parseFloat(sensorData.thresholdMax)) {
      setErrorAlertMessage(t('Threshold Min must be less than Threshold Max!'));
      setShowErrorAlert(true);
      return false;
    }
    
    if (
      parseFloat(sensorData.thresholdMin) < parseFloat(sensorData.rangeMin) || 
      parseFloat(sensorData.thresholdMax) > parseFloat(sensorData.rangeMax)
    ) {
      setErrorAlertMessage(t('Threshold values must be within the defined range!'));
      setShowErrorAlert(true);
      return false;
    }
    
    if (showAdditionalFields && (sensorData.pulse === 'Yes') && (!sensorData.coefficient || !sensorData.startIndex)) {
      setErrorAlertMessage(t('Please fill in all the required fields!'));
      setShowErrorAlert(true);
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;
    console.log(sensorData._id);

    try {
      const updatedData = {
        thresholdMin: sensorData.thresholdMin,
        thresholdMax: sensorData.thresholdMax,
        rangeMax: sensorData.rangeMax,
        rangeMin: sensorData.rangeMin,
        pulse: sensorData.pulse,
        coefficient: sensorData.pulse === 'No' ? '0' : sensorData.coefficient,
        startIndex: sensorData.pulse === 'No' ? '0' : sensorData.startIndex,
        state: sensorData.state
      };
      await updateSensorById(sensorData._id, updatedData); 
      setShowSuccessAlert(true);
      timeoutRef.current = setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error updating sensor:', (error.response?.data?.message || error.message));
      setErrorAlertMessage(t('Error updating sensor:') + (error.response?.data?.message || error.message));
      setShowErrorAlert(true);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSensorData({ ...sensorData, [name]: value });
  };

  const handlePulseChange = (e) => {
    const pulseValue = e.target.value;
    setSensorData({ ...sensorData, pulse: pulseValue });
    setShowAdditionalFields(pulseValue === 'Yes');
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);


  useEffect(() => {
    if (initialSensorData) {
      setSensorData(initialSensorData);
      setShowAdditionalFields(initialSensorData.pulse === 'Yes');
    }
  }, [initialSensorData]);

  
  useEffect(() => {
    const fetchData = async () => {
      try {
        const unitsData = await fetchUnits(); 
        setUnits(unitsData);
      } catch (error) {
        console.error('Error fetching units:', error);
      }
    };

    fetchData();
  }, []);

  if (!isOpen) return null;

  return (
    <div className="form-container-popup nunito">
      {showSuccessAlert && <SuccessAlert message={t('Sensor updated successfully!')} onClose={closeSuccessAlert} />}
      {showErrorAlert && <ErrorAlert message={errorAlertMessage} onClose={closeErrorAlert} />}
      <button className="return-button mb-5" onClick={onClose}>
        <Image src={returnIcon} alt="Return" className="return-icon" height={25} />
      </button>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <input
            type="text"
            id="sensorReference"
            name="sensorReference"
            className="input-field"
            placeholder={t('Sensor Reference')}
            value={sensorData.sensorReference || ''}
            onChange={handleChange}
            readOnly
          />
        </div>
        <div className="form-group">
          <input
            type="text"
            id="sensorName"
            name="sensorName"
            className="input-field"
            placeholder={t('Sensor Name')}
            value={sensorData.sensorName || ''}
            onChange={handleChange}
            readOnly
          />
        </div>
        <div className="form-group select-container">
          <select
            id="unit"
            name="unit"
            className="input-field custom-select"
            value={sensorData.unit || ''}
            onChange={handleChange}
            disabled
          >
            <option value="" disabled>{t('Select Unit')}</option>
            {units.map((unit) => (
              <option key={unit._id} value={unit.unitName}>{unit.unitName}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <div className='flex'>
            <input
              type="number"
              id="rangeMin"
              name="rangeMin"
              className="input-field mr-2"
              placeholder={t('Range Min')}
              value={sensorData.rangeMin || ''}
              onChange={handleChange}
              
            />
            <input
              type="number"
              id="rangeMax"
              name="rangeMax"
              className="input-field"
              placeholder={t('Range Max')}
              value={sensorData.rangeMax || ''}
              onChange={handleChange}
              
            />
          </div>
        </div>
        <div className="form-group">
          <div className='flex'>
            <input
              type="number"
              id="thresholdMin"
              name="thresholdMin"
              className="input-field mr-2"
              placeholder={t('Threshold Min')}
              value={sensorData.thresholdMin || ''}
              onChange={handleChange}
            />
            <input
              type="number"
              id="thresholdMax"
              name="thresholdMax"
              className="input-field"
              placeholder={t('Threshold Max')}
              value={sensorData.thresholdMax || ''}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="form-group">
          <select
            id="state"
            name="state"
            className="input-field custom-select"
            value={sensorData.state || ''}
            onChange={handleChange}
          >
            <option value="" disabled>{t('Select State')}</option>
            <option value="Enabled">{t('Enabled')}</option>
            <option value="Disabled">{t('Disabled')}</option>
          </select>
        </div>
        <div className="form-group select-container">
          <select
            id="pulse"
            name="pulse"
            className="input-field custom-select"
            value={sensorData.pulse || ''}
            onChange={handlePulseChange}
            disabled
          >
           <option value="" disabled>{t('Select Pulse')}</option>
            <option value="Yes">{t('Yes')}</option>
            <option value="No">{t('No')}</option>
          </select>
        </div>
        {showAdditionalFields && (
          <>
            <div className="form-group">
              <input
                type="number"
                id="coefficient"
                name="coefficient"
                className="input-field"
                placeholder={t('Coefficient')}
                value={sensorData.coefficient || ''}
                onChange={handleChange}
                disabled
              />
            </div>
            <div className="form-group">
              <input
                type="number"
                id="startIndex"
                name="startIndex"
                className="input-field"
                placeholder={t('Start Index')}
                value={sensorData.startIndex || ''}
                onChange={handleChange}
              />
            </div>
          </>
        )}
        <div className="form-group">
          <button type="submit" className="submit-button">{t('Update')}</button>
        </div>
      </form>
    </div>
  );
};

export default EditSensor;
