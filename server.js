const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bodyParser = require('body-parser');
const axios = require('axios');
require('dotenv').config();

const { sendEmailNotification, createBookingNotificationHTML, createStatusUpdateHTML } = require('./notification');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Data file paths
const bookingsFile = path.join(__dirname, 'data', 'bookings.json');
const availabilityFile = path.join(__dirname, 'data', 'availability.json');

// Initialize data files
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
}

if (!fs.existsSync(bookingsFile)) {
  fs.writeFileSync(bookingsFile, JSON.stringify([], null, 2));
}

if (!fs.existsSync(availabilityFile)) {
  const defaultAvailability = {
    monday: { start: '09:00', end: '18:00', slots: 30 },
    tuesday: { start: '09:00', end: '18:00', slots: 30 },
    wednesday: { start: '09:00', end: '18:00', slots: 30 },
    thursday: { start: '09:00', end: '18:00', slots: 30 },
    friday: { start: '09:00', end: '18:00', slots: 30 },
    saturday: { start: '09:00', end: '17:00', slots: 20 },
    sunday: { closed: true }
  };
  fs.writeFileSync(availabilityFile, JSON.stringify(defaultAvailability, null, 2));
}

// Routes

// Get all bookings
app.get('/api/bookings', (req, res) => {
  try {
    const bookings = JSON.parse(fs.readFileSync(bookingsFile, 'utf-8'));
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Get availability
app.get('/api/availability', (req, res) => {
  try {
    const availability = JSON.parse(fs.readFileSync(availabilityFile, 'utf-8'));
    res.json(availability);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

// Create new booking
app.post('/api/bookings', upload.single('photo'), (req, res) => {
  try {
    const bookings = JSON.parse(fs.readFileSync(bookingsFile, 'utf-8'));
    
    const newBooking = {
      id: Date.now().toString(),
      customerName: req.body.customerName,
      email: req.body.email,
      phone: req.body.phone,
      whatsapp: req.body.whatsapp,
      service: req.body.service,
      date: req.body.date,
      time: req.body.time,
      location: req.body.location,
      notes: req.body.notes,
      photo: req.file ? `/uploads/${req.file.filename}` : null,
      status: 'pending',
      paymentStatus: 'unpaid',
      createdAt: new Date().toISOString()
    };

    bookings.push(newBooking);
    fs.writeFileSync(bookingsFile, JSON.stringify(bookings, null, 2));

    res.json({
      success: true,
      booking: newBooking,
      message: 'Booking created successfully'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create booking', details: error.message });
  }
});

// Process M-Pesa payment
app.post('/api/payment/mpesa', async (req, res) => {
  try {
    const { bookingId, amount, phone } = req.body;

    // Initialize M-Pesa/Intersend payment
    const paymentPayload = {
      amount: amount,
      phone_number: phone,
      reference: bookingId,
      description: `Salon Booking Payment - ${bookingId}`
    };

    // Call Intersend API
    // Note: Replace with actual Intersend API integration
    const response = await initiateIntersendPayment(paymentPayload);

    if (response.success) {
      // Update booking payment status
      const bookings = JSON.parse(fs.readFileSync(bookingsFile, 'utf-8'));
      const booking = bookings.find(b => b.id === bookingId);
      if (booking) {
        booking.paymentStatus = 'processing';
        fs.writeFileSync(bookingsFile, JSON.stringify(bookings, null, 2));
      }

      res.json({
        success: true,
        message: 'Payment initiated',
        transactionId: response.transactionId
      });
    } else {
      res.status(400).json({ error: 'Payment initiation failed' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Payment processing error', details: error.message });
  }
});

// Intersend Payment Integration
async function initiateIntersendPayment(payload) {
  try {
    // This is a placeholder - integrate with actual Intersend API
    // Example: https://docs.intersend.com/
    
    const response = await axios.post(
      `${process.env.INTERSEND_API_URL}/charge/mpesa`,
      payload,
      {
        headers: {
          'Authorization': `Bearer ${process.env.INTERSEND_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      success: true,
      transactionId: response.data.transactionId || response.data.id
    };
  } catch (error) {
    console.error('Intersend API Error:', error.message);
    return { success: false, error: error.message };
  }
}

// Get services list
app.get('/api/services', (req, res) => {
  const services = [
    { id: 1, name: 'Hairdressing', price: 500 },
    { id: 2, name: 'Blowdrying', price: 300 },
    { id: 3, name: 'Facial', price: 800 },
    { id: 4, name: 'Massage', price: 1000 },
    { id: 5, name: 'Hair Retouching', price: 600 },
    { id: 6, name: 'Hair Cleaning', price: 400 },
    { id: 7, name: 'Hair Dyeing', price: 1200 },
    { id: 8, name: 'Nail', price: 350 }
  ];
  res.json(services);
});

// Upload image endpoint
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  res.json({
    success: true,
    filename: req.file.filename,
    path: `/uploads/${req.file.filename}`
  });
});

// Get available time slots for a date
app.get('/api/time-slots/:date', (req, res) => {
  try {
    const date = new Date(req.params.date);
    const dayName = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
    
    const availability = JSON.parse(fs.readFileSync(availabilityFile, 'utf-8'));
    const dayAvailability = availability[dayName];

    if (dayAvailability.closed) {
      return res.json({ slots: [] });
    }

    const bookings = JSON.parse(fs.readFileSync(bookingsFile, 'utf-8'));
    const dayBookings = bookings.filter(b => b.date === req.params.date);

    // Generate time slots (30-minute intervals)
    const slots = [];
    const [startHour, startMin] = dayAvailability.start.split(':').map(Number);
    const [endHour, endMin] = dayAvailability.end.split(':').map(Number);

    let currentHour = startHour;
    let currentMin = startMin;

    while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
      const timeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
      
      // Check if slot is already booked
      const isBooked = dayBookings.some(b => b.time === timeStr);
      
      if (!isBooked) {
        slots.push(timeStr);
      }

      currentMin += 30;
      if (currentMin >= 60) {
        currentMin = 0;
        currentHour += 1;
      }
    }

    res.json({ slots: slots });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch time slots' });
  }
});

// Update booking status
app.put('/api/bookings/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, updatedBy, updatedAt } = req.body;

    const bookings = JSON.parse(fs.readFileSync(bookingsFile, 'utf-8'));
    const booking = bookings.find(b => b.id === id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const oldStatus = booking.status;
    booking.status = status;
    booking.statusHistory = booking.statusHistory || [];
    booking.statusHistory.push({
      oldStatus: oldStatus,
      newStatus: status,
      notes: notes,
      updatedBy: updatedBy,
      updatedAt: updatedAt
    });

    fs.writeFileSync(bookingsFile, JSON.stringify(bookings, null, 2));

    // Save notification to file
    saveNotificationToFile({
      type: 'status-change',
      booking: booking,
      oldStatus: oldStatus,
      newStatus: status,
      notes: notes,
      timestamp: updatedAt
    });

    // Send email notifications (optional - requires email setup)
    // await sendStatusChangeNotifications(booking, oldStatus, status, notes);

    res.json({
      success: true,
      booking: booking,
      message: 'Status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status', details: error.message });
  }
});

// Get notifications
app.get('/api/notifications', (req, res) => {
  try {
    const notificationsPath = path.join(__dirname, 'data', 'notifications.json');
    if (fs.existsSync(notificationsPath)) {
      const notifications = JSON.parse(fs.readFileSync(notificationsPath, 'utf-8'));
      res.json(notifications);
    } else {
      res.json([]);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Clean up old bookings
app.delete('/api/bookings/cleanup', (req, res) => {
  try {
    const { beforeDate } = req.body;
    const cutoffDate = new Date(beforeDate);

    const bookings = JSON.parse(fs.readFileSync(bookingsFile, 'utf-8'));
    const originalCount = bookings.length;

    const filteredBookings = bookings.filter(b => {
      const bookingDate = new Date(b.createdAt);
      return bookingDate > cutoffDate;
    });

    fs.writeFileSync(bookingsFile, JSON.stringify(filteredBookings, null, 2));

    res.json({
      success: true,
      deleted: originalCount - filteredBookings.length,
      remaining: filteredBookings.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Cleanup failed', details: error.message });
  }
});

// Helper function to save notifications to file
function saveNotificationToFile(notification) {
  try {
    const notificationsPath = path.join(__dirname, 'data', 'notifications.json');
    let notifications = [];

    if (fs.existsSync(notificationsPath)) {
      notifications = JSON.parse(fs.readFileSync(notificationsPath, 'utf-8'));
    }

    notifications.unshift({
      id: Date.now(),
      ...notification
    });

    // Keep last 100 notifications
    if (notifications.length > 100) {
      notifications = notifications.slice(0, 100);
    }

    fs.writeFileSync(notificationsPath, JSON.stringify(notifications, null, 2));
  } catch (error) {
    console.error('Error saving notification:', error);
  }
}

// Helper function to send email notifications
async function sendStatusChangeNotifications(booking, oldStatus, newStatus, notes) {
  try {
    const ownerEmail = process.env.OWNER_EMAIL || 'owner@salon.com';
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@salon.com';

    const subject = `Booking Status Updated - ${booking.customerName}`;
    const htmlContent = createStatusUpdateHTML(booking, oldStatus, newStatus);

    // Send to owner
    await sendEmailNotification(ownerEmail, subject, htmlContent);

    // Send to admin if different
    if (adminEmail !== ownerEmail) {
      await sendEmailNotification(adminEmail, subject, htmlContent);
    }
  } catch (error) {
    console.error('Error sending status change notifications:', error);
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`🎉 Salon Booking Server is running on http://localhost:${PORT}`);
  console.log(`📂 Project directory: ${__dirname}`);
  console.log(`💾 Data stored in: ${path.join(__dirname, 'data')}`);
});
