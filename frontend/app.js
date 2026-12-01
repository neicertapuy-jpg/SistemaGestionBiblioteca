/**
 * BIBLIOTECH - SISTEMA DE GESTIÓN DE BIBLIOTECA
 * Cliente Frontend que consume la API REST
 */

// Configuración base de la API (misma origen)
const API_BASE = window.location.origin.includes('localhost') || window.location.origin.includes('127.0.0.1')
  ? ''
  : 'http://localhost:3000';

// Estado local de la aplicación
const AppState = {
  books: [],
  loans: [],
  stats: null,
  activeTab: 'tab-libros',
  currentLoanFilter: 'TODOS',
  selectedBookForLoan: null,
  selectedBookForDetail: null
};

// ==========================================
// INICIALIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  checkApiHealth();
  loadAllData();

  // Polling ligero para mantener estado fresco
  setInterval(checkApiHealth, 15000);
});

// Comprobar estado de la API
async function checkApiHealth() {
  const badge = document.getElementById('apiStatusBadge');
  const text = document.getElementById('apiStatusText');
  try {
    const res = await fetch(`${API_BASE}/api`);
    if (res.ok) {
      badge.className = 'api-status online';
      text.textContent = 'API En Línea';
    } else {
      throw new Error('API no disponible');
    }
  } catch (error) {
    badge.className = 'api-status offline';
    text.textContent = 'API Desconectada';
  }
}

// Cargar todos los datos
async function loadAllData() {
  await Promise.all([
    fetchStats(),
    fetchBooks(),
    fetchLoans()
  ]);
}

// ==========================================
// CONSUMO DE LA API: ESTADÍSTICAS
// ==========================================
async function fetchStats() {
  try {
    const res = await fetch(`${API_BASE}/api/estadisticas`);
    const json = await res.json();
    if (json.success) {
      AppState.stats = json.data;
      renderStats(json.data);
      updateCategoryFilterOptions(json.data.categorias);
    }
  } catch (err) {
    console.error('Error al cargar estadísticas:', err);
  }
}

function renderStats(stats) {
  document.getElementById('statTotalLibros').textContent = stats.totalLibros;
  document.getElementById('statCopiasDisponibles').textContent = stats.copiasDisponibles;
  document.getElementById('statPrestamosActivos').textContent = stats.prestamosActivos;
  document.getElementById('statPrestamosDevueltos').textContent = stats.prestamosDevueltos;
}

function updateCategoryFilterOptions(categorias) {
  const select = document.getElementById('filterCategoria');
  const currentValue = select.value;

  select.innerHTML = '<option value="">Todas las Categorías</option>';
  if (categorias) {
    Object.keys(categorias).forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = `${cat} (${categorias[cat]})`;
      if (cat === currentValue) opt.selected = true;
      select.appendChild(opt);
    });
  }
}

// ==========================================
// CONSUMO DE LA API: LIBROS & DISPONIBILIDAD
// ==========================================
async function fetchBooks() {
  const search = document.getElementById('searchInput').value.trim();
  const categoria = document.getElementById('filterCategoria').value;
  const disponibilidad = document.getElementById('filterDisponibilidad').value;

  const params = new URLSearchParams();
  if (search) params.append('q', search);
  if (categoria) params.append('categoria', categoria);
  if (disponibilidad === 'disponible') params.append('disponible', 'true');
  if (disponibilidad === 'agotado') params.append('disponible', 'false');

  try {
    const res = await fetch(`${API_BASE}/api/libros?${params.toString()}`);
    const json = await res.json();

    if (json.success) {
      AppState.books = json.data;
      renderBooks(json.data);
    } else {
      showToast(json.message || 'Error al obtener libros.', 'error');
    }
  } catch (error) {
    console.error('Error fetching books:', error);
    showToast('No se pudo conectar con el servidor para obtener el catálogo.', 'error');
  }
}

function renderBooks(books) {
  const container = document.getElementById('booksContainer');
  const emptyState = document.getElementById('noBooksMessage');

  container.innerHTML = '';

  if (!books || books.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  books.forEach(book => {
    const card = document.createElement('div');
    card.className = 'book-card';

    const isAvailable = book.copiasDisponibles > 0;
    const availabilityPercent = Math.round((book.copiasDisponibles / (book.copiasTotales || 1)) * 100);

    let stockFillClass = 'high';
    if (availabilityPercent === 0) stockFillClass = 'empty';
    else if (availabilityPercent < 50) stockFillClass = 'medium';

    card.innerHTML = `
      <div class="book-card-header">
        <img class="book-cover-img" src="${escapeHtml(book.portadaUrl)}" alt="Portada de ${escapeHtml(book.titulo)}" onerror="this.src='https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80'">
        <span class="book-badge-categoria">${escapeHtml(book.categoria || 'General')}</span>
        <span class="book-availability-tag ${isAvailable ? 'disponible' : 'agotado'}">
          <i class="fa-solid ${isAvailable ? 'fa-check' : 'fa-xmark'}"></i>
          ${isAvailable ? `Disponible (${book.copiasDisponibles})` : 'Agotado'}
        </span>
      </div>

      <div class="book-card-body">
        <h3 class="book-title" title="${escapeHtml(book.titulo)}">${escapeHtml(book.titulo)}</h3>
        <p class="book-author"><i class="fa-solid fa-feather-pointed"></i> ${escapeHtml(book.autor)}</p>

        <div class="book-meta">
          <div class="book-meta-item">
            <span>ISBN:</span>
            <strong>${escapeHtml(book.isbn)}</strong>
          </div>
          <div class="book-meta-item">
            <span>Año / Editorial:</span>
            <span>${book.anioPublicacion || '-'} · ${escapeHtml(book.editorial || 'Indep.')}</span>
          </div>
        </div>

        <div class="book-stock-container">
          <div class="stock-labels">
            <span>Disponibilidad</span>
            <span><strong>${book.copiasDisponibles}</strong> de ${book.copiasTotales} copias</span>
          </div>
          <div class="stock-bar-bg">
            <div class="stock-bar-fill ${stockFillClass}" style="width: ${availabilityPercent}%"></div>
          </div>
        </div>
      </div>

      <div class="book-card-actions">
        <button class="btn btn-action-loan btn-sm" onclick="openLoanModal('${book.id}')" ${!isAvailable ? 'disabled title="Sin copias disponibles"' : ''}>
          <i class="fa-solid fa-hand-holding-hand"></i> Prestar
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openBookDetailModal('${book.id}')">
          <i class="fa-solid fa-eye"></i> Detalle
        </button>
        <button class="btn btn-danger-outline btn-sm" onclick="handleDeleteBook('${book.id}', '${escapeJs(book.titulo)}')" title="Eliminar libro">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;

    container.appendChild(card);
  });
}

// ==========================================
// CONSUMO DE LA API: PRÉSTAMOS
// ==========================================
async function fetchLoans() {
  try {
    const params = new URLSearchParams();
    if (AppState.currentLoanFilter !== 'TODOS') {
      params.append('estado', AppState.currentLoanFilter);
    }

    const res = await fetch(`${API_BASE}/api/prestamos?${params.toString()}`);
    const json = await res.json();

    if (json.success) {
      AppState.loans = json.data;
      renderLoans(json.data);
    } else {
      showToast(json.message || 'Error al obtener préstamos.', 'error');
    }
  } catch (error) {
    console.error('Error fetching loans:', error);
  }
}

function renderLoans(loans) {
  const tbody = document.getElementById('loansTableBody');
  const emptyState = document.getElementById('noLoansMessage');

  tbody.innerHTML = '';

  if (!loans || loans.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  loans.forEach(loan => {
    const tr = document.createElement('tr');

    const isActivo = loan.estado === 'ACTIVO';
    const fechaPrestamo = new Date(loan.fechaPrestamo).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
    const fechaEstimada = new Date(loan.fechaDevolucionEstimada).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
    
    // Alerta de atraso en fecha estimada
    const isVencido = isActivo && new Date() > new Date(loan.fechaDevolucionEstimada);

    tr.innerHTML = `
      <td>
        <strong>${escapeHtml(loan.libroTitulo)}</strong>
        <div style="font-size: 0.75rem; color: var(--text-muted);">ID Préstamo: ${loan.id.slice(0, 8)}...</div>
      </td>
      <td>
        <div class="loan-user-title">${escapeHtml(loan.usuarioNombre)}</div>
        <div class="loan-user-email">${escapeHtml(loan.usuarioEmail || 'Sin email')}</div>
      </td>
      <td><code>${escapeHtml(loan.usuarioIdentificacion)}</code></td>
      <td>${fechaPrestamo}</td>
      <td>
        <span style="${isVencido ? 'color: var(--danger); font-weight: 700;' : ''}">
          ${fechaEstimada} ${isVencido ? '<i class="fa-solid fa-triangle-exclamation" title="Préstamo vencido"></i>' : ''}
        </span>
      </td>
      <td>
        <span class="status-pill ${loan.estado.toLowerCase()}">
          <i class="fa-solid ${isActivo ? 'fa-clock' : 'fa-check'}"></i>
          ${loan.estado}
        </span>
      </td>
      <td class="text-right">
        ${isActivo ? `
          <button class="btn btn-return btn-sm" onclick="handleReturnLoan('${loan.id}', '${escapeJs(loan.libroTitulo)}')">
            <i class="fa-solid fa-arrow-rotate-left"></i> Devolver
          </button>
        ` : `
          <span style="font-size: 0.8rem; color: var(--text-muted);"><i class="fa-solid fa-circle-check" style="color: var(--success);"></i> Devuelto</span>
        `}
      </td>
    `;

    tbody.appendChild(tr);
  });
}

// ==========================================
// REGISTRAR NUEVO LIBRO (POST /api/libros)
// ==========================================
async function handleCreateBook(e) {
  e.preventDefault();

  const titulo = document.getElementById('inputTitulo').value.trim();
  const autor = document.getElementById('inputAutor').value.trim();
  const isbn = document.getElementById('inputIsbn').value.trim();
  const categoria = document.getElementById('inputCategoria').value.trim();
  const copiasTotales = parseInt(document.getElementById('inputCopias').value, 10);
  const anioPublicacion = document.getElementById('inputAnio').value;
  const editorial = document.getElementById('inputEditorial').value.trim();
  const portadaUrl = document.getElementById('inputPortada').value.trim();
  const descripcion = document.getElementById('inputDescripcion').value.trim();

  const submitBtn = document.getElementById('btnSubmitBook');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando en API...';

  try {
    const res = await fetch(`${API_BASE}/api/libros`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titulo,
        autor,
        isbn,
        categoria,
        copiasTotales,
        anioPublicacion,
        editorial,
        portadaUrl: portadaUrl || undefined,
        descripcion
      })
    });

    const json = await res.json();

    if (res.ok && json.success) {
      showToast(`¡Libro "${titulo}" creado con éxito en la API!`, 'success');
      document.getElementById('formCreateBook').reset();
      await loadAllData();
      switchTab('tab-libros');
    } else {
      showToast(json.message || 'Error al registrar el libro.', 'error');
    }
  } catch (error) {
    console.error('Error al guardar libro:', error);
    showToast('Error de red al intentar registrar el libro en la API.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Guardar Libro en API';
  }
}

// ==========================================
// REGISTRAR PRÉSTAMO (POST /api/prestamos)
// ==========================================
function openLoanModal(bookId) {
  const book = AppState.books.find(b => b.id === bookId);
  if (!book) return;

  if (book.copiasDisponibles <= 0) {
    showToast(`El libro "${book.titulo}" no tiene copias disponibles.`, 'warning');
    return;
  }

  AppState.selectedBookForLoan = book;

  document.getElementById('loanLibroId').value = book.id;
  document.getElementById('loanPreviewTitulo').textContent = book.titulo;
  document.getElementById('loanPreviewDetalles').textContent = `Autor: ${book.autor} | Disponibles: ${book.copiasDisponibles} de ${book.copiasTotales} ejemplares`;

  // Limpiar campos de usuario
  document.getElementById('loanUsuarioNombre').value = '';
  document.getElementById('loanUsuarioIdentificacion').value = '';
  document.getElementById('loanUsuarioEmail').value = '';
  document.getElementById('loanNotas').value = '';

  openModal('modalPrestamo');
}

async function handleCreateLoan(e) {
  e.preventDefault();

  const libroId = document.getElementById('loanLibroId').value;
  const usuarioNombre = document.getElementById('loanUsuarioNombre').value.trim();
  const usuarioIdentificacion = document.getElementById('loanUsuarioIdentificacion').value.trim();
  const usuarioEmail = document.getElementById('loanUsuarioEmail').value.trim();
  const diasPrestamo = parseInt(document.getElementById('loanDias').value, 10);
  const notas = document.getElementById('loanNotas').value.trim();

  const confirmBtn = document.getElementById('btnConfirmarPrestamo');
  confirmBtn.disabled = true;
  confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Registrando...';

  try {
    const res = await fetch(`${API_BASE}/api/prestamos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        libroId,
        usuarioNombre,
        usuarioIdentificacion,
        usuarioEmail,
        diasPrestamo,
        notas
      })
    });

    const json = await res.json();

    if (res.ok && json.success) {
      showToast(json.message || 'Préstamo registrado exitosamente.', 'success');
      closeModal('modalPrestamo');
      await loadAllData();
    } else {
      showToast(json.message || 'No se pudo registrar el préstamo.', 'error');
    }
  } catch (error) {
    console.error('Error al solicitar préstamo:', error);
    showToast('Error de conexión al tramitar el préstamo.', 'error');
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.innerHTML = '<i class="fa-solid fa-check"></i> Confirmar Préstamo';
  }
}

// ==========================================
// DEVOLVER LIBRO (PUT /api/prestamos/:id/devolver)
// ==========================================
async function handleReturnLoan(loanId, libroTitulo) {
  if (!confirm(`¿Confirmar la devolución del libro "${libroTitulo}"? Esto reintegrará 1 ejemplar al inventario.`)) {
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/prestamos/${loanId}/devolver`, {
      method: 'PUT'
    });

    const json = await res.json();

    if (res.ok && json.success) {
      showToast(json.message || 'Devolución registrada con éxito.', 'success');
      await loadAllData();
    } else {
      showToast(json.message || 'Error al procesar la devolución.', 'error');
    }
  } catch (error) {
    console.error('Error al devolver libro:', error);
    showToast('Error de red al procesar devolución.', 'error');
  }
}

// ==========================================
// ELIMINAR LIBRO (DELETE /api/libros/:id)
// ==========================================
async function handleDeleteBook(bookId, titulo) {
  if (!confirm(`¿Está seguro de eliminar el libro "${titulo}" del catálogo de la biblioteca?`)) {
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/libros/${bookId}`, {
      method: 'DELETE'
    });

    const json = await res.json();

    if (res.ok && json.success) {
      showToast(json.message || 'Libro eliminado con éxito.', 'success');
      await loadAllData();
    } else {
      showToast(json.message || 'No se pudo eliminar el libro.', 'error');
    }
  } catch (error) {
    console.error('Error al eliminar libro:', error);
    showToast('Error de conexión al eliminar libro.', 'error');
  }
}

// ==========================================
// DETALLE DE LIBRO (GET /api/libros/:id)
// ==========================================
async function openBookDetailModal(bookId) {
  try {
    const res = await fetch(`${API_BASE}/api/libros/${bookId}`);
    const json = await res.json();

    if (!res.ok || !json.success) {
      showToast('No se pudo cargar el detalle del libro.', 'error');
      return;
    }

    const book = json.data;
    AppState.selectedBookForDetail = book;

    const content = document.getElementById('detalleLibroContent');
    const isAvailable = book.copiasDisponibles > 0;

    let prestamosHtml = '<p style="color: var(--text-muted); font-size: 0.85rem;">No registra préstamos históricos.</p>';
    if (book.prestamosAsociados && book.prestamosAsociados.length > 0) {
      prestamosHtml = `
        <div style="max-height: 180px; overflow-y: auto;">
          <table class="data-table" style="font-size: 0.8rem;">
            <thead>
              <tr>
                <th>Lector</th>
                <th>Fecha</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              ${book.prestamosAsociados.map(p => `
                <tr>
                  <td>${escapeHtml(p.usuarioNombre)}</td>
                  <td>${new Date(p.fechaPrestamo).toLocaleDateString()}</td>
                  <td><span class="status-pill ${p.estado.toLowerCase()}">${p.estado}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    content.innerHTML = `
      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap;">
        <div style="flex: 0 0 160px;">
          <img src="${escapeHtml(book.portadaUrl)}" alt="${escapeHtml(book.titulo)}" style="width: 100%; border-radius: var(--radius-md); box-shadow: var(--shadow-md);" onerror="this.src='https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80'">
        </div>
        <div style="flex: 1 1 280px; display: flex; flex-direction: column; gap: 0.5rem;">
          <h3 style="font-size: 1.3rem; font-weight: 800; color: var(--text-main);">${escapeHtml(book.titulo)}</h3>
          <p style="color: var(--primary); font-weight: 600;"><i class="fa-solid fa-feather"></i> ${escapeHtml(book.autor)}</p>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin: 0.25rem 0;">
            <span class="status-pill devuelto">${escapeHtml(book.categoria)}</span>
            <span class="status-pill ${isAvailable ? 'activo' : 'devuelto'}" style="${isAvailable ? 'background:#ecfdf5; color:#047857;' : 'background:#fef2f2; color:#b91c1c;'}">
              ${isAvailable ? `Disponible (${book.copiasDisponibles} copias)` : 'Agotado'}
            </span>
          </div>
          <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.5;">${escapeHtml(book.descripcion || 'Sin descripción.')}</p>
          <div style="margin-top: 0.5rem; font-size: 0.82rem; color: var(--text-muted); display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem;">
            <div><strong>ISBN:</strong> ${escapeHtml(book.isbn)}</div>
            <div><strong>Editorial:</strong> ${escapeHtml(book.editorial || 'N/A')}</div>
            <div><strong>Año:</strong> ${book.anioPublicacion || 'N/A'}</div>
            <div><strong>Total Copias:</strong> ${book.copiasTotales}</div>
          </div>
        </div>
      </div>

      <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
        <h4 style="font-size: 0.95rem; font-weight: 700; margin-bottom: 0.75rem;"><i class="fa-solid fa-clock-rotate-left"></i> Historial de Préstamos Asociados</h4>
        ${prestamosHtml}
      </div>
    `;

    // Configurar botón prestar en modal detalle
    const btnPrestar = document.getElementById('btnDetallePrestar');
    if (isAvailable) {
      btnPrestar.style.display = 'inline-flex';
      btnPrestar.onclick = () => {
        closeModal('modalDetalleLibro');
        openLoanModal(book.id);
      };
    } else {
      btnPrestar.style.display = 'none';
    }

    openModal('modalDetalleLibro');
  } catch (error) {
    console.error('Error:', error);
  }
}

// ==========================================
// RESTABLECER DATOS DE PRUEBA
// ==========================================
async function handleResetData() {
  if (!confirm('¿Desea restablecer el catálogo y préstamos a los datos iniciales de prueba?')) {
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/reiniciar-datos`, { method: 'POST' });
    const json = await res.json();
    if (res.ok) {
      showToast('¡Datos iniciales de prueba restaurados con éxito!', 'success');
      await loadAllData();
    }
  } catch (error) {
    showToast('Error al reiniciar datos.', 'error');
  }
}

// ==========================================
// EVENT LISTENERS & UI HELPERS
// ==========================================
function initEventListeners() {
  // Pestañas
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Búsqueda en vivo de libros con debounce
  let searchTimeout;
  document.getElementById('searchInput').addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(fetchBooks, 300);
  });

  // Filtros de categoría y disponibilidad
  document.getElementById('filterCategoria').addEventListener('change', fetchBooks);
  document.getElementById('filterDisponibilidad').addEventListener('change', fetchBooks);

  // Botón abrir modal nuevo libro desde catálogo
  document.getElementById('btnOpenNewBookModal').addEventListener('click', () => {
    switchTab('tab-nuevo-libro');
  });

  // Filtros de estado de préstamos
  document.querySelectorAll('.loan-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.loan-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      AppState.currentLoanFilter = btn.dataset.loanFilter;
      fetchLoans();
    });
  });

  // Formularios
  document.getElementById('formCreateBook').addEventListener('submit', handleCreateBook);
  document.getElementById('formCrearPrestamo').addEventListener('submit', handleCreateLoan);

  // Botón reiniciar datos
  document.getElementById('btnResetData').addEventListener('click', handleResetData);

  // Cerrar modales con clic afuera o ESC
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal('modalPrestamo');
      closeModal('modalDetalleLibro');
    }
  });

  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.add('hidden');
      }
    });
  });
}

function switchTab(tabId) {
  AppState.activeTab = tabId;

  // Botones de pestañas
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  // Contenido de pestañas
  document.querySelectorAll('.tab-content').forEach(section => {
    section.classList.toggle('active', section.id === tabId);
  });

  // Si cambia a catálogo o préstamos, recargar para asegurar sincronización
  if (tabId === 'tab-libros') fetchBooks();
  if (tabId === 'tab-prestamos') fetchLoans();
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}

// Toast Notifications
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-xmark';
  if (type === 'warning') icon = 'fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${icon} toast-icon"></i>
    <div class="toast-text">${escapeHtml(message)}</div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Sanitizadores para prevenir XSS
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeJs(str) {
  if (!str) return '';
  return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}
