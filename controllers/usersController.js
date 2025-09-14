const db = require('../db');

exports.createUser = (req, res) => {
  const { username, password, role } = req.body;

  const checkSql = 'SELECT * FROM users WHERE username = ?';
  db.query(checkSql, [username], (err, results) => {
    if (err) return res.status(500).json({ error: 'Greška u bazi' });
    if (results.length > 0) {
      return res.status(409).json({ error: 'Korisničko ime već postoji.' }); 
    }

    const insertSql = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
    db.query(insertSql, [username, password, role || 'user'], (err2, result) => {
      if (err2) return res.status(500).json({ error: 'Greška kod unosa' });
      res.status(201).json({ message: 'Korisnik dodan!' });
    });
  });
};


exports.deleteUser = (req, res) => {
  const userId = req.params.id;
  db.query('DELETE FROM users WHERE id = ?', [userId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Korisnik obrisan' });
  });
};

exports.loginUser = (req, res) => {
  const { username, password } = req.body;
  const sql = 'SELECT * FROM users WHERE username = ? AND password = BINARY ?';

  db.query(sql, [username, password], (err, results) => {
    if (err) return res.status(500).json({ success: false, error: err });
    if (results.length === 0) {
      return res.status(401).json({ success: false, message: 'Neispravno korisničko ime ili lozinka' });
    }

    const user = results[0];
    res.json({ success: true, message: 'Prijava uspješna!', user });
  });
};


exports.getAllUsers = (req, res) => {
  const role = req.headers['x-user-role'];
  if (role !== 'admin') return res.status(403).json({ message: 'Zabranjeno' });

  db.query('SELECT id, username AS name, role FROM users', (err, result) => {
    if (err) return res.status(500).json({ error: 'Greška u bazi' });
    res.json(result);
  });
};
