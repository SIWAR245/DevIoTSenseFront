import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Brush,
  Label,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import advancedFormat from 'dayjs/plugin/advancedFormat';
import io from 'socket.io-client';
import 'react-datepicker/dist/react-datepicker.css'; 
import { fetchDevices } from '../../../app/utils/apis/devices';
import { fetchSensorsByDevice } from '../../../app/utils/apis/sensors';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';
import returnIcon from '/public/assets/return.svg';
import deviceG from '@public/assets/Sidebar/device-g.svg';
import sensorG from '@public/assets/Sidebar/sensor-g.svg';
import { useTranslation } from 'next-i18next';

dayjs.extend(utc);
dayjs.extend(advancedFormat);

const roundValues = (data, precision) => {
  return data.map(item => {
    const roundedItem = { ...item };
    Object.keys(roundedItem).forEach(key => {
      if (typeof roundedItem[key] === 'number') {
        roundedItem[key] = parseFloat(roundedItem[key].toFixed(precision));
      }
    });
    return roundedItem;
  });
};

const formatYAxisTick = (tick) => {
  return tick.toFixed(2);
};

const Sensor = () => {
  const router = useRouter();
  const [selectedDevice, setSelectedDevice] = useState('');
  const [selectedSensor, setSelectedSensor] = useState('');
  const [devices, setDevices] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [rangeMin, setRangeMin] = useState(0);
  const [rangeMax, setRangeMax] = useState(0);
  const [sensorTopic, setSensorTopic] = useState(null);
  const [readings, setReadings] = useState([]);
  const [dataKey, setDataKey] = useState('');
  const [startDate, setStartDate] = useState(null); 
  const [endDate, setEndDate] = useState(null); 
  const [thresholdMin, setThresholdMin] = useState(0);
  const [thresholdMax, setThresholdMax] = useState(0); 
  const [filter, setFilter] = useState('Journalier'); 
  const { t } = useTranslation('dashboard');   
  const [socket, setSocket] = useState(null);
  const [loading, setLoading] = useState(true); // Added state for loading


  const filterOptions = {
    'Journalier': t('Journalier'),
    'Hebdomadaire': t('Hebdomadaire'),
    'Mensuelle': t('Mensuelle'),
    'Annuelle': t('Annuelle'),
  };

  useEffect(() => {
    const getDevices = async () => {
      try {
        console.log('Fetching devices...');
        const devicesData = await fetchDevices();
        console.log('Devices fetched:', devicesData);
        setDevices(devicesData);
        setLoading(false); // Set loading to false after fetching devices
      } catch (error) {
        console.error('Error fetching devices:', error);
        setLoading(false); // Ensure loading is stopped even if there's an error
      }
    };
    getDevices();
  }, []);

  useEffect(() => {
    const getSensors = async () => {
      if (selectedDevice) {
        try {
          console.log('Fetching sensors for device:', selectedDevice);
          const sensorsData = await fetchSensorsByDevice(selectedDevice);
          console.log('Sensors fetched:', sensorsData);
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
    const fetchData = async () => {
      if (selectedSensor) {
        const sensor = sensors.find(sensor => sensor._id === selectedSensor);
        if (sensor) {
          console.log('Selected sensor:', sensor);
          setRangeMin(sensor.rangeMin);
          setRangeMax(sensor.rangeMax);
          setThresholdMin(sensor.thresholdMin || 0); 
          setThresholdMax(sensor.thresholdMax || 50); 
          setDataKey(sensor.type);

          if (sensor.macAddress) {
            try {
              console.log('Fetching topic data for MAC address:', sensor.macAddress);
              const topicData = await getSensorTopicsByMacAddress(sensor.macAddress);
              console.log('Fetched topic data:', topicData);

              if (topicData && Array.isArray(topicData)) {
                let allReadings = topicData.map(data => data.payload);
                console.log('All Readings:', allReadings);

                if (startDate && endDate) {
                  allReadings = allReadings.filter(reading => {
                    const readingDate = dayjs(reading.timestamp).local();
                    return readingDate.isAfter(startDate) && readingDate.isBefore(endDate);
                  });
                }

                switch (filter) {
                  case 'Journalier':
                    allReadings = allReadings.filter(reading => dayjs(reading.timestamp).isSame(dayjs(), 'day'));
                    break;
                  case 'Hebdomadaire':
                    allReadings = allReadings.filter(reading => dayjs(reading.timestamp).isSame(dayjs(), 'week'));
                    break;
                  case 'Mensuelle':
                    allReadings = allReadings.filter(reading => dayjs(reading.timestamp).isSame(dayjs(), 'month'));
                    break;
                  case 'Annuelle':
                    allReadings = allReadings.filter(reading => dayjs(reading.timestamp).isSame(dayjs(), 'year'));
                    break;
                  default:
                    break;
                }

                const roundedReadings = roundValues(allReadings, 2);
                setSensorTopic(topicData);
                setReadings(roundedReadings);
              } else {
                console.error('Invalid topic data:', topicData);
              }
            } catch (error) {
              console.error('Error fetching sensor topic:', error);
            }
          }
        }
      }
    };

    fetchData();
  }, [selectedSensor, sensors, startDate, endDate, filter]);

  useEffect(() => {
    // Initialize socket connection when the component mounts
    const socketInstance = io('http://162.19.25.155:3001');
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance.id);
    });

    socketInstance.on('sensorData', (newReading) => {
      console.log('Received new sensor data:', newReading);
      setReadings((prevReadings) => {
        const updatedReadings = [...prevReadings, newReading];
        const roundedReadings = roundValues(updatedReadings, 2);
        return roundedReadings;
      });
    });

    socketInstance.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    // Clean up the socket connection when the component unmounts
    return () => {
      if (socketInstance) {
        console.log('Disconnecting socket...');
        socketInstance.disconnect();
      }
    };
  }, []); // Empty dependency array ensures this effect runs only once

  const handleReturnClick = () => {
    router.push('/SuperAdmin/Home/home');
  };

  const formatXAxisTick = (timestamp) => {
    return dayjs(timestamp).local().format('h:mm a '); 
  };

  const handleFilterChange = (filterType) => {
    setFilter(filterType);
  };

  if (loading) {
    return <div className="loading-message">Loading data, please wait...</div>;
  }


  return (
    <>
      <button className="pt-5" onClick={handleReturnClick} style={{ cursor: 'pointer' }}>
        <Image src={returnIcon} alt="return" width={30} height={30} />
      </button>
     <h2 className="text-white font-bold text-center pb-5 f25">{t('Sensor Data')}</h2>

      <div className="flex justify-between items-start">
        <div className="flex space-x-4 items-center">
          <div className="relative">
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>{t('selectDevice')}</option>
              {devices.map((device) => (
                <option key={device._id} value={device._id}>
                  {device.deviceName}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={deviceG} width={20} height={20} alt="device" />
            </div>
          </div>
          <div className="relative">
            <select
              value={selectedSensor}
              onChange={(e) => setSelectedSensor(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>{t('selectSensor')}</option>
              {sensors.map((sensor) => (
                <option key={sensor._id} value={sensor._id}>
                  {sensor.type}:({sensor.state})
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={sensorG} width={20} height={20} alt={t('sensor')} />
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end ml-4">
        <div className="notification-filters">
          {Object.keys(filterOptions).map(type => (
            <button
              key={type}
              onClick={() => handleFilterChange(type)}
              className={`filter-button ${filter === type ? 'active' : ''}`}
            >
              {filterOptions[type]}
            </button>
          ))}
        </div>
        </div>
      </div>
      <div className="SensorReadingsContainer relative">
        <div style={{ textAlign: 'center' }}>
          <ResponsiveContainer width="100%" height={500}>
            <LineChart data={readings} margin={{ top: 50, right: 20, bottom: 20, left: 50 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" />
              <XAxis
                dataKey="timestamp"
                tickFormatter={formatXAxisTick} 
                tick={{ fill: '#ffffff' }}
              >
                <Label value="Time" offset={0} position="insideBottom" fill="#ffffff" />
              </XAxis>
              <YAxis
                tickFormatter={formatYAxisTick} 
                tick={{ fill: '#ffffff' }}
                domain={[rangeMin, rangeMax]}
              >
              </YAxis>
              <Tooltip 
                formatter={(value, name) => [value, name]} 
                labelFormatter={(label) => dayjs(label).local().format('MMM D, YYYY h:mm A')} 
              />
              <Legend />
              {dataKey && (
                <Line
                  type="monotone"
                  dataKey={dataKey}
                  stroke="#5D69F3"
                  strokeWidth={2}
                  activeDot={{ r: 8 }}
                />
              )}
              <Brush dataKey="timestamp" height={30} stroke="#5D69F3" />
              <ReferenceLine y={rangeMin} stroke="#CE2D4F" strokeDasharray="3 3" strokeWidth={3}>
                <Label 
                  value={`Range Min: ${rangeMin}`} 
                  position="insideTopLeft" 
                  offset={10} 
                  fill="#CE2D4F" 
                  fontSize={14} 
                  dy={-24} 
                />
              </ReferenceLine>
              <ReferenceLine y={rangeMax} stroke="#CE2D4F" strokeDasharray="3 3" strokeWidth={3}>
                <Label 
                  value={`Range Max: ${rangeMax}`} 
                  position="insideBottomLeft" 
                  offset={10} 
                  fill="#CE2D4F" 
                  fontSize={14} 
                  dy={3} 
                />
              </ReferenceLine>
              <ReferenceLine y={thresholdMin} stroke="#04D5C7" strokeDasharray="3 3" strokeWidth={3}>
                <Label 
                  value={`Threshold Min: ${thresholdMin}`} 
                  position="insideTopLeft" 
                  offset={10} 
                  fill="#04D5C7" 
                  fontSize={14} 
                  dy={-25} 
                />
              </ReferenceLine>
              <ReferenceLine y={thresholdMax} stroke="#04D5C7" strokeDasharray="3 3" strokeWidth={3}>
                <Label 
                  value={`Threshold Max: ${thresholdMax}`} 
                  position="insideBottomLeft" 
                  offset={10} 
                  fill="#04D5C7" 
                  fontSize={14} 
                  dy={4} 
                />
              </ReferenceLine>

            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
};

export default Sensor;
