import { SAMPLE_PROJECTS } from '../data/sample-projects.js';
import { formatProjectDate, formatProjectSchedule } from '../utils/project-formatters.js';

const PROJECT_IMAGE_FALLBACK = 'assets/images/home-campus-illustration.svg';
const PROJECT_STATUSES = new Set(['completed', 'ongoing', 'upcoming']);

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

function setProjectSection(sectionId, contentId, value) {
  const section = document.getElementById(sectionId);
  const content = document.getElementById(contentId);
  if (!section || !content) return;
  content.textContent = value || '';
  section.hidden = !value;
}

function addProjectFact(list, label, value) {
  if (!value) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'project-fact';
  const term = document.createElement('dt');
  term.textContent = label;
  const description = document.createElement('dd');
  description.textContent = value;
  wrapper.append(term, description);
  list.append(wrapper);
}

function showProjectError(message) {
  const feedback = document.getElementById('projectDetailFeedback');
  const errorActions = document.getElementById('projectDetailErrorActions');
  const title = document.getElementById('projectTitle');
  const summary = document.getElementById('projectSummary');
  if (feedback) {
    feedback.textContent = message;
    feedback.hidden = false;
  }
  if (errorActions) errorActions.hidden = false;
  if (title) title.textContent = 'Project unavailable';
  if (summary) summary.textContent = 'This project could not be displayed.';
  document.title = 'Project unavailable – NAOS';
}

function renderProject(project) {
  const title = document.getElementById('projectTitle');
  const summary = document.getElementById('projectSummary');
  const category = document.getElementById('projectCategory');
  const status = document.getElementById('projectStatus');
  const image = document.getElementById('projectCoverImage');
  const facts = document.getElementById('projectFacts');
  const content = document.getElementById('projectDetailContent');
  const feedback = document.getElementById('projectDetailFeedback');
  const sampleNotice = document.getElementById('projectDetailSampleNotice');
  if (!title || !summary || !category || !status || !image || !facts || !content || !feedback) return;

  const projectStatus = PROJECT_STATUSES.has(project.status) ? project.status : 'upcoming';
  title.textContent = project.title || 'Project details';
  summary.textContent = project.short_description || '';
  category.textContent = project.category || 'NAOS Project';
  status.textContent = projectStatus.charAt(0).toUpperCase() + projectStatus.slice(1);
  status.className = `project-detail-status status-${projectStatus}`;
  image.src = projectImageUrl(project.cover_image_url);
  image.alt = project.title ? `${project.title} project cover` : 'Project cover';
  document.title = `${project.title || 'Project Details'} – NAOS`;

  setProjectSection('projectOverviewSection', 'projectBackground', project.background || project.short_description);
  setProjectSection('projectObjectivesSection', 'projectObjectives', project.objectives);
  setProjectSection('projectActivitiesSection', 'projectActivities', project.activities);
  setProjectSection('projectResultsSection', 'projectResults', project.results_summary);
  setProjectSection('projectBeneficiariesSection', 'projectBeneficiaries', project.target_beneficiaries);
  if (sampleNotice) sampleNotice.hidden = !project.isSamplePlaceholder;

  facts.replaceChildren();
  addProjectFact(facts, 'Category', project.category);
  addProjectFact(facts, 'Status', status.textContent);
  addProjectFact(facts, 'Location', project.location);
  addProjectFact(facts, 'Start date and time', formatProjectSchedule(project));
  const startDate = formatProjectDate(project.start_date);
  const completionDate = formatProjectDate(project.completion_date);
  const projectPeriod = startDate && completionDate
    ? `${startDate} – ${completionDate}`
    : completionDate
      ? `Completion ${completionDate}`
      : '';
  addProjectFact(facts, 'Project period', projectPeriod);

  feedback.hidden = true;
  content.hidden = false;
}

export async function initProjectDetailsPage() {
  const slug = new URLSearchParams(window.location.search).get('slug');
  if (!slug) {
    showProjectError('A project was not specified. Return to the Projects page to choose one.');
    return;
  }

  const sampleProject = SAMPLE_PROJECTS.find((item) => item.slug === slug);
  if (sampleProject) {
    renderProject(sampleProject);
    return;
  }

  try {
    const { fetchPublishedProjects } = await import('../services/content-service.js');
    const projects = await fetchPublishedProjects();
    if (!Array.isArray(projects)) {
      showProjectError('Project details could not be loaded. Please try again later.');
      return;
    }
    const project = projects.find((item) => item.slug === slug);
    if (!project) {
      showProjectError('This project could not be found. It may have been unpublished or the link may be incorrect.');
      return;
    }
    renderProject(project);
  } catch (error) {
    console.error('Unable to load project details.', error);
    showProjectError('Project details could not be loaded. Please try again later.');
  }
}
