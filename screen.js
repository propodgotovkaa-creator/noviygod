'use strict';

(() => {
  if (window.self === window.top) return;

  // Older embeds can be recognised by the viewer's origin. The explicit
  // parameter also works when the presentation hides the referrer.
  const sources = [document.referrer, ...(location.ancestorOrigins || [])];
  const genially = sources.some(url => /^https?:\/\/([\w-]+\.)*(genially\.com|genial\.ly)([/:]|$)/i.test(url));
  if (!genially && new URLSearchParams(location.search).get('embed') !== 'genially') return;
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) return;

  // Request once, while the first click still has user activation.
  // The same click can open a house, even if fullscreen is declined.
  nav.addEventListener('click', async () => {
    if (document.fullscreenElement || document.webkitFullscreenElement ||
        matchMedia('(display-mode: fullscreen)').matches) return;
    const root = document.documentElement;
    try {
      if (root.requestFullscreen) await root.requestFullscreen({navigationUI: 'hide'});
      else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
    } catch {
      // Keep playing inside the slide when the browser refuses the request.
    }
  }, {capture: true, once: true});
})();
