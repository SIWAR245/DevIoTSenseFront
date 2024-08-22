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
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css'; 
import { fetchDevices } from '../../../app/utils/apis/devices';
import { fetchSensorsByDevice } from '../../../app/utils/apis/sensors';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';
import returnIcon from '/public/assets/return.svg';
import deviceG from '@public/assets/Sidebar/device-g.svg';
import sensorG from '@public/assets/Sidebar/sensor-g.svg';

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
  const [rangeMax, setRangeMax] = useState(14);
  const [sensorTopic, setSensorTopic] = useState(null);
  const [readings, setReadings] = useState([]);
  const [dataKey, setDataKey] = useState('');
  const [socket, setSocket] = useState(null);
  const [startDate, setStartDate] = useState(null); 
  const [endDate, setEndDate] = useState(null); 
  const [thresholdMin, setThresholdMin] = useState(0);
  const [thresholdMax, setThresholdMax] = useState(50); 
  const [filter, setFilter] = useState('Journalier'); 

  useEffect(() => {
    const getDevices = async () => {
      try {
        const devicesData = await fetchDevices();
        setDevices(devicesData);
      } catch (error) {
        console.error('Error fetching devices:', error);
      }
    };
    getDevices();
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
        setThresholdMin(sensor.thresholdMin || 0); 
        setThresholdMax(sensor.thresholdMax || 50); 
        setDataKey(sensor.type);
  
        if (sensor.macAddress) {
          const fetchData = async () => {
            try {
              const topicData = await getSensorTopicsByMacAddress(sensor.macAddress);
              console.log('Fetched topic data:', topicData);
  
              if (topicData && Array.isArray(topicData)) {
                let allReadings = topicData.map(data => data.payload);
  
                console.log('All Readings:', allReadings);
  
                // Filter by date range if startDate and endDate are provided
                if (startDate && endDate) {
                  allReadings = allReadings.filter(reading => {
                    const readingDate = dayjs(reading.timestamp).local();
                    return readingDate.isAfter(dayjs(startDate).startOf('day')) && readingDate.isBefore(dayjs(endDate).endOf('day'));
                  });
                }
  
                // Apply the filter based on the selected filter type
                if (filter === 'Journalier') {
                  allReadings = allReadings.filter(reading => {
                    const readingDate = dayjs(reading.timestamp).local();
                    return readingDate.isBetween(dayjs().startOf('day'), dayjs().endOf('day'), null, '[]');
                  });
                } else if (filter === 'Hebdomadaire') {
                  allReadings = allReadings.filter(reading => {
                    const readingDate = dayjs(reading.timestamp).local();
                    return readingDate.isSame(dayjs(), 'week');
                  });
                } else if (filter === 'Mensuelle') {
                  allReadings = allReadings.filter(reading => {
                    const readingDate = dayjs(reading.timestamp).local();
                    return readingDate.isSame(dayjs(), 'month');
                  });
                } else if (filter === 'Annuelle') {
                  allReadings = allReadings.filter(reading => {
                    const readingDate = dayjs(reading.timestamp).local();
                    return readingDate.isSame(dayjs(), 'year');
                  });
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
          };
  
          fetchData();
  
          // Setup socket.io connection
          const socketInstance = io('http://localhost:3001');
          setSocket(socketInstance);
  
          socketInstance.on('sensorData', (newReading) => {
            setReadings(prevReadings => {
              const updatedReadings = [...prevReadings, newReading];
              const roundedReadings = roundValues(updatedReadings, 2);
              return roundedReadings;
            });
          });
  
          // Clean up socket connection on unmount or dependency change
          return () => {
            if (socketInstance) socketInstance.disconnect();
          };
        }
      }
    }
  }, [selectedSensor, sensors, startDate, endDate, filter]);
  

  const handleReturnClick = () => {
    router.push('/Client/Home/home');
  };

  const formatXAxisTick = (timestamp) => {
    return dayjs(timestamp).local().format('h:mm '); 
  };

  const handleFilterChange = (filterType) => {
    setFilter(filterType);
  };

  return (
    <>
      <button className="pt-5" onClick={handleReturnClick} style={{ cursor: 'pointer' }}>
        <Image src={returnIcon} alt="return" width={30} height={30} />
      </button>
      <h2 className="text-white font-bold text-center pb-5 f25">Sensor Data</h2>
      <div className="flex justify-between items-start">
        <div className="flex space-x-4 items-center">
          <div className="relative">
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              className="inputSensorReadings pl-8"
            >
              <option value="" disabled hidden>Select a Device</option>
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
              <option value="" disabled hidden>Select a Sensor</option>
              {sensors.map((sensor) => (
                <option key={sensor._id} value={sensor._id}>
                  {sensor.type}:({sensor.state})
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <Image src={sensorG} width={20} height={20} alt="sensor" />
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end ml-4">
          <div className="notification-filters">
            {['Journalier', 'Hebdomadaire', 'Mensuelle', 'Annuelle'].map(type => (
              <button
                key={type}
                onClick={() => handleFilterChange(type)}
                className={`filter-button ${filter === type ? 'active' : ''}`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
        {/* <div className="flex space-x-4 items-center">
          <DatePicker
            selected={startDate}
            onChange={(date) => setStartDate(date)}
            selectsStart
            startDate={startDate}
            endDate={endDate}
            placeholderText="Select Start Date"
            className="inputSensorReadings"
            style={{ zIndex: 1000 }}
          />
          <DatePicker
            selected={endDate}
            onChange={(date) => setEndDate(date)}
            selectsEnd
            startDate={startDate}
            endDate={endDate}
            minDate={startDate}
            placeholderText="Select End Date"
            className="inputSensorReadings"
            style={{ zIndex: 1000 }} 
          />
        </div> */}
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
                <Label value="Value" angle={-90} position="insideLeft" fill="#ffffff" />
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
              <ReferenceLine y={rangeMin} stroke="#CE2D4F" strokeDasharray="3 3" strokeWidth={2}>
                <Label 
                  value="Range Min" 
                  position="left" 
                  offset={19} 
                  fill="#ffffff" 
                  fontSize={10} 
                />
              </ReferenceLine>
              <ReferenceLine y={rangeMax} stroke="#CE2D4F" strokeDasharray="3 3" strokeWidth={2}>
                <Label 
                  value="Range Max" 
                  className='pt-5'
                  position="left" 
                  offset={22} 
                  fill="#ffffff" 
                  fontSize={10} 
                />
              </ReferenceLine>
              <ReferenceLine y={thresholdMin} stroke="#04D5C7" strokeDasharray="3 3" strokeWidth={2}>
                <Label 
                  className='pt-2'
                  value="Threshold Min" 
                  position="left" 
                  offset={22} 
                  fill="#ffffff" 
                  fontSize={10} 
                />
              </ReferenceLine>
              <ReferenceLine y={thresholdMax} stroke="#04D5C7" strokeDasharray="3 3" strokeWidth={2}>
                <Label 
                  value="Threshold Max" 
                  position="left" 
                  offset={22} 
                  fill="#ffffff" 
                  fontSize={10} 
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
