/**
 * Tests Unitarios e Integración para BiblioTech API
 * Ejecución 100% autónoma y sin dependencias de red externa.
 */

const assert = require('assert');
const db = require('../backend/models/database');
const bookController = require('../backend/controllers/bookController');
const loanController = require('../backend/controllers/loanController');

// Helper para emular ciclo de vida req/res de Express
function createMockContext({ method = 'GET', body = {}, query = {}, params = {} }) {
  let statusCode = 200;
  let responseData = null;

  const req = {
    method,
    body,
    query,
    params,
    headers: {}
  };

  const resPromise = new Promise((resolve) => {
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        responseData = data;
        resolve({ status: statusCode, body: responseData });
        return this;
      },
      send(data) {
        responseData = data;
        resolve({ status: statusCode, body: responseData });
        return this;
      }
    };

    req._res = res;
  });

  return { req, resPromise };
}

async function runTests() {
  console.log('=======================================================');
  console.log('🧪 SUITE DE PRUEBAS AUTOMATIZADAS - BIBLIOTECH API');
  console.log('=======================================================');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(` ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(` ❌ FAIL: ${name}`);
      console.error(err);
      failed++;
    }
  }

  // 1. Restaurar datos iniciales
  await test('Inicialización y reseteo de base de datos de prueba', async () => {
    const initial = db.resetToSampleData();
    assert.ok(initial.books.length >= 5);
    assert.ok(initial.loans.length >= 4);
  });

  // 2. GET /api/libros - Listar libros
  await test('Consultar catálogo de libros (GET /api/libros)', async () => {
    const { req, resPromise } = createMockContext({ method: 'GET', query: {} });
    bookController.getBooks(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.body.success, true);
    assert.ok(Array.isArray(result.body.data));
    assert.ok(result.body.total >= 5);
  });

  // 3. GET /api/libros con filtro de disponibilidad
  await test('Filtrar solo libros disponibles (GET /api/libros?disponible=true)', async () => {
    const { req, resPromise } = createMockContext({ method: 'GET', query: { disponible: 'true' } });
    bookController.getBooks(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 200);
    assert.ok(result.body.data.length > 0);
    result.body.data.forEach(book => {
      assert.ok(book.copiasDisponibles > 0, `Libro ${book.titulo} debe tener copias disponibles`);
    });
  });

  // 4. POST /api/libros - Registrar nuevo libro exitosamente
  let createdBookId = null;
  const testIsbn = `978-TEST-${Date.now()}`;
  await test('Registrar nuevo libro en el catálogo (POST /api/libros)', async () => {
    const newBookPayload = {
      titulo: "Arquitectura Limpia y Diseño Ágil",
      autor: "Robert C. Martin",
      isbn: testIsbn,
      categoria: "Ingeniería de Software",
      copiasTotales: 4,
      editorial: "Prentice",
      anioPublicacion: 2024
    };

    const { req, resPromise } = createMockContext({ method: 'POST', body: newBookPayload });
    bookController.createBook(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 201);
    assert.strictEqual(result.body.success, true);
    assert.strictEqual(result.body.data.titulo, newBookPayload.titulo);
    assert.strictEqual(result.body.data.copiasTotales, 4);
    assert.strictEqual(result.body.data.copiasDisponibles, 4);
    createdBookId = result.body.data.id;
  });

  // 5. POST /api/libros - Validación de ISBN duplicado (409 Conflict)
  await test('Rechazar ISBN duplicado (POST /api/libros -> 409 Conflict)', async () => {
    const duplicatePayload = {
      titulo: "Libro con ISBN Repetido",
      autor: "Autor Cualquiera",
      isbn: testIsbn,
      copiasTotales: 2
    };

    const { req, resPromise } = createMockContext({ method: 'POST', body: duplicatePayload });
    bookController.createBook(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 409);
    assert.strictEqual(result.body.success, false);
    assert.ok(result.body.message.includes('Ya existe un libro registrado'));
  });

  // 6. POST /api/libros - Validación de campos obligatorios faltantes (400 Bad Request)
  await test('Validación de campos requeridos (POST /api/libros -> 400 Bad Request)', async () => {
    const invalidPayload = {
      titulo: "",
      autor: "Sin Titulo",
      isbn: "978-0000000000",
      copiasTotales: 1
    };

    const { req, resPromise } = createMockContext({ method: 'POST', body: invalidPayload });
    bookController.createBook(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.body.success, false);
  });

  // 7. POST /api/prestamos - Registrar préstamo y decrementar disponibilidad
  let createdLoanId = null;
  await test('Registrar préstamo y descontar stock (POST /api/prestamos)', async () => {
    const loanPayload = {
      libroId: createdBookId,
      usuarioNombre: "Estudiante Prueba",
      usuarioIdentificacion: "1720394851",
      usuarioEmail: "estudiante@biblioteca.edu",
      diasPrestamo: 14,
      notas: "Préstamo de investigación"
    };

    const { req, resPromise } = createMockContext({ method: 'POST', body: loanPayload });
    loanController.createLoan(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 201);
    assert.strictEqual(result.body.success, true);
    assert.strictEqual(result.body.data.libroId, createdBookId);
    assert.strictEqual(result.body.data.estado, 'ACTIVO');
    createdLoanId = result.body.data.id;

    // Verificar que el libro ahora tiene 3 copias disponibles (4 - 1 = 3)
    const book = db.getBookById(createdBookId);
    assert.strictEqual(book.copiasDisponibles, 3);
  });

  // 8. POST /api/prestamos - Rechazar préstamo si no hay copias (400 Bad Request)
  await test('Rechazar préstamo cuando disponibilidad es 0 (POST /api/prestamos -> 400)', async () => {
    // Buscar un libro sin disponibilidad (e.g. 1984)
    const allBooks = db.getAllBooks();
    const outOfStockBook = allBooks.find(b => b.copiasDisponibles === 0);
    assert.ok(outOfStockBook, 'Debe existir al menos un libro agotado en los datos');

    const loanPayload = {
      libroId: outOfStockBook.id,
      usuarioNombre: "Lector Tardío",
      usuarioIdentificacion: "0998877665"
    };

    const { req, resPromise } = createMockContext({ method: 'POST', body: loanPayload });
    loanController.createLoan(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.body.success, false);
    assert.ok(result.body.message.includes('no tiene copias disponibles'));
  });

  // 9. PUT /api/prestamos/:id/devolver - Devolución y reposición de copias
  await test('Procesar devolución de libro y reintegrar copia (PUT /api/prestamos/:id/devolver)', async () => {
    const { req, resPromise } = createMockContext({ method: 'PUT', params: { id: createdLoanId } });
    loanController.returnLoan(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.body.success, true);
    assert.strictEqual(result.body.data.estado, 'DEVUELTO');
    assert.ok(result.body.data.fechaDevolucionReal !== null);

    // Verificar que el stock volvió a 4 copias
    const book = db.getBookById(createdBookId);
    assert.strictEqual(book.copiasDisponibles, 4);
  });

  // 10. GET /api/estadisticas - Métricas globales
  await test('Consultar métricas y estadísticas (GET /api/estadisticas)', async () => {
    const { req, resPromise } = createMockContext({ method: 'GET' });
    bookController.getStats(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.body.success, true);
    assert.ok(result.body.data.totalLibros >= 5);
    assert.ok(result.body.data.totalCopias > 0);
    assert.ok(result.body.data.copiasDisponibles > 0);
    assert.ok(typeof result.body.data.prestamosActivos === 'number');
  });

  // 11. DELETE /api/libros/:id - Eliminar libro
  await test('Eliminar libro sin préstamos activos (DELETE /api/libros/:id)', async () => {
    const { req, resPromise } = createMockContext({ method: 'DELETE', params: { id: createdBookId } });
    bookController.deleteBook(req, req._res);
    const result = await resPromise;

    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.body.success, true);

    const deletedBook = db.getBookById(createdBookId);
    assert.strictEqual(deletedBook, null);
  });

  console.log('=======================================================');
  console.log(`TOTAL RESULTADOS: ${passed} pasadas, ${failed} fallidas.`);
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ¡TODAS LAS PRUEBAS FUNCIONALES PASARON CON ÉXITO (100%)!');
  }
}

runTests().catch(err => {
  console.error('Error fatal durante la prueba:', err);
  process.exit(1);
});
