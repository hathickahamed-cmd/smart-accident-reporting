class AccidentReport {
  constructor(db) {
    this.db = db;
  }

  async create(reportData) {
    const {
      citizen_id,
      latitude,
      longitude,
      accident_type,
      description = null,
      date_time
    } = reportData;

    const [result] = await this.db.execute(
      'INSERT INTO accident_reports (citizen_id, latitude, longitude, accident_type, description, date_time) VALUES (?, ?, ?, ?, ?, ?)',
      [citizen_id, latitude, longitude, accident_type, description, date_time]
    );

    return result.insertId;
  }

  async findAll() {
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      ORDER BY ar.created_at DESC
    `);
    return rows;
  }

  async findById(id) {
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      WHERE ar.report_id = ?
    `, [id]);
    return rows[0];
  }

  async findByStatus(status) {
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      WHERE ar.status = ?
      ORDER BY ar.created_at DESC
    `, [status]);
    return rows;
  }

  async updateStatus(reportId, status) {
    await this.db.execute(
      'UPDATE accident_reports SET status = ? WHERE report_id = ?',
      [status, reportId]
    );
  }

  async findByCitizenId(citizenId) {
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      WHERE ar.citizen_id = ?
      ORDER BY ar.created_at DESC
    `, [citizenId]);
    return rows;
  }

  async findAllWithMyStatus(userId) {
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone, rs.response_id, rs.current_status as my_status, rs.responder_role
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      LEFT JOIN response_status rs ON ar.report_id = rs.report_id AND rs.responder_id = ?
      ORDER BY ar.created_at DESC
    `, [userId]);
    return rows;
  }

  async findAssignedToResponder(userId) {
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone, rs.response_id, rs.current_status as my_status, rs.responder_role
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      JOIN response_status rs ON ar.report_id = rs.report_id AND rs.responder_id = ?
      ORDER BY ar.created_at DESC
    `, [userId]);
    return rows;
  }

  async findAssignedToResponderWithinRadius(userId, responderLat, responderLng, radiusKm = 5) {
    const [rows] = await this.db.execute(`
      SELECT
        ar.*,
        u.name as citizen_name,
        u.phone as citizen_phone,
        rs.response_id,
        rs.current_status as my_status,
        rs.responder_role,
        ? AS responder_lat,
        ? AS responder_lng,
        (6371 * acos(
          cos(radians(?)) * cos(radians(ar.latitude)) * cos(radians(ar.longitude) - radians(?)) +
          sin(radians(?)) * sin(radians(ar.latitude))
        )) AS distance_km
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      JOIN response_status rs ON ar.report_id = rs.report_id AND rs.responder_id = ?
      HAVING distance_km <= ?
      ORDER BY ar.created_at DESC
    `, [responderLat, responderLng, responderLat, responderLng, responderLat, userId, radiusKm]);
    return rows;
  }

  async findNearestReports(lat, lng, radiusKm = 10) {
    // Haversine formula for distance calculation
    const [rows] = await this.db.execute(`
      SELECT ar.*, u.name as citizen_name, u.phone as citizen_phone,
      (6371 * acos(cos(radians(?)) * cos(radians(ar.latitude)) * cos(radians(ar.longitude) - radians(?)) + sin(radians(?)) * sin(radians(ar.latitude)))) AS distance
      FROM accident_reports ar
      JOIN users u ON ar.citizen_id = u.user_id
      WHERE ar.status IN ('reported', 'police_assigned', 'ambulance_assigned')
      HAVING distance < ?
      ORDER BY distance ASC
    `, [lat, lng, lat, radiusKm]);
    return rows;
  }
}

module.exports = AccidentReport;
