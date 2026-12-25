const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene') });
renderer.setAnimationLoop(() => {});
// Bad fixture: boot splash that gates only on data readiness — a 9s minimum,
// no skip control, no Escape handler and no teardown path.
const MIN_VISIBLE_MS = 9000;
const startedAt = performance.now();

function tick() {
  if (performance.now() - startedAt >= MIN_VISIBLE_MS && window.__dataReady) return;
  requestAnimationFrame(tick);
}

tick();
