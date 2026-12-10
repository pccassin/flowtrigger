(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  // Glass header once the page scrolls; keep scroll-padding in step with its height.
  const header = document.querySelector('header');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        root.style.setProperty('--header-h', header.offsetHeight + 'px');
      }).observe(header);
    }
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

  // Fallback reveal for browsers without scroll-driven animations.
  const blocks = document.querySelectorAll('.rv');
  const scrollDriven = window.CSS && CSS.supports('animation-timeline: view()');
  if (scrollDriven || reduced || !('IntersectionObserver' in window)) {
    blocks.forEach((b) => b.classList.add('in'));
  } else {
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
  }

  // Idle motion only while its section is on screen.
  const grid = document.querySelector('.features-grid');
  if (grid && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) grid.setAttribute('data-live', '');
        else grid.removeAttribute('data-live');
      });
    }).observe(grid);
  }

  // ---- Card-stack demo. Simulated: no network request is ever made. ----
  const stack = document.querySelector('[data-stack]');
  if (!stack) return;
  const cards = [...stack.querySelectorAll('.card')];
  const status = document.querySelector('.demo-status');
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  let queue = cards.slice();
  let busy = false;
  let live = false;

  const say = (text) => {
    status.textContent = text;
  };

  function layout() {
    cards.forEach((c) => {
      const i = queue.indexOf(c);
      c.dataset.pos = i === -1 ? 'gone' : String(Math.min(i, 2));
      c.inert = i !== 0;
      c.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
    });
    if (queue.length) stack.removeAttribute('data-complete');
    else stack.setAttribute('data-complete', '');
  }

  async function run() {
    const card = queue[0];
    if (!card || busy) return;
    busy = true;
    const pill = card.querySelector('[data-pill]');
    const { name, verb } = card.dataset;
    card.dataset.state = 'sending';
    pill.textContent = 'Sending…';
    say(`${name}: sending ${verb}…`);
    await wait(900);
    card.dataset.state = 'sent';
    pill.textContent = 'Sent ✓';
    say(`${name} sent as ${verb}. Example only, nothing left this page.`);
    await wait(750);
    card.classList.add('out-run');
    await wait(450);
    queue.shift();
    card.classList.remove('out-run');
    delete card.dataset.state;
    pill.textContent = verb;
    layout();
    if (!queue.length) say('All done. Nothing left in the queue.');
    busy = false;
  }

  async function skip() {
    const card = queue[0];
    if (!card || busy || queue.length < 2) return;
    busy = true;
    say(`${card.dataset.name} skipped. Moved to the back.`);
    card.classList.add('out-skip');
    await wait(380);
    queue.push(queue.shift());
    card.classList.remove('out-skip');
    layout();
    busy = false;
  }

  function reset() {
    if (busy) return;
    queue = cards.slice();
    layout();
    say('Example triggers. Nothing is sent from this page.');
  }

  stack.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-reset')) reset();
    else if (btn.classList.contains('run')) run();
    else if (btn.classList.contains('skip')) skip();
  });

  // R and S work while the demo is on screen, never while typing.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => entries.forEach((e) => (live = e.isIntersecting)),
      { threshold: 0.5 }
    ).observe(stack);
  } else {
    live = true;
  }

  document.addEventListener('keydown', (e) => {
    if (!live || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    const k = e.key.toLowerCase();
    if (k === 'r') {
      e.preventDefault();
      queue.length ? run() : reset();
    } else if (k === 's') {
      e.preventDefault();
      skip();
    }
  });

  layout();
})();
