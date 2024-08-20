import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import Link from 'next/link';
import dashboardW from '/public/assets/Sidebar/dashboard-white.svg';
import dashboardG from '/public/assets/Sidebar/dashboard-grey.svg';
import siteW from '/public/assets/Sidebar/device-w.svg';
import siteG from '/public/assets/Sidebar/device-g.svg';
import adminW from '/public/assets/Sidebar/adminW.svg';
import adminG from '/public/assets/Sidebar/adminG.svg';
import sensorW from '/public/assets/Sidebar/sensor-w.svg';
import sensorG from '/public/assets/Sidebar/sensor-g.svg';
import teamW from '/public/assets/Sidebar/team-w.svg';
import teamG from '/public/assets/Sidebar/team-g.svg';
import settingsW from '/public/assets/Sidebar/settings-w.svg';
import settingsG from '/public/assets/Sidebar/settings-g.svg';
import ChevronIcon from '/public/assets/Sidebar/chevron-g.svg';
import msgW from '/public/assets/Sidebar/msg-w.svg';
import msgG from '/public/assets/Sidebar/msg-g.svg';
import logout from '/public/assets/Sidebar/logout.svg';
import LogoutConfirmation from '@components/Commun/Popups/LogoutPopup';
import { useTranslation } from 'next-i18next';


const SidebarSA = () => {
    const { t } = useTranslation('sidebar');
    const router = useRouter();
    const [activePath, setActivePath] = useState('');
    const [hovered, setHovered] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);

 
    const handleLogoutClick = () => {
      setShowLogoutConfirmation(true);
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirmation(false);
    localStorage.removeItem('token');
    router.push('/'); 
  };

  const handleCancelLogout = () => {
      setShowLogoutConfirmation(false);
  };



    useEffect(() => {
        setActivePath(router.pathname);
    }, [router.pathname]);

    const toggleDropdown = () => {
        setDropdownOpen(!dropdownOpen);
    };

    useEffect(() => {
        if (activePath === '/SuperSuperAdmin/pulses' || activePath === '/SuperSuperAdmin/units') {
            setDropdownOpen(true);
        }
    }, [activePath]);


    return (
        <>
            <div className="sidebar nunito">
                <div className='flex'>
                    <h2 className='nunito f30 fw500 mt-3 ml-4'></h2>
                </div>
                    <nav className="mt-20 mx-3">
                    <ul className="nunito">
                        <li
                            className={`mb-3 ${
                                (activePath === '/SuperAdmin/Home/home' || 
                                activePath === '/SuperAdmin/Home/SensorsReadings' || 
                                activePath === '/SuperAdmin/Home/Devices') 
                                ? 'active hovered' 
                                : ''} ${
                                hovered === '/SuperAdmin/Home/home' || 
                                hovered === '/SuperAdmin/Home/SensorsReadings' || 
                                hovered === '/SuperAdmin/Home/Devices' 
                                ? 'hovered' 
                                : ''}`}
                            onMouseEnter={() => setHovered('/SuperAdmin/Home/home')}
                            onMouseLeave={() => setHovered('')}
                        >
                            <Link
                                href='/SuperAdmin/Home/home'
                                className="items-center flex"
                                onClick={() => setActivePath('/SuperAdmin/Home/home')}
                            >
                                <Image
                                    src={(
                                        activePath === '/SuperAdmin/Home/home' || 
                                        activePath === '/SuperAdmin/Home/SensorsReadings' || 
                                        activePath === '/SuperAdmin/Home/Device' ||
                                        activePath === '/SuperAdmin/Home/Devices' ||
                                        hovered === '/SuperAdmin/Home/home' || 
                                        hovered === '/SuperAdmin/Home/SensorsReadings' || 
                                        hovered === '/SuperAdmin/Home/Devices') 
                                        ? dashboardW 
                                        : dashboardG
                                    }
                                    alt='dashboard'
                                    width={18}
                                    id="dashboard-icon"
                                    className='ml-4'
                                />
                                <p className="f14 fw200 ml-2">{t('dashboard')}</p>
                            </Link>
                        </li>
                    </ul>
                        <ul className="nunito">
                          <li className={`mb-3 ${activePath === '/SuperSuperAdmin/SuperAdmins' ? 'active' : ''}`} onMouseEnter={() => setHovered('/SuperSuperAdmin/SuperAdmins')} onMouseLeave={() => setHovered('')}>
                            <Link href="/SuperSuperAdmin/SuperAdmins" className="items-center flex">
                              <Image src={activePath === '/SuperSuperAdmin/SuperAdmins' || hovered === '/SuperSuperAdmin/SuperAdmins' ? adminW : adminG} alt='Superadmins' width={18} id="Superadmins-icon" className='ml-4' />
                              <p className="f14 fw200 ml-2">{t('Superadmins')}</p>
                            </Link>
                          </li>
                        </ul>
                        <ul className="nunito">
                          <li className={`mb-3 ${activePath === '/SuperSuperAdmin/Clients' ? 'active' : ''}`} onMouseEnter={() => setHovered('/SuperSuperAdmin/Clients')} onMouseLeave={() => setHovered('')}>
                            <Link href="/SuperSuperAdmin/Clients" className="items-center flex">
                              <Image src={activePath === '/SuperSuperAdmin/Clients' || hovered === '/SuperSuperAdmin/Clients' ? teamW : teamG} alt='clients' width={18} id="clients-icon" className='ml-4' />
                              <p className="f14 fw200 ml-2">{t('clients')}</p>
                            </Link>
                          </li>
                        </ul>
                        <ul className="nunito">
                          <li className={`mb-3 ${activePath === '/SuperSuperAdmin/devices' ? 'active' : ''}`} onMouseEnter={() => setHovered('/SuperSuperAdmin/devices')} onMouseLeave={() => setHovered('')}>
                            <Link href="/SuperSuperAdmin/devices" className="items-center flex">
                              <Image src={activePath === '/SuperSuperAdmin/devices' || hovered === '/SuperSuperAdmin/devices' ? siteW : siteG} alt='device' width={18} id="device-icon" className='ml-4' />
                              <p className="f14 fw200 ml-2">{t('devices')}</p>
                            </Link>
                          </li>
                        </ul>
                        <ul className="nunito">
                          <li className={`mb-3 ${activePath === '/SuperSuperAdmin/sensors' ? 'active' : ''}`} onMouseEnter={() => setHovered('/SuperSuperAdmin/sensors')} onMouseLeave={() => setHovered('')}>
                            <Link href="/SuperSuperAdmin/sensors" className="items-center flex">
                              <Image src={activePath === '/SuperSuperAdmin/sensors' || hovered === '/SuperSuperAdmin/sensors' ? sensorW : sensorG} alt='sensor' width={18} id="sensor-icon" className='ml-4'/>
                              <p className="f14 fw200 ml-2">{t('sensors')}</p>
                            </Link>
                          </li>
                        </ul>
                        <ul className="nunito">
                          <li className={`mb-3 ${activePath === '/SuperSuperAdmin/sensorTypes' ? 'active' : ''}`} onMouseEnter={() => setHovered('/SuperSuperAdmin/sensorTypes')} onMouseLeave={() => setHovered('')}>
                            <Link href="/SuperSuperAdmin/sensorTypes" className="items-center flex">
                              <Image src={activePath === '/SuperSuperAdmin/sensorTypes' || hovered === '/SuperSuperAdmin/sensorTypes' ? sensorW : sensorG} alt='sensor' width={18} id="sensor-icon" className='ml-4'/>
                              <p className="f14 fw200 ml-2">{t('sensor types')}</p>
                            </Link>
                          </li>
                        </ul>
                        
                        <ul className="nunito">
                          <li className={`mb-3 ${activePath === '/SuperSuperAdmin/complaints' ? 'active' : ''}`} onMouseEnter={() => setHovered('/SuperSuperAdmin/complaints')} onMouseLeave={() => setHovered('')}>
                            <Link href="/SuperSuperAdmin/complaints" className="items-center flex">
                              <Image src={activePath === '/SuperSuperAdmin/complaints' || hovered === '/SuperSuperAdmin/complaints' ? msgW : msgG} alt='complaints' width={18} id="complaints-icon" className='ml-4' />
                              <p className="f14 fw200 ml-2">{t('complaints')}</p>
                            </Link>
                          </li>
                        </ul>
                        <ul className="nunito">
                          <li className='mb-3' onMouseEnter={() => setHovered('settings')} onMouseLeave={() => setHovered('')}>
                            <div className="items-center flex" onClick={toggleDropdown}>
                              <Image src={hovered === 'settings' ? settingsW : settingsG} alt='settings' width={18} height={18} className='ml-4' id="settings-icon" />
                              <p className="f14 fw200 ml-2">{t('settings')}</p>
                              <Image src={ChevronIcon} alt="chevron" width={16} height={16} className={`chevron ${dropdownOpen ? 'open' : ''}`} />
                            </div>
                          </li>
                          {dropdownOpen && (
                            <ul className="dropdown">  
                              <li className={`mb-3 ${activePath === '/SuperSuperAdmin/units' ? 'active' : ''} dropdown-item`} onMouseEnter={() => setHovered('/SuperSuperAdmin/units')} onMouseLeave={() => setHovered('')}>
                                <Link href="/SuperSuperAdmin/units" className="items-center flex">
                                  <Image src={activePath === '/SuperSuperAdmin/units' || hovered === '/SuperSuperAdmin/units' ? settingsW : settingsG} alt='settings' width={18} height={18} className='ml-4' id="settings-icon" />
                                  <p className="f14 fw200 ml-2">{t('units')}</p>
                                </Link>
                              </li>
                            </ul>
                          )}
                        </ul>
                    </nav>
              <div className="logout">
                <button onClick={handleLogoutClick} className="items-center flex">
                  <Image src={logout} alt="logout" width={18} height={18} className='ml-4'/>
                  <p className="f14 fw200 ml-2">{t('logout')}</p>
                </button>
              </div>
           </div>
          {showLogoutConfirmation && (
            <LogoutConfirmation
              onConfirmDelete={handleConfirmLogout}
              onCancelDelete={handleCancelLogout}
            />
          )}
        </>
  );
};

export default SidebarSA;

