export function initHeroSlider() {
  const slides = document.querySelectorAll('[data-hero-slide]');
  const heroBgTrack = document.querySelector('.home-hero-backgrounds')
  const bgImages = heroBgTrack?.querySelectorAll('[data-hero-bg]');
  const dots = document.querySelectorAll('[data-hero-dot]');
  if (!slides.length) return;
  let index = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showSlide(nextIdx) {
    index = (nextIdx + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });

    bgImages?.forEach((img, i) => {
      img.classList.toggle('is-active', i === index);
    });
    
    if (heroBgTrack) {
      heroBgTrack.style.setProperty('--hero-index', String(index));
    }
  
    dots.forEach((dot, i) => {
      const active = i === index;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
    });
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => showSlide(i)));
  document.querySelector('[data-hero-prev]')?.addEventListener('click', () => showSlide(index - 1));
  document.querySelector('[data-hero-next]')?.addEventListener('click', () => showSlide(index + 1));

  if (!reducedMotion && slides.length > 1) {
    setInterval(() => showSlide(index + 1), 6500);
  }
}
