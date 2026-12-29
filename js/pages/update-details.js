import { SAMPLE_EVENTS, SAMPLE_NEWS, SAMPLE_PROGRAMMES } from '../data/sample-updates.js';
const IMAGE_FALLBACK = 'assets/images/gemini-svg.svg';

function setText(id, value, fallback = '') {
  const element = document.getElementById(id);
  if (element) element.textContent = value || fallback;
}

function setSection(id, value) {
  const section = document.getElementById(id);
  const content = section?.querySelector('[data-detail-content]');
  if (!section || !content) return;
  content.textContent = value || '';
  section.hidden = !value;
}

function addFact(list, label, value) {
  if (!value) return;
  const item = document.createElement('div');
  item.className = 'update-detail-fact';
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  description.textContent = value;
  item.append(term, description);
  list.append(item);
}

function formatDate(value) {
  if (!value) return '';
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Africa/Lagos',
    }).format(date);
}

function safeImageUrl(value) {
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

function renderDetails(type, record) {
  const title = record.title || 'Details';
  setText('updateDetailTitle', title);
  setText('updateDetailCategory', record.category, type === 'event' ? 'NAOS Event' : type === 'program' ? 'NAOS Programme' : 'NAOS News');
  setText('updateDetailSummary', type === 'program' ? record.short_description : type === 'news' ? record.excerpt : '');

  const image = document.getElementById('updateDetailImage');
  if (image) {
    image.src = safeImageUrl(record.cover_image_url);
    image.alt = `${title} cover`;
  }

  const facts = document.getElementById('updateDetailFacts');
  if (facts) {
    facts.replaceChildren();
    if (type === 'event') {
      addFact(facts, 'Category', record.category);
      addFact(facts, 'Date', formatDate(record.event_date));
      addFact(facts, 'Time', record.event_time);
      addFact(facts, 'Venue', record.venue);
      addFact(facts, 'Registration deadline', formatDate(record.registration_deadline));
    } else if (type === 'program') {
      addFact(facts, 'Category', record.category);
      addFact(facts, 'Status', record.status);
      addFact(facts, 'Application deadline', formatDate(record.application_deadline));
    } else {
      addFact(facts, 'Published', formatDate(record.published_at));
      addFact(facts, 'Author', record.author_name);
    }
  }

  const fullDescription = type === 'event'
    ? record.full_description || record.description || record.schedule_notes
    : type === 'program'
      ? record.full_description || record.short_description
      : record.content || record.full_description || record.excerpt;
  setSection('updateDetailDescriptionSection', fullDescription);
  setSection('updateDetailScheduleSection', type === 'event' ? record.schedule_notes : '');
  setSection('updateDetailDirectionsSection', type === 'event' ? record.directions : '');
  setSection('updateDetailSpeakersSection', type === 'event' ? record.speakers_organisers : '');
  setSection('updateDetailHighlightsSection', type === 'event' ? record.highlights : '');
  setSection('updateDetailObjectivesSection', type === 'program' ? record.objectives : '');
  setSection('updateDetailBenefitsSection', type === 'program' ? record.benefits : '');
  setSection('updateDetailEligibilitySection', type === 'program' ? record.eligibility : '');
  setSection('updateDetailInstructionsSection', type === 'program' ? record.application_instructions : '');
  setSection('updateDetailDocumentsSection', type === 'program' ? record.required_documents : '');

  const registrationOpen = type === 'event' ? record.registration_open : record.applications_open;
  const registrationForm = document.getElementById('updateRegistrationForm');
  const registrationCta = document.getElementById('updateRegistrationCta');
  if (registrationForm) registrationForm.hidden = type === 'news' || !registrationOpen;
  if (registrationCta) {
    registrationCta.hidden = type === 'news' || !registrationOpen;
    registrationCta.textContent = type === 'program' ? 'Apply Now' : 'Register for Event';
    registrationCta.href = '#updateRegistrationForm';
  }

  const publishedAt = type === 'news' ? formatDate(record.published_at) : '';
  setText('updateDetailEyebrow', type === 'event' ? 'Event details' : type === 'program' ? 'Programme details' : publishedAt);
  const content = document.getElementById('updateDetailContent');
  const feedback = document.getElementById('updateDetailFeedback');
  if (content) content.hidden = false;
  if (feedback) feedback.hidden = true;
  document.title = `${title} – NAOS`;
}
function showError(message) {
  const feedback = document.getElementById('updateDetailFeedback');
  if (feedback) {
    feedback.textContent = message;
    feedback.hidden = false;
  }
  setText('updateDetailTitle', 'Content unavailable');
  setText('updateDetailSummary', 'This content could not be displayed.');
}

export async function initUpdateDetailsPage(type) {
  const slug = new URLSearchParams(window.location.search).get('slug');
  if (!slug) {
    showError('No item was specified. Return to Events & Updates and choose one.');
    return;
  }
  
  const sampleFallback = {
    event: SAMPLE_EVENTS,
    program: SAMPLE_PROGRAMMES,
    news: SAMPLE_NEWS,
  }[type] || [];

  try {
    const contentService = await import('../services/content-service.js');
    const fetchRecords = {
      event: contentService.fetchPublishedEvents,
      program: contentService.fetchPublishedPrograms,
      news: contentService.fetchPublishedNews,
    }[type];
    if (!fetchRecords) {
      showError('This content type is not supported.');
      return;
    }

    const records = await fetchRecords();
    const list = Array.isArray(records) && records.length ? records : sampleFallback;
    const record = list.find((item) => item?.slug === slug)
      || sampleFallback.find((item) => item?.slug === slug);

    if (!record) {
      showError('Details could not be loaded. Please try again later.');
      return;
    }

    renderDetails(type, record);
  } catch (error) {
    console.error(`Unable to load ${type} details.`, error);
    const record = sampleFallback.find((item) => item?.slug === slug);
    if (!record) {
      showError('Details could not be loaded. Please try again later.');
      return;
    }
    renderDetails(type, record);
  }
}