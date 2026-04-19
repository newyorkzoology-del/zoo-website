'use strict';

// Shared scroll behavior — reused for index scroller and per-project scrollers
function initScrollerBehavior(scroller, track, pauseOnHover = true) {
  let position = 0;
  let userScrolling = false;
  let resumeTimer;
  const SPEED = 0.5;

  function tick() {
    const halfWidth = track.scrollWidth / 2;
    if (!userScrolling && halfWidth > 0) {
      position += SPEED;
      if (position >= halfWidth) position -= halfWidth;
    }
    track.style.transform = `translateX(${-position}px)`;
    requestAnimationFrame(tick);
  }

  // ── Trackpad / mouse wheel ────────────────────────────────────────────────
  scroller.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > 1) {
      const halfWidth = track.scrollWidth / 2;
      userScrolling = true;
      clearTimeout(resumeTimer);
      position += e.deltaX;
      if (halfWidth > 0) {
        position = ((position % halfWidth) + halfWidth) % halfWidth;
      }
      resumeTimer = setTimeout(() => { userScrolling = false; }, 1200);
    }
  }, { passive: true });

  // ── Touch swipe (mobile) ─────────────────────────────────────────────────
  let touchStartX = 0;
  let touchStartPos = 0;

  scroller.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartPos = position;
    userScrolling = true;
    clearTimeout(resumeTimer);
  }, { passive: true });

  scroller.addEventListener('touchmove', (e) => {
    const deltaX = touchStartX - e.touches[0].clientX;
    const halfWidth = track.scrollWidth / 2;
    position = touchStartPos + deltaX;
    if (halfWidth > 0) {
      position = ((position % halfWidth) + halfWidth) % halfWidth;
    }
  }, { passive: true });

  scroller.addEventListener('touchend', () => {
    resumeTimer = setTimeout(() => { userScrolling = false; }, 1500);
  }, { passive: true });

  // ── Hover pause (desktop only) ────────────────────────────────────────────
  if (pauseOnHover) {
    scroller.addEventListener('mouseenter', () => {
      userScrolling = true;
      clearTimeout(resumeTimer);
    });
    scroller.addEventListener('mouseleave', () => {
      userScrolling = false;
    });
  }

  tick();
}

// Index page scroller
function initImageScrollerBehavior() {
  const scroller = document.querySelector('.image-scroller:not(.project-scroller)');
  const track = scroller && scroller.querySelector('.image-track');
  if (!scroller || !track) return;
  initScrollerBehavior(scroller, track);
}

// Build index scroller from Cloudinary JSON
async function buildImageScroller() {
  const track = document.querySelector('.image-scroller:not(.project-scroller) .image-track');
  if (!track) return;
  try {
    const res = await fetch('assets/scroller-images.json');
    if (!res.ok) return;
    const images = await res.json();
    if (!images.length) return;

    const half = images
      .map(img => `<a href="projects.html"><img src="${img.url}" alt="${img.alt}" class="scroller-img"></a>`)
      .join('');

    track.innerHTML = half + half;
  } catch (e) {
    // file:// or missing JSON — leave hardcoded HTML intact
  }
}

// Build per-project scrollers on the projects page
async function buildProjectScrollers() {
  const scrollers = document.querySelectorAll('.project-scroller[data-project]');
  for (const scroller of scrollers) {
    const key = scroller.dataset.project;
    const track = scroller.querySelector('.image-track');
    if (!track) continue;
    try {
      const res = await fetch(`assets/projects/${key}.json`);
      if (res.ok) {
        const images = await res.json();
        if (images.length) {
          const half = images
            .map(img => `<a href="#"><img src="${img.url}" alt="${img.alt}" class="scroller-img"></a>`)
            .join('');
          track.innerHTML = half + half;
        }
      }
    } catch (e) {
      // leave any hardcoded fallback HTML intact
    }
    initScrollerBehavior(scroller, track, false);
  }
}

// Logo scroller
async function buildLogoScroller() {
  const track = document.querySelector('.client-track');
  if (!track) return;
  try {
    const res = await fetch('assets/scroller-logos.json');
    if (!res.ok) return;
    const logos = await res.json();
    if (!logos.length) return;

    const minSets = Math.max(3, Math.ceil(12 / logos.length));
    const repeated = Array.from({ length: minSets }, () => logos).flat();

    const half = repeated
      .map(logo => `<a href="clients.html"><img src="${logo.url}" alt="${logo.alt}" class="logo-scroll-item"></a>`)
      .join('');

    track.innerHTML = half + half;
  } catch (e) {
    // fallback to hardcoded
  }
}

// Clients page logo grid
async function buildClientsGrid() {
  const grid = document.querySelector('.clients-grid');
  if (!grid) return;
  try {
    const res = await fetch('assets/scroller-logos.json');
    if (!res.ok) return;
    const logos = await res.json();
    if (!logos.length) return;

    grid.innerHTML = logos.map(logo =>
      `<a href="projects.html" class="client-logo-item">
        <img src="${logo.url}" alt="${logo.alt}" />
      </a>`
    ).join('');
  } catch (e) {
    // keep hardcoded fallback
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await buildImageScroller();
  initImageScrollerBehavior();
  buildLogoScroller();
  buildProjectScrollers();
  buildClientsGrid();
});
