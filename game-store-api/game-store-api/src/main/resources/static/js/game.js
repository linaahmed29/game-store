// Game page: details, buy box (platform + quantity) and reviews
renderNav('store');

const gameId = Number(qs('id'));
const root = document.getElementById('game');
let game = null;
let listings = [];
let customers = [];

async function load() {
  if (!gameId) {
    root.innerHTML = errorBox(new Error('No game selected.'));
    return;
  }
  try {
    // GET /api/games/{id}, /api/games/{id}/platforms, /api/customers
    [game, listings, customers] = await Promise.all([
      api(`/games/${gameId}`), api(`/games/${gameId}/platforms`), api('/customers'),
    ]);
    document.title = `${game.title} | Game Store`;
    listings.sort((a, b) => a.platform.name.localeCompare(b.platform.name));
    render();
    loadReviews();
  } catch (err) {
    root.innerHTML = errorBox(err);
  }
}

function render() {
  const firstInStock = listings.find(l => l.stockQty > 0);
  root.innerHTML = `
    <div class="game-layout">
      <div>
        ${cover(game.title, 'large')}
        <div class="panel" style="margin-top:1.25rem">
          <h1>${esc(game.title)}</h1>
          <div id="rating-summary" class="row"></div>
          <dl class="facts">
            <dt>Developer</dt><dd>${esc(game.developer?.name)} (${esc(game.developer?.country)})</dd>
            <dt>Genre</dt><dd>${esc(game.genre)}</dd>
            <dt>Released</dt><dd>${fmtDate(game.releaseDate)}</dd>
            <dt>ESRB rating</dt><dd><span class="badge">${esc(game.esrbRating)}</span></dd>
          </dl>
        </div>
      </div>

      <div class="panel">
        <h2>Buy</h2>
        ${listings.length ? `
          <form id="buy-form">
            <p class="muted small">Choose a platform</p>
            ${listings.map(l => `
              <label class="platform-option ${l.stockQty === 0 ? 'disabled' : ''}">
                <span class="row">
                  <input type="radio" name="platform" value="${l.platformId}" ${l.stockQty === 0 ? 'disabled' : ''} ${l === firstInStock ? 'checked' : ''}>
                  ${esc(l.platform.name)}
                </span>
                <span>
                  <strong>${money(l.price)}</strong>
                  <span class="small ${l.stockQty === 0 ? 'out' : l.stockQty <= 5 ? 'b-amber' : 'muted'}">
                    ${l.stockQty === 0 ? 'Out of stock' : l.stockQty <= 5 ? `Only ${l.stockQty} left` : `${l.stockQty} in stock`}
                  </span>
                </span>
              </label>`).join('')}
            <div class="row" style="margin-top:1rem">
              <label style="width:110px">Quantity<input id="qty" type="number" min="1" value="1"></label>
              <button class="btn primary" type="submit" style="margin-top:1.3rem" ${firstInStock ? '' : 'disabled'}>Add to cart</button>
            </div>
          </form>` : '<p class="muted">This game is not sold on any platform yet.</p>'}
      </div>
    </div>

    <div class="panel" style="margin-top:1.25rem">
      <h2>Reviews</h2>
      <div id="reviews"><p class="muted">Loading reviews…</p></div>
    </div>

    <div class="panel">
      <h2>Write a review</h2>
      <form id="review-form" class="form-grid">
        <label>Customer
          <select name="customerId" required>
            <option value="">Choose a customer…</option>
            ${options(customers.map(c => [c.customerId, `${c.firstName} ${c.lastName}`]))}
          </select>
        </label>
        <label>Rating
          <select name="rating" required>
            ${options([[5, '★★★★★ Excellent'], [4, '★★★★ Good'], [3, '★★★ Okay'], [2, '★★ Poor'], [1, '★ Bad']], 5)}
          </select>
        </label>
        <label class="full">Comment<textarea name="comment" rows="3" maxlength="500" placeholder="What did you think?"></textarea></label>
        <div class="form-actions"><button class="btn primary" type="submit">Post review</button></div>
      </form>
    </div>`;

  const buyForm = document.getElementById('buy-form');
  if (buyForm) buyForm.addEventListener('submit', onAddToCart);
  document.getElementById('review-form').addEventListener('submit', onReview);
}

function onAddToCart(e) {
  e.preventDefault();
  const checked = e.target.querySelector('input[name="platform"]:checked');
  if (!checked) return toast('Choose a platform first', 'error');
  const listing = listings.find(l => l.platformId === Number(checked.value));
  const quantity = Math.max(1, parseInt(document.getElementById('qty').value, 10) || 1);
  const alreadyInCart = getCart()
    .filter(i => i.gameId === gameId && i.platformId === listing.platformId)
    .reduce((s, i) => s + i.quantity, 0);
  if (quantity + alreadyInCart > listing.stockQty) {
    return toast(`Only ${listing.stockQty} in stock on ${listing.platform.name}`, 'error');
  }
  addToCart({
    gameId, platformId: listing.platformId, quantity,
    title: game.title, platformName: listing.platform.name, price: Number(listing.price),
  });
  toast(`Added ${quantity} × ${game.title} (${listing.platform.name}) to your cart`);
}

async function loadReviews() {
  const box = document.getElementById('reviews');
  try {
    const reviews = await api(`/games/${gameId}/reviews`);
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
    document.getElementById('rating-summary').innerHTML =
      `${stars(avg)} ${avg != null ? `<span class="muted small">${avg.toFixed(1)} from ${reviews.length} review${reviews.length === 1 ? '' : 's'}</span>` : ''}`;

    box.innerHTML = reviews.length ? reviews.map(r => `
      <div class="review">
        <div class="row space" style="margin:0">
          <span class="row"><strong>${esc(r.customer?.firstName)} ${esc(r.customer?.lastName?.[0] || '')}.</strong> ${stars(r.rating)}</span>
          <span class="row">
            <span class="muted small">${fmtDate(r.reviewDate)}</span>
            <button class="btn small danger" data-delete="${r.customerId}">Delete</button>
          </span>
        </div>
        ${r.comment ? `<p style="margin:.4rem 0 0">${esc(r.comment)}</p>` : ''}
      </div>`).join('') : '<p class="muted">No reviews yet. Be the first!</p>';
  } catch (err) {
    box.innerHTML = errorBox(err);
  }
}

async function onReview(e) {
  e.preventDefault();
  const form = e.target;
  const body = {
    customerId: Number(form.customerId.value),
    gameId,
    rating: Number(form.rating.value),
    comment: form.comment.value.trim() || null,
  };
  try {
    // POST /api/reviews
    await api('/reviews', { method: 'POST', body });
    toast('Review posted');
  } catch (err) {
    if (err.status !== 409) return toast(err.message, 'error');
    // This customer already reviewed the game: update it instead (PUT)
    try {
      await api(`/reviews/${body.customerId}/${gameId}`, { method: 'PUT', body });
      toast('Updated this customer\'s existing review');
    } catch (err2) {
      return toast(err2.message, 'error');
    }
  }
  form.reset();
  loadReviews();
}

document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-delete]');
  if (!btn) return;
  if (!confirm('Delete this review?')) return;
  try {
    await api(`/reviews/${btn.dataset.delete}/${gameId}`, { method: 'DELETE' });
    toast('Review deleted');
    loadReviews();
  } catch (err) {
    toast(err.message, 'error');
  }
});

load();
