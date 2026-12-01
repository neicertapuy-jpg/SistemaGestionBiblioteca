const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'library_data.json');

const INITIAL_DATA = {
  books: [
    {
      id: "b1a2c3d4-0001",
      titulo: "Cien años de soledad",
      autor: "Gabriel García Márquez",
      isbn: "978-0307474728",
      categoria: "Realismo Mágico",
      anioPublicacion: 1967,
      editorial: "Editorial Sudamericana",
      descripcion: "Obra cumbre de la literatura hispanoamericana que narra la historia de la familia Buendía en el pueblo mítico de Macondo.",
      portadaUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80",
      copiasTotales: 4,
      copiasDisponibles: 3,
      creadoEn: new Date().toISOString()
    },
    {
      id: "b1a2c3d4-0002",
      titulo: "Don Quijote de la Mancha",
      autor: "Miguel de Cervantes",
      isbn: "978-8420412146",
      categoria: "Clásico",
      anioPublicacion: 1605,
      editorial: "Francisco de Robles",
      descripcion: "Las aventuras del ingenioso hidalgo Don Quijote y su fiel escudero Sancho Panza.",
      portadaUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80",
      copiasTotales: 3,
      copiasDisponibles: 2,
      creadoEn: new Date().toISOString()
    },
    {
      id: "b1a2c3d4-0003",
      titulo: "Clean Code: A Handbook of Agile Software Craftsmanship",
      autor: "Robert C. Martin",
      isbn: "978-0132350884",
      categoria: "Tecnología / Programación",
      anioPublicacion: 2008,
      editorial: "Prentice Hall",
      descripcion: "Principios, patrones y mejores prácticas para escribir código limpio, legible y mantenible.",
      portadaUrl: "https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?auto=format&fit=crop&w=400&q=80",
      copiasTotales: 5,
      copiasDisponibles: 4,
      creadoEn: new Date().toISOString()
    },
    {
      id: "b1a2c3d4-0004",
      titulo: "1984",
      autor: "George Orwell",
      isbn: "978-0451524935",
      categoria: "Ciencia Ficción / Distopía",
      anioPublicacion: 1949,
      editorial: "Secker & Warburg",
      descripcion: "Una visión profética y aterradora sobre el totalitarismo, la vigilancia y la manipulación de la verdad.",
      portadaUrl: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=400&q=80",
      copiasTotales: 2,
      copiasDisponibles: 0,
      creadoEn: new Date().toISOString()
    },
    {
      id: "b1a2c3d4-0005",
      titulo: "El Principito",
      autor: "Antoine de Saint-Exupéry",
      isbn: "978-0156012195",
      categoria: "Fábula / Filosofía",
      anioPublicacion: 1943,
      editorial: "Reynal & Hitchcock",
      descripcion: "Poética historia de un pequeño príncipe que viaja por el universo descubriendo la extraña forma en que los adultos ven la vida.",
      portadaUrl: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=400&q=80",
      copiasTotales: 6,
      copiasDisponibles: 5,
      creadoEn: new Date().toISOString()
    }
  ],
  loans: [
    {
      id: "l1a2c3d4-0001",
      libroId: "b1a2c3d4-0001",
      libroTitulo: "Cien años de soledad",
      usuarioNombre: "Carlos Mendoza",
      usuarioIdentificacion: "0923847291",
      usuarioEmail: "carlos.mendoza@email.com",
      fechaPrestamo: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionEstimada: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionReal: null,
      estado: "ACTIVO",
      notas: "Préstamo regular de 14 días"
    },
    {
      id: "l1a2c3d4-0002",
      libroId: "b1a2c3d4-0002",
      libroTitulo: "Don Quijote de la Mancha",
      usuarioNombre: "Lucía Fernández",
      usuarioIdentificacion: "1719283746",
      usuarioEmail: "lucia.f@email.com",
      fechaPrestamo: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionEstimada: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionReal: null,
      estado: "ACTIVO",
      notas: "Consulta para tesis"
    },
    {
      id: "l1a2c3d4-0003",
      libroId: "b1a2c3d4-0004",
      libroTitulo: "1984",
      usuarioNombre: "Andrés Silva",
      usuarioIdentificacion: "0102938475",
      usuarioEmail: "andres.silva@email.com",
      fechaPrestamo: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionEstimada: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionReal: null,
      estado: "ACTIVO",
      notas: "Préstamo para club de lectura"
    },
    {
      id: "l1a2c3d4-0004",
      libroId: "b1a2c3d4-0004",
      libroTitulo: "1984",
      usuarioNombre: "Mariana Torres",
      usuarioIdentificacion: "0991827364",
      usuarioEmail: "mariana.t@email.com",
      fechaPrestamo: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionEstimada: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionReal: null,
      estado: "ACTIVO",
      notas: "Segunda copia prestada"
    },
    {
      id: "l1a2c3d4-0005",
      libroId: "b1a2c3d4-0003",
      libroTitulo: "Clean Code: A Handbook of Agile Software Craftsmanship",
      usuarioNombre: "Diego Morales",
      usuarioIdentificacion: "1829384756",
      usuarioEmail: "diego.dev@email.com",
      fechaPrestamo: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionEstimada: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
      fechaDevolucionReal: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      estado: "DEVUELTO",
      notas: "Devuelto en perfecto estado"
    }
  ]
};

class Database {
  constructor() {
    this.ensureInitialized();
  }

  ensureInitialized() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify(INITIAL_DATA, null, 2), 'utf-8');
      }
    } catch (err) {
      console.error('Error al inicializar la base de datos:', err);
    }
  }

  read() {
    this.ensureInitialized();
    try {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(content);
    } catch (err) {
      console.error('Error al leer datos:', err);
      return { books: [], loans: [] };
    }
  }

  write(data) {
    this.ensureInitialized();
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    } catch (err) {
      console.error('Error al escribir datos:', err);
      return false;
    }
  }

  // Métodos de Libros
  getAllBooks() {
    const data = this.read();
    return data.books || [];
  }

  getBookById(id) {
    const books = this.getAllBooks();
    return books.find(b => b.id === id) || null;
  }

  getBookByIsbn(isbn) {
    const books = this.getAllBooks();
    const cleanIsbn = isbn.replace(/[-\s]/g, '').toLowerCase();
    return books.find(b => b.isbn.replace(/[-\s]/g, '').toLowerCase() === cleanIsbn) || null;
  }

  saveBook(book) {
    const data = this.read();
    data.books.push(book);
    this.write(data);
    return book;
  }

  updateBook(id, updatedFields) {
    const data = this.read();
    const index = data.books.findIndex(b => b.id === id);
    if (index === -1) return null;

    data.books[index] = {
      ...data.books[index],
      ...updatedFields,
      actualizadoEn: new Date().toISOString()
    };
    this.write(data);
    return data.books[index];
  }

  deleteBook(id) {
    const data = this.read();
    const index = data.books.findIndex(b => b.id === id);
    if (index === -1) return false;

    data.books.splice(index, 1);
    this.write(data);
    return true;
  }

  // Métodos de Préstamos
  getAllLoans() {
    const data = this.read();
    return data.loans || [];
  }

  getLoanById(id) {
    const loans = this.getAllLoans();
    return loans.find(l => l.id === id) || null;
  }

  saveLoan(loan) {
    const data = this.read();
    data.loans.unshift(loan); // Se agrega al inicio para orden cronológico inverso
    this.write(data);
    return loan;
  }

  updateLoan(id, updatedFields) {
    const data = this.read();
    const index = data.loans.findIndex(l => l.id === id);
    if (index === -1) return null;

    data.loans[index] = {
      ...data.loans[index],
      ...updatedFields
    };
    this.write(data);
    return data.loans[index];
  }

  // Reiniciar a datos de ejemplo si se desea
  resetToSampleData() {
    this.write(INITIAL_DATA);
    return INITIAL_DATA;
  }
}

module.exports = new Database();
