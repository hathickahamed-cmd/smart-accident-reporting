// Smart Accident Reporting App JavaScript

function resolveApiBase() {
  const href = window.location.href || '';
  const host = window.location.host || '';
  const hostname = window.location.hostname || '';

  if (window.APP_CONFIG?.API_BASE_URL) {
    return window.APP_CONFIG.API_BASE_URL;
  }
  if (href.startsWith('https://localhost') || href.startsWith('http://localhost')) {
    return 'https://secure-nourishment-production.up.railway.app/api';
  }
  if (host.startsWith('localhost') || hostname === 'localhost') {
    return 'https://secure-nourishment-production.up.railway.app/api';
  }
  if (isNativeAppRuntime()) {
    return 'http://10.0.2.2:3000/api';
  }
  return '/api';
}

const API_BASE = resolveApiBase();
console.log('API_BASE:', API_BASE, 'Location:', window.location.href);
let token = localStorage.getItem('token');
let userRole = localStorage.getItem('userRole');
let skipLocationUpdateOnLogin = false;

function isNativeAppRuntime() {
  const protocol = window.location.protocol;
  const byProtocol = protocol === 'capacitor:' || protocol === 'ionic:' || protocol === 'file:';
  const byCapacitor = Boolean(window.Capacitor?.isNativePlatform?.());
  const ua = navigator.userAgent || '';
  const byWebViewUa = /; wv\)/.test(ua) || ua.includes('Capacitor');
  return byProtocol || byCapacitor || byWebViewUa;
}

function getCapacitorGeolocationPlugin() {
  return window.Capacitor?.Plugins?.Geolocation || window.Capacitor?.Geolocation;
}

function getCurrentPageName() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1] || 'index.html';
}

function formatReportDate(value) {
  if (!value) {
    return '';
  }
  const raw = String(value);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    const year = match[1];
    const month = match[2];
    const day = match[3];
    let hour = Number(match[4]);
    const minute = match[5];
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) {
      hour = 12;
    }
    return `${day}/${month}/${year} ${String(hour).padStart(2, '0')}:${minute} ${ampm}`;
  }
  if (raw.includes('T') || raw.endsWith('Z')) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleString();
    }
  }
  return raw;
}

function isLoginPage() {
  return getCurrentPageName() === 'index.html';
}

function isResponderDashboard() {
  const page = getCurrentPageName();
  return page === 'police.html' || page === 'ambulance.html';
}

async function getCurrentPosition(options = {}) {
  const geolocationOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0,
    ...options
  };

  if (isNativeAppRuntime()) {
    const geolocationPlugin = getCapacitorGeolocationPlugin();
    if (geolocationPlugin?.getCurrentPosition) {
      try {
        if (geolocationPlugin.requestPermissions) {
          await geolocationPlugin.requestPermissions();
        }
        const nativePosition = await geolocationPlugin.getCurrentPosition(geolocationOptions);
        return nativePosition;
      } catch (error) {
        console.warn('Capacitor geolocation failed, falling back to browser geolocation.', error);
      }
    }
  }

  if (!navigator.geolocation) {
    throw new Error('Geolocation not supported');
  }

  return await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, geolocationOptions);
  });
}

function getLocationErrorMessage(error) {
  if (!error || typeof error.code === 'undefined') {
    return 'Unable to get location.';
  }

  switch (error.code) {
    case 1:
      return 'Location permission denied. Enable location access for this site and try again.';
    case 2:
      return 'Location unavailable. Check GPS/network and try again.';
    case 3:
      return 'Location request timed out. Try again.';
    default:
      return 'Unable to get location.';
  }
}

async function updateResponderLocationOnLogin() {
  if (skipLocationUpdateOnLogin) {
    return true;
  }

  if (userRole !== 'police' && userRole !== 'ambulance') {
    return true;
  }

  try {
    const position = await getCurrentPosition();
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    const response = await fetch(`${API_BASE}/auth/location`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ latitude, longitude })
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to update responder location');
    }
    return true;
  } catch (error) {
    const message = getLocationErrorMessage(error);
    showMessage(message, 'error');
    return false;
  }
}

// Check if user is logged in
function checkAuth() {
  if (!token && !isLoginPage()) {
    window.location.replace('/index.html');
  } else if (token && isLoginPage()) {
    redirectToDashboard();
  }
}

// Redirect to appropriate dashboard
function redirectToDashboard() {
  if (!token) return;

  const payload = JSON.parse(atob(token.split('.')[1]));
  userRole = payload.role;

  switch (userRole) {
    case 'citizen':
      window.location.replace('/citizen.html');
      break;
    case 'police':
      window.location.replace('/police.html');
      break;
    case 'ambulance':
      window.location.replace('/ambulance.html');
      break;
  }
}

// Login form handler
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, username: email, password })
    });

    const data = await response.json();

    if (response.ok) {
      const nextToken = data.token;
      const nextRole = data.user.role;
      skipLocationUpdateOnLogin = Boolean(data.user.skipLocationUpdate);

      token = nextToken;
      userRole = nextRole;
      const locationUpdated = await updateResponderLocationOnLogin();
      if (!locationUpdated) {
        token = null;
        userRole = null;
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        return;
      }

        localStorage.setItem('token', token);
        localStorage.setItem('userRole', userRole);
        if (typeof window.joinSocketRoom === 'function') {
          window.joinSocketRoom(token);
        }
        showMessage('Login successful!', 'success');
        setTimeout(() => redirectToDashboard(), 1000);
    } else {
      showMessage(data.message || 'Login failed', 'error');
    }
  } catch (error) {
    console.error('Login error:', error);
    showMessage('Network error', 'error');
  }
});

// Register form handler
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nameInput = document.getElementById('regName');
  const emailInput = document.getElementById('regEmail');
  const phoneInput = document.getElementById('regPhone');
  const passwordInput = document.getElementById('regPassword');
  const roleInput = document.getElementById('regRole');

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const password = passwordInput.value;
  const role = roleInput.value;

  if (!name) {
    alert('Please enter your name.');
    nameInput.focus();
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    alert('Please enter a valid email address.');
    emailInput.focus();
    return;
  }

  const phonePattern = /^[0-9]{10}$/;
  if (!phonePattern.test(phone)) {
    alert('Please enter a valid 10-digit phone number.');
    phoneInput.focus();
    return;
  }

  if (password.length < 6) {
    alert('Password must be at least 6 characters.');
    passwordInput.focus();
    return;
  }

  if (!role) {
    alert('Please select a role.');
    roleInput.focus();
    return;
  }

  const formData = {
    name,
    email,
    phone,
    password,
    role
  };

  try {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    const data = await response.json();

    if (response.ok) {
      showMessage('Registration successful! Please login.', 'success');
      document.getElementById('registerForm').reset();
      toggleForms();
    } else {
      const validationMessage = Array.isArray(data.errors) && data.errors.length > 0
        ? data.errors[0].msg
        : null;
      showMessage(validationMessage || data.message || 'Registration failed', 'error');
    }
  } catch (error) {
    console.error('Registration error:', error);
    showMessage('Network error', 'error');
  }
});

// Toggle between login and register forms
document.getElementById('showRegister')?.addEventListener('click', (e) => {
  e.preventDefault();
  toggleForms();
});

document.getElementById('showLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  toggleForms();
});

function toggleForms() {
  const loginForm = document.querySelector('.login-form');
  const registerForm = document.querySelector('.register-form');

  if (loginForm.style.display === 'none') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
  }
}

// Logout
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
  token = null;
  userRole = null;
  window.location.replace('/index.html');
});

// Citizen dashboard functions
if (getCurrentPageName() === 'citizen.html') {
  const statusPriority = {
    pending: 0,
    assigned: 1,
    en_route: 2,
    on_scene: 3,
    transporting: 4,
    completed: 5
  };

  function getOverallResponderStatus(statuses) {
    if (!Array.isArray(statuses) || statuses.length === 0) {
      return 'pending';
    }

    const best = statuses.reduce((bestStatus, status) => {
      const current = status.current_status || 'pending';
      return (statusPriority[current] || 0) > (statusPriority[bestStatus] || 0) ? current : bestStatus;
    }, 'assigned');

    // Citizen view rule: keep showing pending until responders move past "assigned".
    return best === 'assigned' ? 'pending' : best;
  }

  function getResponderStatusByRole(statuses) {
    const result = { police: 'pending', ambulance: 'pending' };
    if (!Array.isArray(statuses) || statuses.length === 0) {
      return result;
    }

    for (const status of statuses) {
      const role = status.responder_role;
      if (role !== 'police' && role !== 'ambulance') {
        continue;
      }
      if (result[role] === 'pending') {
        const current = status.current_status || 'pending';
        result[role] = current === 'assigned' ? 'pending' : current;
      }
      if (result.police !== 'pending' && result.ambulance !== 'pending') {
        break;
      }
    }

    return result;
  }

  const accidentTypeInput = document.getElementById('accidentType');
  const accidentTypeButtons = document.querySelectorAll('.accident-type-btn');

  accidentTypeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      accidentTypeButtons.forEach((btn) => btn.classList.remove('active'));
      button.classList.add('active');
      accidentTypeInput.value = button.dataset.accidentType;
    });
  });

  // Get current location
  document.getElementById('getLocationBtn')?.addEventListener('click', async (e) => {
    const button = e.currentTarget;
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = 'Fetching location...';

    try {
      let position;
      if (!isNativeAppRuntime()) {
        try {
          // Fast path: allow cached/network location so user gets coordinates quickly.
          position = await getCurrentPosition({
            enableHighAccuracy: false,
            timeout: 5000,
            maximumAge: 120000
          });
        } catch (fastError) {
          position = null;
        }
      }
      if (!position) {
        // Always use fresh GPS in native runtime or when fast path fails.
        position = await getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        });
      }

      document.getElementById('latitude').value = position.coords.latitude;
      document.getElementById('longitude').value = position.coords.longitude;
    } catch (error) {
      console.error('Error getting location:', error);
      showMessage(getLocationErrorMessage(error), 'error');
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  });

  // Submit accident report
  document.getElementById('reportForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!accidentTypeInput.value) {
      showMessage('Please select an accident type.', 'error');
      return;
    }

    const latitudeInput = document.getElementById('latitude');
    const longitudeInput = document.getElementById('longitude');

    if (!latitudeInput.value || !longitudeInput.value) {
      try {
        const position = await getCurrentPosition();
        latitudeInput.value = position.coords.latitude;
        longitudeInput.value = position.coords.longitude;
      } catch (error) {
        showMessage('Unable to capture location. Please allow location access.', 'error');
        return;
      }
    }

    const now = new Date();
    const localDateTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const formData = {
      accident_type: accidentTypeInput.value,
      date_time: localDateTime,
      latitude: parseFloat(latitudeInput.value),
      longitude: parseFloat(longitudeInput.value)
    };

    try {
      const response = await fetch(`${API_BASE}/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('Report submitted successfully!', 'success');
        document.getElementById('reportForm').reset();
        accidentTypeButtons.forEach((btn) => btn.classList.remove('active'));
        loadMyReports();
      } else {
        showMessage(data.message || 'Failed to submit report', 'error');
      }
    } catch (error) {
      console.error('Report submission error:', error);
      showMessage('Network error', 'error');
    }
  });

  // Load citizen's reports
  async function loadMyReports() {
    try {
      const response = await fetch(`${API_BASE}/reports`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const reports = await response.json();

      if (response.ok) {
        const reportsContainer = document.getElementById('myReports');
        reportsContainer.innerHTML = '';

        const reportsWithResponderStatus = await Promise.all(
          reports.map(async (report) => {
            try {
              const statusResponse = await fetch(`${API_BASE}/status/report/${report.report_id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
              });

              if (!statusResponse.ok) {
                return {
                  ...report,
                  displayStatus: 'reported',
                  responderStatusText: 'pending'
                };
              }

              const statuses = await statusResponse.json();
              const overallStatus = getOverallResponderStatus(statuses);
              const perRoleStatus = getResponderStatusByRole(statuses);
              return {
                ...report,
                displayStatus: 'reported',
                responderStatusText: overallStatus,
                responderStatusByRole: perRoleStatus
              };
            } catch (error) {
              return {
                ...report,
                displayStatus: 'reported',
                responderStatusText: 'pending',
                responderStatusByRole: { police: 'pending', ambulance: 'pending' }
              };
            }
          })
        );

        reportsWithResponderStatus.forEach(report => {
          const reportDiv = document.createElement('div');
          reportDiv.className = 'report-item';
          const responderByRole = report.responderStatusByRole || { police: 'pending', ambulance: 'pending' };
            reportDiv.innerHTML = `
              <h3>${report.accident_type}</h3>
              <p><strong>Status:</strong> <span class="status-${(report.displayStatus || 'reported').replace('_', '-')}">${report.displayStatus || 'reported'}</span></p>
                <p><strong>Date:</strong> ${formatReportDate(report.date_time)}</p>
              <button onclick="viewReportStatus(${report.report_id})">View Status</button>
            `;
            reportsContainer.appendChild(reportDiv);
        });
      }
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  }

  // View report status
  window.viewReportStatus = async (reportId) => {
    try {
      const response = await fetch(`${API_BASE}/status/report/${reportId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const statuses = await response.json();

    if (response.ok) {
      let policeText = 'pending';
      let ambulanceText = 'pending';
      if (statuses.length > 0) {
        const perRole = getResponderStatusByRole(statuses);
        policeText = perRole.police;
        ambulanceText = perRole.ambulance;
      }
        alert(`Response Status\nPolice: ${policeText}\nAmbulance: ${ambulanceText}`);
    }
    } catch (error) {
      console.error('Error loading report status:', error);
    }
  };

  window.loadMyReports = loadMyReports;
  loadMyReports();
}

// Police/Ambulance dashboard functions
if (getCurrentPageName() === 'police.html' || getCurrentPageName() === 'ambulance.html') {
  let previousReportIds = new Set();
  let reportsFirstLoad = true;
  let lastSeenReportTime = null;

  function alertNewReports(newReports) {
    if (!Array.isArray(newReports) || newReports.length === 0) {
      return;
    }

    const message = newReports.length === 1
      ? `New accident report assigned: ${newReports[0].accident_type}`
      : `New accident reports assigned: ${newReports.length}`;

    let shown = false;
    if (typeof showMessage === 'function') {
      shown = showMessage(message, 'success') === true;
    }
    if (!shown) {
      alert(`Response Status\n${message}`);
    }

    if (typeof window.playNotificationSound === 'function') {
      window.playNotificationSound();
    }

    if (navigator.vibrate) {
      navigator.vibrate([200, 120, 200, 120, 400]);
    }
  }

  // Load reports
  async function loadReports() {
    try {
      const response = await fetch(`${API_BASE}/reports`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const reports = await response.json();

      if (response.ok) {
        const activeReports = reports.filter((report) => {
          const myStatus = (report.my_status || '').toLowerCase();
          return myStatus !== 'completed';
        });

        const newReports = activeReports.filter((report) => !previousReportIds.has(report.report_id));
        const latestReportTime = activeReports.reduce((latest, report) => {
          const timeValue = Date.parse(String(report.date_time).replace(' ', 'T'));
          if (!Number.isFinite(timeValue)) {
            return latest;
          }
          return latest === null || timeValue > latest ? timeValue : latest;
        }, null);

        if (!reportsFirstLoad) {
          const hasNewIds = newReports.length > 0;
          const hasNewTime = lastSeenReportTime !== null && latestReportTime !== null
            ? latestReportTime > lastSeenReportTime
            : false;

          if (hasNewIds || hasNewTime) {
            alertNewReports(hasNewIds ? newReports : activeReports.slice(0, 1));
          }
        }

        previousReportIds = new Set(activeReports.map((report) => report.report_id));
        reportsFirstLoad = false;
        if (latestReportTime !== null) {
          lastSeenReportTime = latestReportTime;
        }

        const reportsContainer = document.getElementById('reportsList');
        reportsContainer.innerHTML = '';

        activeReports.forEach(report => {
          const reportDiv = document.createElement('div');
          reportDiv.className = 'report-item';
          let buttons = '';
          if (report.response_id) {
            buttons = `
              <button onclick="focusReportOnMap(${report.report_id}, ${report.latitude}, ${report.longitude}, ${report.responder_lat ?? 'null'}, ${report.responder_lng ?? 'null'})">View on Map</button>
              <button onclick="updateStatus(${report.response_id}, 'en_route')">En Route</button>
              <button onclick="updateStatus(${report.response_id}, 'on_scene')">On Scene</button>
              <button onclick="updateStatus(${report.response_id}, 'completed')">Completed</button>
            `;
          }
          reportDiv.innerHTML = `
            <h3>${report.accident_type}</h3>
            <p><strong>My Status:</strong> ${report.my_status || 'pending'}</p>
            <p><strong>Reported by:</strong> ${report.citizen_name} (${report.citizen_phone})</p>
            <p><strong>Location:</strong> ${report.latitude}, ${report.longitude}</p>
              <p><strong>Date:</strong> ${formatReportDate(report.date_time)}</p>
              ${buttons}
            `;
            reportsContainer.appendChild(reportDiv);
        });

        if (typeof window.loadReportsOnMap === 'function') {
          window.loadReportsOnMap();
        }
      }
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  }

  // Update status
  window.updateStatus = async (reportId, status) => {
    try {
      const response = await fetch(`${API_BASE}/status/${reportId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('Status updated successfully!', 'success');
        loadReports();
      } else {
        showMessage(data.message || 'Failed to update status', 'error');
      }
    } catch (error) {
      console.error('Status update error:', error);
      showMessage('Network error', 'error');
    }
  };

  window.loadReports = loadReports;
  loadReports();
  // Fallback refresh in case realtime event is missed.
  setInterval(loadReports, 5000);
}

// Utility functions
function showMessage(message, type) {
  const messageDiv = document.getElementById('message');
  if (messageDiv) {
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.display = 'block';
    setTimeout(() => {
      messageDiv.style.display = 'none';
    }, 3000);
    return true;
  }
  return false;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
});
