const mysql = require('mysql2');

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'fitness_webshop'
});

connection.connect(err => {
    if (err) throw err;
    console.log('Spojen na MySQL bazu!');
});

module.exports = connection;
