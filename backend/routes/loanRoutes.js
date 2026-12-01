const express = require('express');
const router = express.Router();
const loanController = require('../controllers/loanController');

// Rutas de préstamos
router.get('/', loanController.getLoans);
router.get('/:id', loanController.getLoanById);
router.post('/', loanController.createLoan);
router.put('/:id/devolver', loanController.returnLoan);

module.exports = router;
