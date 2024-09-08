import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import axios from 'axios';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';
import { getAllComplaints } from '@app/utils/apis/complaints';
import { getDeviceById } from '@app/utils/apis/devices';

const StatBox7 = () => {
    const { t } = useTranslation('dashboard');
    const router = useRouter();
    const [recentComplaints, setRecentComplaints] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRecentComplaints = async () => {
            try {
                const currentUserId = localStorage.getItem('userId');
                const allComplaints = await getAllComplaints();
                console.log('All complaints:', allComplaints);

                const filteredComplaints = await Promise.all(
                    allComplaints.map(async (complaint) => {
                        try {
                            const device = await getDeviceById(complaint.deviceId);
                            console.log('Fetched device:', device);
                            if (device && device.adminID === currentUserId) {
                                return complaint;
                            }
                        } catch (deviceError) {
                            console.error('Error fetching device:', deviceError);
                        }
                        return null;
                    })
                );

                const validComplaints = filteredComplaints.filter(complaint => complaint !== null);

                const sortedComplaints = validComplaints.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                const recentComplaints = sortedComplaints.slice(0, 3);

                const enrichedComplaints = await Promise.all(
                    recentComplaints.map(async (complaint) => {
                        try {
                            const user = await fetchEnduserById(complaint.userId);
                            const device = await getDeviceById(complaint.deviceId);

                            console.log('Enriching complaint:', complaint); // Log complaint before enrichment
                            return {
                                ...complaint,
                                userEmail: user?.email || 'N/A',
                                userImage: user?.profileImage || '/assets/Navbar/pic.jpg',
                                deviceName: device?.deviceName || 'N/A',
                            };
                        } catch (enrichmentError) {
                            console.error('Error enriching complaint:', enrichmentError);
                            return {
                                ...complaint,
                                userEmail: 'N/A',
                                userImage: '/assets/Navbar/pic.jpg',
                                deviceName: 'Unknown Device',
                            };
                        }
                    })
                );

                setRecentComplaints(enrichedComplaints);
            } catch (error) {
                console.error('Error fetching recent complaints:', error);
                setError('Failed to load complaints.');
            }
        };

        fetchRecentComplaints();
    }, []); // Empty dependency array means this effect runs only once after the initial render

    const fetchEnduserById = async (userId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://162.19.25.155:3008/users/role/enduser', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const endUsers = response.data;
            return endUsers.find(user => user._id === userId);
        } catch (error) {
            console.error('Error fetching end user:', error);
            return null;
        }
    };

    const getValidImageSrc = (src) => {
        if (!src) return '/assets/Navbar/pic.jpg';
        return src.startsWith('http') || src.startsWith('/') ? src : `http://162.19.25.155:3008/uploads/${src}`;
    };

    const handleViewClick = () => {
        router.push('/Admin/complaints');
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
                {error ? (
                    <p className='text-red-500'>{error}</p>
                ) : recentComplaints.length > 0 ? (
                    recentComplaints.map((complaint, index) => (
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
                                        {complaint.userName}, <span className='text-gray-400'>{complaint.userEmail}</span>
                                    </p>
                                    <p className='text-gray-500 text-[10px]'>
                                        {t('Date')}: <span className='text-[#5D69F3] font-semibold'>{new Date(complaint.createdAt).toLocaleDateString()}</span> | 
                                        {t('Device')}: <span className='text-[#CE2D4F] font-semibold'>{complaint.deviceName}</span> | 
                                        {t('Status')}: <span className='text-[#04D5C7] font-semibold'>{complaint.complaintStatus}</span>
                                    </p>
                                    <p className='text-gray-300 mt-1 text-[10px]'>{t('Issue')}: {complaint.subject}</p>
                                </div>
                            </div>
                            {index < recentComplaints.length - 1 && (
                                <hr className='border-gray-700 my-2'/>
                            )}
                        </div>
                    ))
                ) : (
                    <p className='text-gray-300'>{t('NoComplaints')}</p>
                )}
            </div>
        </div>
    );
};

export default StatBox7;
