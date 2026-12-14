// Admin page: inventory (GAME_PLATFORM), orders, and full add/edit/delete
// for games, developers and platforms
renderNav('admin');

// ----- Tabs -----
const tabs = document.querySelectorAll('.tab');
const loaders = {};
const loaded = new Set();

function showTab(name) {
  tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('main section').forEach(s => { s.hidden = s.id !== `tab-${name}`; });
  history.replaceState(null, '', `#${name}`);
  if (!loaded.has(name)) {
    loaded.add(name);
    loaders[name]();
  }
}
tabs.forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));

// ----- Inventory -----
let listings = [];

async function loadInventory() {
  const body = document.getElementById('inventory-body');
  try {
    const [ls, games, platforms] = await Promise.all([api('/listings'), api('/games'), api('/platforms')]);
    listings = ls.sort((a, b) => a.game.title.localeCompare(b.game.title) || a.platform.name.localeCompare(b.platform.name));
    renderInventory();
    const form = document.getElementById('listing-form');
    form.gameId.innerHTML = '<option value="">Choose a game…</option>' + options(games.map(g => [g.gameId, g.title]));
    form.platformId.innerHTML = '<option value="">Choose a platform…</option>' + options(platforms.map(p => [p.platformId, p.name]));
  } catch (err) {
    body.innerHTML = `<tr><td colspan="5">${errorBox(err)}</td></tr>`;
  }
}

function renderInventory() {
  const lowOnly = document.getElementById('low-only').checked;
  const rows = listings.filter(l => !lowOnly || l.stockQty <= 5);
  document.getElementById('inventory-body').innerHTML = rows.length ? rows.map(l => `
    <tr class="${l.stockQty <= 5 ? 'low' : ''}" data-g="${l.gameId}" data-p="${l.platformId}">
      <td><a href="game.html?id=${l.gameId}">${esc(l.game.title)}</a></td>
      <td>${esc(l.platform.name)}</td>
      <td><input type="number" step="0.01" min="0" value="${Number(l.price).toFixed(2)}" data-field="price" aria-label="Price"></td>
      <td><input type="number" min="0" value="${l.stockQty}" data-field="stockQty" aria-label="Stock"></td>
      <td class="actions">
        <button class="btn small primary" data-act="save">Save</button>
        <button class="btn small danger" data-act="remove">Remove</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="5" class="empty">Nothing is low on stock.</td></tr>';
}

document.getElementById('low-only').addEventListener('change', renderInventory);

document.getElementById('inventory-body').addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const row = btn.closest('tr');
  const path = `/listings/${row.dataset.g}/${row.dataset.p}`;
  try {
    if (btn.dataset.act === 'save') {
      // PUT /api/listings/{gameId}/{platformId}
      await api(path, {
        method: 'PUT',
        body: {
          price: Number(row.querySelector('[data-field="price"]').value),
          stockQty: Number(row.querySelector('[data-field="stockQty"]').value),
        },
      });
      toast('Listing saved');
    } else {
      if (!confirm('Stop selling this game on this platform?')) return;
      // DELETE /api/listings/{gameId}/{platformId}
      await api(path, { method: 'DELETE' });
      toast('Listing removed');
    }
    loadInventory();
  } catch (err) {
    toast(err.status === 409 ? 'This listing has been ordered before, so it cannot be removed. Set its stock to 0 instead.' : err.message, 'error');
  }
});

document.getElementById('listing-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  try {
    // POST /api/listings
    await api('/listings', {
      method: 'POST',
      body: {
        gameId: Number(f.gameId.value), platformId: Number(f.platformId.value),
        price: Number(f.price.value), stockQty: Number(f.stockQty.value),
      },
    });
    toast('Listing added');
    f.reset();
    loadInventory();
  } catch (err) {
    toast(err.message, 'error');
  }
});

// ----- Orders -----
async function loadOrders() {
  const body = document.getElementById('orders-body');
  const status = document.getElementById('status-filter').value;
  try {
    const rows = (await api('/reports/order-summaries')).filter(o => !status || o.status === status);
    body.innerHTML = rows.length ? rows.map(o => `
      <tr data-order="${o.order_id}">
        <td><button class="btn small" data-act="items">#${o.order_id}</button></td>
        <td><a href="customers.html?id=${o.customer_id}">${esc(o.customer)}</a></td>
        <td>${esc(o.order_date)}</td>
        <td class="num">${o.items}</td>
        <td class="num">${money(o.total)}</td>
        <td>
          ${o.status === 'cancelled' ? statusBadge('cancelled') : `
            <select data-act="status" aria-label="Status">
              ${options([['pending', 'Pending'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']], o.status)}
            </select>`}
        </td>
        <td class="actions"><button class="btn small danger" data-act="delete">Delete</button></td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty">No orders.</td></tr>';
  } catch (err) {
    body.innerHTML = `<tr><td colspan="7">${errorBox(err)}</td></tr>`;
  }
}

document.getElementById('status-filter').addEventListener('change', loadOrders);

document.getElementById('orders-body').addEventListener('change', async e => {
  if (e.target.dataset.act !== 'status') return;
  const id = e.target.closest('tr').dataset.order;
  const status = e.target.value;
  if (status === 'cancelled' && !confirm(`Cancel order #${id}? Its games go back in stock and its loyalty points are taken back.`)) {
    loadOrders();
    return;
  }
  try {
    // PUT /api/orders/{id}/status
    await api(`/orders/${id}/status`, { method: 'PUT', body: { status } });
    toast(`Order #${id} is now ${status}`);
  } catch (err) {
    toast(err.message, 'error');
  }
  loadOrders();
});

document.getElementById('orders-body').addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.dataset.act === 'status') return;
  const row = btn.closest('tr');
  const id = row.dataset.order;

  if (btn.dataset.act === 'items') {
    const next = row.nextElementSibling;
    if (next && next.classList.contains('items-row')) { next.remove(); return; }
    try {
      const items = await api(`/orders/${id}/items`);
      row.insertAdjacentHTML('afterend', `<tr class="items-row"><td colspan="7">
        ${items.map(i => `${i.quantity} × ${esc(i.gamePlatform?.game?.title)} (${esc(i.gamePlatform?.platform?.name)}) at ${money(i.unitPrice)}`).join('<br>')}
      </td></tr>`);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  if (btn.dataset.act === 'delete') {
    if (!confirm(`Delete order #${id}? If it is still active, its games go back in stock.`)) return;
    try {
      await api(`/orders/${id}`, { method: 'DELETE' });
      toast(`Order #${id} deleted`);
      loadOrders();
    } catch (err) {
      toast(err.message, 'error');
    }
  }
});

// ----- Reusable add/edit/delete table for games, developers and platforms -----
function makeCrud(cfg) {
  const root = document.getElementById(cfg.el);
  root.innerHTML = `
    <div class="section-head">
      <h2>${cfg.title}</h2>
      <button class="btn primary" data-act="new">Add ${cfg.singular}</button>
    </div>
    <div class="form-slot"></div>
    <div class="table-wrap">
      <table class="table">
        <thead><tr>${cfg.columns.map(c => `<th>${c.label}</th>`).join('')}<th></th></tr></thead>
        <tbody></tbody>
      </table>
    </div>`;
  const tbody = root.querySelector('tbody');
  const slot = root.querySelector('.form-slot');
  let rows = [];

  async function load() {
    try {
      rows = await api(cfg.endpoint);
      if (cfg.sort) rows.sort(cfg.sort);
      tbody.innerHTML = rows.length ? rows.map(r => `
        <tr>
          ${cfg.columns.map(c => `<td>${c.render(r)}</td>`).join('')}
          <td class="actions">
            <button class="btn small" data-act="edit" data-id="${r[cfg.idKey]}">Edit</button>
            <button class="btn small danger" data-act="delete" data-id="${r[cfg.idKey]}">Delete</button>
          </td>
        </tr>`).join('') : `<tr><td colspan="${cfg.columns.length + 1}" class="empty">None yet.</td></tr>`;
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="${cfg.columns.length + 1}">${errorBox(err)}</td></tr>`;
    }
  }

  async function openForm(row) {
    const fields = await Promise.all(cfg.fields.map(async f => {
      const value = row ? row[f.name] : f.default;
      if (f.type === 'select') {
        const opts = typeof f.options === 'function' ? await f.options() : f.options;
        return `<label>${f.label}<select name="${f.name}" ${f.required ? 'required' : ''}>
          <option value="">Choose…</option>${options(opts, value)}</select></label>`;
      }
      const shown = f.type === 'date' ? isoDate(value) : (value ?? '');
      return `<label>${f.label}<input name="${f.name}" type="${f.type || 'text'}"
        ${f.required ? 'required' : ''} ${f.max ? `maxlength="${f.max}"` : ''}
        ${f.min != null ? `min="${f.min}"` : ''} value="${esc(shown)}"></label>`;
    }));
    slot.innerHTML = `
      <form class="panel form-grid">
        <h3 class="full">${row ? 'Edit' : 'Add'} ${cfg.singular}</h3>
        ${fields.join('')}
        <div class="form-actions">
          <button class="btn primary" type="submit">${row ? 'Save changes' : 'Add ' + cfg.singular}</button>
          <button class="btn" type="button" data-act="cancel">Cancel</button>
        </div>
      </form>`;
    const form = slot.querySelector('form');
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const body = {};
      for (const f of cfg.fields) {
        const raw = form.elements[f.name].value.trim();
        body[f.name] = raw === '' ? null : (f.numeric || f.type === 'number' ? Number(raw) : raw);
      }
      try {
        if (row) await api(`${cfg.endpoint}/${row[cfg.idKey]}`, { method: 'PUT', body });
        else await api(cfg.endpoint, { method: 'POST', body });
        toast(`${cfg.singular[0].toUpperCase() + cfg.singular.slice(1)} ${row ? 'saved' : 'added'}`);
        slot.innerHTML = '';
        load();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  root.addEventListener('click', async e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'new') openForm(null);
    if (act === 'cancel') slot.innerHTML = '';
    if (act === 'edit') openForm(rows.find(r => String(r[cfg.idKey]) === btn.dataset.id));
    if (act === 'delete') {
      const row = rows.find(r => String(r[cfg.idKey]) === btn.dataset.id);
      if (!confirm(`Delete ${cfg.name(row)}?`)) return;
      try {
        await api(`${cfg.endpoint}/${btn.dataset.id}`, { method: 'DELETE' });
        toast(`Deleted ${cfg.name(row)}`);
        load();
      } catch (err) {
        toast(err.status === 409 ? `${cfg.name(row)} is still used by other records, so it cannot be deleted.` : err.message, 'error');
      }
    }
  });

  load();
}

loaders.games = () => makeCrud({
  el: 'tab-games', title: 'Games', singular: 'game', endpoint: '/games', idKey: 'gameId',
  name: r => r.title,
  columns: [
    { label: 'Title', render: r => `<a href="game.html?id=${r.gameId}">${esc(r.title)}</a>` },
    { label: 'Developer', render: r => esc(r.developer?.name) },
    { label: 'Genre', render: r => esc(r.genre) },
    { label: 'Released', render: r => fmtDate(r.releaseDate) },
    { label: 'ESRB', render: r => `<span class="badge">${esc(r.esrbRating)}</span>` },
  ],
  fields: [
    { name: 'title', label: 'Title', required: true, max: 150 },
    { name: 'developerId', label: 'Developer', type: 'select', required: true, numeric: true,
      options: async () => (await api('/developers')).map(d => [d.developerId, d.name]) },
    { name: 'genre', label: 'Genre', required: true, max: 50 },
    { name: 'releaseDate', label: 'Release date', type: 'date', required: true },
    { name: 'esrbRating', label: 'ESRB rating', type: 'select', required: true,
      options: [['E', 'E (Everyone)'], ['E10+', 'E10+ (Everyone 10+)'], ['T', 'T (Teen)'], ['M', 'M (Mature)']] },
  ],
});

loaders.developers = () => makeCrud({
  el: 'tab-developers', title: 'Developers', singular: 'developer', endpoint: '/developers', idKey: 'developerId',
  name: r => r.name,
  columns: [
    { label: 'Name', render: r => esc(r.name) },
    { label: 'Country', render: r => esc(r.country) },
    { label: 'Founded', render: r => esc(r.foundedYear) },
  ],
  fields: [
    { name: 'name', label: 'Name', required: true, max: 100 },
    { name: 'country', label: 'Country', required: true, max: 50 },
    { name: 'foundedYear', label: 'Founded year', type: 'number', min: 1950 },
  ],
});

loaders.platforms = () => makeCrud({
  el: 'tab-platforms', title: 'Platforms', singular: 'platform', endpoint: '/platforms', idKey: 'platformId',
  name: r => r.name,
  columns: [
    { label: 'Name', render: r => esc(r.name) },
    { label: 'Manufacturer', render: r => esc(r.manufacturer) },
    { label: 'Released', render: r => esc(r.releaseYear) },
  ],
  fields: [
    { name: 'name', label: 'Name', required: true, max: 50 },
    { name: 'manufacturer', label: 'Manufacturer', required: true, max: 50 },
    { name: 'releaseYear', label: 'Release year', type: 'number', required: true, min: 1970 },
  ],
});

loaders.inventory = loadInventory;
loaders.orders = loadOrders;

const start = location.hash.slice(1);
showTab(loaders[start] ? start : 'inventory');
