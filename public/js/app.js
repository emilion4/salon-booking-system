// ===== Global State =====
let currentBooking = {
    customerName: '',
    email: '',
    phone: '',
    whatsapp: '',
    service: '',
    servicePrice: 0,
    date: '',
    time: '',
    location: '',
    notes: '',
    photo: null
};

let services = [];
let bookings = [];

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    loadServices();
    setupEventListeners();
    setMinDate();
    loadBookings();
});

// ===== Load Services from Server =====
async function loadServices() {
    try {
        const response = await fetch('/api/services');
        services = await response.json();
        populateServiceDropdown();
    } catch (error) {
        console.error('Error loading services:', error);
        showNotification('Error loading services', 'error');
    }
}

// ===== Populate Service Dropdown =====
function populateServiceDropdown() {
    const serviceSelect = document.getElementById('service');
    serviceSelect.innerHTML = '<option value="">-- Select a Service --</option>';
    
    services.forEach(service => {
        const option = document.createElement('option');
        option.value = service.id;
        option.textContent = `${service.name} - KES ${service.price}`;
        option.dataset.price = service.price;
        option.dataset.name = service.name;
        serviceSelect.appendChild(option);
    });
}

// ===== Load Existing Bookings =====
async function loadBookings() {
    try {
        const response = await fetch('/api/bookings');
        bookings = await response.json();
    } catch (error) {
        console.error('Error loading bookings:', error);
    }
}

// ===== Setup Event Listeners =====
function setupEventListeners() {
    // Form submission
    document.getElementById('bookingForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('bookingForm').addEventListener('reset', handleFormReset);

    // Service selection
    document.getElementById('service').addEventListener('change', handleServiceChange);

    // Date selection
    document.getElementById('date').addEventListener('change', handleDateChange);

    // Location button
    document.getElementById('getLocationBtn').addEventListener('click', handleGetLocation);

    // Photo upload
    document.getElementById('photo').addEventListener('change', handlePhotoUpload);
    setupDragAndDrop();

    // M-Pesa payment button
    document.getElementById('mpesaPayBtn').addEventListener('click', handleMpesaPayment);

    // WhatsApp button
    document.getElementById('whatsappBtn').addEventListener('click', handleWhatsAppShare);

    // New booking button
    document.getElementById('newBookingBtn').addEventListener('click', resetUI);

    // Form input changes for summary
    document.getElementById('customerName').addEventListener('input', updateSummary);
    document.getElementById('date').addEventListener('change', updateSummary);
    document.getElementById('time').addEventListener('change', updateSummary);
    document.getElementById('location').addEventListener('input', updateSummary);
}

// ===== Set Minimum Date =====
function setMinDate() {
    const dateInput = document.getElementById('date');
    const today = new Date();
    today.setDate(today.getDate());
    const minDate = today.toISOString().split('T')[0];
    dateInput.setAttribute('min', minDate);
}

// ===== Handle Service Change =====
function handleServiceChange(e) {
    const selectedOption = e.target.options[e.target.selectedIndex];
    
    if (e.target.value) {
        currentBooking.service = selectedOption.dataset.name;
        currentBooking.servicePrice = selectedOption.dataset.price;
        
        const priceDisplay = document.getElementById('servicePrice');
        priceDisplay.textContent = `Price: KES ${selectedOption.dataset.price}`;
        priceDisplay.classList.add('show');
    } else {
        currentBooking.service = '';
        currentBooking.servicePrice = 0;
        document.getElementById('servicePrice').classList.remove('show');
    }
    
    updateSummary();
}

// ===== Handle Date Change =====
async function handleDateChange(e) {
    currentBooking.date = e.target.value;
    
    if (e.target.value) {
        // Update calendar preview
        updateCalendarPreview(e.target.value);
        
        // Fetch available time slots
        await loadTimeSlots(e.target.value);
        
        // Reset time selection
        document.getElementById('time').value = '';
    }
    
    updateSummary();
}

// ===== Load Available Time Slots =====
async function loadTimeSlots(date) {
    try {
        const response = await fetch(`/api/time-slots/${date}`);
        const data = await response.json();
        
        const timeSelect = document.getElementById('time');
        timeSelect.innerHTML = '<option value="">-- Select Time Slot --</option>';
        
        if (data.slots.length > 0) {
            data.slots.forEach(slot => {
                const option = document.createElement('option');
                option.value = slot;
                option.textContent = slot;
                timeSelect.appendChild(option);
            });
            timeSelect.disabled = false;
        } else {
            const option = document.createElement('option');
            option.textContent = 'No available slots for this date';
            option.disabled = true;
            timeSelect.appendChild(option);
            timeSelect.disabled = true;
            showNotification('No available time slots for this date. Please select another date.', 'warning');
        }
    } catch (error) {
        console.error('Error loading time slots:', error);
        showNotification('Error loading time slots', 'error');
    }
}

// ===== Update Calendar Preview =====
function updateCalendarPreview(selectedDate) {
    const calendarContainer = document.getElementById('miniCalendar');
    calendarContainer.innerHTML = '';
    
    const date = new Date(selectedDate);
    const year = date.getFullYear();
    const month = date.getMonth();
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Create calendar grid
    for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.className = 'calendar-day';
        emptyDay.textContent = '';
        calendarContainer.appendChild(emptyDay);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.textContent = day;
        
        const dayDate = new Date(year, month, day);
        const dayDateStr = dayDate.toISOString().split('T')[0];
        
        if (dayDateStr === selectedDate) {
            dayElement.classList.add('selected');
        }
        
        // Check if day has bookings
        const hasBooking = bookings.some(b => b.date === dayDateStr && b.status === 'confirmed');
        if (hasBooking) {
            dayElement.classList.add('booked');
        }
        
        calendarContainer.appendChild(dayElement);
    }
}

// ===== Handle Get Location =====
function handleGetLocation(e) {
    e.preventDefault();
    
    if (navigator.geolocation) {
        showNotification('Getting your location...', 'info');
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                
                // Store coordinates and attempt reverse geocoding
                currentBooking.location = `${latitude}, ${longitude}`;
                document.getElementById('location').value = `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
                
                showNotification('Location captured successfully!', 'success');
                updateSummary();
            },
            (error) => {
                console.error('Geolocation error:', error);
                showNotification('Unable to get your location. Please enter manually.', 'warning');
            }
        );
    } else {
        showNotification('Geolocation not supported. Please enter location manually.', 'warning');
    }
}

// ===== Handle Photo Upload =====
function handlePhotoUpload(e) {
    const file = e.target.files[0];
    
    if (file) {
        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            showNotification('File size too large. Maximum 5MB allowed.', 'error');
            return;
        }
        
        // Display preview
        const reader = new FileReader();
        reader.onload = (event) => {
            const preview = document.getElementById('photoPreview');
            preview.innerHTML = `<img src="${event.target.result}" alt="Photo Preview">`;
            currentBooking.photo = event.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// ===== Setup Drag and Drop =====
function setupDragAndDrop() {
    const fileLabel = document.querySelector('.file-label');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        fileLabel.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        fileLabel.addEventListener(eventName, () => {
            fileLabel.style.opacity = '0.8';
        }, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        fileLabel.addEventListener(eventName, () => {
            fileLabel.style.opacity = '1';
        }, false);
    });
    
    fileLabel.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        document.getElementById('photo').files = files;
        
        const event = new Event('change', { bubbles: true });
        document.getElementById('photo').dispatchEvent(event);
    }, false);
}

// ===== Handle Time Selection =====
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('time').addEventListener('change', (e) => {
        currentBooking.time = e.target.value;
        updateSummary();
    });
});

// ===== Update Summary =====
function updateSummary() {
    const summaryContent = document.getElementById('summaryContent');
    
    if (!currentBooking.customerName || !currentBooking.service || !currentBooking.date || !currentBooking.time) {
        summaryContent.innerHTML = '<p class="empty-summary">Fill in all required fields to see summary</p>';
        return;
    }
    
    const html = `
        <div class="summary-row">
            <span class="summary-label">👤 Name:</span>
            <span class="summary-value">${currentBooking.customerName}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">💇 Service:</span>
            <span class="summary-value">${currentBooking.service}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">💰 Price:</span>
            <span class="summary-value">KES ${currentBooking.servicePrice}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">📅 Date:</span>
            <span class="summary-value">${formatDate(currentBooking.date)}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">⏰ Time:</span>
            <span class="summary-value">${currentBooking.time}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">📍 Location:</span>
            <span class="summary-value">${currentBooking.location || 'Not set'}</span>
        </div>
    `;
    
    summaryContent.innerHTML = html;
}

// ===== Format Date =====
function formatDate(dateStr) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', options);
}

// ===== Handle Form Submit =====
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Collect form data
    const formData = new FormData();
    formData.append('customerName', document.getElementById('customerName').value);
    formData.append('email', document.getElementById('email').value);
    formData.append('phone', document.getElementById('phone').value);
    formData.append('whatsapp', document.getElementById('whatsapp').value);
    formData.append('service', currentBooking.service);
    formData.append('date', document.getElementById('date').value);
    formData.append('time', document.getElementById('time').value);
    formData.append('location', document.getElementById('location').value);
    formData.append('notes', document.getElementById('notes').value);
    
    // Add photo if exists
    const photoInput = document.getElementById('photo');
    if (photoInput.files.length > 0) {
        formData.append('photo', photoInput.files[0]);
    }
    
    showLoadingSpinner(true);
    
    try {
        const response = await fetch('/api/bookings', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentBooking = data.booking;
            showConfirmation(data.booking);
            showNotification('Booking created successfully!', 'success');
        } else {
            showNotification('Failed to create booking', 'error');
        }
    } catch (error) {
        console.error('Error creating booking:', error);
        showNotification('Error creating booking', 'error');
    } finally {
        showLoadingSpinner(false);
    }
}

// ===== Show Confirmation =====
function showConfirmation(booking) {
    document.getElementById('bookingForm').style.display = 'none';
    document.getElementById('confirmationSection').style.display = 'block';
    
    const confirmationContent = document.getElementById('confirmationContent');
    confirmationContent.innerHTML = `
        <div class="confirmation-row">
            <strong>Booking ID:</strong>
            <span>${booking.id}</span>
        </div>
        <div class="confirmation-row">
            <strong>Name:</strong>
            <span>${booking.customerName}</span>
        </div>
        <div class="confirmation-row">
            <strong>Email:</strong>
            <span>${booking.email}</span>
        </div>
        <div class="confirmation-row">
            <strong>Service:</strong>
            <span>${booking.service}</span>
        </div>
        <div class="confirmation-row">
            <strong>Date:</strong>
            <span>${formatDate(booking.date)}</span>
        </div>
        <div class="confirmation-row">
            <strong>Time:</strong>
            <span>${booking.time}</span>
        </div>
        <div class="confirmation-row">
            <strong>Location:</strong>
            <span>${booking.location}</span>
        </div>
    `;
    
    window.scrollTo(0, 0);
}

// ===== Handle M-Pesa Payment =====
async function handleMpesaPayment() {
    const phone = currentBooking.phone.replace(/\D/g, ''); // Remove non-digits
    let formattedPhone = phone;
    
    // Ensure phone number is in correct format (254xxxxxxxxx)
    if (phone.length === 10 && phone.startsWith('0')) {
        formattedPhone = '254' + phone.substring(1);
    } else if (!phone.startsWith('254')) {
        formattedPhone = '254' + phone;
    }
    
    showLoadingSpinner(true);
    
    try {
        const response = await fetch('/api/payment/mpesa', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                bookingId: currentBooking.id,
                amount: currentBooking.servicePrice,
                phone: formattedPhone
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('M-Pesa payment initiated! Check your phone for the prompt.', 'success');
            // In real scenario, wait for payment callback
        } else {
            showNotification('Payment initiation failed', 'error');
        }
    } catch (error) {
        console.error('Payment error:', error);
        showNotification('Payment processing error', 'error');
    } finally {
        showLoadingSpinner(false);
    }
}

// ===== Handle WhatsApp Share =====
function handleWhatsAppShare() {
    const whatsappNumber = currentBooking.whatsapp.replace(/\D/g, '');
    let formattedNumber = whatsappNumber;
    
    // Ensure phone number is in correct format
    if (whatsappNumber.length === 10 && whatsappNumber.startsWith('0')) {
        formattedNumber = '254' + whatsappNumber.substring(1);
    } else if (!whatsappNumber.startsWith('254')) {
        formattedNumber = '254' + whatsappNumber;
    }
    
    const message = `Hi! I've booked an appointment at Elite Salon.\n\n` +
                   `📋 Details:\n` +
                   `• Service: ${currentBooking.service}\n` +
                   `• Date: ${formatDate(currentBooking.date)}\n` +
                   `• Time: ${currentBooking.time}\n` +
                   `• Location: ${currentBooking.location}\n` +
                   `• Booking ID: ${currentBooking.id}\n\n` +
                   `Looking forward to my appointment!`;
    
    const encodedMessage = encodeURIComponent(message);
    const whatsappURL = `https://wa.me/${formattedNumber}?text=${encodedMessage}`;
    
    window.open(whatsappURL, '_blank');
    showNotification('Opening WhatsApp...', 'info');
}

// ===== Handle Form Reset =====
function handleFormReset() {
    currentBooking = {
        customerName: '',
        email: '',
        phone: '',
        whatsapp: '',
        service: '',
        servicePrice: 0,
        date: '',
        time: '',
        location: '',
        notes: '',
        photo: null
    };
    
    document.getElementById('photoPreview').innerHTML = '';
    document.getElementById('servicePrice').classList.remove('show');
    document.getElementById('time').disabled = true;
    updateSummary();
}

// ===== Reset UI =====
function resetUI() {
    document.getElementById('bookingForm').style.display = 'block';
    document.getElementById('confirmationSection').style.display = 'none';
    document.getElementById('bookingForm').reset();
    handleFormReset();
    window.scrollTo(0, 0);
}

// ===== Show/Hide Loading Spinner =====
function showLoadingSpinner(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (show) {
        spinner.style.display = 'block';
    } else {
        spinner.style.display = 'none';
    }
}

// ===== Show Notification =====
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;
    
    setTimeout(() => {
        notification.classList.remove('show');
        notification.classList.add('hide');
    }, 4000);
}

console.log('🎉 Salon Booking App Loaded Successfully!');
