import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import pdfMake from 'pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { getDeviceById } from '@app/utils/apis/devices';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';

pdfMake.vfs = pdfFonts.pdfMake.vfs;

const ExportAll = ({ closePopup, deviceId }) => {
  const [sensorData, setSensorData] = useState([
    { 
      export: false, 
      startDate: '', 
      endDate: '', 
      frequency: '',
      customFrequency: '',
      format: 'csv',
    },
  ]);

  const [deviceData, setDeviceData] = useState(null);
  const [sensorTopics, setSensorTopics] = useState([]);

  useEffect(() => {
    const fetchDeviceData = async () => {
      try {
        if (deviceId) {
          const device = await getDeviceById(deviceId);
          setDeviceData(device);
          
          const macAddress = device.macAddress;
          console.log('MAC Address:', macAddress);

          if (macAddress) {
            const topics = await getSensorTopicsByMacAddress(macAddress);
            setSensorTopics(topics);
            console.log('Sensor Topics:', topics);
          }
        }
      } catch (error) {
        console.error('Failed to fetch device data or sensor topics:', error);
      }
    };

    fetchDeviceData();
  }, [deviceId]);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  const handleInputChange = (index, event) => {
    const { name, value, type, checked } = event.target;
    setSensorData(prevState => {
      const updatedSensors = [...prevState];
      updatedSensors[index] = { ...updatedSensors[index], [name]: type === 'checkbox' ? checked : value };
      return updatedSensors;
    });
  };

  const extractSensorData = (sensorRef, startDate, endDate, frequency, customFrequency) => {
    const start = startDate ? new Date(startDate).getTime() : null;
    const end = endDate ? new Date(endDate).getTime() : null;

    const extractedData = sensorTopics.flatMap(topic => {
      const { payload } = topic;
      const timestamp = new Date(payload.timestamp).getTime();

      if ((start && timestamp < start) || (end && timestamp > end)) {
        return [];
      }

      const dataEntries = Object.entries(payload);
      for (const [key, value] of dataEntries) {
        if (key.replace(/\s+/g, '') === sensorRef.replace(/\s+/g, '')) {
          return {
            macAddress: topic.macAddress,
            timestamp: payload.timestamp,
            reference: sensorRef,
            value: value
          };
        }
      }
      return [];
    });

    let intervalMs;
    switch (frequency) {
      case 'seconds':
        intervalMs = 1000; // 1 second
        break;
      case 'minutes':
        intervalMs = 60000; // 1 minute
        break;
      case 'hours':
        intervalMs = 3600000; // 1 hour
        break;
      case 'days':
        intervalMs = 86400000; // 1 day
        break;
      case 'custom':
        intervalMs = customFrequency ? customFrequency * 60000 : null; // Custom interval in milliseconds
        break;
      default:
        intervalMs = null; // No interval if frequency is not matched
    }

    if (intervalMs) {
      return extractedData.filter((_, index) => index % Math.round(intervalMs / 60000) === 0);
    }

    return extractedData;
  };

  const exportToCSV = (data) => {
    const csvRows = [
      ['Sensor Reference', 'Timestamp', 'Data Value']
    ];

    const groupedData = data.reduce((acc, item) => {
      if (!acc[item.macAddress]) {
        acc[item.macAddress] = { timestamp: formatTimestamp(item.timestamp), sensors: [] };
      }
      acc[item.macAddress].sensors.push([item.reference, item.value]);
      return acc;
    }, {});

    Object.entries(groupedData).forEach(([macAddress, { timestamp, sensors }]) => {
      csvRows.push([macAddress, timestamp, '']);
      sensors.forEach(([reference, value]) => {
        csvRows.push(['', reference, value]);
      });
    });

    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'export.csv');
  };

  const exportToExcel = (data) => {
    const groupedData = data.reduce((acc, item) => {
      if (!acc[item.macAddress]) {
        acc[item.macAddress] = { timestamp: formatTimestamp(item.timestamp), sensors: [] };
      }
      acc[item.macAddress].sensors.push({ Reference: item.reference, Value: item.value });
      return acc;
    }, {});

    const excelData = [];
    Object.entries(groupedData).forEach(([macAddress, { timestamp, sensors }]) => {
      excelData.push({ Reference: macAddress, Timestamp: timestamp, Value: '' });
      sensors.forEach(sensor => {
        excelData.push({ Reference: '', Timestamp: '', ...sensor });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sensors');
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'binary' });
    const blob = new Blob([s2ab(wbout)], { type: 'application/octet-stream' });
    saveAs(blob, 'export.xlsx');
  };

  const exportToPDF = (data) => {
    const groupedData = data.reduce((acc, item) => {
      if (!acc[item.macAddress]) {
        acc[item.macAddress] = { timestamp: formatTimestamp(item.timestamp), sensors: [] };
      }
      acc[item.macAddress].sensors.push([item.reference, item.value]);
      return acc;
    }, {});

    const docDefinition = {
      content: [
        { text: 'Sensors Data Export', style: 'header' },
        {
          table: {
            body: [
              ['Sensor Reference', 'Timestamp', 'Data Value'],
              ...Object.entries(groupedData).flatMap(([macAddress, { timestamp, sensors }]) => [
                [macAddress, timestamp, ''],
                ...sensors.map(([reference, value]) => ['', '', value])
              ])
            ]
          }
        }
      ],
      styles: {
        header: {
          fontSize: 18,
          bold: true
        }
      }
    };
    pdfMake.createPdf(docDefinition).download('export.pdf');
  };

  const s2ab = (s) => {
    const buf = new ArrayBuffer(s.length);
    const view = new Uint8Array(buf);
    for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i) & 0xFF;
    return buf;
  };

  const handleExport = (sensor) => {
    const extractedData = sensor.selectedSensors.flatMap(sensorRef =>
        extractSensorData(sensorRef, sensor.startDate, sensor.endDate, sensor.frequency, sensor.customFrequency)
    );

    switch (sensor.format) {
      case 'csv':
        exportToCSV(extractedData);
        break;
      case 'excel':
        exportToExcel(extractedData);
        break;
      case 'pdf':
        exportToPDF(extractedData);
        break;
      default:
        console.error('Unsupported format');
    }
  };

  const handleSave = () => {
    closePopup(); 
  };

  return (
    <div className="sensors-popup-overlay">
      <div className="sensors-popup">
        {sensorData.map((sensor, index) => (
          <div key={index} className="sensors-popup-input-container">
            <label>
              Export:
              <input
                type="checkbox"
                name="export"
                checked={sensor.export}
                onChange={e => handleInputChange(index, e)}
              />
            </label>
            <label>
              Start Date:
              <input
                type="date"
                name="startDate"
                value={sensor.startDate}
                onChange={e => handleInputChange(index, e)}
              />
            </label>
            <label>
              End Date:
              <input
                type="date"
                name="endDate"
                value={sensor.endDate}
                onChange={e => handleInputChange(index, e)}
              />
            </label>
            <label>
              Frequency:
              <select
                name="frequency"
                value={sensor.frequency}
                onChange={e => handleInputChange(index, e)}
              >
                <option value="seconds">Seconds</option>
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="custom">Custom</option>
              </select>
            </label>
            {sensor.frequency === 'custom' && (
              <label>
                Custom Frequency (minutes):
                <input
                  type="number"
                  name="customFrequency"
                  value={sensor.customFrequency}
                  onChange={e => handleInputChange(index, e)}
                />
              </label>
            )}
            <label>
              Format:
              <select
                name="format"
                value={sensor.format}
                onChange={e => handleInputChange(index, e)}
              >
                <option value="csv">CSV</option>
                <option value="excel">Excel</option>
                <option value="pdf">PDF</option>
              </select>
            </label>
            {sensor.export && (
              <button onClick={() => handleExport(sensor)}>Export</button>
            )}
          </div>
        ))}
        <button onClick={handleSave}>Save</button>
      </div>
    </div>
  );
};

export default ExportAll;
