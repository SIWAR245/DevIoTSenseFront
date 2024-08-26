// utils/axiosConfigAuthSrv.js

import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: 'http://162.19.25.155:3389', 
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default axiosInstance;
