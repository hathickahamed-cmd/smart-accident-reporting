// Runtime endpoints for web and Android (Capacitor).
// For Android emulator, 10.0.2.2 points to your host machine localhost.
(function initAppConfig() {
  const protocol = window.location.protocol;
  const ua = navigator.userAgent || '';
  const isWebView = /; wv\)/.test(ua) || ua.includes('Capacitor');
  const isAppRuntime = protocol === 'capacitor:' || protocol === 'ionic:' || protocol === 'file:' || isWebView;
  const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  window.APP_CONFIG = {
    API_BASE_URL: (isAppRuntime || isLocalHost)
      ? 'https://secure-nourishment-production.up.railway.app/api'
      : '/api',
    SOCKET_URL: (isAppRuntime || isLocalHost)
      ? 'https://secure-nourishment-production.up.railway.app'
      : ''
  };
})();
