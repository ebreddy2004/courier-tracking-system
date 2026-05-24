const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

async function initDb() {
  const db = await open({
    filename: path.join(__dirname, 'database.sqlite'),
    driver: sqlite3.Database
  });

  // Enforce relational tracking constraints
  await db.get('PRAGMA foreign_keys = ON');

  // 1. Users Matrix Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT CHECK(role IN ('Customer', 'Delivery Agent', 'Branch Manager', 'Admin')) NOT NULL
    )
  `);

  // 2. Shipment Categories Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS shipment_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      price_per_kg REAL NOT NULL,
      delivery_speed TEXT NOT NULL,
      weight_limit REAL NOT NULL
    )
  `);

  // 3. Shipments Core Manifest Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tracking_id TEXT UNIQUE NOT NULL,
      category_id INTEGER NOT NULL,
      sender_name TEXT NOT NULL,
      sender_address TEXT NOT NULL,
      receiver_name TEXT NOT NULL,
      receiver_address TEXT NOT NULL,
      weight REAL NOT NULL,
      status TEXT CHECK(status IN ('Booked', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Returned')) DEFAULT 'Booked',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (category_id) REFERENCES shipment_categories(id)
    )
  `);

  // 4. Tracking Audit Logs Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS tracking_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      location TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
    )
  `);

  // 5. Invoices Automation Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER UNIQUE NOT NULL,
      amount REAL NOT NULL,
      issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
    )
  `);

  // Auto-Seed Data if empty
  const userCheck = await db.get('SELECT COUNT(*) as count FROM users');
  if (userCheck.count === 0) {
    await db.run("INSERT INTO users (name, email, role) VALUES ('Alice Smith', 'alice@courier.com', 'Admin')");
    await db.run("INSERT INTO users (name, email, role) VALUES ('Charlie Driver', 'charlie@courier.com', 'Delivery Agent')");
    
    await db.run("INSERT INTO shipment_categories (name, price_per_kg, delivery_speed, weight_limit) VALUES ('Standard Delivery', 5.0, '3-5 Days', 20.0)");
    await db.run("INSERT INTO shipment_categories (name, price_per_kg, delivery_speed, weight_limit) VALUES ('Express Saver', 12.5, '1-2 Days', 15.0)");
  }

  return db;
}

module.exports = { initDb };