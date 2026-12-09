// Move keyboard focus to the target section after an in-page jump.
// Scrolling itself is handled in CSS (scroll-behavior + scroll-padding-top).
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
