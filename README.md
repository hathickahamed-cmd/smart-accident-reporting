# Smart Accident Reporting System

A comprehensive emergency response system that allows citizens to report accidents using GPS location, accident type, and time. The system automatically notifies the nearest police and ambulance services, provides map-based accident tracking, and enables real-time status updates.

## Features

- **Citizen Reporting**: GPS-based accident reporting with real-time location capture
- **Emergency Response**: Automatic assignment of nearest police and ambulance services
- **Real-time Notifications**: Socket.IO-powered live updates for all users
- **Map Integration**: Google Maps for visualizing accident locations
- **Role-based Access**: Separate dashboards for citizens, police, and ambulance personnel
- **Mobile Compatible**: Designed for Android WebView app integration

## Technology Stack

- **Backend**: Node.js, Express.js, MySQL
- **Frontend**: HTML, CSS, JavaScript
- **Real-time**: Socket.IO
- **Authentication**: JWT (JSON Web Tokens)
- **Maps**: Google Maps API
- **Security**: bcrypt for password hashing

## Prerequisites

Before running this application, make sure you have the following installed:

1. **Node.js** (version 14 or higher) - Download from [nodejs.org](https://nodejs.org/)
2. **MySQL** (version 5.7 or higher) - Download from [mysql.com](https://www.mysql.com/)
3. **Git** (optional, for cloning the repository)

## Installation

1. **Clone or Download the Project**
   ```
   git clone <repository-url>
   cd smart-accident-reporting
   ```

2. **Install Dependencies**
   ```
   npm install
   ```

3. **Set up MySQL Database**
   - Create a new MySQL database named `smart_accident_reporting`
   - Run the schema script:
     ```sql
     mysql -u root -p smart_accident_reporting < sql/schema.sql
     ```
   - (Optional) Run the seed data script:
     ```sql
     mysql -u root -p smart_accident_reporting < sql/seed.sql
     ```

4. **Configure Environment Variables**
   - Copy `.env.example` to `.env`
   - Update the following variables in `.env`:
     ```
     DB_HOST=localhost
     DB_USER=your_mysql_username
     DB_PASSWORD=your_mysql_password
     DB_NAME=smart_accident_reporting
     JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
     PORT=3000
     GOOGLE_MAPS_API_KEY=your-google-maps-api-key
     ```

5. **Get Google Maps API Key**
   - Visit [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing
   - Enable the Maps JavaScript API
   - Create credentials (API Key)
   - Add your domain to the API key restrictions (for production)

## Running the Application

1. **Start the Server**
   ```
   npm start
   ```
   The server will start on port 3000 (or the port specified in your `.env` file).

2. **Access the Application**
   - Open your web browser and go to `http://localhost:3000`
   - You'll be redirected to the login page

## Usage

### User Registration and Login

1. **Register**: Click "Register" on the login page and fill in your details
2. **Login**: Use your email and password to log in
3. **Roles**: Choose from Citizen, Police, or Ambulance during registration

### For Citizens

1. **Report Accident**:
   - Fill in accident type and description
   - Set the date and time
   - Click "Get Current Location" to capture GPS coordinates
   - Submit the report

2. **View Reports**: See the status of your submitted reports

### For Police/Ambulance Personnel

1. **View Active Reports**: See all accident reports on the dashboard
2. **Update Status**: Change the status of assigned reports (En Route, On Scene, Completed)
3. **Map View**: Visualize accident locations on Google Maps

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Reports
- `POST /api/reports` - Submit accident report (Citizens only)
- `GET /api/reports` - Get reports (filtered by role)
- `GET /api/reports/:id` - Get specific report

### Status Updates
- `PUT /api/status/:responseId` - Update response status (Police/Ambulance only)
- `GET /api/status/report/:reportId` - Get status for a report
- `GET /api/status/my` - Get my response statuses

## Android App (Capacitor)

This project is now prepared to run as an Android app using Capacitor.

1. **Install/update dependencies**:
   ```
   npm install
   ```

2. **Generate Android project**:
   ```
   npm run android:add
   ```

3. **Sync web assets to Android**:
   ```
   npm run android:sync
   ```

4. **Open in Android Studio**:
   ```
   npm run android:open
   ```

5. **Run on emulator/device** from Android Studio.

### Android API Endpoint Configuration

- Runtime API and Socket.IO URLs are configured in `public/js/config.js`.
- In Android emulator, `10.0.2.2` points to your computer localhost.
- For real devices, replace `10.0.2.2` with your computer LAN IP (example: `http://192.168.1.20:3000`).

### Android Network and Permissions

After generating `android/`:

1. Add internet/location permissions to `android/app/src/main/AndroidManifest.xml`:
   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
   <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
   ```

2. If using `http://` API during development, enable cleartext traffic in `<application ...>`:
   ```xml
   android:usesCleartextTraffic="true"
   ```

## Database Schema

The system uses three main tables:

- `users`: User accounts with roles (citizen, police, ambulance)
- `accident_reports`: Accident reports with location and details
- `response_status`: Response status updates from emergency services

## Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Role-based access control
- Input validation with express-validator
- CORS enabled for cross-origin requests

## Development

For development mode with auto-restart:
```
npm run dev
```

## Troubleshooting

1. **Database Connection Issues**:
   - Ensure MySQL is running
   - Check database credentials in `.env`
   - Verify database name matches

2. **Google Maps Not Loading**:
   - Check API key is valid and has correct restrictions
   - Ensure Maps JavaScript API is enabled

3. **Location Not Working**:
   - Ensure HTTPS in production (location requires secure context)
   - Check browser permissions

4. **Socket.IO Issues**:
   - Ensure port 3000 is not blocked
   - Check firewall settings

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the ISC License.

## Support

For support or questions, please contact the development team.
