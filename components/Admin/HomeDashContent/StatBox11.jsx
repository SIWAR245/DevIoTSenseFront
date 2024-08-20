import React, { useState, useEffect } from 'react';
import {
  Tooltip, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer
} from 'recharts';
import { fetchSensorTypes } from '@app/utils/apis/sensorTypes';
import { fetchSensorsByDevice } from '@app/utils/apis/sensors';
import { useTranslation } from 'next-i18next';

const CustomPolarAngleAxisTick = ({ x, y, value }) => (
  <text x={x} y={y} fill="white" fontSize={10} textAnchor="middle" dy={5}>
    {value}
  </text>
);

const StatBox11 = ({ devices }) => {
  const { t } = useTranslation('dashboard');
  const [sensorTypeData, setSensorTypeData] = useState([]);

  useEffect(() => {
    const loadSensorData = async () => {
      try {
        // Log the received devices
        console.log('Received devices:', devices);

        if (devices.length === 0) {
          console.log('No devices found.');
          return;
        }

        const device = devices[0]; // Get the first device
        console.log('Selected device:', device);

        const sensors = device.sensors || []; // Extract sensors from the device
        console.log('Sensors:', sensors);

        const typeCounts = sensors.reduce((acc, sensor) => {
          if (sensor.ref) {
            acc[sensor.ref] = (acc[sensor.ref] || 0) + 1;
          }
          return acc;
        }, {});
        
        console.log('Sensor type counts:', typeCounts);

        const formattedData = Object.keys(typeCounts).map(type => ({
          type,
          count: typeCounts[type]
        }));

        console.log('Formatted data:', formattedData);

        setSensorTypeData(formattedData);
      } catch (error) {
        console.error('Error fetching sensor data:', error);
      }
    };

    loadSensorData();
  }, [devices]);

  return (
    <div className='StatBoxContainer5 rounded-lg shadow-md pl-4 pr-4'>
      <h3 className="text-white font-bold text-center text-lg pt-2">{t('Distribution')}</h3>
      <ResponsiveContainer width="100%" height={200}>
        <RadarChart data={sensorTypeData}>
          <PolarGrid />
          <PolarAngleAxis dataKey="type" tick={<CustomPolarAngleAxisTick />} />
          <PolarRadiusAxis />
          <Radar name="Sensors" dataKey="count" stroke="#04D5C7" fill="#5D69F3" fillOpacity={0.6} />
          <Tooltip />
          <Legend />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StatBox11;
