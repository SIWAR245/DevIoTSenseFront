import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import axios from 'axios';
import tick from '/public/assets/tick-double.svg';
import dot from '/public/assets/dot.svg';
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
        ? notifications
        : notifications
            .filter(notification => filter === 'Sensors' 
                ? notification.type === filter || notification.type === 'alert' 
                : notification.type === filter);

    const sortedNotifications = filteredNotifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const totalNotificationCount = notifications.length;

    const markAllAsRead = () => {
        console.log("Marking all notifications as read");
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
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
                    <button
                        key={type}
                        onClick={() => handleFilterChange(type)}
                        className={`filter-button ${filter === type ? 'active' : ''}`}
                    >
                        {filterLabels[type]}
                        {type === 'All' && <span className={`notification-count ${filter === 'All' ? 'active' : ''}`}>{totalNotificationCount}</span>}
                        {type !== 'All' && <span className={`notification-count ${filter === type ? 'active' : ''}`}>{notifications.filter(notification => 
                            type === 'Sensors' 
                                ? notification.type === type || notification.type === 'alert' 
                                : notification.type === type).length
                        }</span>}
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
                            <div className="notification-date">{formatDate(notification.timestamp)}</div>
                        </div>
                    ))
                }
            </div>
        </div>
    );
};

export default NotificationPopup;
