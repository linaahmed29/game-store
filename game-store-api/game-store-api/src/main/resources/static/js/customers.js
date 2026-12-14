// Customers page: list, search, add, edit, delete, plus each customer's
// loyalty account (one-to-one), orders and reviews
renderNav('customers');

const listEl = document.getElementById('customer-list');
const detailEl = document.getElementById('detail');
const searchEl = document.getElementById('search');
let selectedId = null;
let searchTimer = null;

async function loadList() {
  const q = searchEl.value.trim();
  try {
    // GET /api/customers or /api/customers?search=...
    const list = await api('/customers' + (q ? '?search=' + encodeURIComponent(q) : ''));
    listEl.innerHTML = list.length ? list.map(c => `
      <button class="list-item ${c.customerId === selectedId ? 'active' : ''}" data-id="${c.customerId}">
        <strong>${esc(c.firstName)} ${esc(c.lastName)}</strong>
        <span class="muted">${esc(c.email)}</span>
      </button>`).join('') : '<p class="muted pad">No customers match.</p>';
  } catch (err) {
    listEl.innerHTML = `<div class="pad">${errorBox(err)}</div>`;
  }
}

function customerForm(c) {
  return `
    <form id="customer-form" class="form-grid">
      <label>First name<input name="firstName" required maxlength="50" value="${esc(c?.firstName)}"></label>
      <label>Last name<input name="lastName" required maxlength="50" value="${esc(c?.lastName)}"></label>
      <label>Email<input name="email" type="email" required maxlength="100" value="${esc(c?.email)}"></label>
      <label>Phone<input name="phone" maxlength="20" value="${esc(c?.phone)}"></label>
      <div class="form-actions">
        <button class="btn primary" type="submit">${c ? 'Save changes' : 'Add customer'}</button>
        ${c ? '<button class="btn danger" type="button" id="delete-customer">Delete customer</button>' : ''}
      </div>
    </form>`;
}

function readCustomerForm(form) {
  return {
    firstName: form.firstName.value.trim(),
    lastName: form.lastName.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim() || null,
  };
}

function showNewForm() {
  selectedId = null;
  loadList();
  detailEl.innerHTML = `<div class="panel"><h2>New customer</h2>${customerForm(null)}</div>`;
  document.getElementById('customer-form').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      // POST /api/customers
      const created = await api('/customers', { method: 'POST', body: readCustomerForm(e.target) });
      toast(`Added ${created.firstName} ${created.lastName}`);
      selectCustomer(created.customerId);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

async function selectCustomer(id) {
  selectedId = id;
  history.replaceState(null, '', `customers.html?id=${id}`);
  loadList();
  detailEl.innerHTML = '<div class="panel muted">Loading…</div>';
  try {
    const [c, orders, reviews, summaries] = await Promise.all([
      api(`/customers/${id}`),
      api(`/customers/${id}/orders`),
      api(`/customers/${id}/reviews`),
      api('/reports/order-summaries'),
    ]);
    let loyalty = null;
    try {
      loyalty = await api(`/customers/${id}/loyalty`);
    } catch (err) {
      if (err.status !== 404) throw err;
    }
    const totals = new Map(summaries.filter(s => Number(s.customer_id) === id).map(s => [Number(s.order_id), s]));
    const spent = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(totals.get(o.orderId)?.total || 0), 0);
    renderDetail(c, loyalty, orders, reviews, totals, spent);
  } catch (err) {
    detailEl.innerHTML = errorBox(err);
  }
}

function renderDetail(c, loyalty, orders, reviews, totals, spent) {
  detailEl.innerHTML = `
    <div class="panel">
      <div class="section-head" style="margin-bottom:.5rem">
        <div>
          <h2 style="margin:0">${esc(c.firstName)} ${esc(c.lastName)}</h2>
          <span class="muted small">Customer #${c.customerId} · joined ${fmtDate(c.joinDate)} · ${orders.length} orders · ${money(spent)} spent</span>
        </div>
      </div>
      ${customerForm(c)}
    </div>

    <div class="panel">
      <h3>Loyalty account</h3>
      ${loyalty ? `
        <form id="loyalty-form" class="form-grid">
          <label>Tier<select name="tier">${options([['Basic', 'Basic'], ['Plus', 'Plus'], ['Premium', 'Premium']], loyalty.tier)}</select></label>
          <label>Points<input name="points" type="number" min="0" value="${loyalty.points}"></label>
          <label>Member since<input value="${fmtDate(loyalty.memberSince)}" disabled></label>
          <div class="form-actions">
            <button class="btn primary" type="submit">Save loyalty</button>
            <button class="btn danger" type="button" id="remove-loyalty">Remove account</button>
          </div>
        </form>` : `
        <p class="muted">No loyalty account. Members earn 1 point per dollar spent.</p>
        <button class="btn primary" id="create-loyalty">Create loyalty account</button>`}
    </div>

    <div class="panel">
      <h3>Orders</h3>
      ${orders.length ? `
        <p class="muted small">Click an order to see what was in it.</p>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Order</th><th>Date</th><th>Status</th><th class="num">Items</th><th class="num">Total</th></tr></thead>
            <tbody>
              ${orders.map(o => `
                <tr class="clickable" data-order="${o.orderId}">
                  <td>#${o.orderId}</td>
                  <td>${fmtDateTime(o.orderDate)}</td>
                  <td>${statusBadge(o.status)}</td>
                  <td class="num">${totals.get(o.orderId)?.items ?? ''}</td>
                  <td class="num">${money(totals.get(o.orderId)?.total)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : '<p class="muted">No orders yet.</p>'}
    </div>

    <div class="panel">
      <h3>Reviews</h3>
      ${reviews.length ? reviews.map(r => `
        <div class="review">
          <div class="row"><a href="game.html?id=${r.gameId}"><strong>${esc(r.game?.title)}</strong></a> ${stars(r.rating)} <span class="muted small">${fmtDate(r.reviewDate)}</span></div>
          ${r.comment ? `<p style="margin:.3rem 0 0">${esc(r.comment)}</p>` : ''}
        </div>`).join('') : '<p class="muted">No reviews yet.</p>'}
    </div>`;

  bindDetail(c);
}

function bindDetail(c) {
  const id = c.customerId;

  document.getElementById('customer-form').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      // PUT /api/customers/{id}
      await api(`/customers/${id}`, { method: 'PUT', body: { ...readCustomerForm(e.target), joinDate: c.joinDate } });
      toast('Customer saved');
      selectCustomer(id);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('delete-customer').addEventListener('click', async () => {
    if (!confirm(`Delete ${c.firstName} ${c.lastName}? Their reviews and loyalty account are deleted too.`)) return;
    try {
      // DELETE /api/customers/{id}
      await api(`/customers/${id}`, { method: 'DELETE' });
      toast('Customer deleted');
      selectedId = null;
      history.replaceState(null, '', 'customers.html');
      detailEl.innerHTML = '<div class="panel empty">Customer deleted.</div>';
      loadList();
    } catch (err) {
      toast(err.status === 409 ? 'This customer has orders, so they cannot be deleted. Sales history is kept.' : err.message, 'error');
    }
  });

  const loyaltyForm = document.getElementById('loyalty-form');
  if (loyaltyForm) {
    loyaltyForm.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        // PUT /api/customers/{id}/loyalty
        await api(`/customers/${id}/loyalty`, {
          method: 'PUT',
          body: { tier: e.target.tier.value, points: Number(e.target.points.value) },
        });
        toast('Loyalty account saved');
        selectCustomer(id);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
    document.getElementById('remove-loyalty').addEventListener('click', async () => {
      if (!confirm('Remove this loyalty account and its points?')) return;
      try {
        await api(`/customers/${id}/loyalty`, { method: 'DELETE' });
        toast('Loyalty account removed');
        selectCustomer(id);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  const createBtn = document.getElementById('create-loyalty');
  if (createBtn) {
    createBtn.addEventListener('click', async () => {
      try {
        await api(`/customers/${id}/loyalty`, { method: 'PUT', body: { tier: 'Basic', points: 0 } });
        toast('Loyalty account created');
        selectCustomer(id);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
}

// Expand an order row to show its items (GET /api/orders/{id}/items)
detailEl.addEventListener('click', async e => {
  const row = e.target.closest('tr[data-order]');
  if (!row) return;
  const next = row.nextElementSibling;
  if (next && next.classList.contains('items-row')) {
    next.remove();
    return;
  }
  try {
    const items = await api(`/orders/${row.dataset.order}/items`);
    row.insertAdjacentHTML('afterend', `
      <tr class="items-row"><td colspan="5">
        ${items.map(i => `${i.quantity} × ${esc(i.gamePlatform?.game?.title)} (${esc(i.gamePlatform?.platform?.name)}) at ${money(i.unitPrice)}`).join('<br>')}
      </td></tr>`);
  } catch (err) {
    toast(err.message, 'error');
  }
});

listEl.addEventListener('click', e => {
  const btn = e.target.closest('[data-id]');
  if (btn) selectCustomer(Number(btn.dataset.id));
});

searchEl.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadList, 250);
});

document.getElementById('new-customer').addEventListener('click', showNewForm);

const startId = Number(qs('id'));
if (startId) selectCustomer(startId);
else loadList();
