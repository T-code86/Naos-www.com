import { SAMPLE_PROJECTS } from '../data/sample-projects.js';
import { formatProjectSchedule } from '../utils/project-formatters.js';

const PROJECT_IMAGE_FALLBACK = 'assets/images/home-campus-illustration.svg';
const PROJECT_STATUSES = new Set(['completed', 'ongoing', 'upcoming']);
const MIN_PROJECTS_PER_STATUS = 4;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function projectImageUrl(value) {
  if (!value) return PROJECT_IMAGE_FALLBACK;
  try {
    const url = new URL(value, window.location.href);
    const isExplicitProtocol = /^[a-z][a-z\d+.-]*:/i.test(value);
    const isSameOriginRelativeUrl = !isExplicitProtocol
      && url.protocol === window.location.protocol
      && url.origin === window.location.origin;
    return ['http:', 'https:'].includes(url.protocol) || isSameOriginRelativeUrl ? url.href : PROJECT_IMAGE_FALLBACK;
  } catch {
    return PROJECT_IMAGE_FALLBACK;
  }
}

function statusLabel(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function projectDetailsUrl(project) {
  return `project-details.html?slug=${encodeURIComponent(project.slug)}`;
}

function renderFeaturedProject(project) {
  const image = escapeHtml(projectImageUrl(project.cover_image_url));
  const title = escapeHtml(project.title);
  const category = escapeHtml(project.category);
  const status = PROJECT_STATUSES.has(project.status) ? project.status : 'upcoming';
  const description = escapeHtml(project.short_description);
  const schedule = escapeHtml(formatProjectSchedule(project));

  return `
      <div class="project-featured-media"><img src="${image}" alt="${title}" loading="lazy" /></div>
      <div class="project-featured-content">
        <span class="project-featured-label">Featured project</span>
        <div class="project-meta">
          <span class="project-category-pill">${category}</span>
          <span class="project-status-pill status-${status}">${statusLabel(status)}</span>
        </div>
        <h3>${title}</h3>
        <p class="project-featured-description">${description}</p>
        <p class="project-card-schedule project-featured-schedule">Start: ${schedule}</p>
      </div>
      <div class="project-featured-side">
        <a class="project-details-link" href="${projectDetailsUrl(project)}">View Details <span aria-hidden="true">&#10132;</span></a>
      </div>
    `;
}

function renderProjectCard(project) {
  const image = escapeHtml(projectImageUrl(project.cover_image_url));
  const title = escapeHtml(project.title);
  const category = escapeHtml(project.category);
  const status = PROJECT_STATUSES.has(project.status) ? project.status : 'upcoming';
  const description = escapeHtml(project.short_description);
  const schedule = escapeHtml(formatProjectSchedule(project));
  const detailsAction = `<a class="project-details-link" href="${projectDetailsUrl(project)}">View Details <span aria-hidden="true">&#10132;</span></a>`;

  return `
    <article class="project-card">
      <div class="project-card-media">
        <img src="${image}" alt="${title}" loading="lazy" />
        <span class="project-status-pill project-card-status status-${status}">${statusLabel(status)}</span>
      </div>
      <div class="project-card-body">
        <div class="project-meta"><span class="project-category-pill">${category}</span></div>
        <h3>${title}</h3>
        <p class="project-card-description">${description}</p>
        <p class="project-card-schedule">Start: ${schedule}</p>
        <div class="project-card-footer">
          ${detailsAction}
        </div>
      </div>
    </article>`;
}

function addSampleProjects(projects) {
  const completedProjects = projects.map((project) => ({ ...project, isSamplePlaceholder: false }));
  PROJECT_STATUSES.forEach((status) => {
    const existingCount = completedProjects.filter((project) => project.status === status).length;
    const neededCount = Math.max(0, MIN_PROJECTS_PER_STATUS - existingCount);
    completedProjects.push(...SAMPLE_PROJECTS.filter((project) => project.status === status).slice(0, neededCount));
  });
  return completedProjects;
}

export async function initProjectsPage() {
  const grid = document.getElementById('projectsGrid');
  const featuredContainer = document.getElementById('featuredProject');
  const feedback = document.getElementById('projectsFeedback');
  const count = document.getElementById('projectsResultCount');
  const search = document.getElementById('projectSearch');
  const category = document.getElementById('projectCategory');
  const statusButtons = [...document.querySelectorAll('[data-project-status]')];
  if (!grid || !featuredContainer || !feedback || !count || !search || !category) return;

  let projects = [];
  let feedbackMessage = '';
  let selectedStatus = new URLSearchParams(window.location.search).get('status') || 'all';
  if (selectedStatus !== 'all' && !PROJECT_STATUSES.has(selectedStatus)) selectedStatus = 'all';

  const setStatus = (status) => {
    selectedStatus = status;
    statusButtons.forEach((button) => {
      const active = button.dataset.projectStatus === selectedStatus;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };

  const renderResults = () => {
    const query = search.value.trim().toLocaleLowerCase();
    const selectedCategory = category.value;
    const matchingProjects = projects.filter((project) => {
      const matchesStatus = selectedStatus === 'all' || project.status === selectedStatus;
      const matchesCategory = !selectedCategory || project.category === selectedCategory;
      const searchableText = `${project.title || ''} ${project.category || ''} ${project.short_description || ''}`.toLocaleLowerCase();
      return matchesStatus && matchesCategory && searchableText.includes(query);
    });

    feedback.textContent = feedbackMessage;
    feedback.hidden = !feedbackMessage;
    featuredContainer.hidden = true;
    featuredContainer.innerHTML = '';

    if (projects.length === 0) {
      count.textContent = '';
      grid.innerHTML = `
        <div class="project-empty">
          <h3>No published projects yet</h3>
          <p>NAOS projects will appear here when they are published.</p>
        </div>`;
      return;
    }

    

    const matchingSamples = matchingProjects.filter((project) => project.isSamplePlaceholder).length;
    const matchingPublished = matchingProjects.length - matchingSamples;
    count.textContent = matchingSamples
      ? `Showing ${matchingProjects.length} projects (${matchingPublished} published, ${matchingSamples} sample placeholders)`
      : `Showing ${matchingProjects.length} of ${projects.length} published ${projects.length === 1 ? 'project' : 'projects'}`;
    if (!matchingProjects.length) {
      grid.innerHTML = `
        <div class="project-empty">
          <h3>No projects match these filters</h3>
          <p>Try a different search or clear the filters to see all published projects.</p>
          <button type="button" class="btn btn-outline btn-sm" data-clear-project-filters>Clear filters</button>
        </div>`;
      return;
    }

    const featured = matchingProjects.find((project) => project.is_featured);
    const cards = featured ? matchingProjects.filter((project) => project !== featured) : matchingProjects;
    if (featured) {
      featuredContainer.innerHTML = renderFeaturedProject(featured);
      featuredContainer.hidden = false;
    }
    grid.innerHTML = cards.map(renderProjectCard).join('');
  };

  const populateCategories = () => {
    const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second));
    category.innerHTML = '<option value="">All categories</option>' +
      categories.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join('');
    category.disabled = categories.length === 0;
  };

  statusButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setStatus(button.dataset.projectStatus);
      renderResults();
    });
  });
  search.addEventListener('input', renderResults);
  category.addEventListener('change', renderResults);
  grid.addEventListener('click', (event) => {
    if (!event.target.closest('[data-clear-project-filters]')) return;
    search.value = '';
    category.value = '';
    setStatus('all');
    renderResults();
    search.focus();
  });
  setStatus(selectedStatus);

  count.textContent = 'Loading published projects…';
  try {
    const { fetchPublishedProjects } = await import('../services/content-service.js');
    const result = await fetchPublishedProjects();
    if (!Array.isArray(result)) {
      projects = addSampleProjects([]);
      feedbackMessage = '';
    } else {
      projects = addSampleProjects(result);
      if (projects.some((project) => project.isSamplePlaceholder)) {
        feedbackMessage = 'Sample placeholders fill any status with fewer than four published projects. Replace them with approved project information before publishing.';
      }
    }
    populateCategories();
    renderResults();
  } catch (error) {
    console.error('Unable to load published projects.', error);
    projects = addSampleProjects([]);
    feedbackMessage = '';
    populateCategories();
    renderResults();
  }
}
