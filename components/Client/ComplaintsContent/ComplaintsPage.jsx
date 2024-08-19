import React from 'react';
import ComplaintForm from './Complaints'; // Adjust path as needed

const ComplaintPage = ({ devices }) => {
    return (
        <div>
            <ComplaintForm devices={devices} />
        </div>
    );
};


export default ComplaintPage;
