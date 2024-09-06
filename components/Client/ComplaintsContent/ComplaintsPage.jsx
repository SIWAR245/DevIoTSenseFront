import React from 'react';
import ComplaintForm from './Complaints'; 

const ComplaintPage = ({ devices }) => {
    return (
        <div>
            <ComplaintForm devices={devices} />
        </div>
    );
};


export default ComplaintPage;
