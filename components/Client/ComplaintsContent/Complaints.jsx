import React, { useState, useEffect } from 'react';
import SuccessAlert from '../../Commun/Alerts/success-alert';
import ErrorAlert from '../../Commun/Alerts/error-alert';
import { notifySuperadmins, sendNotification } from '@app/utils/apis/notifications';
import { createComplaint } from '@app/utils/apis/complaints';
import { useTranslation } from 'next-i18next';

const ComplaintForm = ({ devices }) => {
    const [formData, setFormData] = useState({
        subject: '',
        details: '',
        category: '',
        urgency: '',
        deviceId: '',
        sensorId: '',
        actionDue: '',
        latestRecordedData: '',
        lastCommunication: '',
        userName: '', 
    });

    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [sensors, setSensors] = useState([]);
    const { t } = useTranslation('ComplaintsFilter');

    useEffect(() => {
        const storedUserName = localStorage.getItem('userName');
        const storedLastName = localStorage.getItem('lastName');
        const userId = localStorage.getItem('userId');
        if (storedUserName && storedLastName) {
            setFormData(prevState => ({
                ...prevState,
                userName: `${storedUserName} ${storedLastName}`,
                userId: userId
            }));
        }
    }, []);

    useEffect(() => {
        const selectedDevice = devices?.find(device => device._id === formData.deviceId);

        if (selectedDevice) {
            setSensors(selectedDevice.sensors || []);
        } else {
            setSensors([]);
        }
    }, [formData.deviceId, devices]);

    useEffect(() => {
        if (successMessage) {
            const timer = setTimeout(() => {
                setSuccessMessage('');
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [successMessage]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevState => ({
            ...prevState,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
    
        const requiredFields = ['subject', 'details', 'category', 'urgency', 'deviceId', 'sensorId', 'actionDue', 'latestRecordedData', 'lastCommunication', 'userName','userId'];
        for (const field of requiredFields) {
            if (!formData[field]) {
                console.error(`Missing required field: ${field}`);
                setErrorMessage(t('requiredFieldsError'));
                return;
            }
        }
    
        try {
            const data = await createComplaint(formData);
            setSuccessMessage(t('submitSuccess'));
            setErrorMessage('');
    
            const selectedDevice = devices.find(device => device._id === formData.deviceId);
            const adminUserId = selectedDevice ? selectedDevice.adminID : null;
    
            if (adminUserId) {
                const timestamp = new Date().toISOString();
                const message = t('newComplaintSubmitted', { userName: formData.userName, subject: formData.subject });
                const type = 'Complaints';
                const title = t('newComplaintTitle', { urgency: formData.urgency });
                const read = false;
    
                await sendNotification('admin', adminUserId, message, type, timestamp, title, read);
    
                await notifySuperadmins(message, type, timestamp, title, read);
            } else {
                console.error('Admin ID not found for the selected device.');
            }
    
            setFormData(prevState => ({
                subject: '',
                details: '',
                category: '',
                urgency: '',
                deviceId: '',
                sensorId: '',
                actionDue: '',
                latestRecordedData: '',
                lastCommunication: '',
                userName: prevState.userName,
                userId: prevState.userId
            }));
        } catch (error) {
            setErrorMessage(t('submitFailedError'));
            console.log(error);
            setSuccessMessage('');
        }
    };
    
    

    return (
        <>
            {successMessage && <SuccessAlert message={successMessage} />}
            {errorMessage && <ErrorAlert message={errorMessage} />}
            
            <div className="complaints-popup">
            <p>{t('formDescription')}</p>
               
                <form onSubmit={handleSubmit}>
                    <div className="form-section-wrapper">
                        <div className="form-row-wrapper mt-3">
                            <div className="form-group-wrapper">
                            <label htmlFor="subject">{t('subjectLabel')} :</label>
                                <input
                                    type="text"
                                    id="subject"
                                    name="subject"
                                    placeholder={t('subjectPlaceholder')}
                                    value={formData.subject}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                />
                            </div>
                            <div className="form-group-wrapper">
                            <label htmlFor="category">{t('categoryLabel')}</label>
                                <select
                                    id="category"
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">{t('selectCategoryPlaceholder')}</option>
                                    <option value="service">{t('categoryService')}</option>
                                    <option value="product">{t('categoryProduct')}</option>
                                    <option value="billing">{t('categoryBilling')}</option>
                                    <option value="technical">{t('categoryTechnical')}</option>
                                    <option value="other">{t('categoryOther')}</option>
                                </select>
                            </div>
                            <div className="form-group-wrapper">
                            <label htmlFor="urgency">{t('urgencyLabel')}</label>
                                <select
                                    id="urgency"
                                    name="urgency"
                                    value={formData.urgency}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">{t('selectUrgencyPlaceholder')}</option>
                                    <option value="Low">{t('urgencyLow')}</option>
                                    <option value="Medium">{t('urgencyMedium')}</option>
                                    <option value="High">{t('urgencyHigh')}</option>
                                </select>
                            </div>
                        </div>
                        <div className="form-row-wrapper">
                            <div className="form-group-wrapper">
                            <label htmlFor="details">{t('detailsLabel')}</label>
                                <textarea
                                    id="details"
                                    name="details"
                                    placeholder={t('detailsPlaceholder')}
                                    value={formData.details}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                ></textarea>
                            </div>
                        </div>
                    </div>

                    <div className="form-section-wrapper">
                        <div className="form-row-wrapper">
                            <div className="form-group-wrapper">
                            <label htmlFor="deviceId">{t('deviceLabel')} :</label>
                                <select
                                    id="deviceId"
                                    name="deviceId"
                                    value={formData.deviceId}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">{t('selectDevicePlaceholder')}</option>
                                    {devices && devices.map((device) => (
                                        <option key={device._id} value={device._id}>
                                            {device.deviceName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group-wrapper">
                            <label htmlFor="sensorId">{t('sensorLabel')} :</label>
                                <select
                                    id="sensorId"
                                    name="sensorId"
                                    value={formData.sensorId}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">{t('selectSensorPlaceholder')}</option>
                                    {sensors.map((sensor) => (
                                        <option key={sensor.id} value={sensor.id}>
                                            {sensor.ref}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="form-section-wrapper">
                        <div className="form-row-wrapper">
                            <div className="form-group-wrapper">
                               <label htmlFor="actionDue">{t('actionDueLabel')}</label>
                                <input
                                    type="date"
                                    id="actionDue"
                                    name="actionDue"
                                    value={formData.actionDue}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                />
                            </div>
                            <div className="form-group-wrapper">
                               <label htmlFor="latestRecordedData">{t('latestRecordedDataLabel')}</label>
                                <input
                                    type="text"
                                    id="latestRecordedData"
                                    name="latestRecordedData"
                                    placeholder={t('latestRecordedDataPlaceholder')}
                                    value={formData.latestRecordedData}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                />
                            </div>
                            <div className="form-group-wrapper">
                              <label htmlFor="lastCommunication">{t('lastCommunicationLabel')}</label>
                                <input
                                    type="date"
                                    id="lastCommunication"
                                    name="lastCommunication"
                                    value={formData.lastCommunication}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="form-section-wrapper">
                       <button type="submit" className="submit-button">{t('submitButton')}</button>
                    </div>
                </form>
            </div>
        </>
    );
};

export default ComplaintForm;
