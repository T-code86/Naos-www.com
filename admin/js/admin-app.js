import { getSupabaseClient } from '../../js/supabase-client.js';
import {
  signInAdmin,
  signOutAdmin,
  loadCurrentAdminProfile,
  invokeAdminEdgeFunction,
  recordAdminAuditLog,
  canAccessFinance,
  canAccessContent,
} from './admin-auth.js';

let currentAdmin = null;
let adminData = {};
let membershipFilter = 'all';
const panelNames = {
  overview: 'Overview',
  content: 'Content Management',
  community: 'Student & Operations',
  finance: 'Financial & Support',
  audit: 'Settings & Audit Log',
};

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugify(value) {
  return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = String(value ?? '');
}

function setLoadFeedback(message, isError = false) {
  const element = document.getElementById('adminLoadFeedback');
  if (!element) return;
  element.textContent = message;
  element.hidden = !message;
  element.classList.toggle('is-error', isError);
}

function setFormFeedback(id, message, isError = false) {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = message;
  element.classList.toggle('is-error', isError);
}

function rowEmpty(colspan, message) {
  return `<tr><td class="admin-empty" colspan="${colspan}">${esc(message)}</td></tr>`;
}

function formatDate(value, options = { dateStyle: 'medium' }) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-NG', { ...options, timeZone: 'Africa/Lagos' }).format(date);
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }).format(date);
}

function formatNaira(value) {
  const amount = Number(value || 0);
  return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function statusMarkup(value) {
  const status = String(value || 'unknown');
  const normalized = status.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
  let tone = '';
  if (['pending', 'pending-review', 'pending-verification', 'submitted', 'upcoming', 'draft', 'scheduled'].includes(normalized)) tone = 'admin-status-pending';
  if (['approved', 'verified', 'published', 'resolved', 'ongoing'].includes(normalized)) tone = 'admin-status-approved';
  if (['rejected', 'flagged', 'failed'].includes(normalized)) tone = 'admin-status-rejected';
  return `<span class="admin-status ${tone}">${esc(status.replaceAll('_', ' '))}</span>`;
}

function initials(name) {
  return String(name || 'NAOS Admin').trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
}

function setRoleGates() {
  const canContent = canAccessContent(currentAdmin?.role);
  const canFinance = canAccessFinance(currentAdmin?.role);
  document.querySelectorAll('[data-role-gate]').forEach((element) => {
    const allowed = element.dataset.roleGate === 'finance' ? canFinance : canContent;
    element.hidden = !allowed;
  });
}

function closeFloatingPanels() {
  const notifications = document.getElementById('adminNotificationsPanel');
  const account = document.getElementById('adminAccountMenu');
  if (notifications) notifications.hidden = true;
  if (account) account.hidden = true;
  document.getElementById('adminNotifications')?.setAttribute('aria-expanded', 'false');
  document.getElementById('adminAccountToggle')?.setAttribute('aria-expanded', 'false');
}

function setPanel(panelName, focusId = '') {
  if (panelName === 'finance' && !canAccessFinance(currentAdmin?.role)) return;
  if (['content', 'community'].includes(panelName) && !canAccessContent(currentAdmin?.role)) return;

  document.querySelectorAll('[data-admin-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.adminPanel !== panelName;
  });
  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    const isActive = button.dataset.adminTab === panelName
      && (button.hasAttribute('data-admin-focus') ? button.dataset.adminFocus === focusId : !focusId);
    button.classList.toggle('is-active', isActive);
    if (button.classList.contains('admin-nav-link')) {
      if (isActive) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  });
  setText('adminBreadcrumbCurrent', panelNames[panelName] || 'Overview');
  closeFloatingPanels();
  closeSidebar();

  if (focusId) {
    window.setTimeout(() => document.getElementById(focusId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function closeSidebar() {
  document.getElementById('adminSidebar')?.classList.remove('is-open');
  document.getElementById('adminMobileBackdrop')?.classList.remove('is-open');
  document.getElementById('adminMenuToggle')?.setAttribute('aria-expanded', 'false');
  document.getElementById('adminMenuToggle')?.setAttribute('aria-label', 'Open navigation');
}

function wireNavigation() {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const navButton = target.closest('[data-admin-tab]');
    if (navButton) {
      setPanel(navButton.dataset.adminTab, navButton.dataset.adminFocus || '');
      return;
    }

    const groupToggle = target.closest('[data-sidebar-group-toggle]');
    if (groupToggle) {
      const group = groupToggle.closest('.admin-nav-group');
      const collapsed = group?.classList.toggle('is-collapsed') || false;
      groupToggle.setAttribute('aria-expanded', String(!collapsed));
      return;
    }

    if (target.closest('[data-close-sidebar]')) closeSidebar();
  });

  document.getElementById('adminMenuToggle')?.addEventListener('click', () => {
    const isOpen = document.getElementById('adminSidebar')?.classList.toggle('is-open') || false;
    document.getElementById('adminMobileBackdrop')?.classList.toggle('is-open', isOpen);
    document.getElementById('adminMenuToggle')?.setAttribute('aria-expanded', String(isOpen));
    document.getElementById('adminMenuToggle')?.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });

  document.getElementById('adminNotifications')?.addEventListener('click', () => {
    const panel = document.getElementById('adminNotificationsPanel');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    document.getElementById('adminNotifications')?.setAttribute('aria-expanded', String(!panel.hidden));
    document.getElementById('adminAccountMenu').hidden = true;
    document.getElementById('adminAccountToggle')?.setAttribute('aria-expanded', 'false');
  });

  document.getElementById('adminAccountToggle')?.addEventListener('click', () => {
    const panel = document.getElementById('adminAccountMenu');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    document.getElementById('adminAccountToggle')?.setAttribute('aria-expanded', String(!panel.hidden));
    document.getElementById('adminNotificationsPanel').hidden = true;
    document.getElementById('adminNotifications')?.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest('.admin-notification-wrap, .admin-account-wrap')) closeFloatingPanels();
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.getElementById('adminGlobalSearch')?.focus();
    }
    if (event.key === 'Escape') {
      closeFloatingPanels();
      closeSidebar();
    }
  });

  document.getElementById('adminGlobalSearch')?.addEventListener('input', applyGlobalSearch);

  document.querySelectorAll('[data-member-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      membershipFilter = button.dataset.memberFilter;
      document.querySelectorAll('[data-member-filter]').forEach((filter) => filter.classList.toggle('is-selected', filter === button));
      renderOverviewMembers();
    });
  });
}

function renderOverviewMembers() {
  const body = document.getElementById('adminOverviewMembersBody');
  if (!body) return;
  const allMembers = adminData.members || [];
  const filtered = membershipFilter === 'all'
    ? allMembers
    : allMembers.filter((member) => String(member.status).toLowerCase() === membershipFilter);
  const visible = filtered.slice(0, 4);
  body.innerHTML = visible.map((member) => `
    <tr data-admin-searchable>
      <td>${esc(member.full_name)}</td>
      <td>${esc(member.institution)}</td>
      <td><code>${esc(member.reference_code)}</code></td>
      <td>${statusMarkup(member.status)}</td>
      <td>${member.status === 'pending' ? `<div class="admin-row-actions"><button type="button" class="admin-action-button" data-mem="${esc(member.id)}" data-st="approved">Approve</button><button type="button" class="admin-action-button is-danger" data-mem="${esc(member.id)}" data-st="rejected">Reject</button></div>` : '—'}</td>
    </tr>
  `).join('') || rowEmpty(5, 'No applications match this filter.');
  setText('adminMembershipFootnote', `Showing ${visible.length} of ${filtered.length} applications · ${allMembers.filter((member) => member.status === 'pending').length} pending review`);
}

function renderProjects() {
  const projects = adminData.projects || [];
  const body = document.getElementById('adminProjectsBody');
  if (!body) return;
  body.innerHTML = projects.map((project) => `
    <tr data-admin-searchable>
      <td><strong>${esc(project.title)}</strong></td>
      <td>${statusMarkup(project.status)}</td>
      <td>${statusMarkup(project.is_published ? 'Published' : 'Draft')}</td>
      <td><button type="button" class="admin-action-button" data-pub="projects" data-id="${esc(project.id)}" data-val="${!project.is_published}">${project.is_published ? 'Unpublish' : 'Publish'}</button></td>
    </tr>
  `).join('') || rowEmpty(4, 'No projects have been created yet.');
}

function renderEvents() {
  const events = adminData.events || [];
  const body = document.getElementById('adminEventsBody');
  if (body) {
    body.innerHTML = events.map((event) => `
      <tr data-admin-searchable>
        <td><strong>${esc(event.title)}</strong><small>${esc(event.category)}</small></td>
        <td>${formatDate(event.event_date)}${event.event_time ? `<small>${esc(event.event_time)}</small>` : ''}</td>
        <td>${esc(event.venue || 'Venue to be announced')}</td>
        <td>${statusMarkup(event.is_published ? 'Published' : 'Draft')}</td>
        <td><button type="button" class="admin-action-button" data-event-pub data-id="${esc(event.id)}" data-val="${!event.is_published}">${event.is_published ? 'Unpublish' : 'Publish'}</button></td>
      </tr>
    `).join('') || rowEmpty(5, 'No events have been added yet.');
  }

  const upcomingEvents = events
    .filter((event) => !event.is_past && event.event_date >= new Date().toISOString().slice(0, 10))
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .map((event) => ({
      title: event.title,
      detail: `${formatDate(event.event_date)}${event.event_time ? ` · ${event.event_time}` : ''}${event.venue ? ` · ${event.venue}` : ''}`,
      status: event.is_published ? 'Scheduled' : 'Draft',
      type: 'event',
      date: event.event_date,
    }));
  const currentPrograms = (adminData.programs || [])
    .filter((program) => program.is_published && ['upcoming', 'ongoing'].includes(program.status))
    .map((program) => ({
      title: program.title,
      detail: program.application_deadline ? `Applications close ${formatDate(program.application_deadline)}` : `${program.status} programme`,
      status: program.status,
      type: 'programme',
      date: program.application_deadline || '9999-12-31',
    }));
  const upcoming = [...upcomingEvents, ...currentPrograms]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  const list = document.getElementById('adminUpcomingEvents');
  if (list) {
    list.innerHTML = upcoming.map((event) => `
      <article class="admin-event-item" data-admin-searchable>
        <div><strong>${esc(event.title)}</strong><small>${esc(event.detail)} · ${event.type === 'event' ? 'Event' : 'Programme'}</small></div>
        ${statusMarkup(event.status)}
      </article>
    `).join('') || '<p class="admin-empty">No upcoming events have been scheduled.</p>';
  }
}

function renderPrograms() {
  const body = document.getElementById('adminProgramsBody');
  if (!body) return;
  body.innerHTML = (adminData.programs || []).map((program) => `
    <tr data-admin-searchable>
      <td><strong>${esc(program.title)}</strong></td>
      <td>${esc(program.category)}</td>
      <td>${statusMarkup(program.status)}</td>
      <td>${program.applications_open ? statusMarkup('Open') : 'Closed'}${program.application_deadline ? `<small>Closes ${formatDate(program.application_deadline)}</small>` : ''}</td>
      <td>${statusMarkup(program.is_published ? 'Published' : 'Draft')}</td>
      <td><button type="button" class="admin-action-button" data-content-pub="programs" data-id="${esc(program.id)}" data-val="${!program.is_published}">${program.is_published ? 'Unpublish' : 'Publish'}</button></td>
    </tr>
  `).join('') || rowEmpty(6, 'No programmes have been created yet.');
}

function renderNews() {
  const body = document.getElementById('adminNewsBody');
  if (!body) return;
  body.innerHTML = (adminData.news || []).map((article) => `
    <tr data-admin-searchable>
      <td><strong>${esc(article.title)}</strong></td>
      <td>${esc(article.category)}</td>
      <td>${formatDate(article.published_at)}</td>
      <td>${statusMarkup(article.is_published ? 'Published' : 'Draft')}</td>
      <td><button type="button" class="admin-action-button" data-content-pub="news_articles" data-id="${esc(article.id)}" data-val="${!article.is_published}">${article.is_published ? 'Unpublish' : 'Publish'}</button></td>
    </tr>
  `).join('') || rowEmpty(5, 'No news articles have been created yet.');
}

function renderLeaders() {
  const body = document.getElementById('adminLeadersBody');
  if (!body) return;
  body.innerHTML = (adminData.leaders || []).map((leader) => `
    <tr data-admin-searchable>
      <td><strong>${esc(leader.full_name)}</strong></td>
      <td>${esc(leader.position_title)}</td>
      <td>${esc(leader.institution || '—')}</td>
      <td>${statusMarkup(leader.is_published ? 'Published' : 'Draft')}</td>
      <td><button type="button" class="admin-action-button" data-content-pub="leaders" data-id="${esc(leader.id)}" data-val="${!leader.is_published}">${leader.is_published ? 'Unpublish' : 'Publish'}</button></td>
    </tr>
  `).join('') || rowEmpty(5, 'No leadership profiles have been added yet.');
}

function renderMembers() {
  const members = adminData.members || [];
  const body = document.getElementById('adminMembersBody');
  if (body) {
    body.innerHTML = members.map((member) => `
      <tr data-admin-searchable>
        <td><strong>${esc(member.full_name)}</strong><small>${esc(member.reference_code)}</small></td>
        <td>${esc(member.membership_category)}</td>
        <td>${esc(member.institution)}<small>${esc(member.academic_level)}</small></td>
        <td>${statusMarkup(member.status)}</td>
        <td>${member.student_id_document_path ? `<button type="button" class="admin-action-button" data-member-document="${esc(member.student_id_document_path)}">View ID</button>` : '—'}</td>
        <td>${member.status === 'pending' ? `<div class="admin-row-actions"><button type="button" class="admin-action-button" data-mem="${esc(member.id)}" data-st="approved">Approve</button><button type="button" class="admin-action-button is-danger" data-mem="${esc(member.id)}" data-st="rejected">Reject</button></div>` : '—'}</td>
      </tr>
    `).join('') || rowEmpty(6, 'No membership applications yet.');
  }
  renderOverviewMembers();
}

function renderMessages() {
  const body = document.getElementById('adminMessagesBody');
  if (!body) return;
  body.innerHTML = (adminData.messages || []).map((message) => `
    <tr data-admin-searchable>
      <td><strong>${esc(message.full_name)}</strong><small>${esc(message.email)}</small></td>
      <td>${esc(message.subject || message.message_body)}</td>
      <td>${statusMarkup(message.status)}</td>
      <td>${message.status === 'resolved' ? '—' : `<button type="button" class="admin-action-button" data-msg="${esc(message.id)}" data-st="resolved">Mark resolved</button>`}</td>
    </tr>
  `).join('') || rowEmpty(4, 'No contact inquiries yet.');
}

function renderTestimonials() {
  const body = document.getElementById('adminTestimonialsBody');
  if (!body) return;
  body.innerHTML = (adminData.testimonials || []).map((item) => `
    <tr data-admin-searchable>
      <td><strong>${esc(item.author_name)}</strong><small>${esc(item.institution)}</small></td>
      <td>${esc(item.message)}</td>
      <td>${statusMarkup(item.moderation_status)}</td>
      <td>${item.moderation_status === 'pending' ? `<div class="admin-row-actions"><button type="button" class="admin-action-button" data-test="${esc(item.id)}" data-st="approved">Approve</button><button type="button" class="admin-action-button is-danger" data-test="${esc(item.id)}" data-st="rejected">Reject</button></div>` : '—'}</td>
    </tr>
  `).join('') || rowEmpty(4, 'No testimonials have been submitted.');
}

function renderFinance() {
  if (!canAccessFinance(currentAdmin?.role)) return;
  const donations = adminData.donations || [];
  const receipts = adminData.receipts || [];
  const verified = donations
    .filter((donation) => donation.payment_status === 'verified')
    .reduce((total, donation) => total + Number(donation.ngn_equivalent || 0), 0);
  const pending = receipts.filter((receipt) => receipt.verification_status === 'pending').length;
  const verifiedText = formatNaira(verified);
  setText('finVerifiedTotalNgn', `₦${verified.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  setText('kpiVerifiedDonations', verifiedText);
  setText('kpiPendingTransferNote', `${pending} pending transfer${pending === 1 ? '' : 's'}`);

  const receiptBody = document.getElementById('adminReceiptsBody');
  if (receiptBody) {
    receiptBody.innerHTML = receipts.map((receipt) => {
      const donation = receipt.donations;
      const amount = donation ? `${formatNaira(donation.ngn_equivalent)} <small>${esc(donation.original_amount)} ${esc(donation.original_currency)}</small>` : '—';
      return `
        <tr data-admin-searchable>
          <td><code>${esc(donation?.payment_reference || receipt.donation_id)}</code></td>
          <td>${amount}</td>
          <td>${formatDate(receipt.uploaded_at)}</td>
          <td>${statusMarkup(receipt.verification_status)}</td>
          <td><div class="admin-row-actions"><button type="button" class="admin-action-button" data-receipt-url="${esc(receipt.storage_path)}">View</button>${receipt.verification_status === 'pending' ? `<button type="button" class="admin-action-button" data-verify-rec="${esc(receipt.id)}" data-dec="verified">Verify</button><button type="button" class="admin-action-button is-danger" data-verify-rec="${esc(receipt.id)}" data-dec="rejected">Reject</button>` : '—'}</div></td>
        </tr>
      `;
    }).join('') || rowEmpty(5, 'No bank transfer receipts uploaded.');
  }

  const financeList = document.getElementById('adminRecentFinance');
  if (financeList) {
    financeList.innerHTML = receipts.slice(0, 3).map((receipt) => `
      <article class="admin-finance-item" data-admin-searchable>
        <div><strong>${esc(receipt.donations?.donor_name || 'NAOS donor')} · ${formatNaira(receipt.donations?.ngn_equivalent)}</strong><small>Reference: ${esc(receipt.donations?.payment_reference || receipt.donation_id)}</small></div>
        ${statusMarkup(receipt.verification_status)}
      </article>
    `).join('') || '<p class="admin-empty">No recent bank transfers.</p>';
  }

  const fxBody = document.getElementById('adminFxBody');
  if (fxBody) {
    fxBody.innerHTML = (adminData.fx || []).map((rate) => `
      <tr data-admin-searchable>
        <td><strong>${esc(rate.currency_code)}</strong><small>${esc(rate.currency_name)}</small></td>
        <td>${formatNaira(rate.rate_to_ngn)}</td>
        <td>${esc(rate.provider)}</td>
        <td>${formatDateTime(rate.fetched_at)}</td>
        <td>${statusMarkup(rate.is_enabled_for_donation ? 'Enabled' : 'Disabled')}</td>
      </tr>
    `).join('') || rowEmpty(5, 'No exchange rates are configured.');
  }

  setText('sidebarPendingReceipts', pending);
  setText('notificationPendingReceipts', pending);
  updateNotificationCount();
}

function renderAuditLogs() {
  const logs = adminData.logs || [];
  const row = (log) => `
    <tr data-admin-searchable>
      <td>${formatDateTime(log.created_at)}</td>
      <td><code>${esc(log.action)}</code></td>
      <td>${esc(log.entity_type)}</td>
      <td>${esc(JSON.stringify(log.details || {}))}</td>
    </tr>
  `;
  const body = document.getElementById('adminAuditLogsBody');
  if (body) body.innerHTML = logs.map(row).join('') || rowEmpty(4, 'No activity logs have been recorded.');
  const recent = document.getElementById('adminRecentActivity');
  if (recent) {
    recent.innerHTML = logs.slice(0, 4).map((log) => `
      <article class="admin-activity-item" data-admin-searchable>
        <div><strong>${esc(log.action.replaceAll('_', ' '))}: ${esc(log.entity_type)}</strong><small>${esc(JSON.stringify(log.details || {}))}</small></div>
        <time>${formatDateTime(log.created_at)}</time>
      </article>
    `).join('') || '<p class="admin-empty">No recent activity has been recorded.</p>';
  }
}

function updateNotificationCount() {
  const pendingMembers = (adminData.members || []).filter((member) => member.status === 'pending').length;
  const pendingReceipts = canAccessFinance(currentAdmin?.role)
    ? (adminData.receipts || []).filter((receipt) => receipt.verification_status === 'pending').length
    : 0;
  const total = pendingMembers + pendingReceipts;
  setText('adminNotificationCount', total);
  setText('notificationPendingMembers', pendingMembers);
  setText('sidebarPendingCount', pendingMembers);
}

function applyGlobalSearch() {
  const query = document.getElementById('adminGlobalSearch')?.value.trim().toLocaleLowerCase() || '';
  document.querySelectorAll('[data-admin-searchable]').forEach((row) => {
    row.hidden = query.length > 0 && !row.textContent.toLocaleLowerCase().includes(query);
  });
}

async function refreshAdminTables() {
  const client = getSupabaseClient();
  if (!client) {
    setLoadFeedback('Admin data is unavailable because Supabase is not configured.', true);
    return;
  }

  const queries = {
    projects: client.from('projects').select('*').order('created_at', { ascending: false }),
    events: client.from('events').select('*').order('event_date', { ascending: true }),
    programs: client.from('programs').select('*').order('created_at', { ascending: false }),
    logs: client.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50),
  };
  if (canAccessContent(currentAdmin?.role)) {
    queries.members = client.from('members').select('*').order('created_at', { ascending: false });
    queries.messages = client.from('messages').select('*').order('created_at', { ascending: false });
    queries.testimonials = client.from('testimonials').select('*').order('created_at', { ascending: false });
    queries.news = client.from('news_articles').select('*').order('created_at', { ascending: false });
    queries.leaders = client.from('leaders').select('*').order('display_order', { ascending: true });
  }
  if (canAccessFinance(currentAdmin?.role)) {
    queries.donations = client.from('donations').select('*').order('created_at', { ascending: false });
    queries.receipts = client.from('donation_receipts').select('*, donations(*)').order('uploaded_at', { ascending: false });
    queries.fx = client.from('exchange_rates').select('*').order('currency_code', { ascending: true });
  }

  let responses;
  try {
    const keys = Object.keys(queries);
    const values = await Promise.all(Object.values(queries));
    responses = Object.fromEntries(keys.map((key, index) => [key, values[index]]));
  } catch (error) {
    setLoadFeedback(`Unable to load admin records: ${error.message || 'Network request failed.'}`, true);
    return;
  }

  const errors = [];
  adminData = {};
  Object.entries(responses).forEach(([key, response]) => {
    if (response.error) {
      errors.push(`${key}: ${response.error.message}`);
      adminData[key] = [];
    } else {
      adminData[key] = response.data || [];
    }
  });

  const members = adminData.members || [];
  const pendingMembers = members.filter((member) => member.status === 'pending').length;
  const registeredMembers = members.filter((member) => member.status === 'approved').length;
  const activeProjects = (adminData.projects || []).filter((project) => project.status === 'ongoing').length;
  const upcomingEvents = (adminData.events || []).filter((event) => !event.is_past && event.event_date >= new Date().toISOString().slice(0, 10)).length;
  setText('kpiMembersCount', canAccessContent(currentAdmin?.role) ? registeredMembers.toLocaleString('en-NG') : '—');
  setText('kpiPendingMemberships', canAccessContent(currentAdmin?.role) ? pendingMembers : '—');
  setText('kpiActiveItems', activeProjects + upcomingEvents);
  setText('kpiActiveNote', `${activeProjects} ongoing projects · ${upcomingEvents} upcoming events`);

  renderProjects();
  renderEvents();
  renderPrograms();
  renderNews();
  renderLeaders();
  renderMembers();
  renderMessages();
  renderTestimonials();
  renderFinance();
  renderAuditLogs();
  updateNotificationCount();
  applyGlobalSearch();

  const systemStatus = document.getElementById('adminSystemStatus');
  if (systemStatus) systemStatus.textContent = errors.length ? 'Needs attention' : 'Connected';
  setLoadFeedback(errors.length ? `Some records could not be loaded: ${errors.join(' · ')}` : '', Boolean(errors.length));
}

async function auditAction(action, entityType, entityId, details) {
  try {
    return await recordAdminAuditLog(currentAdmin, action, entityType, entityId, details);
  } catch (error) {
    return { ok: false, error: error.message || 'Audit service unavailable.' };
  }
}

function openEventDialog() {
  if (!canAccessContent(currentAdmin?.role)) {
    setLoadFeedback('Your administrator role cannot create events.', true);
    return;
  }
  setFormFeedback('neEventFeedback', '');
  document.getElementById('adminEventDialog')?.showModal();
}

async function createProject(event) {
  event.preventDefault();
  const feedbackId = 'npProjectFeedback';
  if (!canAccessContent(currentAdmin?.role)) {
    setFormFeedback(feedbackId, 'Your administrator role cannot manage projects.', true);
    return;
  }
  const client = getSupabaseClient();
  if (!client) {
    setFormFeedback(feedbackId, 'Projects cannot be saved because Supabase is not configured.', true);
    return;
  }
  const title = document.getElementById('npTitle').value.trim();
  const submitButton = event.submitter;
  if (submitButton) submitButton.disabled = true;
  try {
    const { data, error } = await client.from('projects').insert({
      title,
      slug: `${slugify(title)}-${Date.now().toString(36).slice(-5)}`,
      category: document.getElementById('npCategory').value.trim(),
      status: document.getElementById('npStatus').value,
      short_description: document.getElementById('npDesc').value.trim(),
      start_date: document.getElementById('npStartDate').value || null,
      start_time: document.getElementById('npStartTime').value || null,
      is_published: document.getElementById('npPublished').checked,
    }).select('id').single();
    if (error) {
      setFormFeedback(feedbackId, `Unable to save project: ${error.message}`, true);
      return;
    }
    const audit = await auditAction('create_project', 'project', data?.id, { title });
    event.target.reset();
    setFormFeedback(feedbackId, audit?.ok === false ? `Project saved, but audit logging failed: ${audit.error}` : 'Project saved successfully.');
    await refreshAdminTables();
  } catch (error) {
    setFormFeedback(feedbackId, `Unable to save project: ${error.message || 'Network request failed.'}`, true);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

async function createEvent(event) {
  event.preventDefault();
  const feedbackId = 'neEventFeedback';
  if (!canAccessContent(currentAdmin?.role)) {
    setFormFeedback(feedbackId, 'Your administrator role cannot create events.', true);
    return;
  }
  const client = getSupabaseClient();
  if (!client) {
    setFormFeedback(feedbackId, 'Events cannot be saved because Supabase is not configured.', true);
    return;
  }

  const title = document.getElementById('neTitle').value.trim();
  const submitButton = event.submitter;
  if (submitButton) submitButton.disabled = true;
  try {
    const { data, error } = await client.from('events').insert({
      title,
      slug: `${slugify(title)}-${Date.now().toString(36).slice(-5)}`,
      category: document.getElementById('neCategory').value.trim(),
      description: document.getElementById('neDescription').value.trim(),
      event_date: document.getElementById('neDate').value,
      event_time: document.getElementById('neTime').value.trim() || null,
      venue: document.getElementById('neVenue').value.trim() || null,
      is_past: false,
      is_published: document.getElementById('nePublished').checked,
      registration_open: document.getElementById('neRegistrationOpen').checked,
    }).select('id').single();
    if (error) {
      setFormFeedback(feedbackId, `Unable to save event: ${error.message}`, true);
      return;
    }
    const audit = await auditAction('create_event', 'event', data?.id, { title });
    event.target.reset();
    setFormFeedback(feedbackId, audit?.ok === false ? `Event saved, but audit logging failed: ${audit.error}` : 'Event saved successfully.');
    await refreshAdminTables();
    window.setTimeout(() => document.getElementById('adminEventDialog')?.close(), 500);
  } catch (error) {
    setFormFeedback(feedbackId, `Unable to save event: ${error.message || 'Network request failed.'}`, true);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

async function runButtonAction(button) {
  const client = getSupabaseClient();
  if (!client) {
    setLoadFeedback('This action is unavailable because Supabase is not configured.', true);
    return;
  }
  button.disabled = true;
  try {
    let result;
    let action;
    let entity;
    let id;

    if (button.hasAttribute('data-content-pub')) {
      if (!canAccessContent(currentAdmin?.role)) throw new Error('You do not have permission to publish content.');
      const contentTable = button.dataset.contentPub;
      const permittedContentTables = {
        programs: ['program', 'publish_program', 'unpublish_program'],
        news_articles: ['news article', 'publish_news_article', 'unpublish_news_article'],
        leaders: ['leader', 'publish_leader', 'unpublish_leader'],
      };
      const config = permittedContentTables[contentTable];
      if (!config) throw new Error('This content type cannot be updated here.');
      id = button.dataset.id;
      result = await client.from(contentTable).update({ is_published: button.dataset.val === 'true' }).eq('id', id);
      action = button.dataset.val === 'true' ? config[1] : config[2];
      entity = config[0];
    } else if (button.hasAttribute('data-pub')) {
      if (!canAccessContent(currentAdmin?.role)) throw new Error('You do not have permission to change project visibility.');
      id = button.dataset.id;
      result = await client.from('projects').update({ is_published: button.dataset.val === 'true' }).eq('id', id);
      action = button.dataset.val === 'true' ? 'publish_project' : 'unpublish_project';
      entity = 'project';
    } else if (button.hasAttribute('data-event-pub')) {
      if (!canAccessContent(currentAdmin?.role)) throw new Error('You do not have permission to change event visibility.');
      id = button.dataset.id;
      result = await client.from('events').update({ is_published: button.dataset.val === 'true' }).eq('id', id);
      action = button.dataset.val === 'true' ? 'publish_event' : 'unpublish_event';
      entity = 'event';
    } else if (button.hasAttribute('data-mem')) {
      if (!canAccessContent(currentAdmin?.role)) throw new Error('You do not have permission to manage memberships.');
      id = button.dataset.mem;
      result = await client.from('members').update({ status: button.dataset.st }).eq('id', id);
      action = `${button.dataset.st}_membership`;
      entity = 'member';
    } else if (button.hasAttribute('data-msg')) {
      if (!canAccessContent(currentAdmin?.role)) throw new Error('You do not have permission to manage inquiries.');
      id = button.dataset.msg;
      result = await client.from('messages').update({ status: button.dataset.st }).eq('id', id);
      action = 'resolve_inquiry';
      entity = 'message';
    } else if (button.hasAttribute('data-test')) {
      if (!canAccessContent(currentAdmin?.role)) throw new Error('You do not have permission to moderate testimonials.');
      id = button.dataset.test;
      result = await client.from('testimonials').update({ moderation_status: button.dataset.st }).eq('id', id);
      action = `${button.dataset.st}_testimonial`;
      entity = 'testimonial';
    } else if (button.hasAttribute('data-member-document')) {
      const { data, error } = await client.storage.from('membership-documents').createSignedUrl(button.dataset.memberDocument, 120);
      if (error || !data?.signedUrl) throw new Error(error?.message || 'The private document link could not be created.');
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      return;
    } else if (button.hasAttribute('data-receipt-url')) {
      if (!canAccessFinance(currentAdmin?.role)) throw new Error('You do not have permission to view financial receipts.');
      const { data, error } = await client.storage.from('donation-receipts').createSignedUrl(button.dataset.receiptUrl, 120);
      if (error || !data?.signedUrl) throw new Error(error?.message || 'The private receipt link could not be created.');
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      return;
    } else if (button.hasAttribute('data-verify-rec')) {
      if (!canAccessFinance(currentAdmin?.role)) throw new Error('You do not have permission to verify transfers.');
      const response = await invokeAdminEdgeFunction('verify-bank-transfer', {
        receipt_id: button.dataset.verifyRec,
        decision: button.dataset.dec,
      });
      if (!response.ok) throw new Error(response.error);
      setLoadFeedback(`Transfer ${button.dataset.dec}.`);
      await refreshAdminTables();
      return;
    } else {
      return;
    }

    if (result?.error) throw new Error(result.error.message);
    const audit = await auditAction(action, entity, id, { status: button.dataset.st || button.dataset.val });
    await refreshAdminTables();
    setLoadFeedback(audit?.ok === false ? `Change saved, but audit logging failed: ${audit.error}` : 'Changes saved successfully.');
  } catch (error) {
    setLoadFeedback(`Action failed: ${error.message || 'Unexpected error.'}`, true);
  } finally {
    button.disabled = false;
  }
}

function wireAdminActions() {
  if (document.body.dataset.adminWired === 'true') return;
  document.body.dataset.adminWired = 'true';

  document.getElementById('adminCreateProjectForm')?.addEventListener('submit', createProject);
  document.getElementById('adminCreateEventForm')?.addEventListener('submit', createEvent);
  document.getElementById('adminRefreshButton')?.addEventListener('click', refreshAdminTables);
  ['adminCreateEventOpen', 'adminCreateEventContent', 'adminCreateEventInline'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', openEventDialog);
  });
  document.querySelectorAll('[data-close-event-dialog]').forEach((button) => {
    button.addEventListener('click', () => document.getElementById('adminEventDialog')?.close());
  });
  document.getElementById('adminEventDialog')?.addEventListener('click', (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button');
    if (!button) return;
    if ([
      'data-pub',
      'data-content-pub',
      'data-event-pub',
      'data-mem',
      'data-msg',
      'data-test',
      'data-member-document',
      'data-receipt-url',
      'data-verify-rec',
    ].some((attribute) => button.hasAttribute(attribute))) {
      void runButtonAction(button);
    }
  });

  document.getElementById('adminLogoutBtn')?.addEventListener('click', logoutAdmin);
  document.getElementById('adminAccountLogout')?.addEventListener('click', logoutAdmin);
}

async function logoutAdmin() {
  try {
    await signOutAdmin();
    currentAdmin = null;
    document.getElementById('adminDashboardShell').style.display = 'none';
    document.getElementById('adminLoginGate').hidden = false;
    document.getElementById('adminLoginForm')?.reset();
    setLoadFeedback('');
  } catch (error) {
    setLoadFeedback(`Unable to sign out: ${error.message || 'Please try again.'}`, true);
  }
}

async function openDashboard(profile) {
  currentAdmin = profile || currentAdmin;
  const loginGate = document.getElementById('adminLoginGate');
  const dashboard = document.getElementById('adminDashboardShell');
  loginGate.hidden = true;
  dashboard.style.display = 'grid';
  setRoleGates();

  const fullName = currentAdmin.full_name || 'Administrator';
  const nameParts = fullName.trim().split(/\s+/);
  setText('adminSidebarName', fullName);
  setText('adminSidebarRole', currentAdmin.role.replaceAll('_', ' '));
  setText('adminInitials', initials(fullName));
  setText('adminTopInitials', initials(fullName));
  setText('adminTopName', nameParts[0] || fullName);
  setText('adminAccountName', fullName);
  setText('adminAccountEmail', currentAdmin.email);

  wireAdminActions();
  setPanel('overview');
  await refreshAdminTables();
}

function updateClock() {
  const now = new Date();
  const date = new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(now);
  setText('adminCurrentDate', `${date} (WAT)`);
}

export async function initAdminPortal() {
  const loginForm = document.getElementById('adminLoginForm');
  const loginError = document.getElementById('adminLoginError');

  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (loginError) loginError.textContent = '';
    const email = document.getElementById('adminEmail')?.value.trim();
    const password = document.getElementById('adminPassword')?.value;
    try {
      const response = await signInAdmin(email, password);
      if (!response.ok) {
        if (loginError) loginError.textContent = response.error;
        return;
      }
      await openDashboard(response.profile);
    } catch (error) {
      if (loginError) loginError.textContent = `Unable to sign in: ${error.message || 'Please try again.'}`;
    }
  });

  wireNavigation();
  wireAdminActions();
  updateClock();
  window.setInterval(updateClock, 60_000);

  try {
    const existingProfile = await loadCurrentAdminProfile();
    if (existingProfile) await openDashboard(existingProfile);
  } catch (error) {
    if (loginError) loginError.textContent = `Unable to check the administrator session: ${error.message || 'Please sign in again.'}`;
  }
}
