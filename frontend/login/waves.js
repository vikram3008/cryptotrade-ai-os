/**
 * waves.js — Animated canvas wave background for the hero section
 */
(function () {
  const canvas = document.getElementById('waveCanvas');
  if (!canvas) return;


  const ctx = canvas.getContext('2d');
  let W, H, raf;
  let t = 0;


  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }


  function getColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return dark
      ? ['rgba(108,99,255,0.12)', 'rgba(79,70,229,0.08)', 'rgba(124,116,255,0.06)']
      : ['rgba(108,99,255,0.10)', 'rgba(79,70,229,0.07)', 'rgba(124,116,255,0.05)'];
  }


  function drawWave(offset, amplitude, frequency, phase, color) {
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    for (let x = 0; x <= W; x += 2) {
      const y = offset
        + Math.sin((x / W) * frequency * Math.PI * 2 + phase + t) * amplitude
        + Math.sin((x / W) * frequency * 1.7 * Math.PI * 2 + phase * 1.3 + t * 0.7) * (amplitude * 0.4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }


  function animate() {
    ctx.clearRect(0, 0, W, H);
    t += 0.008;
    const colors = getColors();
    drawWave(H * 0.45, H * 0.12, 2.5, 0,   colors[0]);
    drawWave(H * 0.55, H * 0.09, 3,   0.8, colors[1]);
    drawWave(H * 0.65, H * 0.07, 2,   1.6, colors[2]);
    raf = requestAnimationFrame(animate);
  }


  resize();
  animate();


  window.addEventListener('resize', () => {
    resize();
  });


  // Pause when tab hidden (battery saving)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else animate();
  });
})();
