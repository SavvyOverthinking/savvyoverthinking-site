/* =========================================
   SAVVY OVERTHINKING — app.js
   ========================================= */

'use strict';

// --- Feed Configuration ---
const FEEDS = {
  analysis: {
    label: 'SAVVY AI / ANALYSIS',
    url: 'https://savvyoverthinking.substack.com/feed',
    stream: 'analysis',
    linkBase: 'https://savvyoverthinking.substack.com'
  },
  observation: {
    label: 'OVERTHINKING BUSINESS / OBSERVATION',
    url: 'https://medium.com/feed/@savvyoverthinking',
    stream: 'observation',
    linkBase: 'https://medium.com/@savvyoverthinking'
  }
};

const RSS2JSON = 'https://api.rss2json.com/v1/api.json?rss_url=';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const ITEMS_PER_FEED = 8;

// --- Utility: decode HTML entities once (prevents double-encoding from RSS) ---
function decodeEntities(str) {
  const ta = document.createElement('textarea');
  ta.innerHTML = str;
  return ta.value;
}

// --- Utility: strip HTML tags ---
function stripHtml(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

// --- Utility: truncate to ~150 chars at word boundary ---
function truncate(text, maxLen = 150) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.lastIndexOf(' ', maxLen);
  return clean.slice(0, cut > 0 ? cut : maxLen) + '\u2026';
}

// --- Utility: format date as "MMM YYYY" ---
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

// --- SessionStorage cache ---
function getCached(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    return data;
  } catch (_) {
    return null;
  }
}

function setCache(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch (_) { /* quota exceeded — ignore */ }
}

// --- Skeleton cards ---
function renderSkeletons(containerId, stream) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    if (stream === 'analysis') {
      container.insertAdjacentHTML('beforeend', `
        <div class="skeleton-card" aria-hidden="true">
          <div class="skeleton-bar skeleton-title"></div>
          <div class="skeleton-bar skeleton-title-2"></div>
          <div class="skeleton-bar skeleton-line"></div>
          <div class="skeleton-bar skeleton-line"></div>
          <div class="skeleton-bar skeleton-line-short"></div>
          <div class="skeleton-bar skeleton-date"></div>
        </div>`);
    } else {
      container.insertAdjacentHTML('beforeend', `
        <div class="skeleton-card skeleton-card--observation" aria-hidden="true">
          <div class="skeleton-band">
            <div class="skeleton-bar skeleton-title" style="height:18px;width:90%;"></div>
          </div>
          <div class="skeleton-body">
            <div class="skeleton-bar skeleton-line"></div>
            <div class="skeleton-bar skeleton-line"></div>
            <div class="skeleton-bar skeleton-line-short"></div>
            <div class="skeleton-bar skeleton-date"></div>
          </div>
        </div>`);
    }
  }
}

// --- Build a single analysis card ---
function buildAnalysisCard(item) {
  const title = decodeEntities(item.title ? item.title.trim() : 'Untitled');
  const excerpt = decodeEntities(truncate(stripHtml(item.description || item.content || '')));
  const date = formatDate(item.pubDate);
  const link = item.link || '#';

  const article = document.createElement('article');
  article.className = 'card card--analysis';

  article.innerHTML = `
    <a class="card-title" href="${escAttr(link)}" target="_blank" rel="noopener">${escText(title)}</a>
    ${excerpt ? `<p class="card-excerpt">${escText(excerpt)}</p>` : ''}
    ${date ? `<time class="card-date" datetime="${escAttr(item.pubDate || '')}">${escText(date)}</time>` : ''}
  `;
  return article;
}

// --- Build a single observation card ---
function buildObservationCard(item) {
  const title = decodeEntities(item.title ? item.title.trim() : 'Untitled');
  const excerpt = decodeEntities(truncate(stripHtml(item.description || item.content || '')));
  const date = formatDate(item.pubDate);
  const link = item.link || '#';

  const article = document.createElement('article');
  article.className = 'card card--observation';

  article.innerHTML = `
    <div class="card-header-band">
      <a class="card-title" href="${escAttr(link)}" target="_blank" rel="noopener">${escText(title)}</a>
    </div>
    <div class="card-body">
      ${excerpt ? `<p class="card-excerpt">${escText(excerpt)}</p>` : ''}
      ${date ? `<time class="card-date" datetime="${escAttr(item.pubDate || '')}">${escText(date)}</time>` : ''}
    </div>
  `;
  return article;
}

// --- Escape helpers ---
function escText(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// --- Fallback card when feed fails ---
function renderFallback(containerId, feedConfig) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = `
    <div class="card card--fallback">
      <p>Content temporarily unavailable.</p>
      <a href="${escAttr(feedConfig.linkBase)}" target="_blank" rel="noopener">
        Read directly on ${feedConfig.stream === 'analysis' ? 'Substack' : 'Medium'} &rarr;
      </a>
    </div>
  `;
}

// --- Fade in cards ---
function fadeInCards(container) {
  container.style.opacity = '0';
  container.style.transition = 'opacity 0.35s ease';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      container.style.opacity = '1';
    });
  });
}

// --- Fetch a single feed (with cache) ---
async function fetchFeed(feedConfig) {
  const cacheKey = `so_feed_${feedConfig.stream}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const proxyUrl = `${RSS2JSON}${encodeURIComponent(feedConfig.url)}`;
  const response = await fetch(proxyUrl);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (data.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error('Feed parse error');
  }
  const items = data.items.slice(0, ITEMS_PER_FEED);
  setCache(cacheKey, items);
  return items;
}

// --- Render a feed into its container ---
async function loadFeed(feedConfig, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const items = await fetchFeed(feedConfig);
    container.innerHTML = '';
    const fragment = document.createDocumentFragment();
    items.forEach(item => {
      const card = feedConfig.stream === 'analysis'
        ? buildAnalysisCard(item)
        : buildObservationCard(item);
      fragment.appendChild(card);
    });
    if (items.length === 0) throw new Error('No items');
    container.appendChild(fragment);
    fadeInCards(container);
  } catch (err) {
    console.warn(`[SavvyOverthinking] Feed "${feedConfig.stream}" failed:`, err.message);
    renderFallback(containerId, feedConfig);
  }
}

// --- Notices ---
async function loadNotices() {
  try {
    const res = await fetch('notices.json?_=' + Date.now());
    if (!res.ok) return;
    const data = await res.json();
    const now = new Date();

    const active = (data.notices || []).filter(n => {
      if (!n.active) return false;
      if (n.expires) {
        const exp = new Date(n.expires);
        if (!isNaN(exp.getTime()) && exp < now) return false;
      }
      return true;
    });

    if (active.length === 0) return;

    const bar = document.getElementById('notices-bar');
    const textEl = document.getElementById('notice-text');
    const linkEl = document.getElementById('notice-link');
    bar.hidden = false;

    let current = 0;

    function showNotice(idx) {
      const n = active[idx];
      textEl.textContent = n.text || '';
      if (n.link) {
        linkEl.href = n.link;
        linkEl.textContent = n.linkText || 'Read more';
        linkEl.style.display = '';
      } else {
        linkEl.style.display = 'none';
      }
    }

    showNotice(0);

    if (active.length > 1) {
      setInterval(() => {
        bar.classList.add('notice-fade-out');
        setTimeout(() => {
          current = (current + 1) % active.length;
          showNotice(current);
          bar.classList.remove('notice-fade-out');
          bar.classList.add('notice-fade-in');
          setTimeout(() => bar.classList.remove('notice-fade-in'), 500);
        }, 500);
      }, 6000);
    }
  } catch (err) {
    // Notices are optional — fail silently
  }
}

// --- Nav filter / smooth scroll ---
function initNav() {
  const links = document.querySelectorAll('.nav-link[data-stream]');
  links.forEach(link => {
    link.addEventListener('click', e => {
      const stream = link.dataset.stream;
      const target = document.getElementById(stream);
      if (target) {
        e.preventDefault();
        const navH = document.querySelector('.nav').offsetHeight;
        const top = target.getBoundingClientRect().top + window.scrollY - navH - 12;
        window.scrollTo({ top, behavior: 'smooth' });

        // Highlight active link
        links.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  });
}

// --- About modal ---
function initAboutModal() {
  const modal  = document.getElementById('about-modal');
  const openBtn = document.getElementById('about-btn');
  const closeBtn = document.getElementById('about-close');
  if (!modal || !openBtn || !closeBtn) return;

  openBtn.addEventListener('click', () => {
    modal.showModal();
  });

  closeBtn.addEventListener('click', () => {
    modal.close();
  });

  // Close on click outside the inner box
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.close();
  });

  // Close on Escape (native <dialog> handles this, but be explicit)
  modal.addEventListener('cancel', e => {
    e.preventDefault();
    modal.close();
  });
}

// --- Footer year ---
function setFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
}

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
  setFooterYear();
  initNav();
  initAboutModal();

  // Show skeletons immediately
  renderSkeletons('analysis-cards', 'analysis');
  renderSkeletons('observation-cards', 'observation');

  // Fetch both feeds and notices in parallel
  Promise.all([
    loadFeed(FEEDS.analysis, 'analysis-cards'),
    loadFeed(FEEDS.observation, 'observation-cards'),
    loadNotices()
  ]);
});
