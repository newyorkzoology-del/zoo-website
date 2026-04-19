'use strict';

/* ─────────────────────────────
   TEXT SPLITTING — word-by-word
───────────────────────────────── */
function splitWords(el) {
  const original = el.textContent.trim();
  el.setAttribute('aria-label', original);
  el.innerHTML = '';
  original.split(/\s+/).forEach((word, i) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = word;
    span.style.setProperty('--i', i);
    span.setAttribute('aria-hidden', 'true');
    el.appendChild(span);
    el.appendChild(document.createTextNode('\u00A0'));
  });
}

/* ─────────────────────────────
   INTERSECTION OBSERVER — scroll reveal
───────────────────────────────── */
function initScrollReveal() {
  const headingObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        headingObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -30px 0px' });

  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        fadeObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

  // Section headings + contact heading — word reveal
  document.querySelectorAll('.section h2, .subpage-hero h1, .project-section h2, .contact-heading').forEach(el => {
    splitWords(el);
    el.classList.add('kinetic-heading');
    headingObserver.observe(el);
  });

  // Paragraphs + subheaders + contact links — fade up
  document.querySelectorAll('.section > p, .subheader, .project-description, .contact-links').forEach(el => {
    el.classList.add('kinetic-fade');
    fadeObserver.observe(el);
  });

  // Service categories — staggered fade
  document.querySelectorAll('.service-category').forEach((el, i) => {
    el.classList.add('kinetic-fade');
    el.style.transitionDelay = `${0.1 + i * 0.1}s`;
    fadeObserver.observe(el);
  });

  // Team members — staggered fade
  document.querySelectorAll('.team-member').forEach((el, i) => {
    el.classList.add('kinetic-fade');
    el.style.transitionDelay = `${i * 0.12}s`;
    fadeObserver.observe(el);
  });
}

/* ─────────────────────────────
   SCROLLER — pause on hover
───────────────────────────────── */
function initScrollerPause() {
  document.querySelectorAll('.image-scroller, .client-scroller').forEach(scroller => {
    const track = scroller.querySelector('.image-track, .client-track');
    if (!track) return;
    scroller.addEventListener('mouseenter', () => {
      track.style.animationPlayState = 'paused';
    });
    scroller.addEventListener('mouseleave', () => {
      track.style.animationPlayState = 'running';
    });
  });
}

/* ─────────────────────────────
   DROPDOWNS — desktop click toggle
   (mobile: <a href> navigates naturally)
───────────────────────────────── */
function initMobileDropdowns() {
  // Desktop: CSS :hover opens dropdowns; clicks navigate naturally via <a href>.
  // Mobile: dropdowns hidden; <a href> navigates directly to services page.
}

/* ─────────────────────────────
   DRAG — mobile drag-to-reveal dropdown
───────────────────────────────── */
function initMobileDrag() {
  if (!('ontouchstart' in window)) return;

  var OPEN_H    = 320;  // max-height for the open drag preview
  var THRESHOLD = 90;   // px to commit open/close

  // Snap el to open or closed with proportional duration.
  // Uses double rAF so Safari sees a genuine before→after delta
  // and reliably fires the CSS transition.
  function snap(el, open) {
    var curH  = parseFloat(el.style.maxHeight) || 0;
    var endH  = open ? 500 : 0;
    var delta = Math.abs(endH - curH) / 500;
    var dur   = Math.max(0.15, delta * 0.45).toFixed(2);
    var durO  = Math.max(0.10, delta * 0.35).toFixed(2);
    el.style.transition =
      'max-height ' + dur  + 's cubic-bezier(0.4,0,0.2,1),' +
      'opacity '    + durO + 's cubic-bezier(0.4,0,0.2,1)';
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        el.style.maxHeight = open ? '500px' : '0px';
        el.style.opacity   = open ? '1' : '0';
        // Hand control back to CSS after animation completes
        setTimeout(function() {
          el.style.transition = '';
          el.style.maxHeight  = '';
          el.style.opacity    = '';
        }, Math.round(parseFloat(dur) * 1000) + 120);
      });
    });
  }

  document.querySelectorAll('.service-category').forEach(function(cat) {
    var btn      = cat.querySelector('.service-cat-btn');
    var dropdown = cat.querySelector('.service-dropdown');
    if (!btn || !dropdown) return;

    var startX = 0, startY = 0, dir = null, wasOpen = false, closeH = OPEN_H;

    cat.addEventListener('touchstart', function(e) {
      startX  = e.touches[0].clientX;
      startY  = e.touches[0].clientY;
      dir     = null;
      wasOpen = cat.classList.contains('active');
      // Use actual content height for closing so drag feels 1:1
      closeH  = wasOpen ? (dropdown.scrollHeight || OPEN_H) : OPEN_H;
      // Freeze any running snap animation at its current visual position
      dropdown.style.transition = 'none';
      dropdown.style.maxHeight  = wasOpen ? closeH + 'px' : '0px';
      dropdown.style.opacity    = wasOpen ? '1' : '0';
    }, { passive: true });

    cat.addEventListener('touchmove', function(e) {
      if (dir === 'v') return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      if (!dir && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      }
      if (dir !== 'h') return;
      e.preventDefault();

      var progress, tx;
      if (!wasOpen && dx > 0) {
        progress = Math.min(1, dx / THRESHOLD);
        tx = dx > THRESHOLD
          ? THRESHOLD * 0.4 + (dx - THRESHOLD) * 0.1
          : dx * 0.4;
        dropdown.style.maxHeight = (progress * OPEN_H) + 'px';
        dropdown.style.opacity   = String(progress);
      } else if (wasOpen && dx < 0) {
        progress = 1 - Math.min(1, -dx / THRESHOLD);
        tx = dx < -THRESHOLD
          ? -(THRESHOLD * 0.4 + (-dx - THRESHOLD) * 0.1)
          : dx * 0.4;
        dropdown.style.maxHeight = (progress * closeH) + 'px';
        dropdown.style.opacity   = String(progress);
      } else {
        return;
      }
      btn.style.transform = 'translateX(' + tx + 'px)';
    }, { passive: false });

    cat.addEventListener('touchend', function(e) {
      // Always spring btn back regardless of gesture direction
      btn.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
      btn.style.transform  = '';
      setTimeout(function() { btn.style.transition = ''; }, 460);

      if (dir !== 'h') {
        // Non-horizontal gesture — restore correct state cleanly
        snap(dropdown, wasOpen);
        dir = null;
        return;
      }

      var dx = e.changedTouches[0].clientX - startX;

      if (!wasOpen && dx > THRESHOLD * 0.4) {
        // Opening — close siblings and clear their inline styles too
        document.querySelectorAll('.service-category.active').forEach(function(o) {
          o.classList.remove('active');
          var sib = o.querySelector('.service-dropdown');
          if (sib) snap(sib, false);
        });
        cat.classList.add('active');
      } else if (wasOpen && dx < -(THRESHOLD * 0.4)) {
        cat.classList.remove('active');
      }

      snap(dropdown, cat.classList.contains('active'));
      dir = null;
    });
  });
}

/* ─────────────────────────────
   INIT
───────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initScrollerPause();
  initMobileDropdowns();
  initMobileDrag();
});
