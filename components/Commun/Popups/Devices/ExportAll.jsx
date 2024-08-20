import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import pdfMake from 'pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { getDeviceById } from '@app/utils/apis/devices';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';

pdfMake.vfs = pdfFonts.pdfMake.vfs;

const ExportAll = ({ closePopup, sensors, deviceId }) => {
  const [sensorData, setSensorData] = useState([
    { 
      export: false, 
      startDate: '', 
      endDate: '', 
      frequency: '',
      customFrequency: '',
      format: 'csv',
      selectedSensors: []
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
    console.log(`Input Change - Index: ${index}, Name: ${name}, Value: ${value}, Checked: ${checked}`);
    setSensorData(prevState => {
      const updatedSensors = [...prevState];
      updatedSensors[index] = { ...updatedSensors[index], [name]: type === 'checkbox' ? checked : value };
      return updatedSensors;
    });
  };


 
  const extractSensorData = (sensorRef, startDate, endDate, frequency, customFrequency) => {
    console.log(`Extracting data for sensor ref: ${sensorRef}`);
    const start = startDate ? new Date(startDate).getTime() : null;
    const end = endDate ? new Date(endDate).getTime() : null;

    const extractedData = sensorTopics.flatMap(topic => {
      const { payload } = topic;
      const timestamp = new Date(payload.timestamp).getTime();

      // Filter by date range
      if ((start && timestamp < start) || (end && timestamp > end)) {
        return [];
      }

      const dataEntries = Object.entries(payload);
      for (const [key, value] of dataEntries) {
        if (key.replace(/\s+/g, '') === sensorRef.replace(/\s+/g, '')) {
          return {
            reference: sensorRef,
            timestamp: payload.timestamp,
            value: value
          };
        }
      }
      return [];
    });

    // Apply frequency filtering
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
      // Filter data based on the intervalMs
      return extractedData.filter((_, index) => index % Math.round(intervalMs / 60000) === 0);
    }

    console.log('Extracted Data:', extractedData);
    return extractedData;
  };

  const exportToCSV = (data) => {
    console.log('Exporting to CSV with data:', data);
    const csvRows = [
      ['Sensor Reference', 'Timestamp', 'Data Value']
    ];

    data.forEach(topic => {
      csvRows.push([
        topic.reference,
        formatTimestamp(topic.timestamp),
        topic.value
      ]);
    });

    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'export.csv');
    console.log('CSV export completed');
  };

  const exportToExcel = (data) => {
    console.log('Exporting to Excel with data:', data);
    const worksheet = XLSX.utils.json_to_sheet(data.map(topic => ({
      Reference: topic.reference,
      Timestamp: formatTimestamp(topic.timestamp),
      Value: topic.value
    })));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sensors');
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'binary' });
    const blob = new Blob([s2ab(wbout)], { type: 'application/octet-stream' });
    saveAs(blob, 'export.xlsx');
    console.log('Excel export completed');
  };

  const exportToPDF = (data) => {
    console.log('Exporting to PDF with data:', data);
    const docDefinition = {
      content: [
        { text: 'Sensors Data Export', style: 'header' },
        {
          table: {
            body: [
              ['Sensor Reference', 'Timestamp', 'Data Value'],
              ...data.map(topic => [
                topic.reference,
                formatTimestamp(topic.timestamp),
                topic.value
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
    console.log('PDF export completed');
  };

  const s2ab = (s) => {
    const buf = new ArrayBuffer(s.length);
    const view = new Uint8Array(buf);
    for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i) & 0xFF;
    return buf;
  };

  const handleExport = (sensor) => {
    console.log('Handling export for sensor:', sensor);

    // Extract data for each selected sensor within the specified date range and frequency
    const extractedData = sensor.selectedSensors.flatMap(sensorRef =>
        extractSensorData(sensorRef, sensor.startDate, sensor.endDate, sensor.frequency, sensor.customFrequency)
    );

    console.log('Extracted Data:', extractedData);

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
    console.log('Saving sensors:', sensorData);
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
            {sensor.export && (
              <div className="export-options">
                <label>
                  Start Date:
                  <div className="custom-date-input">
                    <input
                      type="date"
                      name="startDate"
                      value={sensor.startDate}
                      onChange={e => handleInputChange(index, e)}
                    />
                  </div>
                </label>
                <label>
                  End Date:
                  <div className="custom-date-input">
                    <input
                      type="date"
                      name="endDate"
                      value={sensor.endDate}
                      onChange={e => handleInputChange(index, e)}
                    />
                  </div>
                </label>
                <label>
                  Frequency:
                  <select
                    name="frequency"
                    value={sensor.frequency}
                    onChange={e => handleInputChange(index, e)}
                  >
                    <option value="">Select Frequency</option>
                    <option value="seconds">Every few seconds</option>
                    <option value="minutes">Every few minutes</option>
                    <option value="hours">Every few hours</option>
                    <option value="days">Every day</option>
                    <option value="custom">Custom Interval</option>
                  </select>
                </label>
                {sensor.frequency === 'custom' && (
                  <div className="custom-interval-container">
                    <label className="custom-interval-label">
                      Custom Interval (in minutes):
                    </label>
                    <input
                      type="number"
                      name="customFrequency"
                      className="custom-interval-input"
                      value={sensor.customFrequency || ''}
                      onChange={e => handleInputChange(index, e)}
                    />
                  </div>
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
                <button className="export-button" onClick={() => handleExport(sensor)}>Export</button>
              </div>
            )}
          </div>
        ))}
        <div className='center1'>
          <button className="add-button" onClick={handleSave}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default ExportAll;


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
      {sensor.export && (
        <div className="export-options">
          <label>
            Start Date:
            <div className="custom-date-input">
              <input
                type="date"
                name="startDate"
                value={sensor.startDate}
                onChange={e => handleInputChange(index, e)}
              />
            </div>
          </label>
          <label>
            End Date:
            <div className="custom-date-input">
              <input
                type="date"
                name="endDate"
                value={sensor.endDate}
                onChange={e => handleInputChange(index, e)}
              />
            </div>
          </label>
          <label>
            Frequency:
            <select
              name="frequency"
              value={sensor.frequency}
              onChange={e => handleInputChange(index, e)}
            >
              <option value="">Select Frequency</option>
              <option value="seconds">Every few seconds</option>
              <option value="minutes">Every few minutes</option>
              <option value="hours">Every few hours</option>
              <option value="days">Every day</option>
              <option value="custom">Custom Interval</option>
            </select>
          </label>
          {sensor.frequency === 'custom' && (
            <div className="custom-interval-container">
              <label className="custom-interval-label">
                Custom Interval (in minutes):
              </label>
              <input
                type="number"
                name="customFrequency"
                className="custom-interval-input"
                value={sensor.customFrequency || ''}
                onChange={e => handleInputChange(index, e)}
              />
            </div>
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
          <button className="export-button" onClick={() => handleExport(sensor)}>Export</button>
        </div>
      )}
    </div>
  ))}
  <div className='center1'>
    <button className="add-button" onClick={handleSave}>Close</button>
  </div>
</div>
</div>