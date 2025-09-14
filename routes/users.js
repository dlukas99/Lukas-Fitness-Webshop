const express = require('express');
const router = express.Router();
const userController = require('../controllers/usersController');

router.post('/', userController.createUser);

router.post('/login', userController.loginUser);

router.get('/', userController.getAllUsers);

router.delete('/:id', userController.deleteUser);

module.exports = router;

