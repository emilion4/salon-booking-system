# 🎉 Elite Salon Booking System

A complete salon booking website with admin dashboard, payment integration, and notification system.

## 📋 Features

✅ **Booking Page**
- Beautiful booking form with customer details
- Calendar integration for date selection
- Real-time time slot availability
- Photo upload for reference images
- Location selection with GPS
- WhatsApp integration

✅ **Admin Dashboard**
- View all bookings with filters
- Update booking status (Pending → Deposit Made → Appointment Made → Done)
- Real-time statistics and revenue tracking
- Notification system with activity log
- Data backup and export functionality
- Settings management

✅ **Payment Integration**
- M-Pesa payment processing via Intersend API
- WhatsApp payment confirmation

✅ **Notifications**
- Email notifications for new bookings
- Status change alerts
- Saved notifications locally on owner's computer
- Notification history and logs

✅ **Data Storage**
- All data saved to `C:\Users\Sir.Emilion\Desktop\emil\data\`
- JSON-based storage
- Automatic backup functionality
- Old data cleanup (30+ days)

## 📁 Project Structure

```
emil/
├── public/
│   ├── index.html           # Booking page
│   ├── admin.html           # Admin dashboard
│   ├── css/
│   │   ├── styles.css       # Booking page styles
│   │   └── admin.css        # Admin dashboard styles
│   └── js/
│       ├── app.js           # Booking page logic
│       └── admin.js         # Admin dashboard logic
├── data/
│   ├── bookings.json        # All bookings
│   ├── availability.json    # Working hours
│   └── notifications.json   # Notification history
├── uploads/                 # User uploaded photos
├── server.js                # Express server
├── notification.js          # Email notification handler
├── package.json             # Dependencies
├── .env                     # Configuration
└── README.md                # This file
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Step 1: Install Dependencies

```bash
cd C:\Users\Sir.Emilion\Desktop\emil
npm install
```

### Step 2: Configure Environment Variables

Edit `.env` file:
```env
PORT=3000
NODE_ENV=development

# Email Configuration (for notifications)
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password  # Gmail App Password
OWNER_EMAIL=owner@salon.com
ADMIN_EMAIL=admin@salon.com

# M-Pesa Configuration
INTERSEND_API_KEY=your_api_key
INTERSEND_API_URL=https://api.intersend.com/v1

# WhatsApp
WHATSAPP_NUMBER=254712345678
```

### Step 3: Start the Server

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

You should see:
```
🎉 Salon Booking Server is running on http://localhost:3000
📂 Project directory: C:\Users\Sir.Emilion\Desktop\emil
💾 Data stored in: C:\Users\Sir.Emilion\Desktop\emil\data
```

## 🌐 Access the Application

### Booking Page
Open browser and go to: **http://localhost:3000**

### Admin Dashboard
Go to: **http://localhost:3000/admin.html**

## 📱 Using the System

### For Customers (Booking Page)

1. **Fill in Personal Information**
   - Name, Email, Phone, WhatsApp number

2. **Select Service**
   - Choose from available services (Hairdressing, Facial, Massage, etc.)
   - Price is displayed automatically

3. **Choose Date & Time**
   - Calendar shows available dates
   - Time slots are auto-populated based on availability
   - Calendar preview shows booked dates in red

4. **Set Location**
   - Enter manually or use GPS to get current location

5. **Upload Photo (Optional)**
   - Drag and drop or click to upload reference photo

6. **Confirm Booking**
   - Review booking summary
   - Pay via M-Pesa or proceed without payment

### For Owner/Admin (Admin Dashboard)

#### Dashboard Tab
- View statistics: Pending, Deposit Made, Appointments, Completed
- See total revenue and number of bookings
- View 5 most recent bookings

#### Bookings Tab
- View all bookings with full details
- **Filter by status** or **search by name/email**
- Click "Update Status" to change appointment status
- Statuses:
  - **Pending** - New booking received
  - **Deposit Made** - Customer has made payment
  - **Appointment Made** - Appointment confirmed
  - **Done** - Service completed

#### Notifications Tab
- View all activity logs
- Track status changes
- See new booking alerts

#### Settings Tab
- Configure owner and admin email addresses
- Enable/disable email notifications
- Set business hours (JSON format)
- Backup all data
- Clear old data (30+ days)

## 💳 M-Pesa Payment Setup

### Using Intersend API:
1. Sign up at [Intersend](https://intersend.com)
2. Get your API key
3. Add to `.env` file:
   ```
   INTERSEND_API_KEY=your_key
   INTERSEND_API_URL=https://api.intersend.com/v1
   ```

### Payment Flow:
1. Customer enters amount and phone number
2. M-Pesa prompt sent to their phone
3. Customer enters M-Pesa PIN
4. Payment confirmed automatically

## 📧 Email Notifications

### Setup Gmail:
1. Enable 2-Step Verification in Google Account
2. Generate App Password
3. Add to `.env`:
   ```
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASSWORD=your_app_password
   ```

### Setup Other Email Providers:
Edit `notification.js` and modify the `transporter` configuration.

## 📊 Data Storage

All data is automatically saved to JSON files in `C:\Users\Sir.Emilion\Desktop\emil\data\`

### Files:
- **bookings.json** - All customer bookings
- **availability.json** - Business hours/availability
- **notifications.json** - Notification history

### Backup:
- Use "Export Data" button to download all bookings as JSON
- Use "Backup Data" in Settings to create local backup

### Data Format:

**Booking Object:**
```json
{
  "id": "1234567890",
  "customerName": "John Doe",
  "email": "john@example.com",
  "phone": "0712345678",
  "whatsapp": "0712345678",
  "service": "Hairdressing",
  "date": "2026-05-15",
  "time": "10:30",
  "location": "123 Main St",
  "notes": "Short hair",
  "photo": "/uploads/photo.jpg",
  "status": "pending",
  "statusHistory": [],
  "paymentStatus": "unpaid",
  "createdAt": "2026-05-01T10:00:00.000Z"
}
```

## 🔧 Customization

### Change Available Services

Edit the `/api/services` route in `server.js`:

```javascript
app.get('/api/services', (req, res) => {
  const services = [
    { id: 1, name: 'Your Service', price: 500 },
    // Add more services
  ];
  res.json(services);
});
```

### Change Business Hours

Edit `data/availability.json`:

```json
{
  "monday": { "start": "09:00", "end": "18:00", "slots": 30 },
  "tuesday": { "start": "09:00", "end": "18:00", "slots": 30 },
  "sunday": { "closed": true }
}
```

### Modify Styling

- Customer site: Edit `public/css/styles.css`
- Admin site: Edit `public/css/admin.css`

## 📞 Support

### Common Issues

**Port 3000 already in use:**
```bash
npm start -- --port 3001
```

**Module not found errors:**
```bash
npm install
```

**Email not sending:**
- Check `.env` email configuration
- Verify Gmail App Password
- Enable "Less secure app access" if using Gmail

**M-Pesa payment not working:**
- Verify Intersend API key
- Check phone number format (should start with 254 for Kenya)

## 🎯 Next Steps

1. ✅ Start the server: `npm start`
2. ✅ Access booking page: http://localhost:3000
3. ✅ Access admin dashboard: http://localhost:3000/admin.html
4. ✅ Configure email notifications in Settings
5. ✅ Test a booking
6. ✅ Update booking status in admin panel

## 📄 License

This project is for salon management use only.

---

**Last Updated:** May 1, 2026
**Version:** 1.0.0
