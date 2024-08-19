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
                const decodedToken = jwt.decode(token);
                const loggedInclientId = decodedToken.userId;

                const response = await getDevicesByClientId(loggedInclientId);
                setDevices(response.data); 
            } catch (error) {
                console.error('Failed to fetch devices', error);
            } finally {
                setLoading(false); 
            }
        };

        fetchDevices();
    }, []);

    if (loading) return <p>Loading devices...</p>; 

    return (
        <LayoutH devices={devices}>
            <div className="mt-3 bg-w">
                <HomeC  />
            </div>
        </LayoutH>
    );
};

export const getServerSideProps = async ({ locale }) => {
    const translations = await getTranslations(locale, ['sidebar', 'logout']);
    return {
        props: {
            initialLanguage: locale,
            ...translations,
        },
    };
};

export default Home;
