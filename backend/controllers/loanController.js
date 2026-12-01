const crypto = require('crypto');
const db = require('../models/database');

// GET /api/prestamos - Consultar préstamos con filtros opcionales
exports.getLoans = (req, res) => {
  try {
    const { estado, libroId, q } = req.query;
    let loans = db.getAllLoans();

    // Filtro por estado ('ACTIVO' o 'DEVUELTO')
    if (estado && estado.trim() !== '') {
      loans = loans.filter(l => l.estado.toUpperCase() === estado.trim().toUpperCase());
    }

    // Filtro por libro
    if (libroId && libroId.trim() !== '') {
      loans = loans.filter(l => l.libroId === libroId.trim());
    }

    // Búsqueda por texto (usuario, identificación, libro, email)
    if (q && q.trim() !== '') {
      const term = q.toLowerCase().trim();
      loans = loans.filter(l =>
        (l.usuarioNombre && l.usuarioNombre.toLowerCase().includes(term)) ||
        (l.usuarioIdentificacion && l.usuarioIdentificacion.toLowerCase().includes(term)) ||
        (l.usuarioEmail && l.usuarioEmail.toLowerCase().includes(term)) ||
        (l.libroTitulo && l.libroTitulo.toLowerCase().includes(term))
      );
    }

    return res.status(200).json({
      success: true,
      total: loans.length,
      data: loans
    });
  } catch (error) {
    console.error('Error al obtener préstamos:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al consultar préstamos.'
    });
  }
};

// GET /api/prestamos/:id - Detalle de un préstamo
exports.getLoanById = (req, res) => {
  try {
    const { id } = req.params;
    const loan = db.getLoanById(id);

    if (!loan) {
      return res.status(404).json({
        success: false,
        message: `Préstamo con ID "${id}" no encontrado.`
      });
    }

    const book = db.getBookById(loan.libroId);

    return res.status(200).json({
      success: true,
      data: {
        ...loan,
        libroDetalle: book || null
      }
    });
  } catch (error) {
    console.error('Error al obtener préstamo por ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor.'
    });
  }
};

// POST /api/prestamos - Registrar un nuevo préstamo
exports.createLoan = (req, res) => {
  try {
    const {
      libroId,
      usuarioNombre,
      usuarioIdentificacion,
      usuarioEmail,
      diasPrestamo = 14,
      notas = ''
    } = req.body;

    // Validaciones
    if (!libroId || typeof libroId !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'El ID del libro ("libroId") es obligatorio.'
      });
    }

    if (!usuarioNombre || typeof usuarioNombre !== 'string' || usuarioNombre.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'El nombre del usuario ("usuarioNombre") es obligatorio.'
      });
    }

    if (!usuarioIdentificacion || typeof usuarioIdentificacion !== 'string' || usuarioIdentificacion.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'La cédula o identificación del usuario ("usuarioIdentificacion") es obligatoria.'
      });
    }

    // Verificar existencia del libro
    const book = db.getBookById(libroId);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: `El libro con ID "${libroId}" no existe en el catálogo.`
      });
    }

    // Verificar disponibilidad
    if (book.copiasDisponibles <= 0) {
      return res.status(400).json({
        success: false,
        message: `El libro "${book.titulo}" no tiene copias disponibles en este momento (${book.copiasTotales} ejemplares en total, todos en préstamo).`
      });
    }

    const dias = parseInt(diasPrestamo, 10);
    const diasValidos = isNaN(dias) || dias <= 0 ? 14 : dias;

    const fechaAhora = new Date();
    const fechaEstimada = new Date(fechaAhora.getTime() + diasValidos * 24 * 60 * 60 * 1000);

    const newLoan = {
      id: crypto.randomUUID(),
      libroId: book.id,
      libroTitulo: book.titulo,
      usuarioNombre: usuarioNombre.trim(),
      usuarioIdentificacion: usuarioIdentificacion.trim(),
      usuarioEmail: (usuarioEmail && usuarioEmail.trim()) || 'No especificado',
      fechaPrestamo: fechaAhora.toISOString(),
      fechaDevolucionEstimada: fechaEstimada.toISOString(),
      fechaDevolucionReal: null,
      estado: 'ACTIVO',
      notas: (notas && notas.trim()) || `Préstamo por ${diasValidos} días`
    };

    // 1. Guardar el préstamo
    const savedLoan = db.saveLoan(newLoan);

    // 2. Descontar la copia disponible del libro
    db.updateBook(book.id, {
      copiasDisponibles: book.copiasDisponibles - 1
    });

    return res.status(201).json({
      success: true,
      message: `Préstamo registrado con éxito para "${usuarioNombre.trim()}". Disponibilidad restante: ${book.copiasDisponibles - 1} ejemplar(es).`,
      data: savedLoan
    });
  } catch (error) {
    console.error('Error al registrar préstamo:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al registrar el préstamo.'
    });
  }
};

// PUT /api/prestamos/:id/devolver - Gestionar devolución de un préstamo
exports.returnLoan = (req, res) => {
  try {
    const { id } = req.params;
    const loan = db.getLoanById(id);

    if (!loan) {
      return res.status(404).json({
        success: false,
        message: `Préstamo con ID "${id}" no encontrado.`
      });
    }

    if (loan.estado === 'DEVUELTO') {
      return res.status(400).json({
        success: false,
        message: `Este préstamo ya fue marcado como DEVUELTO previamente (Fecha: ${new Date(loan.fechaDevolucionReal).toLocaleString()}).`
      });
    }

    const fechaReal = new Date().toISOString();

    // 1. Actualizar estado del préstamo
    const updatedLoan = db.updateLoan(id, {
      estado: 'DEVUELTO',
      fechaDevolucionReal: fechaReal
    });

    // 2. Reintegrar la copia al inventario del libro
    const book = db.getBookById(loan.libroId);
    let stockActualizado = null;
    if (book) {
      const nuevaDisponibilidad = Math.min(book.copiasTotales, book.copiasDisponibles + 1);
      db.updateBook(book.id, {
        copiasDisponibles: nuevaDisponibilidad
      });
      stockActualizado = nuevaDisponibilidad;
    }

    return res.status(200).json({
      success: true,
      message: `¡Devolución registrada exitosamente! El libro "${loan.libroTitulo}" ahora tiene ${stockActualizado !== null ? stockActualizado : 'inventario actualizado'} ejemplar(es) disponible(s).`,
      data: updatedLoan
    });
  } catch (error) {
    console.error('Error al registrar devolución:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al procesar la devolución.'
    });
  }
};
