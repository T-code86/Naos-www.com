function revealGuide(guide) {
  if (!(guide instanceof HTMLDetailsElement) || !guide.hasAttribute('data-service-guide')) return;
  guide.open = true;
  window.requestAnimationFrame(() => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    guide.scrollIntoView({ behavior, block: 'start' });
  });
}

function revealGuideFromHash() {
  const guideId = window.location.hash.slice(1);
  if (!guideId) return;
  revealGuide(document.getElementById(guideId));
}

export function initServiceGuides() {
  document.querySelectorAll('[data-service-guide-link]').forEach((link) => {
    link.addEventListener('click', () => {
      const guideId = new URL(link.href).hash.slice(1);
      revealGuide(document.getElementById(guideId));
    });
  });
  window.addEventListener('hashchange', revealGuideFromHash);
  revealGuideFromHash();
}
