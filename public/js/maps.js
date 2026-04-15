// Leaflet + self-hosted OSRM routing integration for Smart Accident Reporting

let map;
let markers = [];
let markerByReportId = {};
let reportById = {};
let selectedMarker = null;
let routeControl = null;
let routeFallback = null;
let isFocusedView = false;
let baseTileLayer = null;
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

function isResponderPage() {
  const path = window.location.pathname || '';
  return path.includes('police.html') || path.includes('ambulance.html');
}

// Initialize map with OpenStreetMap tiles
function initMap() {
  const defaultLocation = [40.7128, -74.0060]; // New York City [lat, lng]

  map = L.map('map').setView(defaultLocation, 12);

  baseTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  // Load and display accident reports on map
  loadReportsOnMap();
}

// Load reports and display on map
async function loadReportsOnMap() {
  try {
    const response = await fetch(`${API_BASE}/reports`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const reports = await response.json();

    if (response.ok) {
      if (isFocusedView) {
        // Keep focused view clean; don't re-add all markers.
        reportById = {};
        reports.forEach(report => {
          reportById[String(report.report_id)] = report;
        });
        return;
      }
      clearMarkers();
      reportById = {};
      const bounds = [];
      const reportsToShow = isResponderPage()
        ? reports
            .slice()
            .sort((a, b) => Date.parse(String(b.date_time)) - Date.parse(String(a.date_time)))
            .slice(0, 1)
        : reports;

      reportsToShow.forEach(report => {
        reportById[String(report.report_id)] = report;
        const lat = Number(report.latitude);
        const lng = Number(report.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          addMarker(report);
          bounds.push([lat, lng]);
        }
      });
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [24, 24] });
      }
    }
  } catch (error) {
    console.error('Error loading reports on map:', error);
  }
}

window.loadReportsOnMap = loadReportsOnMap;

function buildReportPopup(report) {
  return `
    <div>
      <h3>${report.accident_type}</h3>
      <p><strong>Reported by:</strong> ${report.citizen_name}</p>
      <p><strong>Phone:</strong> ${report.citizen_phone}</p>
    </div>
  `;
}

// Add marker for a report
function addMarker(report) {
  const position = [parseFloat(report.latitude), parseFloat(report.longitude)];

  const marker = L.marker(position).addTo(map);

  marker.bindPopup(buildReportPopup(report));

  markers.push(marker);
  markerByReportId[String(report.report_id)] = marker;
}

// Clear all markers
function clearMarkers() {
  markers.forEach(marker => map.removeLayer(marker));
  markers = [];
  markerByReportId = {};
  if (selectedMarker) {
    map.removeLayer(selectedMarker);
    selectedMarker = null;
  }

  if (routeControl) {
    map.removeControl(routeControl);
    routeControl = null;
  }
  if (routeFallback) {
    map.removeLayer(routeFallback);
    routeFallback = null;
  }
}

function clearMapOverlays() {
  if (!map) return;
  map.closePopup();
  map.eachLayer((layer) => {
    if (baseTileLayer && layer === baseTileLayer) {
      return;
    }
    // Keep only the base tile layer.
    map.removeLayer(layer);
  });
}

async function getCurrentPosition() {
  return await new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      resolve,
      reject,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
}

async function drawRouteToReport(reportLat, reportLng, startLat, startLng) {
  if (!window.L || !L.Routing) {
    console.error('Leaflet Routing Machine is not loaded');
    return;
  }

  try {
    const hasExplicitStart = startLat !== null && startLat !== undefined
      && startLng !== null && startLng !== undefined
      && Number.isFinite(Number(startLat)) && Number.isFinite(Number(startLng));

    let from = null;
    if (hasExplicitStart) {
      from = L.latLng(Number(startLat), Number(startLng));
    } else {
      const position = await getCurrentPosition();
      from = L.latLng(position.coords.latitude, position.coords.longitude);
    }
    const to = L.latLng(reportLat, reportLng);
    console.log('Routing from:', from.lat, from.lng, 'to:', to.lat, to.lng);

    if (routeControl) {
      map.removeControl(routeControl);
    }

    routeControl = L.Routing.control({
      waypoints: [from, to],
      routeWhileDragging: false,
      addWaypoints: false,
      draggableWaypoints: false,
      fitSelectedRoutes: true,
      showAlternatives: false,
      lineOptions: {
        styles: [{ color: '#0066ff', weight: 6, opacity: 0.9 }]
      },
      router: L.Routing.osrmv1({
        serviceUrl: `${API_ORIGIN}/osrm/route/v1`
      })
    }).addTo(map);

    routeControl.on('routingerror', (event) => {
      const details = event?.error || event;
      console.error('Routing error:', details);
      if (routeControl) {
        map.removeControl(routeControl);
        routeControl = null;
      }
      // Fallback: draw a straight line so responders still see direction.
      routeFallback = L.polyline([from, to], {
        color: '#ff6b00',
        weight: 5,
        opacity: 0.9,
        dashArray: '8 6'
      }).addTo(map);
      if (typeof showMessage === 'function') {
        showMessage('Routing service unavailable. Showing direct path.', 'error');
      }
    });
  } catch (error) {
    console.error('Error creating route:', error);
    if (from && to) {
      routeFallback = L.polyline([from, to], {
        color: '#ff6b00',
        weight: 5,
        opacity: 0.9,
        dashArray: '8 6'
      }).addTo(map);
      if (typeof showMessage === 'function') {
        showMessage('Routing failed. Showing direct path.', 'error');
      }
    }
  }
}

// Focus map on selected report location from responder dashboard
async function focusReportOnMap(reportId, latitude, longitude, explicitStartLat, explicitStartLng) {
  if (!map) return;

  const reportKey = String(reportId);
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return;
  }

  // Keep only one location visible when "View on Map" is used.
  isFocusedView = true;
  clearMapOverlays();
  clearMarkers();

  selectedMarker = L.marker([lat, lng]).addTo(map);
  const report = reportById[reportKey];
  const hasExplicitStart = explicitStartLat !== null && explicitStartLat !== undefined
    && explicitStartLng !== null && explicitStartLng !== undefined
    && Number.isFinite(Number(explicitStartLat)) && Number.isFinite(Number(explicitStartLng));

  const responderLat = hasExplicitStart ? Number(explicitStartLat) : Number(report?.responder_lat);
  const responderLng = hasExplicitStart ? Number(explicitStartLng) : Number(report?.responder_lng);
  if (report) {
    selectedMarker.bindPopup(buildReportPopup(report)).openPopup();
  }
  map.setView([lat, lng], 16);
  await drawRouteToReport(lat, lng, responderLat, responderLng);
}

window.focusReportOnMap = focusReportOnMap;

// Center map on user's location
function centerOnUser() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLocation = [position.coords.latitude, position.coords.longitude];
        map.setView(userLocation, 15);
      },
      (error) => {
        console.error('Error getting user location:', error);
      }
    );
  }
}

// Initialize map when page loads
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('map')) {
    initMap();
  }
});
