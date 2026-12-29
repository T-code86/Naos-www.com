const PROFILE_IMAGE_FALLBACK = './assets/images/gemini-svg.svg';
const SOCIAL_PLATFORMS = new Set(['facebook', 'instagram', 'linkedin', 'x', 'twitter', 'website']);
const EMPTY_GROUP_PROFILES = {
  executive: [
    { full_name: 'Onyedi Chidera Emmanuel(SHARON)', position_title: 'President',Town:'Ogwu Aniocha', bio: 'Leads NAOS nationwide, chairs executive meetings, and represents Ogbaru students before partners.', photo_url: './assets/images/Chidera-onyedi.jpg', institution: 'Nnamdi Azikiwe University (UNIZIK)', isPlaceholder: false, isSample: false},
    { full_name: 'Adizue Onyinyechukwu Favour', position_title: 'Vice  President', bio:'Supports the President, coordinates inter- campus welfare, and deputises across official engagements', photo_url: './assets/images/Adizue-onyinye.jpg', institution: 'Chukwuemeka Odumegu Ojukwu University. (COOU)', isPlaceholder: false, isSample: false },
    { full_name: 'Edigbue Christopher', position_title: 'Gen Secretary', Town: 'Ogwu Aniocha', bio: 'Manages official correspondence, meeting minutes, documentation, and general secretariat records.', photo_url: './assets/images/face-out.jpg', institution: 'Nnamdi Azikiwe University (UNIZIK)', isPlaceholder: false, isSample: false },
    { full_name: 'Nwakelendu Chidinma', position_title: 'Assistant Secretary', Town: 'Ogwu Aniocha', bio: 'Assists the Secretary with attendance logs, circulars, archives, and event coordination.', photo_url: './assets/images/Nwakelendu-chidinma.jpg', institution:'College of Nursing Sciences(OBOHIA-NDOKI)', isPlaceholder: false, isSample: false },
    { full_name: 'Nnubia Vivian', position_title: 'Financial Secretary', Town: 'Umunankwo', bio: 'Tracks dues, programme budgets, receipts, and financial reporting for executive review.', photo_url: './assets/images/Ndubia-vivian.jpeg', institution: 'College Of Nursing Science (IHIALA)', isPlaceholder: false, isSample: false },
    { full_name: 'Obiora Favour Chioma', position_title: 'Treasurer', Town: 'Ogwu Aniocha', bio:'Safeguards association funds, oversees disbursements, and supports audit readiness.', photo_url: './assets/images/Obiora-Favour.jpg', institution: 'Chukwuemeka odumegwu Ojukwu University (COOU)', isPlaceholder: false, isSample: false },
    { full_name: 'Ijezie Chidiebere Victor', position_title: 'Public Relations Officer', Town: 'Ogeagwe', bio: 'Manages official announcements, media outreach, and member communications to protect and strengthen the organization public image, trust, and visibility', photo_url: './assets/images/victor-ijezie.jpeg', institution: 'Nnamdi Azikiwe University (UNIZIK)', isPlaceholder: false, isSample: false },
    { full_name: 'Odigo Chukwudi Michael', position_title: 'Welfare Officer.', Town: '', bio: 'Dedicated to delivering and committed to serving. Champions student well-being, emergency support, and practical campus resources', photo_url: './assets/images/glass-man.jpg', institution: 'Nnamdi Azikiwe University (UNIZIK)', isPlaceholder: false, isSample: false },
    { full_name: 'Emodi Linda Obianuju', position_title: 'Admin officer', Town: 'Atani', bio: 'Coordinates day-to-day operations, member records, schedules, and internal workflows so executive meetings, events, and communications run smoothly.', photo_url: './assets/images/Emodi-Linda.jpg', institution: 'Chukwuemeka odumegwu Ojukwu University (COOU)', isPlaceholder: false, isSample: false },
    { full_name: 'Ndupu Ebele Odilia ', position_title: 'National Provost 1 ', bio: 'Coordinates regional student drives, feedback collection, and local chapter alignment.', photo_url: './assets/images/Ndupu-ebele.jpg', institution: 'College of Health Science and Technology Nkpor', isPlaceholder: false, isSample: false },
  ],
  
  regional: [
    { full_name: 'Ossaji Amarachi Cecilia', position_title: 'Regional president', bio: 'Connects students in the region with NAOS programmes, updates, and welfare support.', photo_url: './assets/images/Ossaji-Amarachi.jpg', institution: ' UNN ', isPlaceholder: false, isSample: false },
    { full_name: 'Iloha Chidimma Happiness', position_title: 'Vice President', Town: 'Ogwu Aniocha', bio: 'Leads on-campus mobilisation, orientation support, and member engagement at the chapter level.', photo_url: './assets/images/Iloha-happi.jpg', institution: 'UNN', isPlaceholder: false, isSample: false },
    { full_name: 'OBI AGOZIE JOSHUA', position_title: 'President', bio: 'Acts as the liaison between faculty/school students and the NAOS executive council.', photo_url: './assets/images/obi-joshua.jpg', institution: 'Chukwuemeka Odumegu Ojukwu University.(COOU)', isPlaceholder: false, isSample: false},
    { full_name: 'Njalika Amaechi God’spower', position_title: 'chapter presidents', bio: 'Scopes deliverables, assigns tasks, and tracks milestones for a dedicated NAOS workstream.', photo_url: './assets/images/amaechi-God-power.jpg', institution: 'Federal polytechnic oko', isPlaceholder: false, isSample: false },
  ],
  committee: [
    { full_name: 'Nwabuobi Esther Chisom', position_title: 'President of north chapter', bio: 'Brings student priorities, academic feedback, and peer perspectives into committee planning.', photo_url: './assets/images/esther-chisom.jpg', institution: 'Custech', isPlaceholder: false, isSample: false },
    { full_name: 'Ndupu Emmanuel Chiemelie', position_title: 'chapter president', bio: 'Supports coordination with schools, student bodies, and verified institutional contacts.', photo_url: './assets/images/ndupu-emma.jpg', institution: 'COOU ULI', isPlaceholder: false, isSample: false},
    { full_name: 'osakwe chiemerie Emmanuel ', position_title: 'provost chapter', bio: 'Helps execute logistics, outreach, registration, and event-day operations.', photo_url: './assets/images/osakwe-chie.jpg', institution: 'delta state Polytechnic ogwashi uku', isPlaceholder: false, isSample: false },
  ],
  advisory: [
    { full_name: 'CHIEF SIR PATRICK SULE UGBOMA', position_title: 'NAOS Grand Patron', photo_url: './assets/images/patron.jpg', isPlaceholder: false, isSample: false },
    { full_name: 'HON CHIEF NNAMDI IFEJIKA (SINGA) ', position_title: 'Mayor of Ogbaru Local Government', photo_url: './assets/images/Hon.-Chief Nnamdi-Ifejika.jpeg',isPlaceholder: false, isSample: false },
  ],
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function profileImageUrl(value) {
  if (!value) return PROFILE_IMAGE_FALLBACK;
  try {
    const url = new URL(value, window.location.href);
    const explicitProtocol = /^[a-z][a-z\d+.-]*:/i.test(value);
    const relativeSameOrigin = !explicitProtocol
      && url.protocol === window.location.protocol
      && url.origin === window.location.origin;
    return ['http:', 'https:'].includes(url.protocol) || relativeSameOrigin ? url.href : PROFILE_IMAGE_FALLBACK;
  } catch {
    return PROFILE_IMAGE_FALLBACK;
  }
}

function leadershipGroup(leader, positions) {
  const position = positions.find((item) => item.id === leader.position_id)
    || positions.find((item) => item.title === leader.position_title);
  const classification = `${position?.category || ''} ${position?.title || ''} ${leader.position_title || ''}`.toLowerCase();
  if (/patron|elder|advis|supporter/.test(classification)) return 'advisory';
  if (/regional|school|campus|institution/.test(classification)) return 'regional';
  if (/committee|sub-committee/.test(classification)) return 'committee';
  if (/executive|national/.test(classification)) return 'executive';
  return 'other';
}

function socialLinks(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return '';
  return Object.entries(value)
    .filter(([platform, url]) => SOCIAL_PLATFORMS.has(platform.toLowerCase()) && typeof url === 'string' && url.trim())
    .map(([platform, value]) => {
      let url;
      try {
        url = new URL(value);
      } catch {
        return '';
      }
      if (!['http:', 'https:'].includes(url.protocol)) return '';
      const label = platform === 'x' ? 'X' : platform.charAt(0).toUpperCase() + platform.slice(1);
      return `<a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)} profile">${escapeHtml(label)}</a>`;
    })
    .filter(Boolean)
    .join('');
}

function renderLeaderCard(leader, group) {
  const name = escapeHtml(leader.full_name || 'Profile coming soon');
  const position = escapeHtml(leader.position_title || 'Leadership');
  const photo = escapeHtml(profileImageUrl(leader.photo_url));
  const institution = escapeHtml(leader.institution);
  const academicLevel = escapeHtml(leader.academic_level);
  const region = escapeHtml(leader.region_or_school);
  const bio = escapeHtml(leader.bio);
  const social = socialLinks(leader.social_links);
  const facts = [institution, academicLevel, region].filter(Boolean);

  return `
    <article class="leadership-card${group === 'advisory' ? ' leadership-card-advisory' : ''}${leader.isPlaceholder ? ' leadership-card-placeholder' : ''}">
      <img class="leadership-card-photo" src="${photo}" alt="${name}" loading="lazy" />
      <div class="leadership-card-body">
        <span class="leadership-position">${position}</span>
        <h3>${name}</h3>
        ${leader.isPlaceholder
          ? `<p class="leadership-card-bio">${leader.isSample
            ? `Sample content only — replace with verified ${position.toLowerCase()} details before publishing.`
            : 'NAOS will publish this leadership profile soon.'}</p>`
          : bio ? `<p class="leadership-card-bio">${bio}</p>` : ''}
        ${facts.length ? `<p class="leadership-card-facts">${facts.join(' · ')}</p>` : ''}
        ${social ? `<nav class="leadership-social" aria-label="${name} social links">${social}</nav>` : ''}
      </div>
    </article>`;
}

function renderLeadershipGroups(leaders, positions) {
  const grouped = new Map([
    ['executive', []],
    ['regional', []],
    ['committee', []],
    ['advisory', []],
    ['other', []],
  ]);
  leaders.forEach((leader) => {
    const group = leadershipGroup(leader, positions);
    grouped.get(group).push(leader);
  });

  let profileCount = 0;
  let placeholderCount = 0;
  grouped.forEach((records, group) => {
    const section = document.querySelector(`[data-leadership-group="${group}"]`);
    const grid = section?.querySelector('[data-leadership-grid]');
    if (!section || !grid) return;
    const displayProfiles = records.length
      ? records
      : (EMPTY_GROUP_PROFILES[group] || []).map((profile) => (
        typeof profile === 'string'
          ? { position_title: profile, isPlaceholder: true }
          : profile
      ));
    section.hidden = displayProfiles.length === 0;
    grid.innerHTML = displayProfiles.map((leader) => renderLeaderCard(leader, group)).join('');
    profileCount += records.length;
    placeholderCount += displayProfiles.length - records.length;
  });

  return { profileCount, placeholderCount };
}

function showLeadershipNotice(message) {
  const feedback = document.getElementById('leadershipFeedback');
  if (!feedback) return;
  feedback.textContent = message;
  feedback.hidden = false;
}

export async function initLeadershipPage() {
  const feedback = document.getElementById('leadershipFeedback');
  const empty = document.getElementById('leadershipEmpty');
  try {
    const { fetchLeadershipDirectory } = await import('../services/content-service.js');
    const directory = await fetchLeadershipDirectory();
    if (!directory || !Array.isArray(directory.leaders) || !Array.isArray(directory.positions)) {
      const { placeholderCount } = renderLeadershipGroups([], []);
      if (empty) empty.hidden = true;
      showLeadershipNotice('Showing clearly marked sample profiles until NAOS leadership profiles are available.');
      if (!placeholderCount) showLeadershipNotice('Leadership profiles could not be loaded. Please try again later.');
      return;
    }

    const { profileCount, placeholderCount } = renderLeadershipGroups(directory.leaders, directory.positions);
    if (feedback) {
      feedback.textContent = placeholderCount
        ? ''
        : '';
      feedback.hidden = !placeholderCount;
    }
    if (empty) empty.hidden = profileCount > 0 || placeholderCount > 0;
  } catch (error) {
    console.error('Unable to load NAOS leadership profiles.', error);
    const { placeholderCount } = renderLeadershipGroups([], []);
    if (empty) empty.hidden = true;
    showLeadershipNotice(placeholderCount
      ? 'Leadership profiles could not be loaded. Showing temporary placeholders and demo executive and patron details until profiles are available.'
      : 'Leadership profiles could not be loaded. Please try again later.');
  }
}
