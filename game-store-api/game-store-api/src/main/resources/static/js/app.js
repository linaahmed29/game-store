// Shared helpers used by every page

const API_BASE = '/api';

// Calls the REST API and returns parsed JSON. Throws an Error with the
// server's message (e.g. "Only 2 left of Hades on PlayStation 5") on failure.
async function api(path, options = {}) {
  const init = { method: options.method || 'GET', headers: {} };
  if (options.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }
  const res = await fetch(API_BASE + path, init);
  if (res.status === 204) return null;
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    const err = new Error((data && data.message) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Escape text before putting it into HTML
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const money = n => '$' + Number(n || 0).toFixed(2);

function toDate(value) {
  if (!value) return null;
  if (Array.isArray(value)) {
    const [y, m, d, h = 0, mi = 0] = value;
    return new Date(y, m - 1, d, h, mi);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(value + 'T00:00:00');
  return new Date(value);
}

function fmtDate(value) {
  const d = toDate(value);
  return d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

function fmtDateTime(value) {
  const d = toDate(value);
  return d ? d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
}

// YYYY-MM-DD for <input type="date">
function isoDate(value) {
  if (!value) return '';
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

function stars(rating) {
  if (rating == null) return '<span class="muted">No reviews yet</span>';
  const r = Math.round(Number(rating));
  return `<span class="stars" title="${Number(rating).toFixed(1)} out of 5">${'★'.repeat(r)}<span class="stars-off">${'★'.repeat(5 - r)}</span></span>`;
}

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

function toast(message, type = 'ok') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = 'show ' + type;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.className = ''; }, 3500);
}

function errorBox(err) {
  return `<div class="error-box">${esc(err.message)}</div>`;
}

const STATUS_CLASS = { pending: 'b-amber', shipped: 'b-blue', delivered: 'b-green', cancelled: 'b-red' };

function statusBadge(status) {
  return `<span class="badge ${STATUS_CLASS[status] || ''}">${esc(status)}</span>`;
}

// A colored "cover" for each game, generated from its title
function coverHue(title) {
  let h = 0;
  for (const ch of String(title)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return 250 + (h % 80); // purple to pink, like the StudentDB theme
}

function initials(title) {
  const skip = new Set(['the', 'of', 'a', 'an', 'and']);
  return String(title)
    .replace(/['’]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(w => w && !skip.has(w.toLowerCase()))
    .slice(0, 3)
    .map(w => w[0].toUpperCase())
    .join('');
}

function cover(title, extraClass = '') {
  return `<div class="cover ${extraClass}" style="--hue:${coverHue(title)}"><span>${esc(initials(title))}</span></div>`;
}

// ----- Cart (kept in the browser's localStorage) -----

const CART_KEY = 'gamestore-cart';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
}

function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage unavailable */ }
  updateCartCount();
}

function addToCart(item) {
  const cart = getCart();
  const found = cart.find(c => c.gameId === item.gameId && c.platformId === item.platformId);
  if (found) found.quantity += item.quantity;
  else cart.push(item);
  saveCart(cart);
}

function updateCartCount() {
  const el = document.getElementById('cart-count');
  if (!el) return;
  const n = getCart().reduce((sum, i) => sum + i.quantity, 0);
  el.textContent = n;
  el.hidden = n === 0;
}

// ----- Top navigation -----

function renderNav(active) {
  const links = [
    ['store', 'index.html', 'Store'],
    ['cart', 'cart.html', 'Cart'],
    ['customers', 'customers.html', 'Customers'],
    ['admin', 'admin.html', 'Admin'],
    ['reports', 'reports.html', 'Reports'],
  ];
  document.getElementById('nav').innerHTML = `
    <div class="nav-inner container">
      <a class="brand" href="index.html"><span class="logo">◆</span> Game Store</a>
      <nav>
        ${links.map(([key, href, label]) => `
          <a href="${href}" class="${key === active ? 'active' : ''}">${label}${key === 'cart' ? ' <span id="cart-count" class="count" hidden></span>' : ''}</a>`).join('')}
      </nav>
    </div>`;
  updateCartCount();
}

// Builds <option> tags from [value, label] pairs
function options(pairs, selected) {
  return pairs.map(([value, label]) =>
    `<option value="${esc(value)}" ${String(value) === String(selected ?? '') ? 'selected' : ''}>${esc(label)}</option>`).join('');
}
