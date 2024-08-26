import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import axios from 'axios';
import io from 'socket.io-client';
import Notification from '/public/assets/Navbar/bell.svg';
import Pic from '/public/assets/Navbar/picture.jpg';
import NotificationPopup from '@components/Admin/notification';
import Badge from '@components/Commun/badge';

const Navbar = () => {
  const [language, setLanguage] = useState('en');
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const router = useRouter();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const newSocket = io('http://162.19.25.155:3010', {
      transports: ['websocket'],
      cors: {
        origin: 'http://162.19.25.155:3000',
      },
    });
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to Socket.IO server');
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from Socket.IO server');
    });

    newSocket.on('newNotification', async () => {
      console.log('Received new notification event');
      const userId = localStorage.getItem('userId');
      if (!userId) {
        console.error('User ID not found in local storage');
        return;
      }

      try {
        const response = await axios.get(`http://162.19.25.155:3010/api/user/${userId}/notifications/unread`);
        setNotificationCount(response.data.length);
      } catch (error) {
        console.error('Failed to fetch notification count:', error);
      }
    });

    const fetchNotificationCount = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        console.error('User ID not found in local storage');
        return;
      }

      try {
        const response = await axios.get(`http://162.19.25.155:3010/api/user/${userId}/notifications/unread`);
        setNotificationCount(response.data.length);
      } catch (error) {
        console.error('Failed to fetch notification count:', error);
      }
    };

    fetchNotificationCount();

    return () => {
      newSocket.off('newNotification');
      newSocket.close();
    };
  }, []);

  const toggleLanguage = () => {
    let newLanguage = 'en';
    if (language === 'en') {
      newLanguage = 'fr';
    } else if (language === 'fr') {
      newLanguage = 'ar';
    } else {
      newLanguage = 'en';
    }

    setLanguage(newLanguage);
    localStorage.setItem('language', newLanguage);
    router.push(router.pathname, router.asPath, { locale: newLanguage });
  };

  const togglePopup = async () => {
    setIsPopupOpen(!isPopupOpen);

    if (!isPopupOpen) {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        console.error('User ID not found in local storage');
        return;
      }

      try {
        await axios.patch(`http://162.19.25.155:3010/api/user/${userId}/notifications`);
        const response = await axios.get(`http://162.19.25.155:3010/api/user/${userId}/notifications/unread`);
        setNotificationCount(response.data.length);
      } catch (error) {
        console.error('Failed to update notification status:', error);
      }
    }
  };

  return (
    <nav className="navbar fixed flex justify-between items-center bg p-4 z-10 w-full">
      <div className="flex items-center ml-auto">
        <div className="icons-container mt-2 mr-2 flex">
          <button className="flag-button" onClick={toggleLanguage}>
            {language === 'en' ? (
              <span className="fi fi-gb"></span>
            ) : language === 'fr' ? (
              <span className="fi fi-fr"></span>
            ) : (
              <span className="fi fi-sa"></span>
            )}
          </button>
        </div>

        <div className="icons-container mt-2 mr-2 flex items-center justify-center relative">
          <button className="flex items-center justify-center text-white p-0 m-0" onClick={togglePopup}>
            <Image src={Notification} alt="notification" width={15} id="notification-icon" className="m-0" />
            <Badge count={notificationCount} />
          </button>
        </div>

        {isPopupOpen && <NotificationPopup onClose={togglePopup} />}

        <div className="profile-container mt-2 mr-2 flex items-center justify-center">
          <button className="flex items-center justify-center text-white p-0 m-0">
            <Image src={Pic} alt="pic" id="profile-pic" className="m-0" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
