// Invisible resize handles around the edges of a frameless window (used by both windows).
(function () {
  ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(edge => {
    const handle = document.createElement('div');
    handle.className = `rz rz-${edge}`;
    document.body.appendChild(handle);

    handle.addEventListener('pointerdown', e => {
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      const sx = e.screenX, sy = e.screenY;
      let start = null, frame = 0, last = null;
      api.getBounds().then(b => { start = b; });

      const move = ev => {
        last = ev;
        if (frame || !start) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          api.resizeWindow({ edge, start, dx: last.screenX - sx, dy: last.screenY - sy });
        });
      };
      const up = ev => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.releasePointerCapture(ev.pointerId);
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
    });
  });
})();
