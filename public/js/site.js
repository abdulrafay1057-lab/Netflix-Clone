const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';

const showStatus = (message, tone = 'normal') => {
  const status = document.querySelector('[data-action-status]');
  if (!status) return;
  status.textContent = message;
  status.className = `mt-3 text-sm ${tone === 'error' ? 'text-red-300' : 'text-zinc-300'}`;
};

const apiRequest = async (url, options = {}) => {
  const headers = { ...(options.headers || {}), 'X-CSRF-Token': csrfToken };
  const response = await fetch(url, { ...options, headers });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message || 'Request failed.');
  return result;
};

document.querySelector('[data-nav-toggle]')?.addEventListener('click', event => {
  const button = event.currentTarget;
  const menu = document.querySelector('[data-mobile-menu]');
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  menu?.classList.toggle('hidden', !open);
});

document.querySelectorAll('[data-scroll-row]').forEach(button => {
  button.addEventListener('click', () => {
    const row = button.closest('section')?.querySelector('[data-content-row]');
    row?.scrollBy({ left: button.dataset.scrollRow === 'right' ? row.clientWidth * 0.8 : -row.clientWidth * 0.8, behavior: 'smooth' });
  });
});

const modal = document.querySelector('[data-trailer-modal]');
const trailerFrame = modal?.querySelector('[data-trailer-frame]');
let trailerOpener = null;
let inertBackground = [];
const closeTrailer = () => {
  if (!modal) return;
  modal.hidden = true;
  if (trailerFrame) trailerFrame.src = 'about:blank';
  inertBackground.forEach(([element, wasInert]) => { element.inert = wasInert; });
  inertBackground = [];
  const opener = trailerOpener;
  trailerOpener = null;
  if (opener?.isConnected) opener.focus();
};
document.querySelectorAll('[data-trailer-open]').forEach(button => {
  button.addEventListener('click', () => {
    const id = button.dataset.videoId;
    if (!modal || !trailerFrame) return;
    const hasVideoId = /^[A-Za-z0-9_-]{11}$/.test(id || '');
    const url = button.dataset.officialUrl || '';
    const validUrl = /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(url);
    if (!hasVideoId && !validUrl) return;
    trailerOpener = button;
    inertBackground = [...document.body.children].filter(element => element !== modal).map(element => [element, element.inert]);
    inertBackground.forEach(([element]) => { element.inert = true; });
    modal.querySelector('[data-trailer-title]').textContent = `${button.dataset.titleLabel || 'Title'} — official trailer`;
    trailerFrame.src = hasVideoId ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : 'about:blank';
    trailerFrame.hidden = !hasVideoId;
    const fallback = modal.querySelector('[data-trailer-fallback]');
    fallback.href = validUrl ? url : `https://www.youtube.com/watch?v=${id}`;
    modal.hidden = false;
    modal.querySelector('[data-trailer-close]')?.focus();
  });
});
modal?.querySelector('[data-trailer-close]')?.addEventListener('click', closeTrailer);
modal?.addEventListener('click', event => { if (event.target === modal) closeTrailer(); });
modal?.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], iframe:not([hidden])')];
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeTrailer(); });

document.querySelectorAll('[data-watchlist-button]').forEach(button => {
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const saved = button.dataset.saved === 'true';
      await apiRequest(saved ? `/api/watchlist/${encodeURIComponent(button.dataset.titleId)}` : '/api/watchlist', {
        method: saved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: saved ? undefined : JSON.stringify({ titleId: button.dataset.titleId })
      });
      if (button.closest('[data-list-entry]')) button.closest('[data-list-entry]').remove();
      button.dataset.saved = String(!saved);
      button.textContent = saved ? 'Add to My List' : 'Remove from My List';
      showStatus(saved ? 'Removed from My List.' : 'Saved to My List.');
      const list = document.querySelector('[data-list-entry]');
      if (!list && document.querySelector('[data-list-empty]')) document.querySelector('[data-list-empty]').classList.remove('hidden');
    } catch (error) { showStatus(error.message, 'error'); }
    finally { button.disabled = false; }
  });
});

const debounce = (fn, delay = 250) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
};
let latestSearchController;
const makeSearchCard = title => {
  const article = document.createElement('article');
  article.className = 'title-card rounded-lg';
  article.dataset.titleCard = '';
  article.dataset.title = title.title;
  article.dataset.year = String(title.releaseYear);
  article.dataset.genres = (title.genres || []).join('|');
  const link = document.createElement('a');
  link.className = 'block'; link.href = `/titles/${encodeURIComponent(title._id)}`;
  const image = document.createElement('img');
  image.className = 'poster w-full'; image.src = title.posterPath; image.alt = `Poster for ${title.title}`; image.loading = 'lazy';
  const content = document.createElement('div'); content.className = 'p-3';
  const heading = document.createElement('h2'); heading.className = 'font-semibold'; heading.textContent = title.title;
  const meta = document.createElement('p'); meta.className = 'mt-1 text-sm text-zinc-400'; meta.textContent = `${title.releaseYear} · ${title.type === 'movie' ? 'Movie' : 'TV Show'}`;
  content.append(heading, meta); link.append(image, content); article.append(link);
  return article;
};
const runSearch = async input => {
  const root = input.closest('[data-catalogue]') || document.querySelector('[data-search-page]');
  const grid = root?.querySelector('[data-title-results]');
  const status = root?.querySelector('[data-search-status]');
  if (!grid) return;
  const q = input.value.trim();
  if (root.matches('[data-search-page]') && !q) { grid.replaceChildren(); if (status) status.textContent = 'Start typing to search the catalogue.'; return; }
  latestSearchController?.abort(); latestSearchController = new AbortController();
  if (status) status.textContent = 'Searching…';
  const genre = root.querySelector('[data-genre-filter]')?.value || '';
  const query = new URLSearchParams({ q, ...(genre ? { genre } : {}), ...(root.dataset.catalogueType ? { type: root.dataset.catalogueType } : {}) });
  try {
    const response = await fetch(`/api/titles/search?${query}`, { signal: latestSearchController.signal });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Search failed.');
    grid.replaceChildren(...result.data.map(makeSearchCard));
    if (status) status.textContent = result.data.length ? `${result.data.length} result${result.data.length === 1 ? '' : 's'}` : 'No matching titles.';
    const initialEmpty = root.matches('[data-catalogue]') && Number(root.dataset.initialCount) === 0 && !q && !genre && result.data.length === 0;
    root.querySelector('[data-catalogue-empty]')?.classList.toggle('hidden', !initialEmpty);
    root.querySelector('[data-no-results]')?.classList.toggle('hidden', result.data.length !== 0 || initialEmpty);
  } catch (error) {
    if (error.name === 'AbortError') return;
    if (status) status.textContent = 'Search could not be completed. Check your connection and try again.';
  }
};
document.querySelectorAll('[data-live-search]').forEach(input => input.addEventListener('input', debounce(() => runSearch(input))));
document.querySelector('[data-genre-filter]')?.addEventListener('change', () => { const input = document.querySelector('[data-live-search]'); if (input) runSearch(input); });

const applyCatalogueControls = () => {
  const root = document.querySelector('[data-catalogue]'); if (!root) return;
  const genre = root.querySelector('[data-genre-filter]')?.value || '';
  const sort = root.querySelector('[data-title-sort]')?.value || 'title';
  const grid = root.querySelector('[data-title-results]');
  const cards = [...grid.querySelectorAll('[data-title-card]')];
  cards.forEach(card => { card.hidden = Boolean(genre) && !card.dataset.genres.split('|').includes(genre); });
  cards.sort((a,b) => sort === 'year-desc' ? Number(b.dataset.year)-Number(a.dataset.year) : sort === 'year-asc' ? Number(a.dataset.year)-Number(b.dataset.year) : a.dataset.title.localeCompare(b.dataset.title)).forEach(card => grid.append(card));
  const noVisibleCards = !cards.some(card => !card.hidden);
  const initialEmpty = Number(root.dataset.initialCount) === 0 && !genre && !root.querySelector('[data-live-search]')?.value.trim();
  root.querySelector('[data-catalogue-empty]')?.classList.toggle('hidden', !initialEmpty);
  root.querySelector('[data-no-results]')?.classList.toggle('hidden', !noVisibleCards || initialEmpty);
};
document.querySelector('[data-genre-filter]')?.addEventListener('change', applyCatalogueControls);
document.querySelector('[data-title-sort]')?.addEventListener('change', applyCatalogueControls);

document.querySelectorAll('[data-validate-form]').forEach(form => form.addEventListener('submit', event => {
  const password = form.querySelector('[name="password"]')?.value;
  const confirm = form.querySelector('[name="confirmPassword"]')?.value;
  if (form.hasAttribute('data-register-form') && (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password))) {
    event.preventDefault(); form.querySelector('[name="password"]').setCustomValidity('Use at least 10 characters including a letter and a number.'); form.reportValidity(); form.querySelector('[name="password"]').setCustomValidity('');
  } else if (confirm !== undefined && password !== confirm) {
    event.preventDefault(); form.querySelector('[name="confirmPassword"]').setCustomValidity('Passwords do not match.'); form.reportValidity(); form.querySelector('[name="confirmPassword"]').setCustomValidity('');
  }
}));

const applyAdminFilters = () => {
  const query = document.querySelector('[data-admin-search]')?.value.trim().toLowerCase() || '';
  const type = document.querySelector('[data-admin-type-filter]')?.value || '';
  const rows = [...document.querySelectorAll('[data-admin-row]')];
  rows.forEach(row => { row.hidden = !row.dataset.title.toLowerCase().includes(query) || Boolean(type && row.dataset.type !== type); });
  document.querySelector('[data-admin-empty]')?.classList.toggle('hidden', rows.some(row => !row.hidden));
};
document.querySelector('[data-admin-search]')?.addEventListener('input', applyAdminFilters);
document.querySelector('[data-admin-type-filter]')?.addEventListener('change', applyAdminFilters);

const adminForm = document.querySelector('[data-admin-form]');
const syncAdminTypeFields = () => {
  if (!adminForm) return;
  const isMovie = adminForm.elements.type.value === 'movie';
  const runtime = adminForm.elements.durationMinutes;
  const seasons = adminForm.elements.seasons;
  if (isMovie) seasons.value = '';
  else runtime.value = '';
  runtime.disabled = !isMovie; runtime.required = isMovie;
  seasons.disabled = isMovie; seasons.required = !isMovie;
};
adminForm?.elements.type.addEventListener('change', syncAdminTypeFields);
syncAdminTypeFields();
adminForm?.addEventListener('submit', event => {
  const form = event.currentTarget;
  const type = form.elements.type.value;
  const runtime = form.elements.durationMinutes;
  const seasons = form.elements.seasons;
  const verified = form.elements.trailerVerified.checked;
  const trailerId = form.elements.trailerVideoId.value.trim();
  const trailerUrl = form.elements.officialTrailerUrl.value.trim();
  runtime.setCustomValidity(type === 'movie' && (!Number.isInteger(Number(runtime.value)) || Number(runtime.value) < 1) ? 'Enter a whole movie runtime in minutes.' : '');
  seasons.setCustomValidity(type === 'tv' && (!Number.isInteger(Number(seasons.value)) || Number(seasons.value) < 1) ? 'Enter a whole number of seasons.' : '');
  form.elements.trailerVideoId.setCustomValidity(verified && !trailerId && !trailerUrl ? 'Add a verified official trailer reference before checking this box.' : '');
  if (!form.reportValidity()) event.preventDefault();
  runtime.setCustomValidity(''); seasons.setCustomValidity(''); form.elements.trailerVideoId.setCustomValidity('');
});

document.querySelectorAll('[data-admin-delete]').forEach(button => button.addEventListener('click', async () => {
  if (!window.confirm(`Delete “${button.dataset.titleLabel}”? This also removes it from saved lists.`)) return;
  button.disabled = true;
  try { await apiRequest(`/api/admin/titles/${encodeURIComponent(button.dataset.titleId)}`, { method: 'DELETE' }); button.closest('[data-admin-row]')?.remove(); applyAdminFilters(); showStatus('Title deleted.'); }
  catch (error) { showStatus(error.message, 'error'); button.disabled = false; }
}));
