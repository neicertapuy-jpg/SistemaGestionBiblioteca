# 📚 BiblioTech - Sistema de Biblioteca & API REST

Sistema integral de gestión de biblioteca desarrollado con arquitectura cliente-servidor:
- **Backend**: API RESTful construida con **Node.js** y **Express**.
- **Frontend**: Interfaz web interactiva, moderna y responsiva que consume la API en tiempo real.
- **Persistencia**: Base de datos basada en JSON con inicialización automática de datos de prueba y control transaccional de stock.

---

## 🌟 Características Principales

1. **Registro de Libros (`POST /api/libros`)**:
   - Registro de títulos con autor, ISBN único, categoría, año, editorial y stock total.
   - Validación de ISBN duplicado (retorna `409 Conflict`).
   - Validación de campos requeridos y números positivos (retorna `400 Bad Request`).

2. **Consulta de Disponibilidad (`GET /api/libros`)**:
   - Listado completo de libros con cálculo dinámico de copias disponibles y prestadas.
   - Filtros por término de búsqueda (`?q=`), por categoría (`?categoria=`) y por disponibilidad (`?disponible=true|false`).
   - Ficha detallada de cada libro con historial de préstamos vinculados (`GET /api/libros/:id`).

3. **Gestión de Préstamos (`POST /api/prestamos` & `PUT /api/prestamos/:id/devolver`)**:
   - **Solicitud de Préstamo**: Valida que existan copias disponibles (`copiasDisponibles > 0`). Si hay copias, **descuenta automáticamente 1 ejemplar** del stock y registra el préstamo con fecha estimada de entrega. Si está agotado, rechaza la operación con código `400 Bad Request`.
   - **Gestión de Devolución**: Marca el préstamo como `DEVUELTO` y **reintegra automáticamente 1 ejemplar** al inventario disponible del libro.
   - **Control de préstamos atrasados**: Identificación visual de entregas vencidas.

4. **Frontend Moderno e Interactivo**:
   - Panel de control (Dashboard) con métricas en vivo (Libros totales, ejemplares disponibles, préstamos activos y devoluciones).
   - Catálogo interactivo con tarjetas de libros, barra de porcentaje de disponibilidad y botones de acción rápida.
   - Tabla de préstamos con filtros por estado (`Todos`, `Activos`, `Devueltos`).
   - Formularios modales con validaciones en tiempo real y notificaciones Toast flotantes.
   - Pestaña de documentación técnica integrada con ejemplos de solicitudes y respuestas.

---

## 🗂️ Estructura del Proyecto

```text
api/
├── backend/
│   ├── controllers/
│   │   ├── bookController.js    # Lógica de negocio para libros y estadísticas
│   │   └── loanController.js    # Lógica de préstamos y devoluciones de stock
│   ├── models/
│   │   └── database.js          # Capa de persistencia en archivo JSON con datos iniciales
│   ├── routes/
│   │   ├── bookRoutes.js        # Definición de rutas /api/libros
│   │   └── loanRoutes.js        # Definición de rutas /api/prestamos
│   └── server.js                # Servidor Express, middlewares, rutas y servicio estático
├── data/
│   └── library_data.json        # Base de datos persistente (auto-generada)
├── frontend/
│   ├── index.html               # Estructura del dashboard y vistas de usuario
│   ├── styles.css               # Diseño visual responsivo y componentes modernos
│   └── app.js                   # Cliente JS que consume la API mediante Fetch
├── tests/
│   └── api_test.js              # Suite de pruebas automatizadas (11 pruebas)
├── package.json
└── README.md
```

---

## 🚀 Instalación y Puesta en Marcha

### Prerrequisitos
- **Node.js** (versión 18 o superior recomendada).
- **npm** (incluido con Node.js).

### Pasos de ejecución

1. **Instalar dependencias**:
   ```bash
   npm install
   ```

2. **Iniciar el servidor**:
   ```bash
   npm start
   ```

3. **Abrir en el navegador**:
   - Aplicación Frontend: **[http://localhost:3000](http://localhost:3000)**
   - Raíz informativa del API: **[http://localhost:3000/api](http://localhost:3000/api)**

4. **Ejecutar pruebas automatizadas**:
   ```bash
   npm test
   ```

---

## 🔌 Especificación de la API REST

### 1. Libros (`/api/libros`)

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/libros` | Lista todos los libros con filtros opcionales (`?q=`, `?disponible=true/false`, `?categoria=`) | `200 OK` |
| **GET** | `/api/libros/:id` | Obtiene el detalle de un libro e historial de sus préstamos | `200 OK`, `404 Not Found` |
| **POST** | `/api/libros` | Registra un nuevo libro en el catálogo | `201 Created`, `400 Bad Request`, `409 Conflict` |
| **PUT** | `/api/libros/:id` | Modifica datos de un libro (valida stock total vs préstamos activos) | `200 OK`, `400 Bad Request`, `404 Not Found` |
| **DELETE** | `/api/libros/:id` | Elimina un libro (solo si no tiene préstamos activos pendientes) | `200 OK`, `400 Bad Request`, `404 Not Found` |

#### Ejemplo de Solicitud (POST `/api/libros`):
```json
{
  "titulo": "Sistemas Distribuidos: Principios y Paradigmas",
  "autor": "Andrew S. Tanenbaum",
  "isbn": "978-0132392273",
  "categoria": "Tecnología",
  "copiasTotales": 5,
  "editorial": "Pearson",
  "anioPublicacion": 2017
}
```

---

### 2. Préstamos (`/api/prestamos`)

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/prestamos` | Lista préstamos con filtros (`?estado=ACTIVO/DEVUELTO`, `?q=`, `?libroId=`) | `200 OK` |
| **GET** | `/api/prestamos/:id` | Obtiene la información detallada de un préstamo | `200 OK`, `404 Not Found` |
| **POST** | `/api/prestamos` | Registra un préstamo y **descuenta 1 del stock disponible** | `201 Created`, `400 Bad Request`, `404 Not Found` |
| **PUT** | `/api/prestamos/:id/devolver` | Registra la devolución y **reintegra 1 al stock disponible** | `200 OK`, `400 Bad Request`, `404 Not Found` |

#### Ejemplo de Solicitud (POST `/api/prestamos`):
```json
{
  "libroId": "b1a2c3d4-0001",
  "usuarioNombre": "Sofía Villavicencio",
  "usuarioIdentificacion": "0918273645",
  "usuarioEmail": "sofia.v@universidad.edu.ec",
  "diasPrestamo": 14,
  "notas": "Proyecto de titulación"
}
```

---

### 3. Estadísticas y Mantenimiento

| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/estadisticas` | Retorna total de libros, copias, préstamos activos y categorías | `200 OK` |
| **POST** | `/api/reiniciar-datos`| Restablece el catálogo y préstamos a los valores iniciales de prueba | `200 OK` |

---

## 🧪 Pruebas Realizadas

La suite automatizada en `tests/api_test.js` verifica:
1. Reseteo y consistencia de datos iniciales.
2. Listado y filtrado de catálogo.
3. Filtrado por disponibilidad (`disponible=true`).
4. Creación de libros con cálculo automático de copias disponibles.
5. Validación y rechazo de ISBN duplicado (`409 Conflict`).
6. Validación de campos obligatorios (`400 Bad Request`).
7. Creación de préstamos con descuento inmediato de copias disponibles.
8. Bloqueo de préstamos para libros con 0 copias disponibles (`400 Bad Request`).
9. Procesamiento de devoluciones con reintegro automático de copias disponibles.
10. Cálculo de estadísticas del sistema.
11. Eliminación protegida de libros.

Ejecución de tests:
```bash
npm test
# TOTAL RESULTADOS: 11 pasadas, 0 fallidas.
```
