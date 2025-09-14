const express = require('express');
const router = express.Router();
const db = require('../db');


router.post('/', (req, res) => {
  const { user_id, product_id, quantity } = req.body;
  const sql = 'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)';
  db.query(sql, [user_id, product_id, quantity || 1], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.status(201).json({ message: 'Proizvod dodan u košaricu!' });
  });
});


router.get('/:userId', (req, res) => {
  const userId = req.params.userId;
  const sql = `
    SELECT c.id AS cart_item_id, p.id AS product_id, p.name AS product_name, p.description, p.price, c.quantity
    FROM cart_items c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `;
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});


router.delete('/:cartItemId', (req, res) => {
  const cartItemId = req.params.cartItemId;
  db.query('DELETE FROM cart_items WHERE id = ?', [cartItemId], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Stavka uklonjena iz košarice.' });
  });
});


router.post('/:userId/checkout', (req, res) => {
  const userId = req.params.userId;
  db.query('SELECT * FROM cart_items WHERE user_id = ?', [userId], (err, cartItems) => {
    if (err) return res.status(500).json({ error: err });
    if (!cartItems.length) return res.status(400).json({ message: 'Košarica je prazna.' });

    const productIds = cartItems.map(i => i.product_id);
    const placeholders = productIds.map(() => '?').join(',');
    const priceQuery = `SELECT id, price FROM products WHERE id IN (${placeholders})`;

    db.query(priceQuery, productIds, (err, productData) => {
      if (err) return res.status(500).json({ error: err });

      const priceMap = {};
      productData.forEach(p => priceMap[p.id] = p.price);

      const total = cartItems.reduce((sum, item) => sum + priceMap[item.product_id] * item.quantity, 0);

      db.query('INSERT INTO orders (user_id, total_price) VALUES (?, ?)', [userId, total], (err, result) => {
        if (err) return res.status(500).json({ error: err });

        const orderId = result.insertId;
        const values = cartItems.map(item => [orderId, item.product_id, item.quantity]);

        db.query('INSERT INTO order_items (order_id, product_id, quantity) VALUES ?', [values], (err) => {
          if (err) return res.status(500).json({ error: err });

          db.query('DELETE FROM cart_items WHERE user_id = ?', [userId], (err) => {
            if (err) return res.status(500).json({ error: err });
            res.json({ message: 'Narudžba uspješno kreirana!' });
          });
        });
      });
    });
  });
});

router.get('/:userId/orders', (req, res) => {
  const userId = req.params.userId;
  const sql = `
    SELECT o.id AS order_id, o.total_price, o.created_at,
           p.name, p.price, oi.quantity
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    JOIN products p ON oi.product_id = p.id
    WHERE o.user_id = ?
    ORDER BY o.created_at DESC
  `;
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});


router.get('/all', (req, res) => {
  const role = req.headers['x-user-role'];

  if (role !== 'admin') {
    return res.status(403).json({ message: 'Zabranjen pristup: samo admin može vidjeti sve narudžbe.' });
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

router.put('/:cartItemId', (req, res) => {
  const cartItemId = req.params.cartItemId;
  const { quantity } = req.body;

  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'Neispravna količina.' });
  }

  const sql = 'UPDATE cart_items SET quantity = ? WHERE id = ?';
  db.query(sql, [quantity, cartItemId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Količina ažurirana.' });
  });
});



module.exports = router;
