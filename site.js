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

  // Hero background: a dot grid, and a wave from wherever something is "fired".
  const hero = document.querySelector('.hero');
  if (hero) {
    const GAP = 24;
    const LIFE = 2.2; // seconds a wave lasts
    const SPEED = 320; // pixels per second
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-waves';
    canvas.setAttribute('aria-hidden', 'true');
    hero.prepend(canvas);
    const ctx = canvas.getContext('2d');
    let waves = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;

    const dot = (x, y, r) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    function draw(ms) {
      const now = ms / 1000;
      const style = getComputedStyle(root); // follows light and dark
      const ink = style.getPropertyValue('--ink');
      const ok = style.getPropertyValue('--ok');
      waves = waves.filter((w) => now - w.born < LIFE);
      ctx.clearRect(0, 0, width, height);
      for (let x = GAP / 2; x < width; x += GAP) {
        for (let y = GAP / 2; y < height; y += GAP) {
          let power = 0;
          let dx = 0;
          let dy = 0;
          for (const w of waves) {
            const age = Math.max(0, now - w.born);
            const distance = Math.hypot(x - w.x, y - w.y) || 1;
            const k = Math.max(0, 1 - Math.abs(distance - age * SPEED) / 40) * (1 - age / LIFE);
            power = Math.max(power, k);
            dx += ((x - w.x) / distance) * k * 7;
            dy += ((y - w.y) / distance) * k * 7;
          }
          ctx.fillStyle = power > 0.2 ? ok : ink;
          ctx.globalAlpha = 0.13 + power * 0.65;
          dot(x + dx, y + dy, 1.2 + power * 1.8);
        }
      }
      ctx.globalAlpha = 1;
    }

    // animate only while a wave is travelling; a still grid costs nothing
    function loop(ms) {
      draw(ms);
      frame = visible && waves.length ? requestAnimationFrame(loop) : 0;
    }

    function wake() {
      if (visible && !frame) frame = requestAnimationFrame(loop);
    }

    function fire(x, y) {
      waves.push({ x, y, born: performance.now() / 1000 });
      wake();
    }

    function resize() {
      const ratio = window.devicePixelRatio || 1;
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
    else resize();

    // the grid is not redrawn while idle, so repaint when the colour scheme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', resize);

    // reduced motion keeps the still dots only
    if (!reduced) {
      hero.addEventListener('click', (e) => {
        const area = hero.getBoundingClientRect();
        // keyboard clicks have no pointer position, so start at the control
        const box = e.target.getBoundingClientRect();
        const x = (e.detail ? e.clientX : box.left + box.width / 2) - area.left;
        const y = (e.detail ? e.clientY : box.top + box.height / 2) - area.top;
        fire(x, y);
      });
      // stop drawing while the hero is off screen
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (waves.length) wake();
        }).observe(hero);
      }
      // an occasional wave on its own, so the effect shows without a click
      setInterval(() => {
        if (visible && !document.hidden) fire(width * (0.1 + Math.random() * 0.8), height * (0.1 + Math.random() * 0.7));
      }, 4000);
    }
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
