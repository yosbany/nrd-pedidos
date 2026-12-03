// Lunch budget - products with tag LUNCH from product database

const LUNCH_TAG = 'LUNCH';
const LUNCH_STORAGE_KEY = 'nrd-pedidos-lunch-config';

// Ofertas de fiestas: las tarjetas muestran el surtido, la cotización detalla
// cada variedad de sándwich y permite editar cualquier cantidad.
const LUNCH_OFFERS = {
  5: {
    name: 'Mesa de Encuentro',
    personas: 5,
    bocaditos: 75,
    sandwichCount: 32,
    masaProductName: 'MASAS FINAS X KG · ¼ KG',
    items: [
      { productName: 'SANDWICH COPETIN - JAMON Y QUESO', quantity: 8 },
      { productName: 'SANDWICH COPETIN - JAMON Y CHOCLO', quantity: 8 },
      { productName: 'SANDWICH COPETIN - OLIMPICO', quantity: 8 },
      { productName: 'SANDWICH COPETIN - ATUN Y TOMATE', quantity: 8 },
      { productName: 'PEBETE COPETIN JAMON Y QUESO', quantity: 8 },
      { productName: 'CANASTITAS COPETIN - POLLO Y JARDINERA', quantity: 8 },
      { productName: 'EMPANADITAS COPETIN - CARNE', quantity: 8 },
      { productName: 'JESUITAS COPETIN RELLENAS', quantity: 19 },
      { productName: 'MASAS FINAS X KG · ¼ KG', quantity: 1, countsAsBocadito: false }
    ]
  },
  10: {
    name: 'Brindis Compartido',
    personas: 10,
    bocaditos: 150,
    sandwichCount: 64,
    masaProductName: 'MASAS FINAS X KG · ½ KG',
    items: [
      { productName: 'SANDWICH COPETIN - JAMON Y QUESO', quantity: 16 },
      { productName: 'SANDWICH COPETIN - JAMON Y CHOCLO', quantity: 16 },
      { productName: 'SANDWICH COPETIN - OLIMPICO', quantity: 16 },
      { productName: 'SANDWICH COPETIN - ATUN Y TOMATE', quantity: 16 },
      { productName: 'PEBETE COPETIN JAMON Y QUESO', quantity: 20 },
      { productName: 'EMPANADITAS COPETIN - CARNE', quantity: 20 },
      { productName: 'CANASTITAS COPETIN - HUMITA', quantity: 20 },
      { productName: 'JESUITAS COPETIN RELLENAS', quantity: 26 },
      { productName: 'MASAS FINAS X KG · ½ KG', quantity: 1, countsAsBocadito: false }
    ]
  },
  15: {
    name: 'Fiesta a lo Grande',
    personas: 15,
    bocaditos: 225,
    sandwichCount: 96,
    masaProductName: 'MASAS FINAS X KG · 1 KG',
    items: [
      { productName: 'SANDWICH COPETIN - JAMON Y QUESO', quantity: 24 },
      { productName: 'SANDWICH COPETIN - JAMON Y CHOCLO', quantity: 24 },
      { productName: 'SANDWICH COPETIN - OLIMPICO', quantity: 24 },
      { productName: 'SANDWICH COPETIN - ATUN Y TOMATE', quantity: 24 },
      { productName: 'PEBETE COPETIN JAMON Y QUESO', quantity: 30 },
      { productName: 'BOCADITO COPETIN DE PIZZA', quantity: 30 },
      { productName: 'CANASTITAS COPETIN - POLLO Y JARDINERA', quantity: 30 },
      { productName: 'JESUITAS COPETIN RELLENAS', quantity: 39 },
      { productName: 'MASAS FINAS X KG · 1 KG', quantity: 1, countsAsBocadito: false }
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
  tbody.querySelectorAll('tr').forEach(tr => {
    const input = tr.querySelector('.lunch-qty-input');
    const id = input?.dataset?.productId;
    if (id) {
      const qty = Math.max(0, parseInt(input?.value || '0', 10) || 0);
      quantities[id] = qty;
    }
  });
  return {
    cantPersonas: Math.max(1, parseInt(cantPersonasEl.value || '1', 10) || 1),
    quantities,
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
          price: 0,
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
      result.push({
        id,
        name,
        price: Number(item.price) || 0
      });
    }
    if (masasFinasProduct) {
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
  const sandwichItems = offer.items.filter(item => normalizeName(item.productName).startsWith('sandwich copetin'));
  const countedItems = offer.items.filter(item => item.countsAsBocadito !== false);
  const calculatedBocaditos = countedItems.reduce((total, item) => total + (Number(item.quantity) || 0), 0);
  const validSandwichMix = sandwichItems.length === 4 && sandwichItems.every(item => item.quantity > 0 && item.quantity % 8 === 0);
  const status = document.getElementById('lunch-offer-status');
  if (calculatedBocaditos !== offer.bocaditos || offer.bocaditos !== offer.personas * 15 || !validSandwichMix) {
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
    tr.innerHTML = `
      <td class="border border-gray-300 px-2 py-1.5 sm:px-3 sm:py-2 font-light text-gray-800">${escapeHtml(p.name)}</td>
      <td class="border border-gray-300 px-1 py-1">
        <input type="number" class="lunch-qty-input w-full px-2 py-1 border-0 bg-transparent text-sm text-center focus:outline-none focus:ring-0 focus:bg-gray-50 rounded-none" min="0" value="0" data-product-id="${escapeHtml(p.id)}">
      </td>
      <td class="border border-gray-300 px-2 py-1.5 sm:px-3 sm:py-2 text-right font-light text-gray-800">${formatLunchCurrency(p.price)}</td>
      <td class="lunch-row-total border border-gray-300 px-2 py-1.5 sm:px-3 sm:py-2 text-right font-light text-gray-800">-</td>
    `;
    tbody.appendChild(tr);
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
