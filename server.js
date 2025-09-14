const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public')); 

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/start.html');
});

const userRoutes     = require('./routes/users');
const productRoutes  = require('./routes/products');
const cartRoutes     = require('./routes/cart');
const orderRoutes    = require('./routes/orders');
const wishlistRoutes = require('./routes/wishlist');

app.use('/api/users',     userRoutes);
app.use('/api/orders',    orderRoutes);
app.use('/api/cart',      cartRoutes);
app.use('/api/wishlist',  wishlistRoutes);
app.use('/api/products',  productRoutes);  
app.use('/api/search',    productRoutes);  

app.listen(3000, () => {
  console.log('Server radi na http://localhost:3000');
});

