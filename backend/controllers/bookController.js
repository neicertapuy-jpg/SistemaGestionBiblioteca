const crypto = require('crypto');
const db = require('../models/database');

// GET /api/libros - Listar libros con filtros opcionales
exports.getBooks = (req, res) => {
  try {
    const { q, disponible, categoria } = req.query;
    let books = db.getAllBooks();

    // Filtro por disponibilidad
    if (disponible !== undefined) {
      if (disponible === 'true') {
        books = books.filter(b => b.copiasDisponibles > 0);
      } else if (disponible === 'false') {
        books = books.filter(b => b.copiasDisponibles === 0);
      }
    }

    // Filtro por categoría
    if (categoria && categoria.trim() !== '') {
      const catLower = categoria.toLowerCase().trim();
      books = books.filter(b => b.categoria && b.categoria.toLowerCase().includes(catLower));
    }

    // Búsqueda por texto (título, autor, ISBN, descripción)
    if (q && q.trim() !== '') {
      const term = q.toLowerCase().trim();
      books = books.filter(b => 
        (b.titulo && b.titulo.toLowerCase().includes(term)) ||
        (b.autor && b.autor.toLowerCase().includes(term)) ||
        (b.isbn && b.isbn.toLowerCase().includes(term)) ||
        (b.categoria && b.categoria.toLowerCase().includes(term))
      );
    }

    return res.status(200).json({
      success: true,
      total: books.length,
      data: books
    });
  } catch (error) {
    console.error('Error al obtener libros:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al consultar libros.'
    });
  }
};

// GET /api/libros/:id - Detalle de un libro y su historial de préstamos
exports.getBookById = (req, res) => {
  try {
    const { id } = req.params;
    const book = db.getBookById(id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: `Libro con ID "${id}" no encontrado.`
      });
    }

    // Obtener préstamos asociados
    const loans = db.getAllLoans().filter(l => l.libroId === id);

    return res.status(200).json({
      success: true,
      data: {
        ...book,
        prestamosAsociados: loans
      }
    });
  } catch (error) {
    console.error('Error al obtener libro por ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor.'
    });
  }
};

// POST /api/libros - Registrar un nuevo libro
exports.createBook = (req, res) => {
  try {
    const {
      titulo,
      autor,
      isbn,
      categoria,
      anioPublicacion,
      editorial,
      descripcion,
      portadaUrl,
      copiasTotales
    } = req.body;

    // Validaciones de campos obligatorios
    if (!titulo || typeof titulo !== 'string' || titulo.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'El campo "titulo" es obligatorio.'
      });
    }

    if (!autor || typeof autor !== 'string' || autor.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'El campo "autor" es obligatorio.'
      });
    }

    if (!isbn || typeof isbn !== 'string' || isbn.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'El campo "isbn" es obligatorio.'
      });
    }

    // Verificar unicidad de ISBN
    const existingBook = db.getBookByIsbn(isbn);
    if (existingBook) {
      return res.status(409).json({
        success: false,
        message: `Ya existe un libro registrado con el ISBN "${isbn}" (${existingBook.titulo}).`
      });
    }

    const copiasNum = parseInt(copiasTotales, 10);
    if (isNaN(copiasNum) || copiasNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El número de copias totales debe ser un entero positivo mayor o igual a 1.'
      });
    }

    const newBook = {
      id: crypto.randomUUID(),
      titulo: titulo.trim(),
      autor: autor.trim(),
      isbn: isbn.trim(),
      categoria: (categoria && categoria.trim()) || 'General',
      anioPublicacion: anioPublicacion ? parseInt(anioPublicacion, 10) : new Date().getFullYear(),
      editorial: (editorial && editorial.trim()) || 'Independiente',
      descripcion: (descripcion && descripcion.trim()) || 'Sin descripción disponible.',
      portadaUrl: (portadaUrl && portadaUrl.trim()) || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
      copiasTotales: copiasNum,
      copiasDisponibles: copiasNum,
      creadoEn: new Date().toISOString()
    };

    const savedBook = db.saveBook(newBook);

    return res.status(201).json({
      success: true,
      message: '¡Libro registrado exitosamente!',
      data: savedBook
    });
  } catch (error) {
    console.error('Error al crear libro:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al crear el libro.'
    });
  }
};

// PUT /api/libros/:id - Actualizar datos de un libro
exports.updateBook = (req, res) => {
  try {
    const { id } = req.params;
    const book = db.getBookById(id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: `Libro con ID "${id}" no encontrado.`
      });
    }

    const {
      titulo,
      autor,
      isbn,
      categoria,
      anioPublicacion,
      editorial,
      descripcion,
      portadaUrl,
      copiasTotales
    } = req.body;

    // Si cambia ISBN, validar que no choque con otro libro
    if (isbn && isbn.trim() !== book.isbn) {
      const existing = db.getBookByIsbn(isbn);
      if (existing && existing.id !== id) {
        return res.status(409).json({
          success: false,
          message: `El ISBN "${isbn}" ya está asignado al libro "${existing.titulo}".`
        });
      }
    }

    const updates = {};
    if (titulo) updates.titulo = titulo.trim();
    if (autor) updates.autor = autor.trim();
    if (isbn) updates.isbn = isbn.trim();
    if (categoria) updates.categoria = categoria.trim();
    if (anioPublicacion) updates.anioPublicacion = parseInt(anioPublicacion, 10);
    if (editorial) updates.editorial = editorial.trim();
    if (descripcion !== undefined) updates.descripcion = descripcion.trim();
    if (portadaUrl !== undefined) updates.portadaUrl = portadaUrl.trim();

    if (copiasTotales !== undefined) {
      const newTotal = parseInt(copiasTotales, 10);
      if (isNaN(newTotal) || newTotal < 1) {
        return res.status(400).json({
          success: false,
          message: 'Las copias totales deben ser al menos 1.'
        });
      }

      const copiasPrestadas = book.copiasTotales - book.copiasDisponibles;
      if (newTotal < copiasPrestadas) {
        return res.status(400).json({
          success: false,
          message: `No puede reducir las copias totales a ${newTotal} porque actualmente hay ${copiasPrestadas} ejemplares en préstamo activo.`
        });
      }

      // Ajustar copias disponibles proporcionalmente
      updates.copiasTotales = newTotal;
      updates.copiasDisponibles = newTotal - copiasPrestadas;
    }

    const updated = db.updateBook(id, updates);

    return res.status(200).json({
      success: true,
      message: 'Libro actualizado correctamente.',
      data: updated
    });
  } catch (error) {
    console.error('Error al actualizar libro:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al actualizar el libro.'
    });
  }
};

// DELETE /api/libros/:id - Eliminar un libro (si no tiene préstamos activos)
exports.deleteBook = (req, res) => {
  try {
    const { id } = req.params;
    const book = db.getBookById(id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: `Libro con ID "${id}" no encontrado.`
      });
    }

    // Verificar si hay préstamos activos
    const activeLoans = db.getAllLoans().filter(l => l.libroId === id && l.estado === 'ACTIVO');
    if (activeLoans.length > 0) {
      return res.status(400).json({
        success: false,
        message: `No se puede eliminar el libro "${book.titulo}" porque tiene ${activeLoans.length} préstamo(s) activo(s). Primero registre la devolución de dichos préstamos.`
      });
    }

    db.deleteBook(id);

    return res.status(200).json({
      success: true,
      message: `El libro "${book.titulo}" ha sido eliminado correctamente.`
    });
  } catch (error) {
    console.error('Error al eliminar libro:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al eliminar el libro.'
    });
  }
};

// GET /api/estadisticas - Métricas globales del sistema
exports.getStats = (req, res) => {
  try {
    const books = db.getAllBooks();
    const loans = db.getAllLoans();

    const totalLibros = books.length;
    const totalCopias = books.reduce((acc, b) => acc + (b.copiasTotales || 0), 0);
    const copiasDisponibles = books.reduce((acc, b) => acc + (b.copiasDisponibles || 0), 0);
    const prestamosActivos = loans.filter(l => l.estado === 'ACTIVO').length;
    const prestamosDevueltos = loans.filter(l => l.estado === 'DEVUELTO').length;

    // Categorías con conteo
    const categorias = {};
    books.forEach(b => {
      const cat = b.categoria || 'Sin Categoría';
      categorias[cat] = (categorias[cat] || 0) + 1;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalLibros,
        totalCopias,
        copiasDisponibles,
        copiasPrestadas: totalCopias - copiasDisponibles,
        prestamosActivos,
        prestamosDevueltos,
        totalPrestamosRegistrados: loans.length,
        categorias
      }
    });
  } catch (error) {
    console.error('Error al calcular estadísticas:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al calcular estadísticas.'
    });
  }
};
