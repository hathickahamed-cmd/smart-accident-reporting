// Socket.IO client for real-time updates

let socket;
let pendingJoinId = null;
let notificationAudioContext = null;

function getNotificationAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!notificationAudioContext) {
    notificationAudioContext = new AudioCtx();
  }
  return notificationAudioContext;
}

function isResponderPage() {
  const path = window.location.pathname || '';
  return path.includes('police.html') || path.includes('ambulance.html');
}

function playNotificationSound() {
  try {
    const ctx = getNotificationAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 960;
      gain.gain.value = 1.0;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    oscillator.stop(ctx.currentTime + 1.25);

      const oscillator2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      oscillator2.type = 'sine';
      oscillator2.frequency.value = 720;
      gain2.gain.value = 0.9;
    oscillator2.connect(gain2);
    gain2.connect(ctx.destination);
    oscillator2.start(ctx.currentTime + 1.35);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.0);
    oscillator2.stop(ctx.currentTime + 2.05);
  } catch (error) {
    console.warn('Notification sound blocked or unavailable.', error);
  }
}

window.playNotificationSound = playNotificationSound;

function decodeJwtPayload(tokenValue) {
  try {
    const base64Url = tokenValue.split('.')[1];
    if (!base64Url) return null;
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    return JSON.parse(atob(base64));
  } catch (error) {
    console.warn('Unable to decode JWT payload.', error);
    return null;
  }
}

function joinSocketRoomWithToken(tokenValue) {
  if (!tokenValue) return;
  const payload = decodeJwtPayload(tokenValue);
  const userId = payload?.id;
  if (!userId) {
    return;
  }
  if (socket && socket.connected) {
    socket.emit('join', userId, (ack) => {
      void ack;
    });
  } else {
    pendingJoinId = userId;
  }
}

window.joinSocketRoom = joinSocketRoomWithToken;

// Initialize socket connection
function initSocket() {
  if (typeof io !== 'function') {
    console.warn('Socket.IO client not loaded; skipping real-time updates.');
    return;
  }

  const ua = navigator.userAgent || '';
  const isWebView = /; wv\)/.test(ua) || ua.includes('Capacitor');
  const socketUrl = window.APP_CONFIG?.SOCKET_URL
    || (isWebView ? 'http://10.0.2.2:3000' : '');
  const tokenValue = token || localStorage.getItem('token') || '';
  const socketOptions = tokenValue ? { auth: { token: tokenValue } } : {};
  socket = socketUrl ? io(socketUrl, socketOptions) : io(socketOptions);

  socket.on('connect', () => {
    // Join user's room for notifications
    if (pendingJoinId) {
      socket.emit('join', pendingJoinId);
      pendingJoinId = null;
      return;
    }
    const currentToken = token || localStorage.getItem('token');
    joinSocketRoomWithToken(currentToken);
  });

  socket.on('disconnect', () => {});

  // Listen for new report assignments
  socket.on('new_report', (data) => {
    if (!isResponderPage()) {
      return;
    }
    console.log('New report event received:', data);
    const phoneLine = data?.phone ? `Phone: ${data.phone}` : 'Phone: N/A';
    const accidentLine = data?.accidentType ? `Accident: ${data.accidentType}` : null;
    const alertText = accidentLine ? `${accidentLine}\n${phoneLine}` : phoneLine;
    let shown = false;
    playNotificationSound();
    if (navigator.vibrate) {
      navigator.vibrate([200, 120, 200, 120, 400]);
    }
    if (typeof showMessage === 'function') {
      shown = showMessage(`New Report\n${alertText}`, 'success') === true;
    }
    if (!shown) {
      alert(`New Report\n${alertText}`);
    }
    if (typeof window.loadReports === 'function') {
      window.loadReports();
    }
  });

  // Listen for status updates
  socket.on('status_update', (data) => {
    if (typeof showMessage === 'function') {
      showMessage(`Status update for report ${data.reportId}: ${data.status} by ${data.responder}`, 'success');
    }
    // Refresh reports
    if (window.location.pathname.includes('citizen.html')) {
      if (typeof window.loadMyReports === 'function') {
        window.loadMyReports();
      }
    } else if (window.location.pathname.includes('police.html') || window.location.pathname.includes('ambulance.html')) {
      if (typeof window.loadReports === 'function') {
        window.loadReports();
      }
    }
  });
}

// Initialize socket when page loads
document.addEventListener('DOMContentLoaded', () => {
  initSocket();
});

['click', 'touchstart'].forEach((eventName) => {
  document.addEventListener(
    eventName,
    () => {
      const ctx = getNotificationAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume();
      }
    },
    { once: true }
  );
});
