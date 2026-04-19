document.querySelectorAll('.nav-link').forEach(link => {
  let timeout;
  link.addEventListener('mouseenter', function(e) {
    const targetId = this.dataset.section;
    const target = document.getElementById(targetId);
    if (target) {
      timeout = setTimeout(() => {
        const navbar = document.querySelector('.navbar');
        const navHeight = navbar ? navbar.offsetHeight : 0;
        const extraOffset = 200;
        const rect = target.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const targetY = rect.top + scrollTop - navHeight - extraOffset;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }, 250);
    }
  });
  link.addEventListener('mouseleave', function() {
    clearTimeout(timeout);
  });
});