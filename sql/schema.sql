-- Smart Accident Reporting System Database Schema

-- Create database
CREATE DATABASE IF NOT EXISTS smart_accident_reporting;
USE smart_accident_reporting;

-- Users table
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password VARCHAR(255) NOT NULL,
    role ENUM('citizen', 'police', 'ambulance') NOT NULL,
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Accident reports table
CREATE TABLE accident_reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    citizen_id INT NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accident_type VARCHAR(50) NOT NULL,
    description TEXT,
    date_time DATETIME NOT NULL,
    status ENUM('reported', 'police_assigned', 'ambulance_assigned', 'responding', 'resolved') DEFAULT 'reported',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (citizen_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Response status table
CREATE TABLE response_status (
    response_id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    responder_id INT NOT NULL,
    responder_role ENUM('police', 'ambulance') NOT NULL,
    current_status ENUM('assigned', 'en_route', 'on_scene', 'transporting', 'completed') NOT NULL,
    updated_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (report_id) REFERENCES accident_reports(report_id) ON DELETE CASCADE,
    FOREIGN KEY (responder_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_accident_reports_status ON accident_reports(status);
CREATE INDEX idx_accident_reports_location ON accident_reports(latitude, longitude);
CREATE INDEX idx_response_status_report ON response_status(report_id);
