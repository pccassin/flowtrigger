(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  // Play a block's animation each time it scrolls into view.
  if ('IntersectionObserver' in window && !reduced) {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('play', e.isIntersecting)),
      { threshold: 0.4 }
    );
    document.querySelectorAll('.timelines, .report').forEach((el) => seen.observe(el));
  }

  // Demo of the popup. No network request is made.
  const popup = document.querySelector('.popup');
  if (!popup) return;

  const status = document.getElementById('demo-status');
  const bar = status.parentElement;
  const more = document.getElementById('demo-more');
  const detail = document.getElementById('demo-detail');
  const wait = (ms) => new Promise((done) => setTimeout(done, reduced ? 0 : ms));

  function openDetail(open) {
    detail.classList.toggle('hidden', !open);
    more.textContent = open ? 'Hide' : 'Details';
    more.setAttribute('aria-expanded', open);
  }

  function say(text, type, failed) {
    status.textContent = text;
    bar.dataset.type = type;
    more.classList.toggle('hidden', !failed);
    openDetail(false);
  }

  function paint(row, state) {
    row.dataset.state = state;
    row.querySelector('.row-state').textContent = { ok: '✓', fail: '✕' }[state] || '▷';
  }

  function confetti() {
    if (reduced) return;
    const colors = ['#2f9e6e', '#3b74d4', '#d99a2b', '#c4568f', '#3a9fb0'];
    for (let i = 0; i < 50; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[i % colors.length];
      popup.appendChild(piece);
      piece.animate(
        { transform: ['translateY(0) rotate(0)', `translateY(${popup.offsetHeight + 24}px) rotate(${Math.random() * 720 - 360}deg)`] },
        { duration: 1200 + Math.random() * 900, delay: Math.random() * 300, easing: 'cubic-bezier(0.3,0,0.8,1)', fill: 'backwards' }
      ).onfinish = () => piece.remove();
    }
  }

  more.addEventListener('click', () => openDetail(detail.classList.contains('hidden')));

  popup.querySelectorAll('[data-trigger]').forEach((row) => {
    row.addEventListener('click', async () => {
      if (row.dataset.state === 'sending') return;
      const { trigger, result } = row.dataset;
      const ok = result.startsWith('200');
      paint(row, 'sending');
      say(`Sending ${trigger}…`, '', false);
      await wait(900);
      paint(row, ok ? 'ok' : 'fail');
      say(`${trigger}: ${result}`, ok ? 'ok' : 'bad', !ok);
    });
  });

  const flow = popup.querySelector('[data-flow]');
  flow.addEventListener('click', async () => {
    if (flow.dataset.state === 'sending') return;
    const name = flow.dataset.flow;
    const sub = flow.querySelector('.row-sub');
    const segments = flow.querySelectorAll('.segments i');
    segments.forEach((s) => s.classList.remove('done'));
    paint(flow, 'sending');
    say(`Running ${name}…`, '', false);
    for (const [i, step] of ['Build', 'Deploy', 'Notify'].entries()) {
      sub.textContent = `Step ${i + 1} of 3: ${step}`;
      await wait(800);
      segments[i].classList.add('done');
    }
    paint(flow, 'ok');
    sub.textContent = 'All 3 succeeded';
    say(`${name}: all 3 succeeded`, 'ok', false);
    confetti();
  });

  // Hold to send, as in the extension.
  const hold = popup.querySelector('[data-hold]');
  let holdTimer = null;

  function press() {
    if (holdTimer || hold.dataset.state === 'sending') return;
    hold.classList.add('holding');
    holdTimer = setTimeout(async () => {
      holdTimer = null;
      hold.classList.remove('holding');
      paint(hold, 'sending');
      say(`Sending ${hold.dataset.hold}…`, '', false);
      await wait(900);
      paint(hold, 'ok');
      say(`${hold.dataset.hold}: 200 OK`, 'ok', false);
    }, 1200); // the delay is the safety, so reduced motion keeps it
  }

  function release() {
    if (!holdTimer) return;
    clearTimeout(holdTimer);
    holdTimer = null;
    hold.classList.remove('holding');
    say('Hold to send a DELETE request', '', false);
  }

  hold.addEventListener('pointerdown', (e) => e.button === 0 && press());
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => hold.addEventListener(type, release));
  hold.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  hold.addEventListener('keyup', release);

  // Show it off once, unless the visitor got there first.
  if (!reduced) {
    const auto = setTimeout(() => flow.click(), 1600);
    ['pointerdown', 'keydown'].forEach((type) => popup.addEventListener(type, () => clearTimeout(auto), { once: true }));
  }
})();
