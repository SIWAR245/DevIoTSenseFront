import React, { useState, useEffect, useRef } from 'react';
import TabC from './TabC';
import { useTranslation } from 'next-i18next';
import { getAllComplaints } from '@app/utils/apis/complaints';
import { getDeviceById } from '@app/utils/apis/devices';

const ComplaintPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [counts, setCounts] = useState({
    Total: 0,
    Resolved: 0,
    'Un-Resolved': 0,
    Serious: 0,
    Frivolous: 0,
  });
  const { t } = useTranslation('ComplaintsFilter');
  const [filter, setFilter] = useState('Total');
  const [lineStyle, setLineStyle] = useState({});
  const filterRef = useRef(null);
  const wsRef = useRef(null);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const data = await getAllComplaints();
        const deviceIds = [...new Set(data.map(c => c.deviceId))];
        
        const userID = localStorage.getItem('userId');
        if (!userID) {
          console.error('No userID found in local storage');
          return;
        }

        const validDeviceIds = [];
        for (const deviceId of deviceIds) {
          try {
            const device = await getDeviceById(deviceId);
            if (device.adminID === userID) {
              validDeviceIds.push(deviceId);
            }
          } catch (error) {
            console.error(`Error fetching device ${deviceId}:`, error);
          }
        }

        const filteredComplaints = data.filter(complaint => validDeviceIds.includes(complaint.deviceId));
        
        setComplaints(filteredComplaints);
        updateCounts(filteredComplaints);
        setFilteredComplaints(filteredComplaints);
      } catch (error) {
        console.error('Error fetching complaints:', error);
      }
    };

    fetchComplaints();

    wsRef.current = new WebSocket('ws://162.19.25.155:3004');

    wsRef.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.type === 'newComplaint') {
          setComplaints(prevComplaints => [message.data, ...prevComplaints]);
          updateCounts([message.data, ...complaints]);
        } else if (message.type === 'updateComplaint') {
          setComplaints(prevComplaints => 
            prevComplaints.map(complaint => 
              complaint._id === message.data._id ? message.data : complaint
            )
          );
          updateCounts(complaints.map(complaint => 
            complaint._id === message.data._id ? message.data : complaint
          ));
        }
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
        console.log('Received WebSocket message that is not valid JSON:', event.data);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current.onclose = () => {
      console.log('WebSocket connection closed');
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const applyFilter = (complaints, filter) => {
    let newFilteredComplaints = [...complaints];

    switch (filter) {
      case 'Resolved':
        newFilteredComplaints = complaints.filter(c => c.complaintStatus === 'Resolved');
        break;
      case 'Un-Resolved':
        newFilteredComplaints = complaints.filter(c => c.complaintStatus === 'Open');
        break;
      case 'Serious':
        newFilteredComplaints = complaints.filter(c => c.urgency === 'High');
        break;
      case 'Frivolous':
        newFilteredComplaints = complaints.filter(c => c.urgency === 'Low');
        break;
      default:
        newFilteredComplaints = complaints;
    }

    setFilteredComplaints(newFilteredComplaints);
  };

  const updateCounts = (data) => {
    const total = data.length;
    const resolved = data.filter(c => c.complaintStatus === 'Resolved').length;
    const unresolved = data.filter(c => c.complaintStatus === 'Open').length;
    const serious = data.filter(c => c.urgency === 'High').length;
    const frivolous = data.filter(c => c.urgency === 'Low').length;

    setCounts({
      Total: total,
      Resolved: resolved,
      'Un-Resolved': unresolved,
      Serious: serious,
      Frivolous: frivolous,
    });
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    applyFilter(complaints, newFilter);
  };

  const handleDataRefresh = async () => {
    try {
      const data = await getAllComplaints();
      setComplaints(data);
      updateCounts(data);
      applyFilter(data, filter);
    } catch (error) {
      console.error('Error refreshing complaints:', error);
    }
  };

  useEffect(() => {
    if (filterRef.current) {
      const activeButton = filterRef.current.querySelector('.active-filter');
      if (activeButton) {
        const { offsetLeft, offsetWidth } = activeButton;
        setLineStyle({
          left: offsetLeft,
          width: offsetWidth,
        });
      }
    }
  }, [filter]);

  return (
    <>
      <h1 className="nunito fw600 mt50 pl-4 mb-2 sidebargrey f20 title">{t('complaints')}</h1>
      <div className="nunito filter-section" ref={filterRef}>
        <button
          className={filter === 'Total' ? 'active-filter' : 'filter'}
          onClick={() => handleFilterChange('Total')}
        >
          <span className='f14'>{t('totalComplaints')}</span> <span className='f12'>({counts.Total})</span>
        </button>
        <button
          className={filter === 'Resolved' ? 'active-filter' : 'filter'}
          onClick={() => handleFilterChange('Resolved')}
        >
          <span className='f14'>{t('resolved')}</span> <span className='f12'>({counts.Resolved})</span>
        </button>
        <button
          className={filter === 'Un-Resolved' ? 'active-filter' : 'filter'}
          onClick={() => handleFilterChange('Un-Resolved')}
        >
          <span className='f14'>{t('unresolved')}</span> <span className='f12'>({counts['Un-Resolved']})</span>
        </button>
        <button
          className={filter === 'Serious' ? 'active-filter' : 'filter'}
          onClick={() => handleFilterChange('Serious')}
        >
          <span className='f14'>{t('serious')}</span> <span className='f12'>({counts.Serious})</span>
        </button>
        <button
          className={filter === 'Frivolous' ? 'active-filter' : 'filter'}
          onClick={() => handleFilterChange('Frivolous')}
        >
          <span className='f14'>{t('frivolous')}</span> <span className='f12'>({counts.Frivolous})</span>
        </button>
        <div className="line" style={lineStyle}></div>
      </div>

      <div className="nunito">
        <TabC 
          tableData={filteredComplaints} 
          onRefresh={handleDataRefresh} 
        />
      </div>
    </>
  );
};

export default ComplaintPage;
