class User {
    constructor(db) {
        this.db = db;
    }

    async findByEmail(email) {
        const [rows] = await this.db.promise().query(
            "SELECT * FROM users WHERE email = ?",
            [email]
        );
        return rows[0];   // ✅ very important
    }

    async create({ name, email, password }) {
        await this.db.promise().query(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            [name, email, password]
        );
    }
}

module.exports = User;