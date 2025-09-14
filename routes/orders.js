const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/all', (req, res) => {
  const role = req.headers['x-user-role'];
  if (role !== 'admin') {
    return res.status(403).json({ message: 'Pristup odbijen: samo admin može vidjeti sve narudžbe.' });
  }

  const sql = `
    SELECT o.id AS order_id, u.username, o.total_price, o.created_at,
           p.name, p.price, oi.quantity
    FROM orders o
    JOIN users u ON o.user_id = u.id
    JOIN order_items oi ON o.id = oi.order_id
    JOIN products p ON oi.product_id = p.id
    ORDER BY o.created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});

module.exports = router;
