const express = require('express');
const cors = require('cors');
const path = require('path');
const bookRoutes = require('./routes/bookRoutes');
const loanRoutes = require('./routes/loanRoutes');
const bookController = require('./controllers/bookController');
const db = require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir frontend estático
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Endpoint informativo raíz de la API
app.get('/api', (req, res) => {
  res.status(200).json({
    nombre: "API de Gestión de Biblioteca - BiblioTech",
    version: "1.0.0",
    descripcion: "API RESTful para registrar libros, consultar disponibilidad y gestionar préstamos.",
    endpoints: {
      libros: {
        "GET /api/libros": "Listar todos los libros (filtros: ?q=texto&disponible=true/false&categoria=nombre)",
        "GET /api/libros/:id": "Obtener detalles de un libro y su historial de préstamos",
        "POST /api/libros": "Registrar un nuevo libro en el catálogo",
        "PUT /api/libros/:id": "Actualizar información de un libro",
        "DELETE /api/libros/:id": "Eliminar un libro (si no tiene préstamos activos)"
      },
      prestamos: {
        "GET /api/prestamos": "Listar todos los préstamos (filtros: ?estado=ACTIVO/DEVUELTO&libroId=id&q=texto)",
        "GET /api/prestamos/:id": "Obtener información de un préstamo por ID",
        "POST /api/prestamos": "Registrar un nuevo préstamo (descuenta disponibilidad)",
        "PUT /api/prestamos/:id/devolver": "Registrar la devolución de un libro (reintegra disponibilidad)"
      },
      estadisticas: {
        "GET /api/estadisticas": "Métricas globales de libros, disponibilidad y préstamos"
      },
      mantenimiento: {
        "POST /api/reiniciar-datos": "Restablecer la base de datos a los datos de prueba iniciales"
      }
    }
  });
});

// Rutas de la API
app.use('/api/libros', bookRoutes);
app.use('/api/prestamos', loanRoutes);
app.get('/api/estadisticas', bookController.getStats);

// Endpoint de prueba para reiniciar datos
app.post('/api/reiniciar-datos', (req, res) => {
  try {
    const data = db.resetToSampleData();
    res.status(200).json({
      success: true,
      message: 'Base de datos restaurada con los datos de prueba iniciales.',
      data
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al reiniciar datos.' });
  }
});

// Manejo de rutas API no encontradas
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint "${req.method} ${req.originalUrl}" no encontrado.`
  });
});

// Redirección o soporte para Single Page App en el frontend
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Middleware global de errores
app.use((err, req, res, next) => {
  console.error('Error no controlado en la aplicación:', err);
  res.status(500).json({
    success: false,
    message: 'Ocurrió un error inesperado en el servidor.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Iniciar servidor solo si no es importado en tests
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 Servidor BiblioTech API activo en: http://localhost:${PORT}`);
    console.log(`📚 Frontend disponible en: http://localhost:${PORT}`);
    console.log(`📋 Documentación API en: http://localhost:${PORT}/api`);
    console.log(`=======================================================`);
  });
}

module.exports = app;
