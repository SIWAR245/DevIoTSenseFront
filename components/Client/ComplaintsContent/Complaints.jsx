import React, { useState, useEffect } from 'react';
import SuccessAlert from '../../Commun/Alerts/success-alert';
import ErrorAlert from '../../Commun/Alerts/error-alert';
import { notifySuperadmins, sendNotification } from '@app/utils/apis/notifications';
import { createComplaint } from '@app/utils/apis/complaints';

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
                setErrorMessage(`Please fill out all required fields.`);
                return;
            }
        }
    
        try {
            const data = await createComplaint(formData);
            setSuccessMessage('Your complaint has been submitted successfully.');
            setErrorMessage('');
    
            const selectedDevice = devices.find(device => device._id === formData.deviceId);
            const adminUserId = selectedDevice ? selectedDevice.adminID : null;
    
            if (adminUserId) {
                const timestamp = new Date().toISOString();
                const message = `A new complaint has been submitted by "${formData.userName}" about ${formData.subject}. \n
                                 Please review and take appropriate action.`;
                const type = 'Complaints';
                const title = `New Complaint: ${formData.urgency} urgency`;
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
            setErrorMessage('Failed to submit your complaint. Please try again.',error);
            console.log(error);
            setSuccessMessage('');
        }
    };
    
    

    return (
        <>
            {successMessage && <SuccessAlert message={successMessage} />}
            {errorMessage && <ErrorAlert message={errorMessage} />}
            
            <div className="complaints-popup">
                <p>Fill out the form below to submit your complaint. Please provide as much detail as possible to help us address your issue effectively.</p>
               
                <form onSubmit={handleSubmit}>
                    <div className="form-section-wrapper">
                        <div className="form-row-wrapper mt-3">
                            <div className="form-group-wrapper">
                                <label htmlFor="subject">Subject :</label>
                                <input
                                    type="text"
                                    id="subject"
                                    name="subject"
                                    placeholder="Enter the subject of your complaint"
                                    value={formData.subject}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                />
                            </div>
                            <div className="form-group-wrapper">
                                <label htmlFor="category">Category</label>
                                <select
                                    id="category"
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">Select a category</option>
                                    <option value="service">Service</option>
                                    <option value="product">Product</option>
                                    <option value="billing">Billing</option>
                                    <option value="technical">Technical</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div className="form-group-wrapper">
                                <label htmlFor="urgency">Urgency</label>
                                <select
                                    id="urgency"
                                    name="urgency"
                                    value={formData.urgency}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">Select urgency level</option>
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                        </div>
                        <div className="form-row-wrapper">
                            <div className="form-group-wrapper">
                                <label htmlFor="details">Details</label>
                                <textarea
                                    id="details"
                                    name="details"
                                    placeholder="Provide detailed information about your complaint"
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
                                <label htmlFor="deviceId">Device :</label>
                                <select
                                    id="deviceId"
                                    name="deviceId"
                                    value={formData.deviceId}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">Select a Device</option>
                                    {devices && devices.map((device) => (
                                        <option key={device._id} value={device._id}>
                                            {device.deviceName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group-wrapper">
                                <label htmlFor="sensorId">Sensor :</label>
                                <select
                                    id="sensorId"
                                    name="sensorId"
                                    value={formData.sensorId}
                                    onChange={handleChange}
                                    className="custom-select-custom"
                                    required
                                >
                                    <option value="">Select a Sensor</option>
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
                                <label htmlFor="actionDue">Action Due</label>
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
                                <label htmlFor="latestRecordedData">Latest Recorded Data</label>
                                <input
                                    type="text"
                                    id="latestRecordedData"
                                    name="latestRecordedData"
                                    placeholder="Enter the latest data recorded by the device"
                                    value={formData.latestRecordedData}
                                    onChange={handleChange}
                                    className="input-field-custom"
                                    required
                                />
                            </div>
                            <div className="form-group-wrapper">
                                <label htmlFor="lastCommunication">Last Communication</label>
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
                        <button type="submit" className="submit-button">Submit Complaint</button>
                    </div>
                </form>
            </div>
        </>
    );
};

export default ComplaintForm;
