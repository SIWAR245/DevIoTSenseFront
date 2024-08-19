// Badge.js
import React from 'react';

const Badge = ({ count }) => {
    if (count <= 0) return null;

    return (
        <div className="badge">
            {count}
        </div>
    );
};

export default Badge;
