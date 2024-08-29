import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import axios from 'axios';
import tick from '/public/assets/tick-double.svg';
import dot from '/public/assets/dot.svg';
import approveIcon from '/public/assets/notifications/approve.svg';
import rejectIcon from '/public/assets/notifications/reject.svg';
import { useTranslation } from 'next-i18next';

const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', options);
};

const NotificationPopup = ({ onClose }) => {
    const { t } = useTranslation('notification'); 
    const [filter, setFilter] = useState('All');
    const [notifications, setNotifications] = useState([]);
    const [approvedNotifications, setApprovedNotifications] = useState(new Set());

    const filterLabels = {
        All: t('all'),
        Devices: t('devices'),
        Sensors: t('sensors'),
        Clients: t('clients'),
        Complaints: t('complaints')
    };

    useEffect(() => {
        const fetchNotifications = async () => {
            const userId = localStorage.getItem('userId');
            if (!userId) {
                console.error('User ID not found in local storage');
                return;
            }

            try {
                const response = await axios.get(`http://162.19.25.155:3010/api/user/${userId}`);
                setNotifications(response.data);
            } catch (error) {
                console.error('Failed to fetch notifications:', error);
            }
        };

        fetchNotifications();
    }, []);

    const filteredNotifications = filter === 'All'
        ? notifications.filter(notification => 
            !approvedNotifications.has(notification._id) &&
            !(notification.actionRequired && (notification.actionStatus === 'approved' || notification.actionStatus === 'rejected'))
        )
        : notifications.filter(notification => 
            notification.type === filter &&
            !approvedNotifications.has(notification._id) &&
            !(notification.actionRequired && (notification.actionStatus === 'approved' || notification.actionStatus === 'rejected'))
        );

    const sortedNotifications = filteredNotifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const totalNotificationCount = notifications.filter(notification => 
        !(notification.actionRequired && (notification.actionStatus === 'approved' || notification.actionStatus === 'rejected'))
    ).length;

    const markAllAsRead = async () => {
        console.log("Marking all notifications as read");
        try {
            const userId = localStorage.getItem('userId');
            if (!userId) throw new Error('User ID not found');
            
            await axios.post(`http://162.19.25.155:3010/api/notifications/markAllAsRead`, { userId });
            setNotifications(prevNotifications => prevNotifications.map(notification => ({ ...notification, read: true })));
        } catch (error) {
            console.error('Failed to mark all notifications as read:', error);
        }
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
    };

    const handleApprovalAction = async (notificationId, action) => {
        try {
            const userId = localStorage.getItem('userId');
            if (!userId) throw new Error('User ID not found');

            await axios.patch(`http://162.19.25.155:3010/api/notifications/action`, {
                notificationId,
                actionStatus: action,
            });

            setNotifications(prevNotifications =>
                prevNotifications.filter(notification => notification._id !== notificationId)
            );

            if (action === 'approved') {
                setApprovedNotifications(prev => new Set(prev).add(notificationId));
            }
        } catch (error) {
            console.error(`Failed to ${action} notification:`, error);
        }
    };

    return (
        <div className="notification-popup">
            <div className="notification-header">
                <span className='notification-span'>{t('notifications')}</span>
                <button className="mark-all-read-button" onClick={markAllAsRead}>
                    <Image src={tick} alt="Mark all read" className="button-icon" width={15} />
                    <span className="button-text">{t('markAllRead')}</span>
                </button>
            </div>
            <div className="notification-filters">
            {Object.keys(filterLabels).map(type => (
                    <button key={type} onClick={() => handleFilterChange(type)} className={`filter-button ${filter === type ? 'active' : ''}`}>
                        {filterLabels[type]} 
                        {type === 'All' && <span className={`notification-count ${filter === 'All' ? 'active' : ''}`}>{totalNotificationCount}</span>}
                        {type !== 'All' && <span className={`notification-count ${filter === type ? 'active' : ''}`}>{notifications.filter(notification => notification.type === type && !(notification.actionRequired && (notification.status === 'approved' || notification.status === 'rejected'))).length}</span>}
                    </button>
                ))}
            </div>  
            <div className="notification-list">
                {
                    sortedNotifications.map((notification, index) => (
                        <div key={index} className={`notification-item ${notification.read ? '' : 'new'}`}>
                            <div className="notification-title flex">
                                {notification.title}
                                <div className="notification-icon">
                                    <Image src={dot} alt="Notification Icon" height={30} />
                                </div>
                            </div>
                            <div className="notification-content">{notification.message}</div>
                            {notification.actionRequired && (
                                <div className="notification-actions">
                                    <button onClick={() => handleApprovalAction(notification._id, 'approved')} className="approve-button">
                                        <Image src={approveIcon} alt="Approve" />
                                        {t('approve')}
                                    </button>
                                    <button onClick={() => handleApprovalAction(notification._id, 'rejected')} className="reject-button">
                                        <Image src={rejectIcon} alt="Reject" />
                                        {t('reject')}
                                    </button>
                                </div>
                            )}
                            <div className="notification-date">{formatDate(notification.timestamp)}</div>
                        </div>
                    ))
                }
            </div>
        </div>
    );
};

export default NotificationPopup;
