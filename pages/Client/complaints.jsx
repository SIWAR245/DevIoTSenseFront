import LayoutClient from "@components/Client/layout";
import ComplaintPage from "@components/Client/ComplaintsContent/ComplaintsPage";
import { getTranslations } from '@app/utils/getTranslations';
import { getDevicesByClientId } from '@app/utils/apis/devices';
import { useTranslation } from 'next-i18next';
import jwt from 'jsonwebtoken';
import React, { useState, useEffect } from "react";

const Complaints = () => {
    const [devices, setDevices] = useState([]);
    const { t } = useTranslation('ComplaintsFilter');

    useEffect(() => {
        const fetchDevices = async () => {
            try {
                const token = localStorage.getItem('token');
                const decodedToken = jwt.decode(token);
                const loggedInClientId = decodedToken.userId;
        
                const response = await getDevicesByClientId(loggedInClientId);
        
                console.log("API response: ", response); 
        
                if (response && Array.isArray(response)) {
                    setDevices(response); 
                } else {
                    console.error('Unexpected response data structure:', response);
                }
            } catch (error) {
                console.error('Failed to fetch devices', error);
            }
        };
        
        
        fetchDevices();
    }, []);

  

    return (
        <>
            <LayoutClient>
                <div className="mt-5 bg-w">
                <h1 className="pl-2 mb-5 fw600 nunito white f30">{t('submitComplaint')}</h1>

                    <ComplaintPage devices={devices} />
                </div>
            </LayoutClient>
        </>
    );
};

export const getServerSideProps = async ({ locale }) => {
    const translations = await getTranslations(locale, ['HeaderComplaintsTab', 'ComplaintsFilter', 'sidebar', 'logout','common','form','notification']);
    return {
        props: {
            ...translations,
        },
    };
};

export default Complaints;
