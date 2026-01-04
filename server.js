require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
app.use(cors());
app.use(express.json());

// =======================
// PostgreSQL Connection
// =======================
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// =======================
// Initialize Database
// =======================
async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role TEXT CHECK (role IN ('admin', 'customer')) DEFAULT 'customer'
      );

      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        price NUMERIC(10,2) NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        event_id INTEGER REFERENCES events(id),
        quantity INTEGER NOT NULL,
        total_price NUMERIC(10,2) NOT NULL,
        booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      INSERT INTO users (username, email, password, role)
      VALUES ('admin','admin@example.com','123','admin')
      ON CONFLICT DO NOTHING;
    `);

    console.log("✅ Database initialized");
  } catch (err) {
    console.error("❌ DB Init Error:", err);
  } finally {
    client.release();
  }
}

initializeDatabase();

// =======================
// Auth Routes
// =======================
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const { rows } = await pool.query(
      "SELECT id, username, role FROM users WHERE email = $1 AND password = $2",
      [email, password]
    );

    if (rows.length > 0) {
      res.json({
        message: "Login successful",
        user: rows[0],
      });
    } else {
      res.status(401).json({ message: "Invalid credentials" });
    }
  } catch (err) {
    res.status(500).json(err);
  }
});

app.post("/signup", async (req, res) => {
  const { username, email, password } = req.body;

  try {
    await pool.query(
      "INSERT INTO users (username, email, password, role) VALUES ($1,$2,$3,'customer')",
      [username, email, password]
    );
    res.json({ message: "Signup successful" });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({
        message: "Username or Email already exists",
      });
    }
    res.status(500).json(err);
  }
});

// =======================
// Event Routes
// =======================
app.get("/events", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM events");
    res.json(rows);
  } catch (err) {
    res.status(500).json(err);
  }
});

app.post("/events", async (req, res) => {
  const { name, date, price } = req.body;

  try {
    const { rows } = await pool.query(
      "INSERT INTO events (name, date, price) VALUES ($1,$2,$3) RETURNING *",
      [name, date, price]
    );
    res.json({ message: "Event added", event: rows[0] });
  } catch (err) {
    res.status(500).json(err);
  }
});

app.put("/events/:id", async (req, res) => {
  const { id } = req.params;
  const { name, date, price } = req.body;

  try {
    await pool.query(
      "UPDATE events SET name=$1, date=$2, price=$3 WHERE id=$4",
      [name, date, price, id]
    );
    res.json({ message: "Event updated" });
  } catch (err) {
    res.status(500).json(err);
  }
});

app.delete("/events/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query("DELETE FROM events WHERE id=$1", [id]);
    res.json({ message: "Event deleted" });
  } catch (err) {
    res.status(500).json(err);
  }
});

// =======================
// Booking Routes
// =======================
app.post("/book", async (req, res) => {
  const { userId, eventId, quantity, total } = req.body;

  try {
    await pool.query(
      "INSERT INTO bookings (user_id, event_id, quantity, total_price) VALUES ($1,$2,$3,$4)",
      [userId, eventId, quantity, total]
    );
    res.json({ message: "Booking confirmed" });
  } catch (err) {
    res.status(500).json(err);
  }
});

app.get("/bookings/:userId", async (req, res) => {
  const { userId } = req.params;

  try {
    const { rows } = await pool.query(
      `
      SELECT b.id, e.name AS "eventName", e.date AS "eventDate",
             b.quantity, b.total_price AS total
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.user_id = $1
      `,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json(err);
  }
});

app.get("/admin/bookings", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT b.id, u.username, u.email,
             e.name AS "eventName",
             b.quantity, b.total_price AS total,
             b.booking_date
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN events e ON b.event_id = e.id
      ORDER BY b.booking_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json(err);
  }
});

// =======================
const PORT = process.env.PORT || 8082;
app.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
});
  