import {
  fetchPublishedProjects,
  fetchPublishedEvents,
  fetchPublishedPrograms,
  fetchPublishedNews,
  fetchApprovedTestimonials,
  submitTestimonialForModeration,
  fetchVerifiedFundraisingSummary,
} from '../services/content-service.js';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function getInitials(name) {
  return String(name || 'NAOS Member')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

function initTestimonialCarousel(grid) {
  const carousel = grid.closest('[data-testimonial-carousel]');
  const controls = carousel?.querySelector('#testimonialCarouselControls');
  const dotsContainer = carousel?.querySelector('#testimonialCarouselDots');
  const slides = Array.from(grid.querySelectorAll('.home-testimonial-card'));
  if (!carousel || !controls || !dotsContainer || slides.length < 2) return;

  const prevButton = carousel.querySelector('#testimonialPrevBtn');
  const nextButton = carousel.querySelector('#testimonialNextBtn');
  let activeIndex = 0;

  function showSlide(nextIndex) {
    activeIndex = (nextIndex + slides.length) % slides.length;
    grid.style.transform = `translateX(-${activeIndex * 100}%)`;
    slides.forEach((slide, index) => {
      slide.setAttribute('aria-hidden', String(index !== activeIndex));
    });
    dotsContainer.querySelectorAll('button').forEach((dot, index) => {
      const active = index === activeIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
    });
  }

  dotsContainer.innerHTML = slides.map((_, index) =>
    `<button type="button" class="home-testimonial-dot${index === 0 ? ' is-active' : ''}" aria-label="Show comment ${index + 1}" aria-pressed="${index === 0}"></button>`
  ).join('');
  dotsContainer.querySelectorAll('button').forEach((dot, index) => {
    dot.addEventListener('click', () => showSlide(index));
  });
  prevButton?.addEventListener('click', () => showSlide(activeIndex - 1));
  nextButton?.addEventListener('click', () => showSlide(activeIndex + 1));
  slides.forEach((slide, index) => slide.setAttribute('aria-hidden', String(index !== 0)));
  controls.hidden = false;

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let timer;
    const startTimer = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => showSlide(activeIndex + 1), 5500);
    };
    const stopTimer = () => window.clearInterval(timer);
    carousel.addEventListener('mouseenter', stopTimer);
    carousel.addEventListener('mouseleave', startTimer);
    carousel.addEventListener('focusin', stopTimer);
    carousel.addEventListener('focusout', (event) => {
      if (!carousel.contains(event.relatedTarget)) startTimer();
    });
    startTimer();
  }
}

export async function wireHomePage() {
  const [projects, events, programs, news, testimonials, fundSummary] = await Promise.all([
    fetchPublishedProjects(),
    fetchPublishedEvents(),
    fetchPublishedPrograms(),
    fetchPublishedNews(),
    fetchApprovedTestimonials(),
    fetchVerifiedFundraisingSummary(),
  ]);

  if (fundSummary) {
    const elTotal = document.getElementById('verifiedRaisedTotal');
    const elCount = document.getElementById('verifiedDonorsCount');
    if (elTotal) elTotal.textContent = `₦${fundSummary.verifiedTotalNgn.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    if (elCount) elCount.textContent = String(fundSummary.verifiedDonorCount);
  }

  if (Array.isArray(projects) && projects.length > 0) {
    const grid = document.getElementById('featuredProjectsGrid');
    if (grid) {
      grid.innerHTML = projects.slice(0, 3).map((p) => `
        <article class="card">
          <div class="card-media"><img src="${p.cover_image_url || ''}" alt="${p.title}" loading="lazy" /></div>
          <div class="card-body">
            <span class="badge badge-blue" style="width:fit-content;">${p.category} • ${p.status}</span>
            <h3>${p.title}</h3>
            <p style="color:var(--color-text-muted);font-size:0.92rem;">${p.short_description}</p>
            <div class="card-footer"><a href="project-details.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-outline btn-sm">Learn More</a></div>
          </div>
        </article>`).join('');
    }
  }

  if (Array.isArray(events) && events.length > 0) {
    const grid = document.getElementById('upcomingEventsHomeGrid');
    const upcoming = events.filter((e) => !e.is_past).slice(0, 3);
    if (grid && upcoming.length) {
      grid.innerHTML = upcoming.map((ev) => `
        <article class="card">
          <div class="card-media"><img src="${ev.flyer_image_url || 'assets/images/home-campus-illustration.svg'}" alt="${ev.title}" loading="lazy" /></div>
          <div class="card-body">
            <span class="badge badge-gold" style="width:fit-content;">${ev.category}</span>
            <h3>${ev.title}</h3>
            <p class="form-hint">📅 ${ev.event_date}${ev.venue ? ` • 📍 ${ev.venue}` : ''}</p>
            <div class="card-footer"><a href="event-details.html?slug=${encodeURIComponent(ev.slug)}" class="btn btn-primary btn-sm">View & Register</a></div>
          </div>
        </article>`).join('');
    }
  }

  if (Array.isArray(programs) && programs.length > 0) {
    const grid = document.getElementById('programsHomeGrid');
    if (grid) {
      grid.innerHTML = programs.slice(0, 3).map((pr) => `
        <article class="card">
          <div class="card-media"><img src="${pr.cover_image_url || 'assets/images/home-campus-illustration.svg'}" alt="${pr.title}" loading="lazy" /></div>
          <div class="card-body">
            <span class="badge ${pr.applications_open ? 'badge-green' : 'badge-blue'}" style="width:fit-content;">${pr.applications_open ? 'Applications Open' : pr.status}</span>
            <h3>${pr.title}</h3>
            <p style="color:var(--color-text-muted);font-size:0.92rem;">${pr.short_description}</p>
            <div class="card-footer"><a href="program-details.html?slug=${encodeURIComponent(pr.slug)}" class="btn btn-outline btn-sm">Programme Details</a></div>
          </div>
        </article>`).join('');
    }
  }

  if (Array.isArray(news) && news.length > 0) {
    const grid = document.getElementById('newsHomeGrid');
    if (grid) {
      grid.innerHTML = news.slice(0, 2).map((art) => `
        <article class="card">
          <div class="card-media"><img src="${art.cover_image_url || 'assets/images/home-campus-illustration.svg'}" alt="${art.title}" loading="lazy" /></div>
          <div class="card-body">
            <span class="badge badge-blue" style="width:fit-content;">${art.category}</span>
            <h3>${art.title}</h3>
            <p style="color:var(--color-text-muted);font-size:0.9rem;">${art.excerpt}</p>
            <div class="card-footer"><a href="article.html?slug=${encodeURIComponent(art.slug)}" class="btn btn-outline btn-sm">Read More</a></div>
          </div>
        </article>`).join('');
    }
  }

  if (Array.isArray(testimonials) && testimonials.length > 0) {
    const grid = document.getElementById('approvedTestimonialsGrid');
    if (grid) {
      grid.innerHTML = testimonials.map((t, index) => {
        const name = t.is_anonymous_public ? 'Anonymous Member' : t.author_name;
        const meta = t.is_anonymous_public
          ? 'NAOS Community'
          : [t.institution, t.department_or_level].filter(Boolean).join(' • ') || 'NAOS Community';
        const rating = Number(t.rating);
        const hasRating = Number.isInteger(rating) && rating >= 1 && rating <= 5;
        const initials = escapeHtml(getInitials(name));
        const safeName = escapeHtml(name);
        const profile = !t.is_anonymous_public && t.photo_url
          ? `<img src="${escapeHtml(t.photo_url)}" alt="" loading="lazy" />`
          : `<span aria-hidden="true">${initials}</span>`;
        const stars = Array.from({ length: 5 }, (_, starIndex) =>
          `<span${hasRating && starIndex < rating ? ' class="is-filled"' : ''} aria-hidden="true">★</span>`
        ).join('');
        return `
          <article class="home-testimonial-card" aria-label="Comment ${index + 1} of ${testimonials.length}">
            <div class="home-review-header">
              <div class="home-review-profile">
                <span class="home-review-avatar">${profile}</span>
                <div>
                  <strong class="home-review-name">${safeName}</strong>
                  <span class="home-review-meta">${escapeHtml(meta)}</span>
                </div>
              </div>
              <div class="home-review-rating">
                <div class="home-review-stars" aria-label="${hasRating ? `${rating} out of 5 stars` : 'No rating provided'}">${stars}</div>
                ${hasRating ? `<span class="home-review-rating-label">${rating}/5</span>` : ''}
              </div>
            </div>
            <blockquote>“${escapeHtml(t.message)}”</blockquote>
          </article>`;
      }).join('');
      initTestimonialCarousel(grid);
    }
  }

  const testimonialGrid = document.getElementById('approvedTestimonialsGrid');
  if (testimonialGrid && (!Array.isArray(testimonials) || testimonials.length === 0)) {
    testimonialGrid.innerHTML = Array.from({ length: 4 }, (_, index) => `
      <article class="home-testimonial-card home-testimonial-empty" aria-label="Comment preview ${index + 1} of 4">
        <div class="home-review-header">
          <div class="home-review-profile">
            <span class="home-review-avatar" aria-hidden="true">NA</span>
            <div>
              <strong class="home-review-name">NAOS Community</strong>
              <span class="home-review-meta">Comment preview ${index + 1} of 4</span>
            </div>
          </div>
          <div class="home-review-rating">
            <div class="home-review-stars" aria-label="No rating yet">☆☆☆☆☆</div>
            <span class="home-review-rating-label">Ratings appear with approved comments</span>
          </div>
        </div>
        <blockquote>No approved comment yet. Share your experience and it can appear here after review.</blockquote>
        <a class="btn btn-primary btn-sm home-empty-feedback-link" href="#testimonialSubmitForm">Share your feedback</a>
      </article>`).join('');
    initTestimonialCarousel(testimonialGrid);
  }

  const testForm = document.getElementById('testimonialSubmitForm');
  if (testForm) {
    const ratingInputs = testForm.querySelectorAll('input[name="testimonialRating"]');
    ratingInputs.forEach((input) => {
      input.addEventListener('change', () => {
        const value = Number(testForm.querySelector('input[name="testimonialRating"]:checked')?.value || 0);
        testForm.querySelectorAll('.home-rating-options label').forEach((label) => {
          label.classList.toggle('is-filled', Number(label.dataset.ratingValue) <= value);
        });
      });
    });

    testForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('testimonialFeedback');
      const res = await submitTestimonialForModeration({
        author_name: document.getElementById('tAuthor')?.value.trim(),
        is_anonymous_public: document.getElementById('tAnon')?.checked,
        institution: document.getElementById('tInstitution')?.value.trim(),
        department_or_level: document.getElementById('tLevel')?.value.trim(),
        rating: Number(testForm.querySelector('input[name="testimonialRating"]:checked')?.value),
        message: document.getElementById('tMessage')?.value.trim(),
      });
      if (feedback) {
        feedback.textContent = res.ok
          ? 'Thank you. Your feedback has been submitted for admin approval.'
          : res.unconfigured
            ? 'Feedback validated in preview mode. Connect Supabase to store for moderation.'
            : res.error || 'Your feedback could not be submitted. Please try again.';
      }
      if (res.ok || res.unconfigured) testForm.reset();
    });
  }
}
document.addEventListener('change', (e) => {
  const select = e.target;
  
  if (!select.matches('.lang-select, #lang-select, select[aria-label*="lang" i]')) return;

  const lang = select.value.toLowerCase(); // 'en', 'fr', 'es', 'ar', 'ig'
  const gtSelect = document.querySelector('.goog-te-combo');
  if (gtSelect) {
    gtSelect.value = lang;
    gtSelect.dispatchEvent(new Event('change'));
  }
});