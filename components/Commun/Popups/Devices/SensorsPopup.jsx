import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import removeIcon from '/public/assets/Table/delete.svg';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import pdfMake from 'pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { getDeviceById } from '@app/utils/apis/devices';
import { getSensorTopicsByMacAddress } from '@app/utils/apis/sensorTopic';

pdfMake.vfs = pdfFonts.pdfMake.vfs;

const SensorsPopup = ({ closePopup, sensors, deviceId }) => {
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
          console.log("Device data fetched:", device);
          setDeviceData(device);
          
          const macAddress = device.macAddress;
          if (macAddress) {
            const topics = await getSensorTopicsByMacAddress(macAddress);
            console.log("Sensor topics fetched:", topics);
            setSensorTopics(topics);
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
    console.log(`Handling input change for sensor ${index}:`, { name, value, type, checked });
    
    setSensorData(prevState => {
      const updatedSensors = [...prevState];
      updatedSensors[index] = { ...updatedSensors[index], [name]: type === 'checkbox' ? checked : value };
      console.log("Updated sensorData:", updatedSensors);
      return updatedSensors;
    });
  };

  const handleSensorChange = (index, event) => {
    const { value } = event.target;
    console.log(`Handling sensor change for sensor ${index}:`, value);
  
    setSensorData(prevState => {
      const updatedSensors = [...prevState];
      const sensor = updatedSensors[index];
      
      // Ensure no duplicate sensors are added
      if (!sensor.selectedSensors.includes(value)) {
        updatedSensors[index] = {
          ...sensor,
          selectedSensors: [...sensor.selectedSensors, value]
        };
      }
  
      console.log("Selected sensors updated:", updatedSensors[index].selectedSensors);
      return updatedSensors;
    });
  };
  
  const handleRemoveSensor = (index, sensorToRemove) => {
    console.log(`Removing sensor ${sensorToRemove} from sensor ${index}`);

    setSensorData(prevState => {
      const updatedSensors = [...prevState];
      updatedSensors[index] = {
        ...updatedSensors[index],
        selectedSensors: updatedSensors[index].selectedSensors.filter(sensor => sensor !== sensorToRemove)
      };
      console.log("Updated selected sensors after removal:", updatedSensors[index].selectedSensors);
      return updatedSensors;
    });
  };

  const extractSensorData = (sensorRefs, startDate, endDate, frequency, customFrequency) => {
    console.log("Extracting sensor data with params:", { sensorRefs, startDate, endDate, frequency, customFrequency });
  
    const start = startDate ? new Date(startDate).getTime() : null;
    const end = endDate ? new Date(endDate).getTime() : null;
  
    // Filter and format sensorTopics based on selected sensors and date range
    const filteredData = sensorTopics.flatMap(topic => {
      const { payload } = topic;
      const timestamp = new Date(payload.timestamp).getTime();
  
      // Filter by date range
      if ((start && timestamp < start) || (end && timestamp > end)) {
        return [];
      }
  
      // Extract data for all selected sensors
      return sensorRefs.flatMap(sensorRef => {
        if (payload.hasOwnProperty(sensorRef)) {
          return [{
            reference: sensorRef,
            timestamp: payload.timestamp,
            value: payload[sensorRef]
          }];
        }
        return [];
      });
    });
  
    // Apply frequency filtering if needed
    const intervalMs = (() => {
      if (frequency === 'custom') {
        return customFrequency ? customFrequency * 60000 : null;
      }
      switch (frequency) {
        case 'seconds': return 1000;
        case 'minutes': return 60000;
        case 'hours': return 3600000;
        case 'days': return 86400000;
        default: return null;
      }
    })();
  
    if (intervalMs) {
      let lastIncludedTimestamp = null;
      return filteredData.filter(dataPoint => {
        const currentTimestamp = new Date(dataPoint.timestamp).getTime();
        if (!lastIncludedTimestamp) {
          lastIncludedTimestamp = currentTimestamp;
          return true;
        }
        if (currentTimestamp - lastIncludedTimestamp >= intervalMs) {
          lastIncludedTimestamp = currentTimestamp;
          return true;
        }
        return false;
      });
    }
  
    console.log("Extracted sensor data:", filteredData);
    return filteredData;
  };
  
  
  const exportToCSV = (data) => {
    console.log("Exporting data to CSV:", data);
  
    const csvRows = [
      ['Sensor Reference', 'Timestamp', 'Data Value'],
      ...data.map(item => [
        item.reference,
        formatTimestamp(item.timestamp),
        item.value
      ]),
    ];
  
    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'sensor_data.csv');
  };
  
  const exportToExcel = (data) => {
    console.log("Exporting data to Excel:", data);

    const worksheet = XLSX.utils.json_to_sheet(data.map(item => ({
      Reference: item.reference,
      Timestamp: formatTimestamp(item.timestamp),
      Value: item.value
    })));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sensors');
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'binary' });
    const blob = new Blob([s2ab(wbout)], { type: 'application/octet-stream' });
    saveAs(blob, 'export.xlsx');
  };

  const exportToPDF = (data) => {
    console.log("Exporting data to PDF:", data);

    const docDefinition = {
      content: [
        { text: 'Sensors Data Export', style: 'header' },
        {
          table: {
            body: [
              ['Sensor Reference', 'Timestamp', 'Data Value'],
              ...data.map(item => [
                item.reference,
                formatTimestamp(item.timestamp),
                item.value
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

  const handleExport = () => {
    console.log("Handling export for sensor data:", sensorData);
  
    const allExtractedData = sensorData.flatMap(sensor => {
      if (sensor.export) {
        // Extract data for each selected sensor
        const extractedData = sensor.selectedSensors.flatMap(selectedSensorId => {
          return extractSensorData(
            [selectedSensorId], // Use the selected sensor ID here
            sensor.startDate,
            sensor.endDate,
            sensor.frequency,
            sensor.customFrequency
          );
        });
  
        return extractedData;
      }
      return [];
    });
  
    // Ensure that export is done for the selected format
    if (allExtractedData.length > 0) {
      switch (sensorData[0].format) { // Assume the format is the same for all sensors
        case 'csv':
          exportToCSV(allExtractedData);
          break;
        case 'excel':
          exportToExcel(allExtractedData);
          break;
        case 'pdf':
          exportToPDF(allExtractedData);
          break;
        default:
          console.error('Unknown export format:', sensorData[0].format);
      }
    }
  
    closePopup(); 
  };
  
  const handleSave = () => {
    console.log("Saving sensor data and closing popup");
    closePopup(); 
  };

  return (
    <div className="sensors-popup-overlay">
      <div className="sensors-popup">
        {sensorData.map((sensor, index) => (
          <div key={index} className="sensors-popup-input-container">
            <select
              className="input-field custom-select"
              name="selectedSensors"
              value=""
              onChange={e => handleSensorChange(index, e)}
            >
              <option value="" disabled>Select Sensor</option>
              {sensors
                .filter(sensorItem => !sensorData[index].selectedSensors.includes(sensorItem.id))
                .map((sensorItem, sensorIndex) => (
                  <option key={sensorIndex} value={sensorItem.ref}>{sensorItem.ref}</option>
                ))}
            </select>
            <div className="selected-sensors-pop">
              {sensor.selectedSensors.map((selectedSensor, sensorIndex) => (
                <div key={sensorIndex} className="selected-sensor d-inline-block">
                  {sensors.find(sensorItem => sensorItem.id === selectedSensor)?.ref || selectedSensor}
                  <button type="button" className="remove-button" onClick={() => handleRemoveSensor(index, selectedSensor)}>
                    <Image src={removeIcon} alt="Remove" height={10} width={12} className="pic" />
                  </button>
                </div>
              ))}
            </div>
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
                <button className="export-button" onClick={handleExport}>Export</button>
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

export default SensorsPopup;
