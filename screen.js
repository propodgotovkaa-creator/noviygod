'use strict';

// The browser requires a gesture. Capture the first click before a house
// opens its modal, and respect a later exit from fullscreen.
(() => {
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!request || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return;

  async function expand() {
    if (document.fullscreenElement || document.webkitFullscreenElement ||
        matchMedia('(display-mode: fullscreen)').matches) return;
    try {
      if (root.requestFullscreen) await root.requestFullscreen({navigationUI: 'hide'});
      else await root.webkitRequestFullscreen();
    } catch {
      // An embedding page or the browser may still decline the request.
      // Let the same click open the chosen house in the available space.
    }
  }

  nav.addEventListener('click', expand, {capture: true, once: true});
})();
