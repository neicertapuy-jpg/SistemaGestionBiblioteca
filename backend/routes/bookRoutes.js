const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');

// Rutas de libros
router.get('/', bookController.getBooks);
router.get('/:id', bookController.getBookById);
router.post('/', bookController.createBook);
router.put('/:id', bookController.updateBook);
router.delete('/:id', bookController.deleteBook);

module.exports = router;
