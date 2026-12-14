// Reports page: KPIs, bar charts and tables built from /api/reports/*
renderNav('reports');

const kpiEl = document.getElementById('kpis');
const grid = document.getElementById('reports');

function bars(rows, label, value, format) {
  const max = Math.max(...rows.map(r => Number(value(r))), 0) || 1;
  return `<div class="bars">${rows.map(r => `
    <div class="bar-row">
      <span class="bar-label" title="${esc(label(r))}">${esc(label(r))}</span>
      <span class="bar-track"><span class="bar-fill" style="display:block;width:${(Number(value(r)) / max) * 100}%"></span></span>
      <span class="bar-value">${format(value(r))}</span>
    </div>`).join('')}</div>`;
}

function table(rows, columns) {
  if (!rows.length) return '<p class="muted">No rows.</p>';
  return `<div class="table-wrap" style="margin-top:.75rem"><table class="table">
    <thead><tr>${columns.map(c => `<th class="${c.num ? 'num' : ''}">${c.label}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${columns.map(c => `<td class="${c.num ? 'num' : ''}">${c.render(r)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function card(title, endpoint, body, extra = '') {
  return `<section class="panel">
    <div class="section-head" style="margin-bottom:0"><h2 style="margin:0">${title}</h2>${extra}</div>
    <div class="endpoint">GET /api/reports/${endpoint}</div>
    ${body}
  </section>`;
}

const units = v => `${Number(v)}`;

async function load() {
  try {
    const [best, topRated, devRatings, revenue, topCustomers, notBought, summaries, genres] = await Promise.all([
      api('/reports/best-sellers?limit=8'),
      api('/reports/top-rated'),
      api('/reports/developer-ratings'),
      api('/reports/revenue-by-month'),
      api('/reports/top-customers?limit=8'),
      api('/reports/reviewed-not-bought'),
      api('/reports/order-summaries'),
      api('/reports/sales-by-genre'),
    ]);

    const active = summaries.filter(o => o.status !== 'cancelled');
    const totalRevenue = active.reduce((s, o) => s + Number(o.total), 0);
    const totalReviews = topRated.reduce((s, r) => s + Number(r.review_count), 0);
    const avgRating = totalReviews
      ? topRated.reduce((s, r) => s + Number(r.avg_rating) * Number(r.review_count), 0) / totalReviews : 0;

    kpiEl.innerHTML = [
      ['Revenue', money(totalRevenue)],
      ['Orders (not cancelled)', active.length],
      ['Average order', money(active.length ? totalRevenue / active.length : 0)],
      ['Average rating', `${avgRating.toFixed(2)} ★ <span class="muted small">(${totalReviews} reviews)</span>`],
    ].map(([label, value]) => `<div class="kpi"><div class="muted small">${label}</div><div class="value">${value}</div></div>`).join('');

    grid.innerHTML = [
      card('Revenue by month', 'revenue-by-month',
        bars(revenue, r => r.month, r => r.revenue, money)),
      card('Best sellers', 'best-sellers',
        bars(best, r => `${r.title} (${r.platform})`, r => r.units_sold, v => `${units(v)} sold`)),
      card('Sales by genre', 'sales-by-genre',
        bars(genres, r => r.genre, r => r.revenue, money)),
      card('Top customers', 'top-customers', table(topCustomers, [
        { label: 'Customer', render: r => `<a href="customers.html?id=${r.customer_id}">${esc(r.customer)}</a>` },
        { label: 'Tier', render: r => esc(r.tier) },
        { label: 'Orders', num: true, render: r => r.orders },
        { label: 'Spent', num: true, render: r => money(r.total_spent) },
      ])),
      card('Top-rated games', 'top-rated', table(topRated, [
        { label: 'Game', render: r => `<a href="game.html?id=${r.game_id}">${esc(r.title)}</a>` },
        { label: 'Developer', render: r => esc(r.developer) },
        { label: 'Rating', render: r => `${stars(r.avg_rating)} ${Number(r.avg_rating).toFixed(1)}` },
        { label: 'Reviews', num: true, render: r => r.review_count },
      ])),
      card('Developer ratings', 'developer-ratings', table(devRatings, [
        { label: 'Developer', render: r => esc(r.developer) },
        { label: 'Games', num: true, render: r => r.games },
        { label: 'Avg rating', render: r => r.avg_rating == null ? '<span class="muted">No reviews</span>' : `${stars(r.avg_rating)} ${Number(r.avg_rating).toFixed(1)}` },
        { label: 'Reviews', num: true, render: r => r.review_count },
      ])),
      card('Low stock', 'low-stock', '<div id="low-stock"></div>',
        `<label class="row" style="flex-direction:row">At or below <input id="threshold" type="number" min="0" value="5" style="width:70px"></label>`),
      card('Reviewed but never bought', 'reviewed-not-bought', table(notBought, [
        { label: 'Customer', render: r => `<a href="customers.html?id=${r.customer_id}">${esc(r.customer)}</a>` },
        { label: 'Game', render: r => `<a href="game.html?id=${r.game_id}">${esc(r.title)}</a>` },
        { label: 'Rating', render: r => stars(r.rating) },
      ])),
    ].join('');

    document.getElementById('threshold').addEventListener('input', loadLowStock);
    loadLowStock();
  } catch (err) {
    grid.innerHTML = errorBox(err);
  }
}

async function loadLowStock() {
  const box = document.getElementById('low-stock');
  const threshold = Math.max(0, parseInt(document.getElementById('threshold').value, 10) || 0);
  try {
    const rows = await api(`/reports/low-stock?threshold=${threshold}`);
    box.innerHTML = table(rows, [
      { label: 'Game', render: r => `<a href="game.html?id=${r.game_id}">${esc(r.title)}</a>` },
      { label: 'Platform', render: r => esc(r.platform) },
      { label: 'Stock', num: true, render: r => `<span class="${Number(r.stock_qty) === 0 ? 'out' : ''}">${r.stock_qty}</span>` },
      { label: 'Price', num: true, render: r => money(r.price) },
    ]);
  } catch (err) {
    box.innerHTML = errorBox(err);
  }
}

load();
