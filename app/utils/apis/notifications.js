const API_BASE_URL = 'http://162.19.25.155:3010/api';

export const sendNotification = async (role, userId, message, type, timestamp, title, read) => {
  const endpoint = `${API_BASE_URL}/notify`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ role, userIds: [userId], message, type, timestamp, title, read }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send notification: ${response.statusText}. Response: ${errorText}`);
  }

  const responseBody = await response.json();
  return responseBody;
};

export const notifySuperadmins = async (message, type, timestamp, title, read) => {
  const endpoint = `${API_BASE_URL}/notify/superadmins`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message, type, timestamp, title, read }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send notification to superadmins: ${response.statusText}. Response: ${errorText}`);
  }

  const responseBody = await response.json();
  return responseBody;
};

export const sendActionableNotification = async (role, userIds, message, type, timestamp, title, actionDetails) => {
  const endpoint = `${API_BASE_URL}/notify/action`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      role,
      userIds,
      message,
      type,
      timestamp,
      title,
      read: false,
      actionRequired: true,
      actionDetails,
      actionStatus: 'pending',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send actionable notification: ${response.statusText}. Response: ${errorText}`);
  }

  const responseBody = await response.json();
  return responseBody;
};

export const notifySuperadminsWithAction = async (message, type, timestamp, title, actionDetails) => {
  const endpoint = `${API_BASE_URL}/notify/action/superadmins`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      type,
      timestamp,
      title,
      read: false,
      actionRequired: true,
      actionDetails,
      actionStatus: 'pending',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send actionable notification to superadmins: ${response.statusText}. Response: ${errorText}`);
  }

  const responseBody = await response.json();
  return responseBody;
};
