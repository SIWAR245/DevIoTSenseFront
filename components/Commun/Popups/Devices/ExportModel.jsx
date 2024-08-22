import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import export1 from '@public/assets/popupDeleteModal/exportTeal.svg'; 
import { getDeviceById } from '@app/utils/apis/devices';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';

pdfMake.vfs = pdfFonts.pdfMake.vfs;

const ExportConfirmation = ({ deviceId, item, onClose }) => {
  const [exportFormat, setExportFormat] = useState('csv');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [frequency, setFrequency] = useState('minutes');
  const [customFrequency, setCustomFrequency] = useState('');
  const [sensorTopics, setSensorTopics] = useState([]);

  useEffect(() => {
    const fetchDeviceData = async () => {
      if (deviceId) {
        try {
          const device = await getDeviceById(deviceId);
          if (device) {
            const topics = await getSensorTopicsByMacAddress(device.macAddress);
            console.log('Fetched Sensor Topics:', topics); // Log to verify
            setSensorTopics(topics);
          }
        } catch (error) {
          console.error('Failed to fetch sensor topics:', error);
        }
      }
    };
  
    fetchDeviceData();
  }, [deviceId]);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
  };

  const extractSensorData = (startDate, endDate, frequency, customFrequency) => {
    console.log('Extracting data with params:', { startDate, endDate, frequency, customFrequency });

    const start = startDate ? new Date(startDate).getTime() : -Infinity;
    const end = endDate ? new Date(endDate).getTime() : Infinity;

    // Extract and filter data based on timestamp range
    const extractedData = sensorTopics.flatMap(topic => {
      const { payload } = topic;
      if (!payload || !payload.timestamp) return [];

      const timestamp = new Date(payload.timestamp).getTime();
      if (timestamp < start || timestamp > end) return [];

      return Object.entries(payload)
        .filter(([key]) => key !== 'timestamp' && key !== 'macAddress')
        .map(([key, value]) => ({
          reference: key,
          timestamp: payload.timestamp,
          value,
        }));
    });

    // Determine the interval for frequency filtering
    let intervalMs;
    switch (frequency) {
      case 'seconds':
        intervalMs = 1000;
        break;
      case 'minutes':
        intervalMs = 60000;
        break;
      case 'hours':
        intervalMs = 3600000;
        break;
      case 'days':
        intervalMs = 86400000;
        break;
      case 'custom':
        intervalMs = customFrequency ? parseInt(customFrequency, 10) * 60000 : null;
        break;
      default:
        intervalMs = null;
    }

    if (intervalMs) {
      // Filter data based on intervalMs
      return extractedData.filter((_, index) => index % Math.round(intervalMs / 60000) === 0);
    }

    console.log('Extracted Data:', extractedData);
    return extractedData;
  };

  const exportToCSV = (data) => {
    console.log('Exporting to CSV with data:', data);
    const csvRows = [
      ['Sensor Reference', 'Timestamp', 'Data Value'],
      ...data.map(item => [
        item.reference,
        formatTimestamp(item.timestamp),
        item.value,
      ]),
    ];
  
    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'sensor_data.csv');
    console.log('CSV export completed');
  };

  const exportToExcel = (data) => {
    console.log('Exporting to Excel with data:', data);
    const worksheet = XLSX.utils.json_to_sheet(data.map(item => ({
      Reference: item.reference,
      Timestamp: formatTimestamp(item.timestamp),
      Value: item.value,
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'SensorData');
    XLSX.writeFile(workbook, 'sensor_data.xlsx');
    console.log('Excel export completed');
  };

  const exportToPDF = (data) => {
    console.log('Exporting to PDF with data:', data);
    const docDefinition = {
      content: [
        { text: 'Sensor Data', style: 'header' },
        {
          table: {
            body: [
              ['Sensor Reference', 'Timestamp', 'Data Value'],
              ...data.map(item => [
                item.reference,
                formatTimestamp(item.timestamp),
                item.value,
              ]),
            ],
          },
        },
      ],
      styles: {
        header: {
          fontSize: 18,
          bold: true,
        },
      },
    };
    pdfMake.createPdf(docDefinition).download('sensor_data.pdf');
    console.log('PDF export completed');
  };

  const handleCancel = () => {
    if (onClose) {
      onClose();
    }
  };

  const handleExport = () => {
    const extractedData = extractSensorData(startDate, endDate, frequency, customFrequency);
    console.log('Extracted Data for Export:', extractedData);

    switch (exportFormat) {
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
        console.error('Unknown export format:', exportFormat);
    }

    handleCancel(); // Close the popup after export
  };

  return (
    <div className="sensors-popup-overlay">
      <div className="sensors-popup">
        <div className="confirmation-message center mb-5">
          <div className="mb-2 center1">
            <Image src={export1} alt="export" width={50} height={50} />
          </div>
          <p>
            <span className="fw600 f20 center">Are you sure?</span><br />
            <span className="f14">You want to export all the data of the selected device?</span>
            <span className="fw600 f12"> {item.deviceName}</span>
          </p>
        </div>
        <div className="sensors-popup-input-container">
          <label>
            Format:
            <select value={exportFormat} onChange={(e) => setExportFormat(e.target.value)}>
              <option value="csv">CSV</option>
              <option value="excel">Excel</option>
              <option value="pdf">PDF</option>
            </select>
          </label>
          <div className='flex'>
            <label>
              Start Date:
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label>
              End Date:
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
            <label>
              Frequency:
              <select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                <option value="seconds">Every Few Seconds</option>
                <option value="minutes">Every Few Minutes</option>
                <option value="hours">Every Few Hours</option>
                <option value="days">Every Few Days</option>
                <option value="custom">Custom</option>
              </select>
            </label>
          </div>
          {frequency === 'custom' && (
            <label>
              Custom Frequency (minutes):
              <input
                type="number"
                value={customFrequency}
                onChange={(e) => setCustomFrequency(e.target.value)}
              />
            </label>
          )}
        </div>

        <div className="button-container">
          <button className="export-button" onClick={handleExport}>Yes, Export All</button>
          <button className="export-button" onClick={handleCancel}>No, Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default ExportConfirmation;
