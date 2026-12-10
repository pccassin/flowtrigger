(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  // Keep scroll-padding in step with the real height of the sticky header.
  const header = document.querySelector('header');
  if (header && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      root.style.setProperty('--header-h', header.offsetHeight + 'px');
    }).observe(header);
  }

  // Move keyboard focus to the target section after an in-page jump.
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
      const id = anchor.getAttribute('href').slice(1);
      const target = id && document.getElementById(id);
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });

  // Reveal blocks as they scroll into view.
  const blocks = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    blocks.forEach((b) => io.observe(b));
  } else {
    blocks.forEach((b) => b.classList.add('in'));
  }

  // Demo: simulates pressing a trigger. No network request is made.
  const status = document.querySelector('.demo-status');
  document.querySelectorAll('[data-demo]').forEach((btn) => {
    const method = btn.querySelector('.trigger-method');
    const original = method.textContent;
    let timer;
    btn.addEventListener('click', () => {
      const [name, verb] = btn.dataset.demo.split('|');
      clearTimeout(timer);
      btn.dataset.state = 'sending';
      method.textContent = 'Sending…';
      status.textContent = `${name}: sending ${verb}…`;
      timer = setTimeout(
        () => {
          btn.dataset.state = 'sent';
          method.textContent = 'Sent ✓';
          status.textContent = `${name} sent as ${verb}. Demo only, nothing left this page.`;
          timer = setTimeout(() => {
            delete btn.dataset.state;
            method.textContent = original;
          }, 2500);
        },
        reduced ? 0 : 700
      );
    });
  });
})();
