# Smart Accident Reporting System - Project Overview

## 1. Abstract
Smart Accident Reporting System is a web and Android-ready application that helps citizens report accidents and enables police and ambulance responders to track and update response status in real time. The system provides role-based dashboards, live updates using Socket.IO, and map-based visualization with routing. It is implemented with Node.js/Express, MySQL, and a static frontend, then packaged for Android with Capacitor.

## 2. Problem Statement
Emergency response systems often suffer from delayed reporting, lack of real-time status visibility, and poor location accuracy. This project provides a unified system for accident reporting and live responder coordination.

## 3. Objectives
- Provide a simple citizen interface to report accidents with GPS location.
- Assign and track responder status updates in real time.
- Show accident locations and routing to responders on a map.
- Support Android deployment without rewriting the frontend.

## 4. Scope
- Web frontend with role-based dashboards.
- Backend API for authentication, reporting, and status updates.
- Real-time updates via Socket.IO.
- Mapping using Leaflet and OpenStreetMap tiles.
- Routing via OSRM through a backend proxy.
- Android packaging using Capacitor.

## 5. Features
- Role-based login (Citizen, Police, Ambulance).
- Accident reporting with GPS coordinates.
- Real-time notifications and status updates.
- Map view for responders.
- Routing from responder location to incident location.
- MySQL persistence for users, reports, and status history.

## 6. Technology Stack
- Backend: Node.js, Express.js, MySQL, Socket.IO
- Frontend: HTML, CSS, JavaScript
- Auth: JWT
- Maps: Leaflet + OpenStreetMap tiles
- Routing: OSRM via server proxy
- Android: Capacitor (WebView)

## 7. System Architecture
Client (Web/Android WebView)
  -> REST API (Express)
  -> Socket.IO (real-time events)
  -> MySQL database
  -> OSRM routing server (proxied by backend)

## 8. Key Modules
- Authentication: register/login, JWT token handling.
- Reports: create, list, and view accident reports.
- Status: responders update en-route / on-scene / completed.
- Map: render report markers and route paths for responders.

## 9. API Endpoints (Core)
- POST /api/auth/register
- POST /api/auth/login
- POST /api/reports
- GET /api/reports
- PUT /api/status/:responseId
- GET /api/status/report/:reportId

## 10. Database Overview
Tables:
- users (id, name, email, phone, password, role, location)
- accident_reports (id, citizen_id, type, time, lat/lng, status)
- response_status (id, report_id, responder_id, status, timestamps)

## 11. Android Packaging Notes
- Android app uses Capacitor to host the same web frontend.
- API base is configured for emulator using 10.0.2.2.
- For real devices, API base must use the host machine LAN IP or a hosted backend.

## 12. Configuration
Environment variables:
- DB_HOST, DB_USER, DB_PASSWORD, DB_NAME
- JWT_SECRET
- PORT
- OSRM_BASE_URL (e.g., https://router.project-osrm.org)

## 13. How To Run (Development)
1. Configure MySQL and .env
2. npm install
3. npm start
4. Open http://localhost:3000

## 14. Limitations
- Requires network connectivity for real-time updates and routing.
- Public OSRM server has rate limits and no SLA.
- Real device testing requires backend hosted or reachable over LAN.

## 15. Future Improvements
- Offline caching for maps and reports.
- Advanced dispatch logic (closest responder by live GPS).
- Incident media attachments (photos/videos).
