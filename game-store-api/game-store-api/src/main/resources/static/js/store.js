// Store page: game catalog with search, filters and sorting
renderNav('store');

const grid = document.getElementById('grid');
const searchEl = document.getElementById('search');
const genreEl = document.getElementById('genre');
const platformEl = document.getElementById('platform');
const sortEl = document.getElementById('sort');
let games = [];

async function load() {
  try {
    // GET /api/games, /api/listings and /api/reports/top-rated
    const [allGames, listings, ratings] = await Promise.all([
      api('/games'), api('/listings'), api('/reports/top-rated'),
    ]);

    const ratingByGame = new Map(ratings.map(r => [Number(r.game_id), r]));
    const listingsByGame = new Map();
    for (const l of listings) {
      if (!listingsByGame.has(l.gameId)) listingsByGame.set(l.gameId, []);
      listingsByGame.get(l.gameId).push(l);
    }

    games = allGames.map(g => {
      const ls = listingsByGame.get(g.gameId) || [];
      const r = ratingByGame.get(g.gameId);
      return {
        ...g,
        listings: ls,
        minPrice: ls.length ? Math.min(...ls.map(l => Number(l.price))) : null,
        inStock: ls.some(l => l.stockQty > 0),
        avgRating: r ? Number(r.avg_rating) : null,
        reviewCount: r ? Number(r.review_count) : 0,
      };
    });

    const genres = [...new Set(games.map(g => g.genre))].sort();
    genreEl.innerHTML += options(genres.map(g => [g, g]));
    const platforms = new Map();
    listings.forEach(l => platforms.set(l.platformId, l.platform.name));
    platformEl.innerHTML += options([...platforms].sort((a, b) => a[1].localeCompare(b[1])));

    render();
  } catch (err) {
    grid.innerHTML = errorBox(err);
  }
}

function render() {
  const q = searchEl.value.trim().toLowerCase();
  const genre = genreEl.value;
  const platformId = platformEl.value ? Number(platformEl.value) : null;

  let list = games.filter(g =>
    (!q || g.title.toLowerCase().includes(q) || (g.developer?.name || '').toLowerCase().includes(q)) &&
    (!genre || g.genre === genre) &&
    (!platformId || g.listings.some(l => l.platformId === platformId)));

  const byPrice = (a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity);
  const sorters = {
    'title': (a, b) => a.title.localeCompare(b.title),
    'price-asc': byPrice,
    'price-desc': (a, b) => byPrice(b, a),
    'rating': (a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.reviewCount - a.reviewCount,
    'newest': (a, b) => toDate(b.releaseDate) - toDate(a.releaseDate),
  };
  list.sort(sorters[sortEl.value]);

  document.getElementById('count').textContent = `${list.length} of ${games.length} games`;

  if (!list.length) {
    grid.innerHTML = '<div class="empty">No games match those filters.</div>';
    return;
  }

  grid.innerHTML = list.map(g => `
    <a class="card" href="game.html?id=${g.gameId}">
      ${cover(g.title)}
      <div class="card-body">
        <h3>${esc(g.title)}</h3>
        <div class="muted small">${esc(g.developer?.name)} · ${esc(g.genre)}</div>
        <div class="row small">${stars(g.avgRating)}${g.reviewCount ? `<span class="muted">(${g.reviewCount})</span>` : ''}</div>
        <div class="chips">${g.listings.map(l => `<span class="chip">${esc(l.platform.name)}</span>`).join('')}</div>
        <div class="row space">
          ${g.minPrice != null ? `<span class="price">${g.listings.length > 1 ? '<span class="muted small">from</span> ' : ''}${money(g.minPrice)}</span>` : '<span class="muted small">Not listed</span>'}
          ${g.listings.length && !g.inStock ? '<span class="out">Out of stock</span>' : `<span class="badge">${esc(g.esrbRating)}</span>`}
        </div>
      </div>
    </a>`).join('');
}

[searchEl, genreEl, platformEl, sortEl].forEach(el => el.addEventListener('input', render));
load();
