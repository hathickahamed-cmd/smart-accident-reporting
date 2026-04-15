class ResponseStatus {
  constructor(db) {
    this.db = db;
  }

  async create(statusData) {
    const { report_id, responder_id, responder_role, current_status, notes } = statusData;

    const [result] = await this.db.execute(
      'INSERT INTO response_status (report_id, responder_id, responder_role, current_status, notes) VALUES (?, ?, ?, ?, ?)',
      [report_id, responder_id, responder_role, current_status, notes]
    );

    return result.insertId;
  }

  async findByReportId(reportId) {
    const [rows] = await this.db.execute(`
      SELECT rs.*, u.name as responder_name, u.phone as responder_phone
      FROM response_status rs
      JOIN users u ON rs.responder_id = u.user_id
      WHERE rs.report_id = ?
      ORDER BY rs.updated_time DESC
    `, [reportId]);
    return rows;
  }

  async findByResponderId(responderId) {
    const [rows] = await this.db.execute(`
      SELECT rs.*, ar.latitude, ar.longitude, ar.accident_type, ar.description, ar.date_time,
             u.name as citizen_name, u.phone as citizen_phone
      FROM response_status rs
      JOIN accident_reports ar ON rs.report_id = ar.report_id
      JOIN users u ON ar.citizen_id = u.user_id
      WHERE rs.responder_id = ?
      ORDER BY rs.updated_time DESC
    `, [responderId]);
    return rows;
  }

  async updateStatus(responseId, status, notes = null) {
    await this.db.execute(
      'UPDATE response_status SET current_status = ?, notes = ? WHERE response_id = ?',
      [status, notes, responseId]
    );
  }

  async findLatestByReportId(reportId) {
    const [rows] = await this.db.execute(`
      SELECT rs.*, u.name as responder_name
      FROM response_status rs
      JOIN users u ON rs.responder_id = u.user_id
      WHERE rs.report_id = ?
      ORDER BY rs.updated_time DESC
      LIMIT 1
    `, [reportId]);
    return rows[0];
  }

  async findById(id) {
    const [rows] = await this.db.execute('SELECT * FROM response_status WHERE response_id = ?', [id]);
    return rows[0];
  }
}

module.exports = ResponseStatus;
