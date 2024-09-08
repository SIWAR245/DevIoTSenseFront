import axios from 'axios';

const API_URL = 'http://162.19.25.155:3001/sensorTopic';

export const getAllSensorTopics = async () => {
    try {
        const response = await axios.get(API_URL);
        return response.data;
    } catch (error) {
        if (error.response) {
            console.error('Server responded with an error:', error.response.status, error.response.data);
        } else if (error.request) {
            console.error('No response received:', error.request);
        } else {
            console.error('Error setting up request:', error.message);
        }
        throw new Error('Failed to fetch all sensor topics');
    }
};
export const getLatestSensorTopicByMacAddress = async (macAddress) => {
    
    try {
        const response = await axios.get(`http://162.19.25.155:3001/sensorTopic/latest/${macAddress}`);
        return response.data;
    } catch (error) {
        if (error.response) {
            console.error('Server responded with an error:', error.response.status, error.response.data);
        } else if (error.request) {
            console.error('No response received:', error.request);
        } else {
            console.error('Error setting up request:', error.message);
        }
        throw new Error('Failed to fetch the latest sensor topic by MAC address');
    }
};

export const getLast20SensorTopicsByMacAddress = async (macAddress) => {
    try {
        const response = await axios.get(`http://162.19.25.155:3001/sensorTopic/latest20/${macAddress}`);
        return response.data;
    } catch (error) {
        if (error.response) {
            console.error('Server responded with an error:', error.response.status, error.response.data);
        } else if (error.request) {
            console.error('No response received:', error.request);
        } else {
            console.error('Error setting up request:', error.message);
        }
        throw new Error('Failed to fetch the last 20 sensor topics by MAC address');
    }
};

export const getSensorTopicsByMacAddress = async (macAddress) => {
    try {
        const response = await axios.get(`${API_URL}/${macAddress}`);
        return response.data;
    } catch (error) {
        if (error.response) {
            console.error('Server responded with an error:', error.response.status, error.response.data);
        } else if (error.request) {
            console.error('No response received:', error.request);
        } else {
            console.error('Error setting up request:', error.message);
        }
        throw new Error('Failed to fetch sensor topics by MAC address');
    }
};
