# Smart Accident Reporting System – Documentation

## 1. Abstract
Smart Accident Reporting System is a web and mobile application designed to allow citizens to report accidents quickly, and enable responders (police and ambulance) to track, manage, and respond in real-time. The system supports location reporting, live status updates, routing assistance, and role-based dashboards.

## 2. Objectives
1. Allow citizens to report accidents with location details.
2. Provide real-time updates to police and ambulance responders.
3. Display accident locations on a live map.
4. Enable routing support and response tracking.
5. Provide secure login and role-based dashboards.

## 3. Technologies Used
- Frontend: HTML5, CSS3, JavaScript
- Mobile App: Capacitor, Android Studio
- Backend: Node.js, Express.js
- Database: MySQL
- Maps and Routing: Leaflet.js, OSRM
- Real-Time: Socket.IO
- Hosting: Railway (Backend + Database)

## 4. System Architecture
- Client: Web browser and Android APK
- Server: Node.js + Express REST API
- Database: MySQL
- Maps: Leaflet + OSRM Routing
- Real-Time Updates: Socket.IO

## 5. Modules
- Citizen Module: accident reporting, location capture, status view
- Police Module: assigned cases, map view, response tracking
- Ambulance Module: assigned cases, map view, response tracking
- Admin/Backend: data storage, user management, real-time updates

## 6. Functional Requirements
- User registration and login
- Role-based access (Citizen/Police/Ambulance)
- Accident reporting with location
- Real-time case updates
- Map view with routing support
- Status updates (Assigned/En Route/On Scene/Completed)

## 7. Non-Functional Requirements
- Responsive design
- Secure authentication
- Fast API response
- Real-time reliability
- Mobile compatibility

## 8. Installation and Setup
1. Install Node.js and npm.
2. Run `npm install`.
3. Configure `.env`.
4. Run backend: `npm start`.
5. Open web app in browser.
6. For Android: `npm run android:sync` then build APK in Android Studio or with Gradle.

## 9. Database Design (Tables)
- users
- accident_reports
- response_status

## 10. Testing
- Functional testing on web browser
- APK tested on Android emulator and real device
- API tested with valid and invalid inputs

## 11. Conclusion
The Smart Accident Reporting System provides an integrated platform for citizens and responders, improving communication, response speed, and accident management through web and mobile technology.

## Appendix A: Railway Usage Checklist
# Railway Usage Checklist (Weekly)

## Quick Steps
1. Open Railway dashboard.
2. Click your workspace name (top left).
3. Open the Usage page.
4. Note the Days left estimate.

## How to Read It
- Stable or increasing days left = safe.
- Dropping fast = reduce usage.

## If Usage Is Dropping
- Keep Serverless ON.
- Test in short sessions only.
- Avoid repeated routing and map calls.
- Close the app when not testing.
- Remove unused services.

