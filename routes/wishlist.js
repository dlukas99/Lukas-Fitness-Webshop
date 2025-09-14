const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/:userId', (req, res) => {
  const { userId } = req.params;

  const sql = `
    SELECT w.id AS wishlist_item_id,
           w.user_id,
           w.product_id,
           w.quantity,
           p.name,
           p.price,
           p.description,
           p.image_url
    FROM wishlist_items w
    JOIN products p ON p.id = w.product_id
    WHERE w.user_id = ?
    ORDER BY w.created_at DESC
  `;

  db.query(sql, [userId], (err, rows) => {
    if (err) return res.status(500).json({ error: err });
    res.json(rows);
  });
});

router.post('/add', (req, res) => {
  const { user_id, product_id, quantity = 1 } = req.body;

  const sql = `
    INSERT INTO wishlist_items (user_id, product_id, quantity)
    VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)
  `;

  db.query(sql, [user_id, product_id, quantity], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.status(201).json({ message: 'Proizvod dodan u wishlist.' });
  });
});

router.delete('/:userId/:productId', (req, res) => {
  const { userId, productId } = req.params;
  const sql = 'DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?';
  db.query(sql, [userId, productId], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Proizvod uklonjen iz wishliste.' });
  });
});

router.post('/:userId/move-to-cart/:productId', (req, res) => {
  const { userId, productId } = req.params;

  db.query(
    'SELECT quantity FROM wishlist_items WHERE user_id = ? AND product_id = ?',
    [userId, productId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err });
      if (!rows.length) {
        return res.status(404).json({ message: 'Proizvod nije u wishlisti.' });
      }

      const quantity = rows[0].quantity;
      const insertCart = 'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)';
      db.query(insertCart, [userId, productId, quantity], (err2) => {
        if (err2) return res.status(500).json({ error: err2 });
        const del = 'DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?';
        db.query(del, [userId, productId], (err3) => {
          if (err3) return res.status(500).json({ error: err3 });
          res.json({ message: 'Proizvod prebačen u košaricu.' });
        });
      });
    }
  );
});

module.exports = router;
