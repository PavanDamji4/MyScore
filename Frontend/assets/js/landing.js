// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  });
});

// Add active class to navbar on scroll
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
  } else {
    navbar.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)';
  }
});

console.log('✅ Landing page loaded');

const revealItems = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('motion-ready');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
}

// Interactive hero contour hover glow & subtle parallax
const heroSection = document.querySelector('.hero');
const contoursSvg = document.querySelector('.hero-contours');
if (heroSection && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const updateHeroPointer = (e) => {
    const rect = heroSection.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    heroSection.style.setProperty('--mx', `${xPct.toFixed(1)}%`);
    heroSection.style.setProperty('--my', `${yPct.toFixed(1)}%`);
    if (contoursSvg) {
      const dx = ((xPct - 50) / 50) * -8;
      const dy = ((yPct - 50) / 50) * -6;
      contoursSvg.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.02)`;
    }
  };
  heroSection.addEventListener('pointerenter', updateHeroPointer);
  heroSection.addEventListener('pointermove', updateHeroPointer);
  heroSection.addEventListener('pointerleave', () => {
    if (contoursSvg) contoursSvg.style.transform = 'translate3d(0, 0, 0) scale(1)';
  });
}
