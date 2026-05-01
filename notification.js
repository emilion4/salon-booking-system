const nodemailer = require('nodemailer');

// Email configuration - update with your email settings
const transporter = nodemailer.createTransport({
    service: 'gmail', // or your email provider
    auth: {
        user: process.env.EMAIL_USER || 'your_email@gmail.com',
        pass: process.env.EMAIL_PASSWORD || 'your_app_password'
    }
});

// Send notification email
async function sendEmailNotification(to, subject, htmlContent) {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER || 'salon@example.com',
            to: to,
            subject: subject,
            html: htmlContent
        };

        const result = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', result.response);
        return true;
    } catch (error) {
        console.error('Email sending error:', error);
        return false;
    }
}

// Create notification content
function createBookingNotificationHTML(booking) {
    return `
        <h2>New Salon Booking Notification</h2>
        <p><strong>Booking ID:</strong> ${booking.id}</p>
        <p><strong>Customer Name:</strong> ${booking.customerName}</p>
        <p><strong>Email:</strong> ${booking.email}</p>
        <p><strong>Phone:</strong> ${booking.phone}</p>
        <p><strong>WhatsApp:</strong> ${booking.whatsapp}</p>
        <p><strong>Service:</strong> ${booking.service}</p>
        <p><strong>Date:</strong> ${booking.date}</p>
        <p><strong>Time:</strong> ${booking.time}</p>
        <p><strong>Location:</strong> ${booking.location}</p>
        <p><strong>Notes:</strong> ${booking.notes || 'None'}</p>
        <p><strong>Status:</strong> ${booking.status}</p>
        <p><strong>Created At:</strong> ${new Date(booking.createdAt).toLocaleString()}</p>
        <hr>
        <p><a href="http://localhost:3000/admin.html" style="background: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View in Admin Dashboard</a></p>
    `;
}

// Create status update notification
function createStatusUpdateHTML(booking, oldStatus, newStatus) {
    return `
        <h2>Booking Status Updated</h2>
        <p><strong>Booking ID:</strong> ${booking.id}</p>
        <p><strong>Customer:</strong> ${booking.customerName}</p>
        <p><strong>Service:</strong> ${booking.service}</p>
        <p><strong>Appointment:</strong> ${booking.date} at ${booking.time}</p>
        <p><strong>Previous Status:</strong> <span style="color: #ff9800;">${oldStatus}</span></p>
        <p><strong>New Status:</strong> <span style="color: #4caf50;">${newStatus}</span></p>
        <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
    `;
}

module.exports = {
    sendEmailNotification,
    createBookingNotificationHTML,
    createStatusUpdateHTML
};
