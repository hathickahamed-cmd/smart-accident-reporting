const bcrypt = require('bcrypt');

class User {
  constructor(db) {
    this.db = db;
  }

  async create(userData) {
    const { name, email, phone = null, password, role = 'citizen', location_lat = null, location_lng = null } = userData;
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await this.db.execute(
      'INSERT INTO users (name, email, phone, password, role, location_lat, location_lng) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, phone, hashedPassword, role, location_lat, location_lng]
    );

    return result.insertId;
  }

  async findByEmail(email) {
    const [rows] = await this.db.execute(
      'SELECT * FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?)) LIMIT 1',
      [email]
    );
    return rows[0];
  }

  async findByLoginIdentifier(identifier) {
    const [rows] = await this.db.execute(
      `SELECT * FROM users
       WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))
          OR LOWER(TRIM(name)) = LOWER(TRIM(?))
          OR phone = ?
       ORDER BY user_id DESC`,
      [identifier, identifier, identifier]
    );
    return rows;
  }

  async findById(id) {
    const [rows] = await this.db.execute('SELECT user_id, name, email, phone, role, location_lat, location_lng FROM users WHERE user_id = ?', [id]);
    return rows[0];
  }

  async findByRole(role) {
    const [rows] = await this.db.execute('SELECT user_id, name, email, phone, location_lat, location_lng FROM users WHERE role = ?', [role]);
    return rows;
  }

  async updateLocation(userId, lat, lng) {
    await this.db.execute(
      'UPDATE users SET location_lat = ?, location_lng = ? WHERE user_id = ?',
      [lat, lng, userId]
    );
  }

  async updatePassword(userId, hashedPassword) {
    await this.db.execute(
      'UPDATE users SET password = ? WHERE user_id = ?',
      [hashedPassword, userId]
    );
  }

  async validatePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
}

module.exports = User;
