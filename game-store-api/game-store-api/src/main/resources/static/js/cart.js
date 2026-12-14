// Cart page: edit quantities, choose the customer, place the order (POST /api/orders)
renderNav('cart');

const root = document.getElementById('cart');
let customers = [];

async function init() {
  try {
    customers = await api('/customers');
  } catch (err) {
    root.innerHTML = errorBox(err);
    return;
  }
  render();
}

function render() {
  const cart = getCart();
  if (!cart.length) {
    root.innerHTML = `<div class="panel empty">Your cart is empty.<br><br><a class="btn primary" href="index.html">Browse games</a></div>`;
    return;
  }
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  root.innerHTML = `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Game</th><th>Platform</th><th class="num">Price</th><th>Qty</th><th class="num">Subtotal</th><th></th></tr></thead>
        <tbody>
          ${cart.map((i, idx) => `
            <tr>
              <td><a href="game.html?id=${i.gameId}"><strong>${esc(i.title)}</strong></a></td>
              <td>${esc(i.platformName)}</td>
              <td class="num">${money(i.price)}</td>
              <td><input type="number" min="1" value="${i.quantity}" data-qty="${idx}" aria-label="Quantity"></td>
              <td class="num">${money(i.price * i.quantity)}</td>
              <td class="actions"><button class="btn small danger" data-remove="${idx}">Remove</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>

    <div class="panel" style="margin-top:1.25rem">
      <div class="form-grid">
        <label>Order for customer
          <select id="customer">
            <option value="">Choose a customer…</option>
            ${options(customers.map(c => [c.customerId, `${c.firstName} ${c.lastName} (${c.email})`]))}
          </select>
        </label>
        <div>
          <div class="muted small">Order total</div>
          <div class="price" style="font-size:1.6rem">${money(total)}</div>
          <div id="loyalty-hint" class="muted small"></div>
        </div>
      </div>
      <div class="form-actions" style="margin-top:1rem">
        <button class="btn primary" id="place">Place order</button>
        <button class="btn danger" id="clear">Empty cart</button>
      </div>
      <p class="muted small" style="margin-bottom:0">Prices are confirmed when you place the order. Stock is checked and reserved at the same time.</p>
    </div>`;
}

root.addEventListener('change', async e => {
  if (e.target.dataset.qty !== undefined) {
    const cart = getCart();
    cart[Number(e.target.dataset.qty)].quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
    saveCart(cart);
    const selected = document.getElementById('customer').value;
    render();
    document.getElementById('customer').value = selected;
    showLoyalty(selected);
  }
  if (e.target.id === 'customer') showLoyalty(e.target.value);
});

async function showLoyalty(customerId) {
  const hint = document.getElementById('loyalty-hint');
  if (!hint) return;
  if (!customerId) { hint.textContent = ''; return; }
  const total = getCart().reduce((s, i) => s + i.price * i.quantity, 0);
  try {
    const acc = await api(`/customers/${customerId}/loyalty`);
    hint.textContent = `${acc.tier} member with ${acc.points} points. This order earns about ${Math.floor(total)} points.`;
  } catch (err) {
    hint.textContent = err.status === 404 ? 'No loyalty account, so no points for this order.' : err.message;
  }
}

root.addEventListener('click', async e => {
  if (e.target.dataset.remove !== undefined) {
    const cart = getCart();
    cart.splice(Number(e.target.dataset.remove), 1);
    saveCart(cart);
    render();
  }
  if (e.target.id === 'clear') {
    saveCart([]);
    render();
  }
  if (e.target.id === 'place') placeOrder(e.target);
});

async function placeOrder(button) {
  const customerId = Number(document.getElementById('customer').value);
  if (!customerId) return toast('Choose which customer is ordering', 'error');
  const body = {
    customerId,
    items: getCart().map(i => ({ gameId: i.gameId, platformId: i.platformId, quantity: i.quantity })),
  };
  button.disabled = true;
  try {
    // POST /api/orders -> { order, items, total, pointsEarned }
    const receipt = await api('/orders', { method: 'POST', body });
    saveCart([]);
    showReceipt(receipt);
  } catch (err) {
    toast(err.message, 'error');
    button.disabled = false;
  }
}

function showReceipt(r) {
  const c = r.order.customer;
  root.innerHTML = `
    <div class="panel">
      <h2>Order #${r.order.orderId} placed</h2>
      <p class="muted">For ${esc(c?.firstName)} ${esc(c?.lastName)} on ${fmtDateTime(r.order.orderDate)} · ${statusBadge(r.order.status)}</p>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Game</th><th>Platform</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Subtotal</th></tr></thead>
          <tbody>
            ${r.items.map(i => `
              <tr>
                <td>${esc(i.gamePlatform?.game?.title)}</td>
                <td>${esc(i.gamePlatform?.platform?.name)}</td>
                <td class="num">${i.quantity}</td>
                <td class="num">${money(i.unitPrice)}</td>
                <td class="num">${money(i.unitPrice * i.quantity)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p style="font-size:1.2rem;margin:1rem 0 .3rem"><strong>Total: ${money(r.total)}</strong></p>
      <p class="muted">${r.pointsEarned ? `Earned ${r.pointsEarned} loyalty points.` : 'No loyalty account, so no points earned.'}</p>
      <div class="form-actions">
        <a class="btn primary" href="index.html">Keep shopping</a>
        <a class="btn" href="customers.html?id=${r.order.customerId}">View customer</a>
      </div>
    </div>`;
}

init();
