const nodemailer = require('nodemailer');



const requiredEnv = [
  'EMAIL_HOST',
  'EMAIL_PORT',
  'EMAIL_USER',
  'EMAIL_PASS',
  'EMAIL_FROM'
];

requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
});


// Create transporter with dynamic secure option
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  secure: Number(process.env.EMAIL_PORT) === 465, // auto detect
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false 
  }
});


//  Optional: verify transporter in development
if (process.env.NODE_ENV === 'development') {
  transporter.verify()
    .then(() => console.log(' Email server ready'))
    .catch(err => console.error(' Email config error:', err.message));
}


// Escape HTML (basic protection)
const escapeHTML = (str = '') =>
  str.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));


// Send Email Function
const sendVerificationEmail = async (to, verificationLink, requestDetails = {}) => {
  try {
    if (!to || !verificationLink) {
      throw new Error('Email or verification link missing');
    }

    const {
      organisationName = 'N/A',
      verifierName = 'N/A',
      verifierEmail = 'N/A',
      purpose = 'N/A'
    } = requestDetails;

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to,
      subject: 'Employee Verification Request',

      html: `
        <h2>Employee Verification Request</h2>

        <p><strong>Organisation:</strong> ${escapeHTML(organisationName)}</p>
        <p><strong>Verifier:</strong> ${escapeHTML(verifierName)}</p>
        <p><strong>Email:</strong> ${escapeHTML(verifierEmail)}</p>
        <p><strong>Purpose:</strong> ${escapeHTML(purpose)}</p>

        <p>Please click one of the links below:</p>

        <p>
          <a href="${verificationLink}/approve"
             style="background:#4CAF50;color:white;padding:10px 20px;border-radius:5px;text-decoration:none;">
             Approve
          </a>

          <a href="${verificationLink}/reject"
             style="background:#f44336;color:white;padding:10px 20px;border-radius:5px;text-decoration:none;margin-left:10px;">
             Reject
          </a>
        </p>

        <p><small>This link will expire in 7 days.</small></p>
      `
    };

    const info = await transporter.sendMail(mailOptions);

    //  Log success (optional)
    if (process.env.NODE_ENV === 'development') {
      console.log('📧 Email sent:', info.messageId);
    }

    return info;

  } catch (error) {
    console.error('❌ Email send failed:', error.message);


    return null;
  }
};


module.exports = { sendVerificationEmail };