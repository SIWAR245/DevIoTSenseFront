import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import axios from 'axios';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';
import { getAllComplaints } from '@app/utils/apis/complaints';

const StatBox7 = () => {
    const { t } = useTranslation('dashboard');
    const [recentComplaints, setRecentComplaints] = useState([]);
    const router = useRouter();

    useEffect(() => {
        const fetchRecentComplaints = async () => {
            try {
                const allComplaints = await getAllComplaints();
                const sortedComplaints = allComplaints.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                const recentComplaints = sortedComplaints.slice(0, 3);

                const enrichedComplaints = await Promise.all(recentComplaints.map(async (complaint) => {
                    const user = await fetchEnduserById(complaint.userId);
                    const device = await getDeviceById(complaint.deviceId);

                    return {
                        ...complaint,
                        userEmail: user?.email || 'N/A',
                        userImage: user?.profileImage || '', 
                        deviceName: device?.deviceName || 'N/A',
                    };
                }));

                setRecentComplaints(enrichedComplaints);
            } catch (error) {
                console.error(t('fetchComplaintsError'), error);
            }
        };

        fetchRecentComplaints();
    }, [t]);

    const fetchEnduserById = async (userId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://162.19.25.155:3008/users/role/enduser', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const endUsers = response.data;
            return endUsers.find(user => user._id === userId) || {};
        } catch (error) {
            console.error(t('fetchEnduserError'), error);
            return {}; 
        }
    };

    const getDeviceById = async (deviceId) => {
        try {
            const response = await axios.get(`http://162.19.25.155:4002/devices/${deviceId}`);
            return response.data;
        } catch (error) {
            if (error.response && error.response.status === 404) {
                console.warn(`Device with ID ${deviceId} not found.`);
            } else {
                console.error('Error fetching device:', error);
            }
            return {}; 
        }
    };

    const getValidImageSrc = (src) => {
        if (!src) return '/assets/Navbar/pic.jpg'; 
        return src.startsWith('http') || src.startsWith('/') ? src : `http://162.19.25.155:3008/uploads/${src}`;
    };

    const handleViewClick = () => {
        router.push('/SuperAdmin/complaints');
    };
    
    return (
        <div className='StatBoxContainer4 p-4 bg-gray-900 rounded-lg shadow-md'>
            <div className='flex justify-between items-center mb-3'>
                <h1 className='text-white font-semibold text-sm'>{t('Last Complaints')}</h1>
                <p 
                    className='text-[#5D69F3] text-xs cursor-pointer hover:underline'
                    onClick={handleViewClick}
                >
                    {t('ViewAll')}
                </p>
            </div>
            <div className='space-y-2'>
                {recentComplaints.map((complaint, index) => (
                    <div key={complaint._id}>
                        <div className='flex items-center'>
                            <div className='profile-container'>
                                <Image 
                                    src={getValidImageSrc(complaint.userImage)} 
                                    alt={t('UserImageAlt')} 
                                    className='rounded-full high-quality-image'
                                    width={40}
                                    height={40}
                                />
                            </div>
                            <div className='ml-2 text-xs'>
                                <p className='text-white font-medium'>
                                    {complaint.userName || 'No name provided'}, 
                                    <span className='text-gray-400'>{complaint.userEmail}</span>
                                </p>
                                <p className='text-gray-500 text-[10px]'>
                                    {t('Date')}: <span className='text-[#5D69F3] font-semibold'>{new Date(complaint.createdAt).toLocaleDateString()}</span> | 
                                    {t('Device')}: <span className='text-[#CE2D4F] font-semibold'>{complaint.deviceName}</span> | 
                                    {t('Status')}: <span className='text-[#04D5C7] font-semibold'>{complaint.complaintStatus || 'No status provided'}</span>
                                </p>
                                <p className='text-gray-300 mt-1 text-[10px]'>{t('Issue')}: {complaint.subject || 'No issue description provided'}</p>
                            </div>
                        </div>
                        {index < recentComplaints.length - 1 && (
                            <hr className='border-gray-700 my-2'/>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StatBox7;
