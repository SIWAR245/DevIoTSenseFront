import LayoutH from '@components/Client/LayoutH';
import { getTranslations } from '@app/utils/getTranslations';
import React, { useState, useEffect } from 'react';
import HomeC from '@components/Client/HomeDashContent/Home';
import { getDevicesByClientId } from '../../../app/utils/apis/devices';
import jwt from 'jsonwebtoken';

const Home = ({ initialLanguage }) => {
  const [language, setLanguage] = useState(initialLanguage);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          console.error('No token found.');
          setLoading(false);
          return;
        }

        const decodedToken = jwt.decode(token);
        if (!decodedToken || !decodedToken.userId) {
          console.error('Invalid token or unable to extract userId.');
          setLoading(false);
          return;
        }

        const loggedInClientId = decodedToken.userId;
        console.log('Logged in client ID:', loggedInClientId);

        const devicesData = await getDevicesByClientId(loggedInClientId);
        setDevices(devicesData);
        console.log('Fetched devices:', devicesData);
      } catch (error) {
        console.error('Failed to fetch devices:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDevices();
  }, []);

  if (loading) return <p>Loading devices...</p>;

  return (
    <LayoutH>
      <div className="mt-3 bg-w">
        <HomeC devices={devices} />
      </div>
    </LayoutH>
  );
};

export const getServerSideProps = async ({ locale }) => {
  const translations = await getTranslations(locale, ['sidebar', 'logout','dashboard']);
  return {
    props: {
      initialLanguage: locale,
      ...translations,
    },
  };
};

export default Home;
