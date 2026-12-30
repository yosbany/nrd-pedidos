// Lunch budget - products with tag LUNCH from product database

const LUNCH_TAG = 'LUNCH';
const LUNCH_STORAGE_KEY = 'nrd-pedidos-lunch-config';

// Ofertas de fiestas: las tarjetas muestran el surtido, la cotización detalla
// cada variedad de sándwich y permite editar cualquier cantidad.
/** Alineado al flyer "Lunch para tus Fiestas" (mismas cantidades que nrd-pedidos-app/services/lunchCombos.ts). */
const LUNCH_OFFERS = {
  5: {
    name: 'Mesa de Encuentro',
    personas: 5,
    bocaditos: 80,
    sandwichCount: 64,
    price: 1256,
    masaProductName: 'MASAS FINAS X KG · ¼ KG',
    items: [
      { productName: 'SANDWICH COPETIN - JAMON Y QUESO', quantity: 24 },
      { productName: 'SANDWICH COPETIN - JAMON Y CHOCLO', quantity: 24 },
      { productName: 'SANDWICH COPETIN - OLIMPICO', quantity: 16 },
      { productName: 'PEBETE COPETIN JAMON Y QUESO', quantity: 8 },
      { productName: 'JESUITAS COPETIN RELLENAS', quantity: 8, unitPrice: 17 },
      { productName: 'MASAS FINAS X KG · ¼ KG', quantity: 1, countsAsBocadito: false }
    ]
  },
  10: {
    name: 'Brindis Compartido',
    personas: 10,
    bocaditos: 150,
    sandwichCount: 120,
    price: 2538,
    masaProductName: 'MASAS FINAS X KG · ½ KG',
    items: [
      { productName: 'SANDWICH COPETIN - JAMON Y CHOCLO', quantity: 40 },
      { productName: 'SANDWICH COPETIN - ATUN Y TOMATE', quantity: 40 },
      { productName: 'SANDWICH COPETIN - OLIMPICO', quantity: 40 },
      { productName: 'PEBETE COPETIN JAMON Y QUESO', quantity: 10 },
      { productName: 'EMPANADITAS COPETIN - CARNE', quantity: 10 },
      { productName: 'JESUITAS COPETIN RELLENAS', quantity: 10, unitPrice: 17 },
      { productName: 'MASAS FINAS X KG · ½ KG', quantity: 1, countsAsBocadito: false }
    ]
  },
  15: {
    name: 'Fiesta a lo Grande',
    personas: 15,
    bocaditos: 225,
    sandwichCount: 144,
    price: 3413,
    masaProductName: 'MASAS FINAS X KG · ½ KG',
    items: [
      { productName: 'SANDWICH COPETIN - JAMON Y QUESO', quantity: 48 },
      { productName: 'SANDWICH COPETIN - JAMON Y CHOCLO', quantity: 48 },
      { productName: 'SANDWICH COPETIN - ATUN Y TOMATE', quantity: 48 },
      { productName: 'PEBETE COPETIN JAMON Y QUESO', quantity: 15 },
      { productName: 'BOCADITO COPETIN DE PIZZA', quantity: 22 },
      { productName: 'CANASTITAS COPETIN - POLLO Y JARDINERA', quantity: 22 },
      { productName: 'JESUITAS COPETIN RELLENAS', quantity: 22, unitPrice: 17 },
      { productName: 'MASAS FINAS X KG · ½ KG', quantity: 1, countsAsBocadito: false }
    ]
  }
};

function normalizeName(s) {
  if (s == null) return '';
  let t = String(s).toLowerCase().replace(/\s+/g, ' ').trim();
  const accents = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ñ: 'n', ü: 'u' };
  Object.keys(accents).forEach((k) => { t = t.replace(new RegExp(k, 'g'), accents[k]); });
  return t.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

let lunchProducts = []; // { id, name, price, ... } filtered by LUNCH tag

function getLunchConfigFromStorage() {
  try {
    const raw = localStorage.getItem(LUNCH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveLunchConfigToStorage(config) {
  try {
    localStorage.setItem(LUNCH_STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    logger.warn('Could not save lunch config to localStorage', e);
  }
}

function getLunchConfigFromDOM() {
  const tbody = document.getElementById('lunch-budget-tbody');
  const cantPersonasEl = document.getElementById('lunch-cant-personas');
  const filterCheckbox = document.getElementById('lunch-filter-rows-with-qty');
  if (!tbody || !cantPersonasEl) return null;
  const quantities = {};
  const notes = {};
  tbody.querySelectorAll('tr').forEach(tr => {
    const input = tr.querySelector('.lunch-qty-input');
    const id = input?.dataset?.productId;
    if (id) {
      const qty = Math.max(0, parseInt(input?.value || '0', 10) || 0);
      quantities[id] = qty;
      const note = (tr.dataset.note || '').trim();
      if (note) notes[id] = note;
    }
  });
  return {
    cantPersonas: Math.max(1, parseInt(cantPersonasEl.value || '1', 10) || 1),
    quantities,
    notes,
    filterRowsWithQty: filterCheckbox ? filterCheckbox.checked : false
  };
}

function applyLunchRowFilter() {
  const tbody = document.getElementById('lunch-budget-tbody');
  const filterCheckbox = document.getElementById('lunch-filter-rows-with-qty');
  if (!tbody || !filterCheckbox) return;
  const filterOn = filterCheckbox.checked;
  tbody.querySelectorAll('tr').forEach(tr => {
    const input = tr.querySelector('.lunch-qty-input');
    const qty = Math.max(0, parseInt(input?.value || '0', 10) || 0);
    tr.style.display = filterOn && qty <= 0 ? 'none' : '';
  });
}

/** Format currency, preserving cents for fractional pack prices. */
function formatLunchCurrency(value) {
  const raw = Number(value);
  if (value == null || !Number.isFinite(raw)) return '$ -';
  const n = Math.round(raw * 100) / 100;
  if (!Number.isInteger(n)) {
    const [whole, decimals] = n.toFixed(2).split('.');
    const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return '$ ' + groupedWhole + ',' + decimals;
  }
  if (window.formatCurrency) {
    return window.formatCurrency(n);
  }
  const parts = n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.').split('.');
  return '$ ' + parts.join('.') + ',00';
}

/**
 * Check if product or variant has LUNCH tag (tags can be on product or variant).
 * Supports tags as array or object (Firebase may store arrays as object with numeric keys).
 */
function hasLunchTag(item) {
  const raw = item.tags;
  if (!raw) return false;
  const tags = Array.isArray(raw) ? raw : (typeof raw === 'object' ? Object.values(raw) : []);
  return tags.some(t => String(t).toUpperCase() === LUNCH_TAG);
}

/**
 * Load fallback lunch products from LUNCH_OFFERS templates (when no real products exist).
 */
function loadFallbackLunchProducts() {
  if (lunchProducts.length > 0) return;
  const productSet = new Set();
  Object.values(LUNCH_OFFERS).forEach(offer => {
    offer.items.forEach(item => {
      if (item.productName && !productSet.has(item.productName)) {
        productSet.add(item.productName);
        lunchProducts.push({
          id: 'fallback_' + productSet.size,
          name: item.productName,
          price: Number(item.unitPrice) || 0,
          countsAsBocadito: item.countsAsBocadito !== false
        });
      }
    });
  });
  if (lunchProducts.length > 0) {
    logger.debug('Loaded fallback lunch products', { count: lunchProducts.length });
  }
}

/**
 * Load products with tag LUNCH (from base products + variants).
 */
async function loadLunchProducts() {
  const nrd = window.nrd;
  if (!nrd || !nrd.products) {
    logger.error('NRD products service not available');
    return [];
  }
  try {
    const [withVariants, withoutVariants] = await Promise.all([
      nrd.products.getAll({ withVariants: true }),
      nrd.products.getAll({ withVariants: false })
    ]);
    const allItems = [...(withVariants || []), ...(withoutVariants || [])];
    const result = [];
    let masasFinasProduct = null;
    for (const item of allItems) {
      if (item.active === false) continue;
      const rawName = String(item.name || item.productName || '').trim();
      if (!masasFinasProduct && normalizeName(rawName) === normalizeName('MASAS FINAS X KG')) {
        masasFinasProduct = item;
      }
      if (!hasLunchTag(item)) continue;
      const id = item.variantId ? `${item.productId}_${item.variantId}` : (item.id || item.productId);
      // La API (withVariants) ya entrega name = "Padre - Variante"; no volver a concatenar.
      const parent = String(item.productName || '').trim();
      const variantName = String(item.name || '').trim();
      let name = variantName || parent;
      if (item.variantId && parent && variantName && variantName !== parent && !variantName.startsWith(parent + ' - ')) {
        name = parent + ' - ' + variantName;
      }
      const isMasasPack = /masas\s+finas/i.test(name) && /[¼½]|1\/[24]|\b1\s*kg\b/i.test(name);
      result.push({
        id,
        productId: item.productId || null,
        name,
        price: Number(item.price) || 0,
        countsAsBocadito: isMasasPack ? false : undefined
      });
    }
    // Packs ¼ / ½ / 1 kg: si ya existen como productos LUNCH en la BD, no sintetizar.
    const hasRealMasasPack = result.some(
      (p) => /masas\s+finas/i.test(p.name) && /[¼½]|1\/[24]|\b1\s*kg\b/i.test(p.name)
    );
    if (masasFinasProduct && !hasRealMasasPack) {
      const basePrice = Number(masasFinasProduct.price);
      if (Number.isFinite(basePrice) && basePrice > 0) {
        [
          { suffix: '¼ KG', factor: 0.25 },
          { suffix: '½ KG', factor: 0.5 },
          { suffix: '1 KG', factor: 1 }
        ].forEach((pack, index) => {
          result.push({
            id: `lunch-masas-finas-${index + 1}`,
            name: `MASAS FINAS X KG · ${pack.suffix}`,
            price: basePrice * pack.factor,
            countsAsBocadito: false
          });
        });
      }
    }
    lunchProducts = result;
    logger.debug('Lunch products loaded', { count: result.length });
    return result;
  } catch (error) {
    logger.error('Error loading lunch products', error);
    lunchProducts = [];
    return [];
  }
}

/**
 * Aplica una oferta precargada (5, 10 o 15 personas): setea cantidades por producto y cant. personas.
 */
function applyLunchOffer(personas) {
  const offer = LUNCH_OFFERS[personas];
  if (!offer || !offer.items.length) return;
  const tbody = document.getElementById('lunch-budget-tbody');
  const cantPersonasEl = document.getElementById('lunch-cant-personas');
  if (!tbody || !cantPersonasEl) return;
  const countedItems = offer.items.filter(item => item.countsAsBocadito !== false);
  const calculatedBocaditos = countedItems.reduce((total, item) => total + (Number(item.quantity) || 0), 0);
  const status = document.getElementById('lunch-offer-status');
  if (calculatedBocaditos !== offer.bocaditos) {
    if (status) {
      status.hidden = false;
      status.className = 'mt-2 text-sm text-red-700';
      status.textContent = 'No se pudo cargar la plantilla porque sus cantidades no coinciden con el total definido.';
    }
    return;
  }

  const rows = Array.from(tbody.querySelectorAll('tr'));
  const resolvedItems = offer.items.map(item => {
    const expectedName = normalizeName(item.productName);
    const row = rows.find(candidate => normalizeName(candidate.querySelector('td:first-child')?.textContent || '') === expectedName);
    return { item, row, input: row?.querySelector('.lunch-qty-input') };
  });
  const missingItems = resolvedItems.filter(entry => !entry.input).map(entry => entry.item.productName);
  if (missingItems.length) {
    if (status) {
      status.hidden = false;
      status.className = 'mt-2 text-sm text-red-700';
      status.textContent = `No se cargó la cotización completa. Falta en el catálogo: ${missingItems.join(', ')}.`;
    }
    return;
  }

  rows.forEach(row => {
    const input = row.querySelector('.lunch-qty-input');
    if (input) input.value = '0';
  });
  resolvedItems.forEach(({ item, input }) => {
    input.value = item.quantity;
  });
  cantPersonasEl.value = offer.personas;
  updateLunchTotals();
  if (status) {
    status.hidden = false;
    status.className = 'mt-2 text-sm text-green-700';
    status.textContent = `${offer.name} cargada: ${offer.bocaditos} bocaditos para ${offer.personas} personas, con ${offer.sandwichCount} sándwiches surtidos detallados por variedad y ${offer.masaProductName.toLowerCase()}. Podés editar las cantidades en la tabla.`;
  }
}

/**
 * Recalculate row total and global summary (total bocaditos, bocaditos x persona, importe total).
 */
function updateLunchTotals() {
  const tbody = document.getElementById('lunch-budget-tbody');
  const cantPersonasEl = document.getElementById('lunch-cant-personas');
  const totalBocaditosEl = document.getElementById('lunch-total-bocaditos');
  const bocaditosXPersonaEl = document.getElementById('lunch-bocaditos-x-persona');
  const importeTotalEl = document.getElementById('lunch-importe-total');
  if (!tbody || !cantPersonasEl) return;

  let totalBocaditos = 0;
  let importeTotal = 0;

  tbody.querySelectorAll('tr').forEach(tr => {
    const qtyInput = tr.querySelector('.lunch-qty-input');
    const price = Number(tr.dataset.price) || 0;
    const qty = Math.max(0, parseInt(qtyInput?.value || '0', 10) || 0);
    if (tr.dataset.countsAsBocadito !== 'false') totalBocaditos += qty;
    const rowTotal = price * qty;
    importeTotal += rowTotal;
    const totalCell = tr.querySelector('.lunch-row-total');
    if (totalCell) {
      totalCell.textContent = qty > 0 ? formatLunchCurrency(rowTotal) : '-';
    }
  });

  const cantPersonas = Math.max(1, parseInt(cantPersonasEl.value || '1', 10) || 1);
  const bocaditosXPersona = cantPersonas > 0 ? Math.round((totalBocaditos / cantPersonas) * 100) / 100 : 0;

  if (totalBocaditosEl) totalBocaditosEl.textContent = totalBocaditos;
  if (bocaditosXPersonaEl) bocaditosXPersonaEl.textContent = bocaditosXPersona;
  if (importeTotalEl) importeTotalEl.textContent = importeTotal > 0 ? formatLunchCurrency(importeTotal) : '$ -';

  const config = getLunchConfigFromDOM();
  if (config) saveLunchConfigToStorage(config);
  applyLunchRowFilter();
}

/**
 * Render lunch table from lunchProducts and bind quantity inputs.
 */
function renderLunchTable() {
  const tbody = document.getElementById('lunch-budget-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';
  if (lunchProducts.length === 0) {
    loadFallbackLunchProducts();
    if (lunchProducts.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="4" class="border border-gray-300 px-3 py-4 text-center text-gray-600">No hay productos con etiqueta LUNCH. Agregue la etiqueta "LUNCH" a los productos en la gestión de productos.</td>';
      tbody.appendChild(tr);
      updateLunchTotals();
      return;
    }
  }

  lunchProducts.forEach(p => {
    const tr = document.createElement('tr');
    tr.dataset.price = p.price;
    tr.dataset.countsAsBocadito = p.countsAsBocadito === false ? 'false' : 'true';
    tr.dataset.note = '';
    tr.innerHTML = `
      <td class="lunch-name-cell border border-gray-300 px-1.5 py-1.5 sm:px-3 sm:py-2 font-light text-gray-800 cursor-pointer text-xs sm:text-base break-words align-middle" title="Doble clic para agregar una nota">
        <div class="lunch-name-text">${escapeHtml(p.name)}</div>
        <div class="lunch-note-display hidden mt-0.5 text-xs text-amber-700 whitespace-pre-wrap"></div>
        <div class="lunch-note-editor hidden mt-1">
          <input type="text" class="lunch-note-input w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:border-green-600" placeholder="Nota para este producto (ej: sin cebolla)" maxlength="200">
        </div>
      </td>
      <td class="border border-gray-300 px-1 py-1">
        <input type="number" inputmode="numeric" class="lunch-qty-input w-full px-1 sm:px-2 py-1 border-0 bg-transparent text-sm text-center focus:outline-none focus:ring-0 focus:bg-gray-50 rounded-none" min="0" value="0" data-product-id="${escapeHtml(p.id)}">
      </td>
      <td class="border border-gray-300 px-1 py-1.5 sm:px-3 sm:py-2 text-right font-light text-gray-800 text-xs sm:text-base whitespace-nowrap align-middle">${formatLunchCurrency(p.price)}</td>
      <td class="lunch-row-total border border-gray-300 px-1 py-1.5 sm:px-3 sm:py-2 text-right font-light text-gray-800 text-xs sm:text-base whitespace-nowrap align-middle">-</td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.lunch-name-cell').forEach(cell => {
    cell.addEventListener('dblclick', () => openLunchNoteEditor(cell.closest('tr')));
  });

  tbody.querySelectorAll('.lunch-qty-input').forEach(input => {
    input.addEventListener('input', updateLunchTotals);
    input.addEventListener('change', updateLunchTotals);
    // Al hacer clic en la celda, limpiar el contenido para ingresar el nuevo número (no al tabular)
    input.addEventListener('mousedown', function () {
      this.value = '';
      updateLunchTotals();
    });
  });

  const cantPersonasEl = document.getElementById('lunch-cant-personas');
  if (cantPersonasEl) {
    cantPersonasEl.removeEventListener('input', updateLunchTotals);
    cantPersonasEl.removeEventListener('change', updateLunchTotals);
    cantPersonasEl.addEventListener('input', updateLunchTotals);
    cantPersonasEl.addEventListener('change', updateLunchTotals);
  }

  // Restaurar desde localStorage
  const saved = getLunchConfigFromStorage();
  if (saved) {
    if (saved.cantPersonas != null) {
      const cp = document.getElementById('lunch-cant-personas');
      if (cp) cp.value = Math.max(1, saved.cantPersonas);
    }
    if (saved.notes && typeof saved.notes === 'object') {
      tbody.querySelectorAll('tr').forEach(tr => {
        const id = tr.querySelector('.lunch-qty-input')?.dataset?.productId;
        if (id && typeof saved.notes[id] === 'string') setLunchRowNote(tr, saved.notes[id]);
      });
    }
    if (saved.quantities && typeof saved.quantities === 'object') {
      tbody.querySelectorAll('.lunch-qty-input').forEach(input => {
        const id = input.dataset.productId;
        if (id && saved.quantities[id] != null) {
          const q = Math.max(0, parseInt(saved.quantities[id], 10) || 0);
          input.value = q;
        }
      });
    }
    const filterCb = document.getElementById('lunch-filter-rows-with-qty');
    if (filterCb && typeof saved.filterRowsWithQty === 'boolean') filterCb.checked = saved.filterRowsWithQty;
  }

  updateLunchTotals();
}

function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

let lunchTopActionsSetup = false;

function setupLunchTopActions() {
  if (lunchTopActionsSetup) return;
  lunchTopActionsSetup = true;
  const clearBtn = document.getElementById('lunch-clear-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const tbody = document.getElementById('lunch-budget-tbody');
      if (tbody) {
        tbody.querySelectorAll('.lunch-qty-input').forEach(input => {
          input.value = '0';
        });
        tbody.querySelectorAll('tr').forEach(tr => setLunchRowNote(tr, ''));
      }
      const cp = document.getElementById('lunch-cant-personas');
      if (cp) cp.value = '10';
      updateLunchTotals();
    });
  }
  Object.keys(LUNCH_OFFERS).forEach((personas) => {
    const btn = document.getElementById(`lunch-offer-${personas}-btn`);
    if (btn) {
      btn.addEventListener('click', () => applyLunchOffer(personas));
    }
  });
  const filterCb = document.getElementById('lunch-filter-rows-with-qty');
  if (filterCb) {
    filterCb.addEventListener('change', () => {
      applyLunchRowFilter();
      const config = getLunchConfigFromDOM();
      if (config) saveLunchConfigToStorage(config);
    });
  }
  setupLunchRegisterOrder();
}

/**
 * Arma los items del pedido desde las filas con cantidad > 0 de la cotización.
 * Devuelve { items, subtotal, bocaditos } o null si no hay nada que registrar.
 */
/** Muestra la nota debajo del nombre y la guarda en la fila (data-note). */
function setLunchRowNote(tr, note) {
  const text = (note || '').trim();
  tr.dataset.note = text;
  const display = tr.querySelector('.lunch-note-display');
  if (display) {
    display.textContent = text;
    display.classList.toggle('hidden', !text);
  }
}

/** Doble clic en el nombre: abre el campo de nota de la fila. */
function openLunchNoteEditor(tr) {
  if (!tr) return;
  const editor = tr.querySelector('.lunch-note-editor');
  const input = tr.querySelector('.lunch-note-input');
  const display = tr.querySelector('.lunch-note-display');
  if (!editor || !input) return;
  input.value = tr.dataset.note || '';
  editor.classList.remove('hidden');
  if (display) display.classList.add('hidden');
  input.focus();
  input.select();

  let done = false;
  const close = (save) => {
    if (done) return;
    done = true;
    if (save) setLunchRowNote(tr, input.value);
    editor.classList.add('hidden');
    if (display) display.classList.toggle('hidden', !tr.dataset.note);
    input.removeEventListener('keydown', onKey);
    input.removeEventListener('blur', onBlur);
    updateLunchTotals();
  };
  const onKey = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); close(true); }
    if (e.key === 'Escape') { e.preventDefault(); close(false); }
  };
  const onBlur = () => close(true);
  input.addEventListener('keydown', onKey);
  input.addEventListener('blur', onBlur);
}

function buildLunchOrderItems() {
  const tbody = document.getElementById('lunch-budget-tbody');
  if (!tbody) return null;
  const items = [];
  let subtotal = 0;
  tbody.querySelectorAll('tr').forEach(tr => {
    const input = tr.querySelector('.lunch-qty-input');
    const qty = Math.max(0, parseInt(input?.value || '0', 10) || 0);
    if (qty <= 0) return;
    const id = input?.dataset?.productId;
    const product = lunchProducts.find(p => p.id === id);
    if (!product) return;
    const price = Number(product.price) || 0;
    const item = {
      productId: product.productId || null,
      productName: product.name,
      quantity: qty,
      price
    };
    const note = (tr.dataset.note || '').trim();
    if (note) item.note = note;
    items.push(item);
    subtotal += price * qty;
  });
  if (items.length === 0) return null;
  const bocaditos = Array.from(tbody.querySelectorAll('tr')).reduce((total, tr) => {
    const qty = Math.max(0, parseInt(tr.querySelector('.lunch-qty-input')?.value || '0', 10) || 0);
    return tr.dataset.countsAsBocadito === 'false' ? total : total + qty;
  }, 0);
  return { items, subtotal, bocaditos };
}

function setLunchRegisterStatus(message) {
  const status = document.getElementById('lunch-register-status');
  if (!status) return;
  status.textContent = message || '';
  status.hidden = !message;
}

function openLunchRegisterForm() {
  const form = document.getElementById('lunch-register-form');
  if (!form) return;
  const built = buildLunchOrderItems();
  if (!built) {
    showError('Cargue al menos una cantidad en la cotización antes de registrar el pedido.');
    return;
  }
  const dateInput = document.getElementById('lunch-order-date');
  if (dateInput && !dateInput.value) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const pad = (n) => String(n).padStart(2, '0');
    dateInput.value = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`;
  }
  setLunchRegisterStatus('');
  form.classList.remove('hidden');
  loadLunchClients();
  document.getElementById('lunch-client-search')?.focus();
}

function closeLunchRegisterForm() {
  document.getElementById('lunch-register-form')?.classList.add('hidden');
  setLunchRegisterStatus('');
  resetLunchClientPicker();
}

// ---- Selección de cliente (mismo criterio que el formulario de pedidos) ----

let lunchClients = []; // { id, name, phone }
let lunchSelectedClient = null;

async function loadLunchClients() {
  const nrd = window.nrd;
  if (!nrd || !nrd.clients) return;
  try {
    const raw = await nrd.clients.getAll();
    const list = Array.isArray(raw) ? raw : Object.entries(raw || {}).map(([id, c]) => ({ id, ...c }));
    lunchClients = list
      .filter(c => c && c.id)
      .map(c => ({ id: c.id, name: String(c.name || '').trim(), phone: String(c.phone || '').trim() }));
  } catch (error) {
    logger.error('Error loading clients for lunch', error);
    lunchClients = [];
  }
}

function resetLunchClientPicker() {
  lunchSelectedClient = null;
  const search = document.getElementById('lunch-client-search');
  if (search) search.value = '';
  document.getElementById('lunch-client-results')?.classList.add('hidden');
  document.getElementById('lunch-client-selected')?.classList.add('hidden');
  document.getElementById('lunch-client-search-wrap')?.classList.remove('hidden');
  document.getElementById('lunch-client-new')?.classList.add('hidden');
  ['lunch-new-client-name', 'lunch-new-client-phone'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function selectLunchClient(client) {
  lunchSelectedClient = client;
  document.getElementById('lunch-client-selected-name').textContent = client.name || 'Sin nombre';
  const phoneEl = document.getElementById('lunch-client-selected-phone');
  phoneEl.textContent = client.phone || '';
  phoneEl.style.display = client.phone ? 'block' : 'none';
  document.getElementById('lunch-client-selected')?.classList.remove('hidden');
  document.getElementById('lunch-client-search-wrap')?.classList.add('hidden');
  document.getElementById('lunch-client-new')?.classList.add('hidden');
  document.getElementById('lunch-client-results')?.classList.add('hidden');
  setLunchRegisterStatus('');
}

function searchLunchClients(query) {
  const results = document.getElementById('lunch-client-results');
  if (!results) return;
  const term = normalizeName(query);
  if (!term) { results.classList.add('hidden'); results.innerHTML = ''; return; }
  const matches = lunchClients.filter(c =>
    normalizeName(c.name).includes(term) || normalizeName(c.phone).includes(term)
  ).slice(0, 30);

  results.innerHTML = '';
  if (matches.length === 0) {
    results.innerHTML = '<div class="px-3 py-2 text-sm text-gray-500">No se encontraron clientes</div>';
  } else {
    matches.forEach(c => {
      const item = document.createElement('div');
      item.className = 'px-3 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0';
      item.innerHTML = `<div class="font-light text-sm">${escapeHtml(c.name || 'Sin nombre')}</div>` +
        (c.phone ? `<div class="text-xs text-gray-600">${escapeHtml(c.phone)}</div>` : '');
      item.addEventListener('click', () => selectLunchClient(c));
      results.appendChild(item);
    });
  }
  results.classList.remove('hidden');
}

function openLunchNewClient() {
  document.getElementById('lunch-client-new')?.classList.remove('hidden');
  document.getElementById('lunch-client-results')?.classList.add('hidden');
  const typed = document.getElementById('lunch-client-search')?.value.trim() || '';
  const nameEl = document.getElementById('lunch-new-client-name');
  if (nameEl && !nameEl.value) nameEl.value = typed;
  nameEl?.focus();
}

async function saveLunchNewClient() {
  const name = (document.getElementById('lunch-new-client-name')?.value || '').trim();
  const phone = (document.getElementById('lunch-new-client-phone')?.value || '').trim();
  if (!name) { setLunchRegisterStatus('Ingrese el nombre del nuevo cliente.'); return; }
  const nrd = window.nrd;
  if (!nrd || !nrd.clients) { setLunchRegisterStatus('Servicio de clientes no disponible.'); return; }

  const btn = document.getElementById('lunch-new-client-save');
  if (btn) btn.disabled = true;
  try {
    if (typeof showSpinner === 'function') showSpinner('Guardando cliente...');
    const clientData = { name, phone: phone || null, address: null, description: null, preferredPrices: null };
    const id = await nrd.clients.create(clientData);
    if (typeof hideSpinner === 'function') hideSpinner();
    const client = { id, name, phone };
    lunchClients.push(client);
    selectLunchClient(client);
  } catch (error) {
    if (typeof hideSpinner === 'function') hideSpinner();
    logger.error('Failed to create client from lunch', error);
    setLunchRegisterStatus('Error al guardar cliente: ' + (error?.message || error));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function saveLunchAsOrder() {
  if (!lunchSelectedClient) { setLunchRegisterStatus('Seleccione un cliente o agregue uno nuevo.'); return; }
  const name = lunchSelectedClient.name || 'Cliente';
  const phone = lunchSelectedClient.phone || '';
  const clientId = lunchSelectedClient.id;
  const dateValue = document.getElementById('lunch-order-date')?.value || '';
  const timeValue = document.getElementById('lunch-order-time')?.value || '12:00';

  if (!dateValue) { setLunchRegisterStatus('Ingrese la fecha de entrega.'); return; }

  const deliveryDate = new Date(`${dateValue}T${timeValue}`).getTime();
  if (!Number.isFinite(deliveryDate)) { setLunchRegisterStatus('Fecha u hora no válida.'); return; }

  const built = buildLunchOrderItems();
  if (!built) { setLunchRegisterStatus('No hay productos con cantidad en la cotización.'); return; }

  const nrd = window.nrd;
  if (!nrd || !nrd.orders) { setLunchRegisterStatus('Servicio de pedidos no disponible.'); return; }

  const nowTs = Date.now();
  const orderData = {
    clientId,
    clientName: phone ? `${name} - ${phone}` : name,
    clientDisplayName: name,
    clientPhone: phone || null,
    createdAt: nowTs,
    updatedAt: nowTs,
    status: 'Pendiente',
    items: built.items,
    total: built.subtotal,
    subtotal: built.subtotal,
    notes: `Presupuesto lunch · ${built.bocaditos} bocaditos`,
    deliveryDate,
    deliveryType: 'envio',
    source: 'pedidos-web'
  };

  const saveBtn = document.getElementById('lunch-register-save');
  if (saveBtn) saveBtn.disabled = true;
  setLunchRegisterStatus('');
  try {
    if (typeof showSpinner === 'function') showSpinner('Guardando pedido...');
    const orderId = await nrd.orders.create(orderData);
    logger.info('Lunch order created', { orderId, total: built.subtotal });
    if (typeof hideSpinner === 'function') hideSpinner();
    closeLunchRegisterForm();
    await showSuccess('Pedido de lunch registrado. Figura en Pedidos como Pendiente.');
  } catch (error) {
    if (typeof hideSpinner === 'function') hideSpinner();
    logger.error('Failed to save lunch order', error);
    setLunchRegisterStatus('Error al guardar pedido: ' + (error?.message || error));
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

let lunchRegisterSetup = false;

function setupLunchRegisterOrder() {
  if (lunchRegisterSetup) return;
  lunchRegisterSetup = true;
  document.getElementById('lunch-register-btn')?.addEventListener('click', openLunchRegisterForm);
  document.getElementById('lunch-register-cancel')?.addEventListener('click', closeLunchRegisterForm);
  document.getElementById('lunch-register-save')?.addEventListener('click', saveLunchAsOrder);

  const search = document.getElementById('lunch-client-search');
  search?.addEventListener('input', () => searchLunchClients(search.value));
  document.getElementById('lunch-client-change-btn')?.addEventListener('click', resetLunchClientPicker);
  document.getElementById('lunch-client-add-btn')?.addEventListener('click', openLunchNewClient);
  document.getElementById('lunch-new-client-cancel')?.addEventListener('click', () => {
    document.getElementById('lunch-client-new')?.classList.add('hidden');
  });
  document.getElementById('lunch-new-client-save')?.addEventListener('click', saveLunchNewClient);
}

/**
 * Load lunch view: fetch LUNCH products and render table.
 */
function loadLunch() {
  logger.debug('Loading lunch view');
  setupLunchTopActions();
  loadLunchProducts().then(() => {
    renderLunchTable();
  });
}
