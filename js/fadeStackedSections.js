console.log('fadeStackedSections.js loaded');

function resetOpacity() {
  if (window.innerWidth <= 768) {
    document.querySelectorAll('.section').forEach(s => s.style.opacity = '');
    const cs = document.querySelector('.client-scroller');
    if (cs) cs.style.opacity = '';
  }
}
window.addEventListener('resize', resetOpacity);

window.addEventListener('scroll', function() {
  // Disable fade on mobile — sections are read linearly, fading hurts readability
  if (window.innerWidth <= 768) return;

  const sections = document.querySelectorAll('.section');
  const clientScroller = document.querySelector('.client-scroller');
  const fadeStart = 200; // px from top where fading starts
  const fadeEnd = 80;   // px from top where it's fully faded
  
  // Client scroller fades sooner
  const clientFadeStart = 320; // Start fading earlier for client scroller
  const clientFadeEnd = 190;   // End fading earlier for client scroller

  // Fade sections
  sections.forEach(section => {
    const rect = section.getBoundingClientRect();
    let opacity;

    if (rect.top > fadeStart) {
      opacity = 1;
    } else if (rect.top < fadeEnd) {
      opacity = 0;
    } else {
      opacity = (rect.top - fadeEnd) / (fadeStart - fadeEnd);
    }

    section.style.opacity = opacity;
  });

  // Fade client scroller (starts fading sooner)
  if (clientScroller) {
    const rect = clientScroller.getBoundingClientRect();
    let opacity;

    if (rect.top > clientFadeStart) {
      opacity = 1;
    } else if (rect.top < clientFadeEnd) {
      opacity = 0;
    } else {
      opacity = (rect.top - clientFadeEnd) / (clientFadeStart - clientFadeEnd);
    }

    clientScroller.style.opacity = opacity;
  }
});