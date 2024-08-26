import axios from 'axios';

const API_URL = 'http://162.19.25.155:3004/complaints';

export const createComplaint = async (complaintData) => {
    try {
        const response = await axios.post(API_URL, complaintData);
        return response.data;
    } catch (error) {
        console.error('Error creating complaint:', error.response?.data || error.message);
        throw error;
    }
};

export const getComplaintById = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching complaint:', error);
        throw error;
    }
};

export const getAllComplaints = async () => {
    try {
        const response = await axios.get(API_URL);
        return response.data;
    } catch (error) {
        console.error('Error fetching complaints:', error);
        throw error;
    }
};

export const deleteComplaint = async (id) => {
    try {
        const response = await axios.delete(`${API_URL}/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting complaint:', error);
        throw error;
    }
};

export const updateComplaint = async (id, complaintData) => {
    try {
        const response = await axios.put(`${API_URL}/${id}`, complaintData);
        return response.data;
    } catch (error) {
        console.error('Error updating complaint:', error.response?.data || error.message);
        throw error;
    }
};
