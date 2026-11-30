// SILAT DUEL — boot: pasang input, mulai loop 60 fps.

'use strict';

(function boot() {
  const canvas = document.getElementById('game');
  SilatInput.init(canvas);
  SilatGame.init(canvas);

  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    SilatGame.update(dt);
    SilatGame.draw();
    SilatInput.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
