import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import axios from 'axios';
import tick from '/public/assets/tick-double.svg';
import dot from '/public/assets/dot.svg';
import approveIcon from '/public/assets/notifications/approve.svg';
import rejectIcon from '/public/assets/notifications/reject.svg';
import messageIcon from '/public/assets/notifications/message.svg';
import { useTranslation } from 'next-i18next';
import { sendNotification } from '@app/utils/apis/notifications';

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
    const [messageInput, setMessageInput] = useState({});
    const [activeNotificationId, setActiveNotificationId] = useState(null);
    const [sentNotifications, setSentNotifications] = useState(new Set());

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

    const filterLabels = {
        All: t('all'),
        Devices: t('devices'),
        Sensors: t('sensors'),
        Clients: t('clients'),
        Complaints: t('complaints')
    };

    const filteredNotifications = notifications.filter(notification =>
        (filter === 'All' ||
            (filter === 'Sensors' && (notification.type === 'alert' || notification.type === 'Sensors')) ||
            notification.type === filter) &&
        !approvedNotifications.has(notification._id) &&
        !(notification.actionRequired && (notification.actionStatus === 'approved' || notification.actionStatus === 'rejected')) &&
        !sentNotifications.has(notification._id)
    );

    const sortedNotifications = filteredNotifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const totalNotificationCount = notifications.filter(notification =>
        !(notification.actionRequired && (notification.actionStatus === 'approved' || notification.actionStatus === 'rejected')) &&
        !sentNotifications.has(notification._id)
    ).length;

    const sensorsNotificationCount = notifications.filter(notification =>
        (notification.type === 'alert' || notification.type === 'Sensors') &&
        !approvedNotifications.has(notification._id) &&
        !(notification.actionRequired && (notification.actionStatus === 'approved' || notification.actionStatus === 'rejected')) &&
        !sentNotifications.has(notification._id)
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

    const handleSendMessage = async (notificationId) => {
        try {
            const userId = localStorage.getItem('userId');
            if (!userId) throw new Error('User ID not found');
    
            const notification = notifications.find(n => n._id === notificationId);
            if (!notification) throw new Error('Notification not found');
    
            const message = messageInput[notificationId] || '';
            const timestamp = new Date().toISOString();
            const type = notification.type || 'Sensors';
            const title = notification.title;
            const read = false;
    
            const actionDetails = notification.actionDetails || ''; 
            const endUserIds = actionDetails.split(',').map(id => id.trim()).filter(id => id); 
    
            await sendNotification('enduser', endUserIds, message, type, timestamp, title, read);
    
            console.log(`Message sent for notification ${notificationId}`);
            setMessageInput(prev => ({ ...prev, [notificationId]: '' }));
            setActiveNotificationId(null); 
            
            await handleApprovalAction(notificationId, 'sent');
    
        } catch (error) {
            console.error(`Failed to send message for notification ${notificationId}:`, error);
        }
    };
    

    return (
        <div className="notification-popup">
            <div className="notification-header">
                <span className='notification-span'>{t('notifications')}</span>
                <button className="mark-all-read-button" onClick={markAllAsRead}>
                    <Image src={tick} alt={t('markAllRead')} className="button-icon" width={15} />
                    <span className="button-text">{t('markAllRead')}</span>
                </button>
            </div>
            <div className="notification-filters">
                {Object.keys(filterLabels).map(type => (
                    <button key={type} onClick={() => handleFilterChange(type)} className={`filter-button ${filter === type ? 'active' : ''}`}>
                        {filterLabels[type]}
                        {type === 'All' && <span className={`notification-count ${filter === 'All' ? 'active' : ''}`}>{totalNotificationCount}</span>}
                        {type === 'Sensors' && <span className={`notification-count ${filter === 'Sensors' ? 'active' : ''}`}>{sensorsNotificationCount}</span>}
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
                                    <Image src={dot} alt={t('notificationIcon')} height={30} />
                                </div>
                            </div>
                            <div className="notification-content">{notification.message}</div>
                            {notification.actionRequired && notification.type !== 'alert' && (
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
                             {notification.actionRequired && notification.type === 'alert' && (
                                <div className="">
                                   {notification.actionStatus === 'sent' ? (
                                        <div className="sent-notification">
                                        </div>
                                    ) : (
                                        <>
                                            {activeNotificationId === notification._id ? (
                                                <>
                                                    <textarea
                                                        value={messageInput[notification._id] || ''}
                                                        onChange={(e) => setMessageInput(prev => ({ ...prev, [notification._id]: e.target.value }))}
                                                        placeholder={t('typeYourMessage')}
                                                        className="message-input flex"
                                                    />
                                                    <div className="action-buttons flex">
                                                        <button onClick={() => handleSendMessage(notification._id)} className="approve-button">
                                                            <Image src={approveIcon} alt={t('send')} />
                                                            {t('send')}
                                                        </button>
                                                        <button onClick={() => setActiveNotificationId(null)} className="reject-button">
                                                            <Image src={rejectIcon} alt={t('cancel')} />
                                                            {t('cancel')}
                                                        </button>
                                                    </div>
                                                </>
                                            ) : (
                                                <button onClick={() => setActiveNotificationId(notification._id)} className="send-message-button">
                                                    <Image src={messageIcon} alt={t('sendMessage')} />
                                                    {t('sendMessage')}
                                                </button>
                                            )}
                                        </>
                                    )}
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
