/* App-only interactions; loaded exclusively for the /app/ experience by the service worker. */
(() => {
  'use strict';

  const modeNav = document.getElementById('modes');
  if (modeNav) {
    let hideTimer;
    const revealModes = () => {
      document.body.classList.remove('zeit-controls-hidden');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        if (!document.hidden) document.body.classList.add('zeit-controls-hidden');
      }, 3000);
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
      document.addEventListener(eventName, revealModes, { passive: true, capture: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) revealModes();
      else clearTimeout(hideTimer);
    });
    revealModes();
  }
})();
