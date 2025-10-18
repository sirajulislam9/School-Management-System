const twilio = require('twilio');

// Initialize Twilio client
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Send single SMS
const sendSMS = async (to, message) => {
  try {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      console.warn('Twilio credentials not configured, SMS not sent');
      return { success: false, error: 'Twilio not configured' };
    }

    const result = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to
    });

    console.log('SMS sent:', result.sid);
    return { success: true, messageId: result.sid };
  } catch (error) {
    console.error('SMS send error:', error);
    return { success: false, error: error.message };
  }
};

// Send bulk SMS
const sendBulkSMS = async (messages) => {
  try {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      console.warn('Twilio credentials not configured, bulk SMS not sent');
      return messages.map(msg => ({ to: msg.to, success: false, error: 'Twilio not configured' }));
    }

    const results = [];

    for (const msg of messages) {
      try {
        const result = await client.messages.create({
          body: msg.message,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: msg.to
        });

        results.push({
          to: msg.to,
          success: true,
          messageId: result.sid
        });
      } catch (error) {
        results.push({
          to: msg.to,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  } catch (error) {
    console.error('Bulk SMS send error:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendSMS,
  sendBulkSMS
};