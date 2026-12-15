const express = require('express');
const menuItemsController = require('../controllers/menuItemsController');
const verifyToken = require('../middlewares/verifyToken');
const hanyaRole = require('../middlewares/hanyaRole');

const router = express.Router();

// Publik
router.get('/categories', menuItemsController.getCategories);
router.get('/', menuItemsController.getAll);
router.get('/:id', menuItemsController.getById);

// Wajib login: user dan admin
router.post('/', verifyToken, hanyaRole('user', 'admin'), menuItemsController.create);
router.put('/:id', verifyToken, hanyaRole('user', 'admin'), menuItemsController.update);

// Hapus khusus admin
router.delete('/:id', verifyToken, hanyaRole('admin'), menuItemsController.remove);

module.exports = router;
