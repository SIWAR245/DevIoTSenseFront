import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import chevronOR from '@public/assets/Table/chevronO.svg';
import chevronBL from '@public/assets/Table/chevronV.svg';
import chevronLILAS from '@public/assets/Table/chevronL.svg';
import { getDeviceById } from '@app/utils/apis/devices';
import { fetchSensorBySensorID } from '@app/utils/apis/sensors';
import EditComplaint from './editComplaint';

const TableBodyC = ({ tableData, selectedRows, handleCheckboxChange, onDataUpdate }) => {
    const [deviceDetails, setDeviceDetails] = useState({});
    const [sensorDetails, setSensorDetails] = useState({});
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [selectedComplaint, setSelectedComplaint] = useState(null);

    useEffect(() => {
        const fetchDeviceAndSensorDetails = async () => {
            const deviceDetailsMap = {};
            const sensorDetailsMap = {};

            for (const row of tableData) {
                try {
                    const deviceData = await getDeviceById(row.deviceId);
                    deviceDetailsMap[row.deviceId] = deviceData || {};  // Set to empty object if undefined
                } catch (error) {
                    console.error(`Failed to fetch device details for ID: ${row.deviceId}`, error);
                    deviceDetailsMap[row.deviceId] = {};  // Set to empty object on error
                }

                try {
                    const sensorData = await fetchSensorBySensorID(row.sensorId);
                    sensorDetailsMap[row.sensorId] = sensorData || {};  // Set to empty object if undefined
                } catch (error) {
                    console.error(`Failed to fetch sensor details for ID: ${row.sensorId}`, error);
                    sensorDetailsMap[row.sensorId] = {};  // Set to empty object on error
                }
            }

            setDeviceDetails(deviceDetailsMap);
            setSensorDetails(sensorDetailsMap);
        };

        fetchDeviceAndSensorDetails();
    }, [tableData]);

    const handleEditClick = (complaint) => {
        setSelectedComplaint(complaint);
        setIsPopupVisible(true);
    };

    const closePopup = () => {
        setIsPopupVisible(false);
        setSelectedComplaint(null);
    };

    const handleEditSuccess = () => {
        onDataUpdate();
        closePopup();
    };

    return (
        <>
            <tbody>
                {tableData.map((row) => {
                    const device = deviceDetails[row.deviceId] || {};
                    const sensor = sensorDetails[row.sensorId] || {};

                    return (
                        <tr key={row._id} className="table-row-box">
                            <td>
                                <input
                                    type="checkbox"
                                    className="custom-checkbox"
                                    checked={selectedRows.includes(row._id)}
                                    onChange={() => handleCheckboxChange(row._id)}
                                />
                            </td>
                            <td className="f10 nunito center centered-cell">{row.userName || ''}</td>
                            <td className="f10 nunito center">{row.subject || ''}</td>
                            <td className="f10 nunito center">{row.details || ''}</td>
                            <td className="f10 nunito center"><div className='box-cell'>{row.category || ''}</div></td>
                            <td className="f11 nunito centered-cell center">
                                <div className={`box-cell f12 ${row.urgency === 'Low' ? 'box-cellE' : row.urgency === 'Medium' ? 'box-cellD' : 'box-cellH'}`}>
                                    {row.urgency || ''}
                                </div>
                            </td>
                            <td className="f10 nunito center">{device.deviceName || ''}</td>
                            <td className="f10 nunito center">{device.macAddress || ''}</td>
                            <td className="f10 nunito center">
                                <div className={`box-cell f12 ${device.status === 'In use' ? 'box-cellE' : 'box-cellH'}`}>
                                    {device.status || ''}
                                </div>
                            </td>
                            <td className="f10 nunito center">{sensor.type || ''}</td>
                            <td className="f10 nunito center">
                                <div className={`box-cell f12 ${device.status === 'Enabled' ? 'box-cellE' : 'box-cellD'}`}>
                                    {sensor.state || ''}
                                </div>
                            </td>
                            <td className="f10 nunito center">
                                <div className='box-cell'>{row.actionDue ? new Date(row.actionDue).toLocaleDateString() : ''}</div>
                            </td>
                            <td className="f10 nunito center"><div className='box-cell'>{row.latestRecordedData || ''}</div></td>
                            <td className="f10 nunito center ">
                                <div className='box-cell'>
                                    {row.lastCommunication ? new Date(row.lastCommunication).toLocaleDateString() : ''}
                                </div>
                            </td>
                            <td className="f11 nunito center centered-cell">
                                <div className={`box-cell f10 ${row.complaintStatus === 'Resolved' ? 'box-cellE' : row.complaintStatus === 'In Progress' ? 'box-cellD' : 'box-cellH'}`}>
                                    <div className='flex' onClick={() => handleEditClick(row)}>
                                        {row.complaintStatus || ''}
                                        {row.complaintStatus === 'Open' && <span className='pl-1'><Image src={chevronLILAS} alt="chevron" width={15} height={15} /></span>}
                                        {row.complaintStatus === 'Resolved' && <span className='pl-1'><Image src={chevronBL} alt="chevron" width={15} height={15} /></span>}
                                        {row.complaintStatus === 'In Progress' && <span className='pl-1'><Image src={chevronOR} alt="chevron" width={15} height={15} /></span>}
                                    </div>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
            {isPopupVisible && selectedComplaint && (
                <>
                    <EditComplaint
                        isOpen={isPopupVisible}
                        onClose={closePopup}
                        initialComplaintData={selectedComplaint}
                        onEditSuccess={handleEditSuccess}
                    />
                    <div className="table-overlay"></div>
                </>
            )}
        </>
    );
};

export default TableBodyC;
