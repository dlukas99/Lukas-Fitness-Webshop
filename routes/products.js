const express = require('express');
const router = express.Router();
const productController = require('../controllers/productsController');
const db = require('../db'); // ✅ OVO JE NEDOSTAJALO

// Dodavanje proizvoda
router.post('/', productController.addProduct);

// Dohvaćanje svih proizvoda
router.get('/', productController.getAllProducts);

// Brisanje proizvoda
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  db.query('DELETE FROM products WHERE id = ?', [id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Greška prilikom brisanja proizvoda.' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Proizvod nije pronađen.' });
    }

    res.status(200).json({ message: 'Proizvod je uspješno obrisan.' });
  });
});

// 🔍 Pretraga proizvod
router.get('/search', (req, res) => {
  const q = req.query.q?.trim().toLowerCase();

  if (!q) return res.json([]);

  const likeTerm = `%${q}%`;

  const sql = `
    SELECT * FROM products
    WHERE LOWER(name) LIKE ?
       OR LOWER(category) LIKE ?
       OR LOWER(subcategory) LIKE ?
  `;

  db.query(sql, [likeTerm, likeTerm, likeTerm], (err, results) => {
    if (err) {
      console.error('Greška u /api/products/search:', err);
      return res.status(500).json({ error: 'Greška u pretrazi.' });
    }

    res.json(results);
  });
});




module.exports = router;
