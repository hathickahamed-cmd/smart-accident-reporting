require('dotenv').config();
const mysql = require('mysql2/promise');

async function seed() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'smart_accident_reporting'
    });

    console.log('Connected to database');

    // Insert seed data
    await connection.execute(`
      INSERT INTO users (name, email, phone, password, role, location_lat, location_lng) VALUES
      ('John Citizen', 'john@example.com', '1234567890', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'citizen', 40.7128, -74.0060),
      ('Jane Citizen', 'jane@example.com', '1234567891', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'citizen', 34.0522, -118.2437),
      ('Officer Smith', 'smith@police.com', '1234567892', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'police', 40.7589, -73.9851),
      ('Officer Johnson', 'johnson@police.com', '1234567893', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'police', 34.0522, -118.2437),
      ('Medic Brown', 'brown@ambulance.com', '1234567894', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ambulance', 40.7589, -73.9851),
      ('Medic Davis', 'davis@ambulance.com', '1234567895', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ambulance', 34.0522, -118.2437)
      ON DUPLICATE KEY UPDATE user_id = user_id
    `);

    // Update passwords to be 'password' for testing
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('password', 10);

    await connection.execute(`
      UPDATE users SET password = ?
    `, [hashedPassword]);

    console.log('Seed data inserted');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seed();
