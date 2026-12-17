'use strict';

(() => {
  const root = document.documentElement;
  const controls = document.querySelectorAll('.fullscreen');
  const expanded = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const enter = 'M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5';
  const exit = 'M4 9h5V4 M20 9h-5V4 M9 20v-5H4 M15 20v-5h5';

  function sync() {
    const full = expanded();
    for (const button of controls) {
      button.title = full ? 'Выйти из полноэкранного режима' : 'На весь экран';
      button.setAttribute('aria-label', button.title);
      button.querySelector('path').setAttribute('d', full ? exit : enter);
      button.querySelector('span').textContent = full ? 'Свернуть' : 'На весь экран';
    }
  }

  let timer;
  const notice = document.createElement('div');
  notice.id = 'screenNotice';
  notice.setAttribute('role', 'status');
  async function toggle(event) {
    const parent = event.currentTarget.parentElement;
    clearTimeout(timer);
    notice.remove();
    try {
      if (expanded()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await document.webkitExitFullscreen();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen({navigationUI: 'hide'});
      } else {
        await root.webkitRequestFullscreen();
      }
    } catch {
      notice.textContent = window.top !== window && !expanded()
        ? 'Включите полный экран в меню презентации.'
        : 'Браузер не разрешил переключить экран.';
      parent.append(notice);
      timer = setTimeout(() => notice.remove(), 4500);
    }
  }

  for (const button of controls) {
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg><span></span>';
    button.addEventListener('click', toggle);
  }
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  sync();
})();
