-- Seed data for Smart Accident Reporting System

USE smart_accident_reporting;

-- Insert sample users
INSERT INTO users (name, email, phone, password, role, location_lat, location_lng) VALUES
('John Citizen', 'john@example.com', '1234567890', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'citizen', 40.7128, -74.0060),
('Jane Citizen', 'jane@example.com', '1234567891', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'citizen', 34.0522, -118.2437),
('Officer Smith', 'smith@police.com', '1234567892', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'police', 40.7589, -73.9851),
('Officer Johnson', 'johnson@police.com', '1234567893', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'police', 34.0522, -118.2437),
('Medic Brown', 'brown@ambulance.com', '1234567894', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ambulance', 40.7589, -73.9851),
('Medic Davis', 'davis@ambulance.com', '1234567895', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ambulance', 34.0522, -118.2437);

-- Note: Passwords are hashed examples. In real use, hash them properly with bcrypt.

-- Insert sample accident reports
INSERT INTO accident_reports (citizen_id, latitude, longitude, accident_type, description, date_time, status) VALUES
(1, 40.7128, -74.0060, 'Car Accident', 'Two cars collided at intersection', '2023-10-01 14:30:00', 'reported'),
(2, 34.0522, -118.2437, 'Pedestrian Accident', 'Person hit by vehicle', '2023-10-02 09:15:00', 'police_assigned');

-- Insert sample response statuses
INSERT INTO response_status (report_id, responder_id, responder_role, current_status, notes) VALUES
(1, 3, 'police', 'en_route', 'Heading to scene'),
(1, 5, 'ambulance', 'assigned', 'Preparing ambulance'),
(2, 4, 'police', 'on_scene', 'Assessing situation'),
(2, 6, 'ambulance', 'transporting', 'Victim en route to hospital');
