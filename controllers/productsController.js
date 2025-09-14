const db = require('../db');

exports.addProduct = (req, res) => {
  const { name, description, price, image_url, category, subcategory } = req.body;

  const sql = `
    INSERT INTO products 
    (name, description, price, image_url, category, subcategory)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(sql, [name, description, price, image_url, category, subcategory], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.status(201).json({ message: 'Proizvod dodan!' });
  });
};

exports.getAllProducts = (req, res) => {
  db.query('SELECT * FROM products', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
};


