// ===== Admin Dashboard State =====
let allBookings = [];
let adminSettings = {
    ownerEmail: 'owner@salon.com',
    adminEmail: 'admin@salon.com',
    emailOnBooking: true,
    emailOnStatusChange: true,
    businessHours: {}
};

let notifications = [];
let selectedBookingForStatus = null;
let selectedStatus = null;

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    loadBookings();
    loadNotifications();
    loadSettings();
    setupEventListeners();
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);
    setInterval(autoRefresh, 30000); // Auto-refresh every 30 seconds
});

// ===== Load Bookings =====
async function loadBookings() {
    try {
        showLoadingSpinner(true);
        const response = await fetch('/api/bookings');
        allBookings = await response.json();
        updateDashboard();
        displayBookings(allBookings);
        addNotification('Bookings loaded', 'info');
    } catch (error) {
        console.error('Error loading bookings:', error);
        showNotification('Error loading bookings', 'error');
    } finally {
        showLoadingSpinner(false);
    }
}

// ===== Load Settings =====
function loadSettings() {
    const saved = localStorage.getItem('adminSettings');
    if (saved) {
        adminSettings = JSON.parse(saved);
        document.getElementById('ownerEmail').value = adminSettings.ownerEmail;
        document.getElementById('adminEmail').value = adminSettings.adminEmail;
        document.getElementById('emailOnBooking').checked = adminSettings.emailOnBooking;
        document.getElementById('emailOnStatusChange').checked = adminSettings.emailOnStatusChange;
        document.getElementById('businessHours').value = JSON.stringify(adminSettings.businessHours, null, 2);
    }
}

// ===== Load Notifications =====
async function loadNotifications() {
    try {
        const response = await fetch('/api/notifications');
        const serverNotifications = await response.json();
        
        // Merge with local notifications
        const localNotifications = JSON.parse(localStorage.getItem('notifications') || '[]');
        notifications = [...serverNotifications, ...localNotifications];
        
        // Remove duplicates and sort by timestamp
        const uniqueNotifications = notifications.filter((notif, index, self) => 
            index === self.findIndex(n => n.id === notif.id)
        ).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        notifications = uniqueNotifications.slice(0, 50); // Keep only 50 most recent
        localStorage.setItem('notifications', JSON.stringify(notifications));
        
        displayNotifications();
        updateNotificationBadge();
    } catch (error) {
        console.error('Error loading notifications:', error);
        // Fallback to local notifications
        const localNotifications = JSON.parse(localStorage.getItem('notifications') || '[]');
        notifications = localNotifications;
        displayNotifications();
        updateNotificationBadge();
    }
}

// ===== Setup Event Listeners =====
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', handleNavigation);
    });

    // Refresh button
    document.getElementById('refreshBtn').addEventListener('click', loadBookings);

    // Filter and search
    document.getElementById('statusFilter').addEventListener('change', filterBookings);
    document.getElementById('searchInput').addEventListener('input', filterBookings);

    // Status modal
    const modal = document.getElementById('statusModal');
    document.querySelector('.close').addEventListener('click', closeModal);
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeModal);
    });
    document.getElementById('confirmStatusBtn').addEventListener('click', confirmStatusChange);

    // Status buttons in modal
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.addEventListener('click', selectStatus);
    });

    // Settings
    document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);
    document.getElementById('exportBtn').addEventListener('click', exportData);
    document.getElementById('clearOldDataBtn').addEventListener('click', clearOldData);
    document.getElementById('backupDataBtn').addEventListener('click', backupData);

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
}

// ===== Handle Navigation =====
function handleNavigation(e) {
    e.preventDefault();
    const section = this.dataset.section;
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    this.classList.add('active');

    // Show section
    document.querySelectorAll('.section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(section).classList.add('active');
}

// ===== Update Dashboard =====
function updateDashboard() {
    const stats = {
        pending: 0,
        deposit: 0,
        confirmed: 0,
        done: 0,
        revenue: 0
    };

    allBookings.forEach(booking => {
        switch (booking.status) {
            case 'pending':
                stats.pending++;
                break;
            case 'deposit':
                stats.deposit++;
                break;
            case 'confirmed':
                stats.confirmed++;
                break;
            case 'done':
                stats.done++;
                stats.revenue += booking.servicePrice || 0;
                break;
        }
    });

    document.getElementById('pendingCount').textContent = stats.pending;
    document.getElementById('depositCount').textContent = stats.deposit;
    document.getElementById('confirmedCount').textContent = stats.confirmed;
    document.getElementById('doneCount').textContent = stats.done;
    document.getElementById('totalRevenue').textContent = `KES ${stats.revenue.toLocaleString()}`;
    document.getElementById('totalBookings').textContent = allBookings.length;

    displayRecentBookings();
}

// ===== Display Recent Bookings =====
function displayRecentBookings() {
    const recent = allBookings.slice(-5).reverse();
    const container = document.getElementById('recentBookingsList');
    
    if (recent.length === 0) {
        container.innerHTML = '<p style="color: #999; text-align: center;">No bookings yet</p>';
        return;
    }

    container.innerHTML = recent.map(booking => `
        <div class="booking-card">
            <div class="booking-info">
                <div class="info-item">
                    <span class="info-label">Customer</span>
                    <span class="info-value">${booking.customerName}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Service</span>
                    <span class="info-value">${booking.service}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Date & Time</span>
                    <span class="info-value">${booking.date} ${booking.time}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Status</span>
                    <span class="status-badge ${booking.status}">${getStatusLabel(booking.status)}</span>
                </div>
            </div>
            <div class="booking-actions">
                <button class="btn btn-primary" onclick="openStatusModal(${JSON.stringify(booking).replace(/"/g, '&quot;')})">
                    <i class="fas fa-edit"></i> Update Status
                </button>
            </div>
        </div>
    `).join('');
}

// ===== Display All Bookings =====
function displayBookings(bookings) {
    const container = document.getElementById('bookingsList');
    
    if (bookings.length === 0) {
        container.innerHTML = '<p style="color: #999; text-align: center;">No bookings found</p>';
        return;
    }

    container.innerHTML = bookings.map(booking => `
        <div class="booking-card">
            <div class="booking-info">
                <div class="info-item">
                    <span class="info-label">ID</span>
                    <span class="info-value">${booking.id}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Customer</span>
                    <span class="info-value">${booking.customerName}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Email</span>
                    <span class="info-value">${booking.email}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Phone</span>
                    <span class="info-value">${booking.phone}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Service</span>
                    <span class="info-value">${booking.service}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Date</span>
                    <span class="info-value">${booking.date}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Time</span>
                    <span class="info-value">${booking.time}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Price</span>
                    <span class="info-value">KES ${booking.servicePrice}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Status</span>
                    <span class="status-badge ${booking.status}">${getStatusLabel(booking.status)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Location</span>
                    <span class="info-value">${booking.location}</span>
                </div>
            </div>
            <div class="booking-actions">
                <button class="btn btn-primary" onclick="openStatusModal(${JSON.stringify(booking).replace(/"/g, '&quot;')})">
                    <i class="fas fa-edit"></i> Update Status
                </button>
                <button class="btn btn-secondary" onclick="viewBookingDetails(${JSON.stringify(booking).replace(/"/g, '&quot;')})">
                    <i class="fas fa-eye"></i> View Details
                </button>
            </div>
        </div>
    `).join('');
}

// ===== Filter Bookings =====
function filterBookings() {
    const status = document.getElementById('statusFilter').value;
    const search = document.getElementById('searchInput').value.toLowerCase();

    const filtered = allBookings.filter(booking => {
        const matchStatus = !status || booking.status === status;
        const matchSearch = !search || 
                          booking.customerName.toLowerCase().includes(search) ||
                          booking.email.toLowerCase().includes(search) ||
                          booking.phone.includes(search);
        return matchStatus && matchSearch;
    });

    displayBookings(filtered);
}

// ===== Open Status Modal =====
function openStatusModal(booking) {
    selectedBookingForStatus = booking;
    selectedStatus = null;

    document.getElementById('modalBookingInfo').innerHTML = `
        <p><strong>Booking ID:</strong> ${booking.id}</p>
        <p><strong>Customer:</strong> ${booking.customerName}</p>
        <p><strong>Service:</strong> ${booking.service}</p>
        <p><strong>Current Status:</strong> <span class="status-badge ${booking.status}">${getStatusLabel(booking.status)}</span></p>
        <p><strong>Date & Time:</strong> ${booking.date} at ${booking.time}</p>
    `;

    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.classList.remove('selected');
        if (btn.dataset.status === booking.status) {
            btn.classList.add('selected');
        }
    });

    document.getElementById('statusNotes').value = '';
    document.getElementById('statusModal').classList.add('show');
}

// ===== Select Status =====
function selectStatus(e) {
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    e.currentTarget.classList.add('selected');
    selectedStatus = e.currentTarget.dataset.status;
}

// ===== Confirm Status Change =====
async function confirmStatusChange() {
    if (!selectedStatus) {
        showNotification('Please select a status', 'warning');
        return;
    }

    if (selectedStatus === selectedBookingForStatus.status) {
        showNotification('Please select a different status', 'warning');
        return;
    }

    const notes = document.getElementById('statusNotes').value;

    try {
        showLoadingSpinner(true);
        const response = await fetch(`/api/bookings/${selectedBookingForStatus.id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: selectedStatus,
                notes: notes,
                updatedBy: 'admin',
                updatedAt: new Date().toISOString()
            })
        });

        const data = await response.json();

        if (data.success) {
            showNotification('Status updated successfully!', 'success');
            addNotification(`Status changed from ${getStatusLabel(selectedBookingForStatus.status)} to ${getStatusLabel(selectedStatus)} for ${selectedBookingForStatus.customerName}`, 'status-change');
            closeModal();
            loadBookings();
        } else {
            showNotification('Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showNotification('Error updating status', 'error');
    } finally {
        showLoadingSpinner(false);
    }
}

// ===== View Booking Details =====
function viewBookingDetails(booking) {
    const details = `
        Booking ID: ${booking.id}
        Customer: ${booking.customerName}
        Email: ${booking.email}
        Phone: ${booking.phone}
        WhatsApp: ${booking.whatsapp}
        Service: ${booking.service}
        Date: ${booking.date}
        Time: ${booking.time}
        Location: ${booking.location}
        Notes: ${booking.notes || 'None'}
        Status: ${booking.status}
        Payment Status: ${booking.paymentStatus}
        Created: ${new Date(booking.createdAt).toLocaleString()}
    `;
    alert(details);
}

// ===== Get Status Label =====
function getStatusLabel(status) {
    const labels = {
        'pending': 'Pending',
        'deposit': 'Deposit Made',
        'confirmed': 'Appointment Made',
        'done': 'Done'
    };
    return labels[status] || status;
}

// ===== Close Modal =====
function closeModal() {
    document.getElementById('statusModal').classList.remove('show');
    selectedBookingForStatus = null;
    selectedStatus = null;
}

// ===== Save Settings =====
async function saveSettings() {
    adminSettings = {
        ownerEmail: document.getElementById('ownerEmail').value,
        adminEmail: document.getElementById('adminEmail').value,
        emailOnBooking: document.getElementById('emailOnBooking').checked,
        emailOnStatusChange: document.getElementById('emailOnStatusChange').checked,
        businessHours: JSON.parse(document.getElementById('businessHours').value || '{}')
    };

    localStorage.setItem('adminSettings', JSON.stringify(adminSettings));
    showNotification('Settings saved successfully!', 'success');
}

// ===== Export Data =====
function exportData() {
    const exportData = {
        bookings: allBookings,
        settings: adminSettings,
        exportedAt: new Date().toISOString()
    };

    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `salon-bookings-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    showNotification('Data exported successfully!', 'success');
}

// ===== Backup Data =====
function backupData() {
    localStorage.setItem('bookingsBackup', JSON.stringify(allBookings));
    localStorage.setItem('settingsBackup', JSON.stringify(adminSettings));
    showNotification('Backup created successfully!', 'success');
}

// ===== Clear Old Data =====
async function clearOldData() {
    if (!confirm('Delete bookings older than 30 days? This cannot be undone!')) {
        return;
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
        const response = await fetch('/api/bookings/cleanup', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                beforeDate: thirtyDaysAgo.toISOString()
            })
        });

        const data = await response.json();
        showNotification(`${data.deleted} old bookings deleted`, 'success');
        loadBookings();
    } catch (error) {
        console.error('Error clearing data:', error);
        showNotification('Error clearing old data', 'error');
    }
}

// ===== Add Notification =====
function addNotification(message, type = 'info') {
    const notification = {
        id: Date.now(),
        message: message,
        type: type,
        timestamp: new Date().toLocaleString()
    };

    notifications.unshift(notification);

    // Keep only last 50 notifications
    if (notifications.length > 50) {
        notifications.pop();
    }

    // Save to localStorage
    localStorage.setItem('notifications', JSON.stringify(notifications));

    displayNotifications();
    updateNotificationBadge();
}

// ===== Display Notifications =====
function displayNotifications() {
    const container = document.getElementById('notificationsList');
    
    if (notifications.length === 0) {
        container.innerHTML = '<p style="color: #999; text-align: center;">No notifications</p>';
        return;
    }

    container.innerHTML = notifications.map(notif => `
        <div class="notification-item ${notif.type}">
            <div class="notification-time">
                <i class="fas fa-clock"></i> ${notif.timestamp}
            </div>
            <div class="notification-content">
                ${notif.message}
            </div>
        </div>
    `).join('');
}

// ===== Update Notification Badge =====
function updateNotificationBadge() {
    const unreadCount = notifications.length;
    const badge = document.getElementById('notificationBadge');
    if (unreadCount > 0) {
        badge.textContent = Math.min(unreadCount, 99);
        badge.style.display = 'inline-flex';
    }
}

// ===== Update Current Time =====
function updateCurrentTime() {
    const now = new Date();
    document.getElementById('currentTime').textContent = now.toLocaleTimeString();
}

// ===== Auto Refresh =====
function autoRefresh() {
    if (document.getElementById('bookings').classList.contains('active')) {
        loadBookings();
    }
}

// ===== Show/Hide Loading Spinner =====
function showLoadingSpinner(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (show) {
        spinner.style.display = 'flex';
    } else {
        spinner.style.display = 'none';
    }
}

// ===== Show Notification Toast =====
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

console.log('🎉 Admin Dashboard Loaded Successfully!');
