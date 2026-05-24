const express = require('express');
const cors = require('cors');
const { initDb } = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

let db;
initDb().then(database => {
  db = database;
  console.log('SQLite Database System Securely Running.');
}).catch(err => {
  console.error('Critical Database connection error:', err);
});

// Helper Function: Generates unique alpha-numeric tracking keys
function generateTrackingId() {
  return 'TRK' + Math.floor(10000000 + Math.random() * 90000000);
}

// REST Route: Create Courier Service Category Tiers
app.post('/api/shipment-categories', async (req, res) => {
  const { name, price_per_kg, delivery_speed, weight_limit } = req.body;
  try {
    const result = await db.run(
      'INSERT INTO shipment_categories (name, price_per_kg, delivery_speed, weight_limit) VALUES (?, ?, ?, ?)',
      [name, parseFloat(price_per_kg), delivery_speed, parseFloat(weight_limit)]
    );
    res.status(201).json({ id: result.lastID, message: 'Category setup updated successfully.' });
  } catch (err) {
    res.status(400).json({ error: 'Category structural name designator conflict.' });
  }
});

// REST Route: List Service Categories
app.get('/api/shipment-categories', async (req, res) => {
  try {
    const categories = await db.all('SELECT * FROM shipment_categories');
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REST Route: Create Waybill Bookings with Weight Threshold Controls
app.post('/api/shipments', async (req, res) => {
  const { category_id, sender_name, sender_address, receiver_name, receiver_address, weight } = req.body;
  try {
    const category = await db.get('SELECT * FROM shipment_categories WHERE id = ?', [category_id]);
    if (!category) return res.status(404).json({ error: 'Selected tracking operational tier not found.' });

    if (parseFloat(weight) > category.weight_limit) {
      return res.status(400).json({ error: `Weight Exception: Package weight exceeds limit threshold of ${category.weight_limit}kg for this tier.` });
    }

    const trackingId = generateTrackingId();
    const result = await db.run(
      `INSERT INTO shipments (tracking_id, category_id, sender_name, sender_address, receiver_name, receiver_address, weight, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Booked')`,
      [trackingId, category_id, sender_name, sender_address, receiver_name, receiver_address, parseFloat(weight)]
    );

    const shipmentId = result.lastID;
    const invoiceAmount = parseFloat(weight) * category.price_per_kg;
    await db.run('INSERT INTO invoices (shipment_id, amount) VALUES (?, ?)', [shipmentId, invoiceAmount]);
    await db.run('INSERT INTO tracking_logs (shipment_id, status, location) VALUES (?, ?, ?)', [shipmentId, 'Booked', sender_address]);

    res.status(201).json({ id: shipmentId, tracking_id: trackingId, invoice_amount: invoiceAmount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REST Route: Fetch All Manifest Shipments
app.get('/api/shipments', async (req, res) => {
  try {
    const rows = await db.all(`
      SELECT s.*, c.name as category_name, i.amount as invoice_amount 
      FROM shipments s 
      JOIN shipment_categories c ON s.category_id = c.id
      LEFT JOIN invoices i ON s.id = i.shipment_id
      ORDER BY s.id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REST Route: Update Transit Nodes and Geolocation Pipelines
app.put('/api/shipments/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status, location } = req.body;
  try {
    const completedAt = status === 'Delivered' ? new Date().toISOString() : null;
    await db.run(
      'UPDATE shipments SET status = ?, completed_at = COALESCE(?, completed_at) WHERE id = ?',
      [status, completedAt, id]
    );
    await db.run('INSERT INTO tracking_logs (shipment_id, status, location) VALUES (?, ?, ?)', [id, status, location]);
    res.json({ message: 'System route tracker status mutated successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REST Route: Scan Tracking Token Progress and Logs
app.get('/api/tracking/:trackingId', async (req, res) => {
  try {
    const shipment = await db.get(`
      SELECT s.*, i.amount as invoice_amount, c.name as category_name
      FROM shipments s
      LEFT JOIN invoices i ON s.id = i.shipment_id
      JOIN shipment_categories c ON s.category_id = c.id
      WHERE s.tracking_id = ?
    `, [req.params.trackingId]);

    if (!shipment) return res.status(404).json({ error: 'Tracking signature matching query returned negative values.' });

    const logs = await db.all('SELECT * FROM tracking_logs WHERE shipment_id = ? ORDER BY timestamp DESC', [shipment.id]);
    res.json({ shipment, logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REST Route: Real-Time Analytical Matrix Metrics
app.get('/api/dashboard/summary', async (req, res) => {
  try {
    const total = await db.get('SELECT COUNT(*) as count FROM shipments');
    const pending = await db.get("SELECT COUNT(*) as count FROM shipments WHERE status NOT IN ('Delivered', 'Returned')");
    const success = await db.get("SELECT COUNT(*) as count FROM shipments WHERE status = 'Delivered'");
    const revenue = await db.get('SELECT SUM(amount) as total_revenue FROM invoices');

    res.json({
      totalShipments: total.count,
      pendingDeliveries: pending.count,
      successfulDeliveries: success.count,
      revenue: revenue.total_revenue || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Logistics Network Server operating on network node address port: ${PORT}`));