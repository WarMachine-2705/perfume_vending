require('dotenv').config();
const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
const bodyParser = require('body-parser');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// perfumes list
const perfumes = [
  { id: 1, name: "Fresh Aqua", price: 99 },
  { id: 2, name: "Mystic Woods", price: 149 },
  { id: 3, name: "Citrus Bliss", price: 129 },
  { id: 4, name: "Oriental Spice", price: 199 }
];

// get perfumes
app.get('/api/perfumes', (_req, res) => {
  res.json(perfumes);
});

// create Razorpay order
app.post('/api/create-order', async (req, res) => {
  const { perfumeId } = req.body;
  const perfume = perfumes.find(p => p.id === perfumeId);
  if (!perfume) {
    return res.status(400).json({ error: "Invalid perfume" });
  }
  const options = {
    amount: perfume.price * 100,
    currency: 'INR',
    receipt: `receipt_${Math.random().toString(36).substr(2,9)}`
  };
  try {
    const order = await razorpay.orders.create(options);
    res.json({ order, key: process.env.RAZORPAY_KEY_ID, perfume });
  } catch (err) {
    res.status(500).json({ error: "Razorpay order creation failed", details: err.message });
  }
});

// verify payment and log transaction
app.post('/api/verify-payment', async (req, res) => {
  const { orderId, perfumeId, paymentId, paymentStatus } = req.body;
  if (paymentStatus !== 'paid') {
    return res.status(400).json({ error: "Payment not completed" });
  }
  try {
    const result = await pool.query(
      'INSERT INTO transactions (order_id, perfume_id, payment_id, payment_status) VALUES ($1, $2, $3, $4) RETURNING *',
      [orderId, perfumeId, paymentId, paymentStatus]
    );
    res.json({ success: true, transaction: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

// Example for DB creation:
app.get('/api/setup', async (_req, res) => {
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      order_id VARCHAR(100),
      perfume_id INT,
      payment_id VARCHAR(100),
      payment_status VARCHAR(20),
      created_at TIMESTAMP DEFAULT NOW()
    )`);
    res.send("DB setup done");
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(5000, () => console.log("Backend running on port 5000"));
