import { getTranslations } from '../../app/utils/getTranslations';
import { useEffect, useState } from 'react';
import LayoutSuperAdmin from "@components/SuperAdmin/layout";
import TableT from '@components/SuperAdmin/SensorsContent/TabT';

const SensorTypes = (initialLanguage) => {
    const [language, setLanguage] = useState(initialLanguage);

    useEffect(() => {
        const storedLanguage = localStorage.getItem('language') || initialLanguage;
        setLanguage(storedLanguage);
    }, [initialLanguage]);

    return (
        <>
        <LayoutSuperAdmin >
            <div className="mt-5 bg-w">
                 <TableT />
            </div>
            
        </LayoutSuperAdmin>       
        </>

    );

}
export const getServerSideProps = async ({ locale }) => {
    const translations = await getTranslations(locale,['HeaderSensorsTab','sidebar','logout','common','form'])
    return {
        props: {
          ...translations,
        },
      };
    }
export default SensorTypes;