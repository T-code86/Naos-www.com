import { SAMPLE_EVENTS, SAMPLE_NEWS, SAMPLE_PROGRAMMES } from '/naos-platform/js/data/sample-updates.js';
const IMAGE_FALLBACK = 'assets/images/gemini-svg.svg';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function imageUrl(value) {
  if (!value) return IMAGE_FALLBACK;
  try {
    const url = new URL(value, window.location.href);
    const explicitProtocol = /^[a-z][a-z\d+.-]*:/i.test(value);
    const relativeSameOrigin = !explicitProtocol
      && url.protocol === window.location.protocol
      && url.origin === window.location.origin;
    return ['http:', 'https:'].includes(url.protocol) || relativeSameOrigin ? url.href : IMAGE_FALLBACK;
  } catch {
    return IMAGE_FALLBACK;
  }
}

function resolveCardImage(record, primaryKey) {
  return imageUrl(
    record?.[primaryKey]
    || record?.cover_image_url
    || record?.flyer_image_url
    || record?.image_url
  );
}
function resolveCardDescription(record, fallbackKey) {
  return (
    record?.description
    || record?.short_description
    || record?.excerpt
    || record?.[fallbackKey]
    || record?.full_description
    || record?.content
    || ''
  );
}


function safeFallbackAttr() {
  return escapeHtml(imageUrl(IMAGE_FALLBACK));
}

function formatDate(value) {
  if (!value) return '';
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Lagos',
  }).format(date);
}

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-NG', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Lagos',
  }).format(date);
}

function detailUrl(page, slug) {
  return `${page}?slug=${encodeURIComponent(String(slug || ''))}`;
}

function statusLabel(status) {
  const value = String(status || '');
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function ensureMinimumCards(records, sampleRecords, minimum) {
  const published = records.map((record) => ({ ...record, isSampleCard: false }));
  const sampleCount = Math.max(0, minimum - published.length);
  const samples = sampleRecords.slice(0, sampleCount).map((record) => ({ ...record, isSampleCard: true }));
  return [...published, ...samples];
}

function resultCount(matching, total, singular, plural) {
  const sampleCount = matching.filter((record) => record.isSampleCard).length;
  const publishedCount = matching.length - sampleCount;
  return sampleCount
    ? `Showing ${matching.length} ${plural} (${publishedCount} published, ${sampleCount} sample examples)`
    : `Showing ${matching.length} of ${total} published ${matching.length === 1 ? singular : plural}`;
}

function sampleBadge(record) {
  return record.isSampleCard ? '' : '';
}

function renderEventCard(event, index) {
  const title = escapeHtml(event.title);
  const image = escapeHtml(resolveCardImage(event, 'flyer_image_url'));
  const fallback = safeFallbackAttr();
  const category = escapeHtml(event.category);
  const description = escapeHtml(resolveCardDescription(event, 'schedule_notes'));
  const date = formatDate(event.event_date);
  const time = escapeHtml(event.event_time || 'Time to be announced');
  const venue = escapeHtml(event.venue);
  const past = Boolean(event.is_past);
  const detail = detailUrl('event-details.html', event.slug);
  const imgTag = `<img src="${image}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='${fallback}';" />`;
  const media = event.isSampleCard
    ? `<div class="hub-card-image">${imgTag}</div>`
    : `<a class="hub-card-image" href="${detail}" aria-label="View ${title}">${imgTag}</a>`;
  const cardAction = `<a class="hub-card-link" href="${detail}">Learn More <span aria-hidden="true">&#10132;</span></a>`;

  return `
    <article class="hub-card hub-slide-enter event-card${past ? ' is-past' : ''}" style="--hub-card-index:${Math.min(index, 8)}">
      ${media}
      <div class="hub-card-body">
        <div class="hub-card-meta">
          <span class="hub-category">${category}</span>
          ${sampleBadge(event)}
          <span class="hub-status ${past ? 'status-past' : 'status-upcoming'}">${past ? 'Past Event' : 'Upcoming'}</span>
        </div>
        <h4>${title}</h4>
        <p class="hub-card-description">${description}</p>
        <p class="hub-card-detail"><span aria-hidden="true">▦</span> ${date ? `<time datetime="${escapeHtml(event.event_date)}">${escapeHtml(date)}</time>` : 'Date to be announced'} · ${time}</p>
        ${venue ? `<p class="hub-card-detail"><span aria-hidden="true">⌖</span> ${venue}</p>` : ''}
        ${cardAction ? `<div class="hub-card-footer">${cardAction}</div>` : ''}
      </div>
    </article>`;
}

function renderFeaturedEvent(event) {
  const title = escapeHtml(event.title);
  const image = escapeHtml(resolveCardImage(event, 'flyer_image_url'));
  const fallback = safeFallbackAttr();
  const category = escapeHtml(event.category);
  const description = escapeHtml(resolveCardDescription(event, 'schedule_notes'));
  const date = formatDate(event.event_date);
  const time = escapeHtml(event.event_time || 'Time to be announced');
  const venue = escapeHtml(event.venue || 'Venue to be announced');
  const detail = detailUrl('event-details.html', event.slug);
  const imgTag = `<img src="${image}" alt="${title}" loading="eager" onerror="this.onerror=null;this.src='${fallback}';" />`;
  const media = event.isSampleCard
    ? `<div class="event-featured-image">${imgTag}</div>`
    : `<a class="event-featured-image" href="${detail}" aria-label="View ${title}">${imgTag}</a>`;
  const cardAction = `<a class="hub-card-link hub-primary-link" href="${detail}">Learn More <span aria-hidden="true">&#10132;</span></a>`;

  return `
    <article class="event-featured-card hub-slide-enter" style="--hub-card-index:0">
      ${media}
      <div class="event-featured-content">
        <span class="hub-kicker">${event.isSampleCard ? 'event' : 'Featured upcoming event'}</span>
        <span class="hub-category">${category}</span>
        ${sampleBadge(event)}
        <h3>${title}</h3>
        <p class="event-featured-date">${date ? `<time datetime="${escapeHtml(event.event_date)}">${escapeHtml(date)}</time>` : 'Date to be announced'} · ${time}</p>
        <p class="event-featured-venue">${venue}</p>
        <p class="hub-card-description">${description}</p>
        ${cardAction}
      </div>
    </article>`;
}

function renderProgrammeCard(programme, index) {
  const title = escapeHtml(programme.title);
  const image = escapeHtml(resolveCardImage(programme, 'cover_image_url'));
  const fallback = safeFallbackAttr();
  const category = escapeHtml(programme.category);
  const status = escapeHtml(statusLabel(programme.status));
  const description = escapeHtml(resolveCardDescription(programme, 'short_description'));
  const startDate = formatDate(programme.start_date);
  const startTime = escapeHtml(programme.start_time);
  const deadline = formatDate(programme.application_deadline);
  const applicationState = programme.applications_open ? 'Applications Open' : status;
  const detail = detailUrl('program-details.html', programme.slug);
  const imgTag = `<img src="${image}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='${fallback}';" />`;
  const media = programme.isSampleCard
    ? `<div class="hub-card-image">${imgTag}</div>`
    : `<a class="hub-card-image" href="${detail}" aria-label="View ${title}">${imgTag}</a>`;
  const cardAction = `<a class="hub-card-link" href="${detail}">Learn More <span aria-hidden="true">&#10132;</span></a>`;

  return `
    <article class="hub-card hub-slide-enter programme-card" style="--hub-card-index:${Math.min(index, 8)}">
      ${media}
      <div class="hub-card-body">
        <div class="hub-card-meta">
          <span class="hub-category">${category}</span>
          ${sampleBadge(programme)}
          <span class="hub-status ${programme.applications_open ? 'status-open' : ''}">${applicationState}</span>
        </div>
        <h4>${title}</h4>
        <p class="hub-card-description">${description}</p>
        ${(startDate || startTime) ? `<p class="hub-card-detail"><span aria-hidden="true">▦</span> Programme schedule: ${startDate ? `<time datetime="${escapeHtml(programme.start_date)}">${escapeHtml(startDate)}</time>` : 'Date to be confirmed'} · ${startTime || 'Time to be confirmed'}</p>` : ''}
        ${deadline ? `<p class="hub-card-detail">Application deadline: <time datetime="${escapeHtml(programme.application_deadline)}">${escapeHtml(deadline)}</time></p>` : ''}
        ${cardAction ? `<div class="hub-card-footer">${cardAction}</div>` : ''}
      </div>
    </article>`;
}

function renderNewsCard(article, index) {
  const title = escapeHtml(article.title);
  const image = escapeHtml(resolveCardImage(article, 'cover_image_url'));
  const fallback = safeFallbackAttr();
  const category = escapeHtml(article.category);
  const excerpt = escapeHtml(resolveCardDescription(article, 'excerpt'));
  const date = formatDate(article.published_at);
  const time = formatTime(article.published_at);
  const detail = detailUrl('article.html', article.slug);
  const imgTag = `<img src="${image}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='${fallback}';" />`;
  const media = article.isSampleCard
    ? `<div class="hub-card-image">${imgTag}</div>`
    : `<a class="hub-card-image" href="${detail}" aria-label="Read ${title}">${imgTag}</a>`;
  const cardAction = `<a class="hub-card-link" href="${detail}">Learn More <span aria-hidden="true">&#10132;</span></a>`;

  return `
    <article class="hub-card hub-slide-enter news-card" style="--hub-card-index:${Math.min(index, 8)}">
      ${media}
      <div class="hub-card-body">
        <div class="hub-card-meta">
          <span class="hub-category">${category}</span>
          ${sampleBadge(article)}
          ${date ? `<time datetime="${escapeHtml(article.published_at)}">${escapeHtml(date)}${time ? ` · ${escapeHtml(time)}` : ''}</time>` : ''}
        </div>
        <h4>${title}</h4>
        <p class="hub-card-description">${excerpt}</p>
        ${cardAction ? `<div class="hub-card-footer">${cardAction}</div>` : ''}
      </div>
    </article>`;
}

function renderFeaturedNews(article) {
  const title = escapeHtml(article.title);
  const image = escapeHtml(resolveCardImage(article, 'cover_image_url'));
  const fallback = safeFallbackAttr();
  const category = escapeHtml(article.category);
  const excerpt = escapeHtml(resolveCardDescription(article, 'excerpt'));
  const date = formatDate(article.published_at);
  const time = formatTime(article.published_at);
  const detail = detailUrl('article.html', article.slug);
  const imgTag = `<img src="${image}" alt="${title}" loading="eager" onerror="this.onerror=null;this.src='${fallback}';" />`;
  const media = article.isSampleCard
    ? `<div class="news-featured-image">${imgTag}</div>`
    : `<a class="news-featured-image" href="${detail}" aria-label="Read ${title}">${imgTag}</a>`;
  const cardAction = `<a class="hub-card-link" href="${detail}">Learn More <span aria-hidden="true">&#10132;</span></a>`;

  return `
    <article class="news-featured-card hub-slide-enter" style="--hub-card-index:0">
      ${media}
      <div class="news-featured-content">
        <span class="hub-kicker">Featured story</span>
        <span class="hub-category">${category}</span>
        ${sampleBadge(article)}
        <h3>${title}</h3>
        <p class="hub-card-description">${excerpt}</p>
        <div class="news-featured-footer">
          ${date ? `<time datetime="${escapeHtml(article.published_at)}">${escapeHtml(date)}${time ? ` · ${escapeHtml(time)}` : ''}</time>` : ''}
        </div>
        ${cardAction}
      </div>
    </article>`;
}

function setFeedback(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function emptyMessage(message) {
  return `<p class="hub-empty">${message}</p>`;
}

export async function initEventsHub() {
  const requiredIds = [
    'eventSearch', 'eventsResultCount', 'eventsFeedback', 'featuredEvent',
    'upcomingEventsGroup', 'upcomingEventsGrid', 'pastEventsGroup', 'pastEventsGrid',
    'programmesResultCount', 'programmesFeedback', 'programmesGrid',
    'newsSearch', 'newsResultCount', 'newsFeedback', 'featuredNews', 'newsGrid',
  ];
  const elements = Object.fromEntries(requiredIds.map((id) => [id, document.getElementById(id)]));
  if (Object.values(elements).some((element) => !element)) return;

  let events = [];
  let programmes = [];
  let articles = [];
  let eventView = new URLSearchParams(window.location.search).get('view') || 'all';
  let programmeStatus = 'all';
  if (!['all', 'upcoming', 'past'].includes(eventView)) eventView = 'all';

  const renderEvents = () => {
    const query = elements.eventSearch.value.trim().toLocaleLowerCase();
    const matching = events.filter((event) => {
      const isPast = Boolean(event.is_past);
      const matchesView = eventView === 'all' || (eventView === 'past' ? isPast : !isPast);
      const searchable = `${event.title || ''} ${event.category || ''} ${event.description || ''} ${event.full_description || ''} ${event.venue || ''}`.toLocaleLowerCase();
      return matchesView && searchable.includes(query);
    });
    const upcoming = matching.filter((event) => !event.is_past);
    const past = matching.filter((event) => event.is_past);
    const featured = eventView !== 'past' ? upcoming[0] : null;

    elements.eventsResultCount.textContent = resultCount(matching, events.length, 'event', 'events');
    elements.featuredEvent.innerHTML = featured ? renderFeaturedEvent(featured) : '';
    elements.featuredEvent.hidden = !featured;
    const upcomingCards = featured ? upcoming.slice(1) : upcoming;
    elements.upcomingEventsGroup.hidden = eventView === 'past' || Boolean(featured && !upcomingCards.length);
    elements.pastEventsGroup.hidden = eventView === 'upcoming';
    elements.upcomingEventsGrid.innerHTML = upcomingCards.length
      ? upcomingCards.map(renderEventCard).join('')
      : emptyMessage(query ? 'No upcoming events match your search.' : 'No published upcoming events yet.');
    elements.pastEventsGrid.innerHTML = past.length
      ? past.map(renderEventCard).join('')
      : emptyMessage(query ? 'No past events match your search.' : 'No published past events yet.');
  };

  const getProgrammeStatus = (programme) => {
    const raw = String(programme?.status || '').trim().toLowerCase();
    if (['ongoing', 'active', 'in_progress', 'in-progress', 'open'].includes(raw)) return 'ongoing';
    if (['completed', 'complete', 'closed', 'ended', 'past', 'archived'].includes(raw)) return 'completed';
    if (['upcoming', 'scheduled', 'planned'].includes(raw)) return 'upcoming';

    if (programme?.is_completed || programme?.is_past) return 'completed';
    if (programme?.applications_open) return 'ongoing';

    const endRaw = programme?.end_date || programme?.application_deadline || programme?.event_date;
    const startRaw = programme?.start_date || programme?.event_date;
    const now = Date.now();
    const endMs = endRaw ? Date.parse(endRaw) : NaN;
    const startMs = startRaw ? Date.parse(startRaw) : NaN;

    if (!Number.isNaN(endMs) && endMs < now) return 'completed';
    if (!Number.isNaN(startMs) && startMs > now) return 'upcoming';
    return 'ongoing';
  };

  const renderProgrammes = () => {
    const matching = programmes.filter(
      (programme) => programmeStatus === 'all' || getProgrammeStatus(programme) === programmeStatus
    );
    elements.programmesResultCount.textContent = resultCount(matching, programmes.length, 'programme', 'programmes');
    elements.programmesGrid.innerHTML = matching.length
      ? matching.map(renderProgrammeCard).join('')
      : emptyMessage(programmes.length ? 'No programmes match this status.' : 'No published programmes yet.');
  };

  const renderNews = () => {
    const query = elements.newsSearch.value.trim().toLocaleLowerCase();
    const matching = articles.filter((article) =>
      `${article.title || ''} ${article.category || ''} ${article.excerpt || ''} ${article.content || ''}`.toLocaleLowerCase().includes(query)
    );
    const featured = matching.find((article) => article.is_featured) || matching[0];
    const remaining = featured ? matching.filter((article) => article !== featured) : [];
    elements.newsResultCount.textContent = resultCount(matching, articles.length, 'story', 'stories');
    elements.featuredNews.innerHTML = featured ? renderFeaturedNews(featured) : '';
    elements.featuredNews.hidden = !featured;
    elements.newsGrid.innerHTML = remaining.length
      ? remaining.map(renderNewsCard).join('')
      : emptyMessage(matching.length
        ? 'This is the only matching story.'
        : query
          ? 'No stories match your search.'
          : 'No published news stories yet.');
  };
  const setEventView = (view) => {
    eventView = view;
    document.querySelectorAll('[data-event-view]').forEach((button) => {
      const active = button.dataset.eventView === eventView;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderEvents();
  };
  const setProgrammeStatus = (status) => {
    programmeStatus = status;
    document.querySelectorAll('[data-programme-status]').forEach((button) => {
      const active = button.dataset.programmeStatus === programmeStatus;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderProgrammes();
  };

  document.querySelectorAll('[data-event-view]').forEach((button) => {
    button.addEventListener('click', () => setEventView(button.dataset.eventView));
  });
  document.querySelectorAll('[data-programme-status]').forEach((button) => {
    button.addEventListener('click', () => setProgrammeStatus(button.dataset.programmeStatus));
  });
  elements.eventSearch.addEventListener('input', renderEvents);
  elements.newsSearch.addEventListener('input', renderNews);

  elements.eventsResultCount.textContent = 'Loading events…';
  elements.programmesResultCount.textContent = 'Loading programmes…';
  elements.newsResultCount.textContent = 'Loading news…';
  try {
    const contentService = await import('../services/content-service.js');
    const results = await Promise.allSettled([
      contentService.fetchPublishedEvents(),
      contentService.fetchPublishedPrograms(),
      contentService.fetchPublishedNews(),
    ]);
    const resultLabels = ['events', 'programmes', 'news'];
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(`Unable to load published ${resultLabels[index]}.`, result.reason);
      }
    });
    const [eventResult, programmeResult, newsResult] = results;
    const publishedEvents = eventResult.status === 'fulfilled' && Array.isArray(eventResult.value) ? eventResult.value : [];
    const publishedProgrammes = programmeResult.status === 'fulfilled' && Array.isArray(programmeResult.value) ? programmeResult.value : [];
    const publishedArticles = newsResult.status === 'fulfilled' && Array.isArray(newsResult.value) ? newsResult.value : [];
    events = ensureMinimumCards(publishedEvents, SAMPLE_EVENTS, 6);
    programmes = ensureMinimumCards(publishedProgrammes, SAMPLE_PROGRAMMES, 6);
    articles = ensureMinimumCards(publishedArticles, SAMPLE_NEWS, 5);

    const sampleNotice = '';
    setFeedback(elements.eventsFeedback, (Array.isArray(eventResult.value) ? '' : '') + (events.some((event) => event.isSampleCard) ? sampleNotice : ''));
    setFeedback(elements.programmesFeedback, (Array.isArray(programmeResult.value) ? '' : '') + (programmes.some((programme) => programme.isSampleCard) ? sampleNotice : ''));
    setFeedback(elements.newsFeedback, (Array.isArray(newsResult.value) ? '' : '') + (articles.some((article) => article.isSampleCard) ? sampleNotice : ''));
  } catch (error) {
    console.error('Unable to load events, programmes, and news.', error);
    events = ensureMinimumCards([], SAMPLE_EVENTS, 6);
    programmes = ensureMinimumCards([], SAMPLE_PROGRAMMES, 6);
    articles = ensureMinimumCards([], SAMPLE_NEWS, 5);
    setFeedback(elements.eventsFeedback, '');
    setFeedback(elements.programmesFeedback, '');
    setFeedback(elements.newsFeedback, '');
  }

  setEventView(eventView);
  setProgrammeStatus(programmeStatus);
  renderNews();
}