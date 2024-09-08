 import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import dots from '../../../public/assets/MainDash/dots.svg';
import zoom from '../../../public/assets/MainDash/zoomin.svg';
import zoomBlue from '../../../public/assets/MainDash/zoominBlue.svg';
import { useRouter } from 'next/router';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Label,
} from 'recharts';
import dayjs from 'dayjs';
import io from 'socket.io-client';
import { fetchDevices } from '../../../app/utils/apis/devices';
import { fetchSensorsByDevice } from '../../../app/utils/apis/sensors';
import { getLast20SensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';
import { useTranslation } from 'next-i18next';

const roundValues = (data, decimalPlaces) => {
  return data.map(entry => {
    const roundedEntry = { ...entry };
    Object.keys(roundedEntry).forEach(key => {
      if (typeof roundedEntry[key] === 'number') {
        roundedEntry[key] = parseFloat(roundedEntry[key].toFixed(decimalPlaces));
      }
    });
    return roundedEntry;
  });
};

const StatBox10 = () => {
  const { t } = useTranslation('dashboard');
  const router = useRouter();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [selectedSensor, setSelectedSensor] = useState('');
  const [devices, setDevices] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [rangeMin, setRangeMin] = useState(0);
  const [rangeMax, setRangeMax] = useState(0);
  const [thresholdMin, setThresholdMin] = useState(0);
  const [thresholdMax, setThresholdMax] = useState(0);
  const [sensorTopic, setSensorTopic] = useState(null);
  const [last20Readings, setLast20Readings] = useState([]);
  const [dataKey, setDataKey] = useState('');
  const [socket, setSocket] = useState(null);
  const [isZoomHovered, setIsZoomHovered] = useState(false);
  const sensorType = selectedSensor
    ? sensors.find(sensor => sensor._id === selectedSensor)?.type
    : '';

  useEffect(() => {
    const fetchAllDevices = async () => {
      try {
        const devicesData = await fetchDevices();
        setDevices(devicesData);
      } catch (error) {
        console.error('Error fetching devices:', error);
      }
    };
    fetchAllDevices();
  }, []);

  useEffect(() => {
    const getSensors = async () => {
      if (selectedDevice) {
        try {
          const sensorsData = await fetchSensorsByDevice(selectedDevice);
          setSensors(sensorsData);
        } catch (error) {
          console.error('Error fetching sensors:', error);
        }
      } else {
        setSensors([]);
      }
    };
    getSensors();
  }, [selectedDevice]);

  useEffect(() => {
    if (selectedSensor) {
      const sensor = sensors.find(sensor => sensor._id === selectedSensor);
      if (sensor) {
        setRangeMin(sensor.rangeMin);
        setRangeMax(sensor.rangeMax);
        setThresholdMin(sensor.thresholdMin);
        setThresholdMax(sensor.thresholdMax);
        setDataKey(sensor.type);

        if (sensor.macAddress) {
          const handleSensorTopicFetch = async (macAddress) => {
            try {
              const topicData = await getLast20SensorTopicsByMacAddress(macAddress);
              console.log('Fetched topic data:', topicData);

              if (topicData && Array.isArray(topicData)) {
                const roundedAllReadings = roundValues(topicData.map(data => data.payload), 3);
                const roundedLast20Readings = roundedAllReadings.slice(-20);

                setSensorTopic(topicData);
                setLast20Readings(roundedLast20Readings);
              } else {
                console.error('Invalid topic data:', topicData);
              }
            } catch (error) {
              console.error('Error fetching sensor topic:', error);
            }
          };

          handleSensorTopicFetch(sensor.macAddress);

          // Initialize WebSocket connection
          const socketInstance = io('http://162.19.25.155:3001');
          setSocket(socketInstance);

          // Listen for new sensor data
          socketInstance.on('sensorData', (newReading) => {
            setLast20Readings((prevReadings) => {
              const updatedReadings = [...prevReadings, newReading];
              const roundedLast20Readings = roundValues(updatedReadings, 2).slice(-20);
              return roundedLast20Readings;
            });
          });

          // Cleanup on unmount
          return () => {
            if (socketInstance) socketInstance.disconnect();
          };
        }
      }
    }
  }, [selectedSensor, sensors, socket]);

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleDeviceSelect = (deviceId) => {
    setSelectedDevice(deviceId);
    if (!selectedSensor) {
      setIsDropdownOpen(true);
    }
  };

  const handleSensorSelect = (sensorId) => {
    setSelectedSensor(sensorId);
    setIsDropdownOpen(false);
  };

  const handleZoomClick = () => {
    router.push('/SuperAdmin/Home/SensorsReadings?SensorId=66b6bc7f67042ef658e20f83');
  };

  return (
    <div className='StatBoxContainer4 relative rounded-lg pl-5'>
      <div className='relative'>
        <div className='dotsImageContainer' onClick={toggleDropdown}>
          <Image src={dots} width={20} height={20} alt='dots' />
        </div>

        {isDropdownOpen && (
          <div className='dropdownMenu'>
            <ul>
              {selectedDevice ? (
                <>
                  <li
                    className='p-2 hover:bg-gray-700 cursor-pointer text-sm'
                    onClick={() => handleDeviceSelect('')}
                  >
                    {devices.find(device => device._id === selectedDevice)?.deviceName}
                  </li>
                  {sensors.map((sensor) => (
                    <li
                      key={sensor._id}
                      className='p-1 hover:bg-gray-700 cursor-pointer text-xs pl-4'
                      onClick={() => handleSensorSelect(sensor._id)}
                    >
                      {sensor.type}
                    </li>
                  ))}
                </>
              ) : (
                <>
                  <li
                    className='p-2 hover:bg-gray-700 cursor-pointer text-sm'
                    onClick={() => handleDeviceSelect('')}
                  >
                    {t('AllDevices')}
                  </li>
                  {devices.map((device) => (
                    <li
                      key={device._id}
                      className='p-2 hover:bg-gray-700 cursor-pointer text-sm'
                      onClick={() => handleDeviceSelect(device._id)}
                    >
                      {device.deviceName}
                    </li>
                  ))}
                </>
              )}
            </ul>
          </div>
        )}

        <div 
          className='ZoominImageContainer' 
          onClick={handleZoomClick} 
          onMouseEnter={() => setIsZoomHovered(true)}
          onMouseLeave={() => setIsZoomHovered(false)}
        >
          <Image src={isZoomHovered ? zoomBlue : zoom} width={20} height={20} alt='zoom' />
        </div>
      </div>

      <div className="chart-container" style={{ textAlign: 'center' }}>
        <h2 className="text-white font-bold text-center f14 pt-3 pb-3">
        {selectedDevice === ''
          ? t('selectDevice')
          : selectedSensor
          ? t('sensorDataFor', { sensorType })
          : t('selectSensor')}
      </h2>

      <LineChart
            width={370}
            height={240}
            data={last20Readings}  
            margin={{ top: 10, bottom: 37 ,right:0 , left:0} }
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" />
            <XAxis 
              dataKey="timestamp" 
              tick={{ fill: '#ffffff', fontSize: 8 }} 
              tickFormatter={(tick) => dayjs(tick).format('HH:mm')} 
              reversed={true}  
            />
            <YAxis 
              tick={{ fill: '#ffffff', fontSize: 8 }} 
              domain={[rangeMin, rangeMax]} 
            />
            <Tooltip
              formatter={(value) => value.toFixed(3)} 
              labelFormatter={(label) => dayjs(label).format('DD-MM-YYYY HH:mm:ss')}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke="#5D69F3"
              dot={false}
              strokeWidth={2}
            />
            <ReferenceLine y={thresholdMax} label={{ value: 'Threshold Max', position: 'top', fill: '#04D5C7' ,fontSize:10 }} stroke="#04D5C7" strokeDasharray="3 3" strokeWidth={2} />
            <ReferenceLine y={thresholdMin} label={{ value: 'Threshold Min', position: 'bottom', fill: '#04D5C7', fontSize:10 }} stroke="#04D5C7" strokeDasharray="3 3" strokeWidth={2} />
            <ReferenceLine y={rangeMin} stroke="#CE2D4F" strokeDasharray="3 3" strokeWidth={3}>
                <Label 
                  value={`Range Min: ${rangeMin}`} 
                  position="insideTopLeft" 
                  offset={10} 
                  fill="#CE2D4F" 
                  fontSize={10} 
                  dy={-18} 
                />
              </ReferenceLine>
              <ReferenceLine y={rangeMax} stroke="#CE2D4F" strokeDasharray="3 3" strokeWidth={3}>
                <Label 
                  value={`Range Min: ${rangeMax}`} 
                  position="insideTopLeft" 
                  offset={10} 
                  fill="#CE2D4F" 
                  fontSize={10} 
                  dy={-18} 
                />
              </ReferenceLine>
          </LineChart>

      </div>
    </div>
  );
};

export default StatBox10;