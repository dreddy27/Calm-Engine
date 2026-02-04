// Ripple Engine - script.js
// All four canvas tests run independently. No external libraries.

// --- Animated Gradient background utility ---
function drawAnimatedGradient(ctx, width, height, now) {
  // Animate angle and color stops very slowly
  const t = (now || performance.now()) * 0.00004; // very slow
  // Angle oscillates between 120deg and 150deg
  const angle = (135 + 15 * Math.sin(t)) * Math.PI / 180;
  const x1 = width / 2 + Math.cos(angle) * width;
  const y1 = height / 2 + Math.sin(angle) * height;
  const x0 = width / 2 - Math.cos(angle) * width;
  const y0 = height / 2 - Math.sin(angle) * height;
  // Color stops shift slightly for subtle movement
  const blue = '#0A3D62';
  const green = '#1B998B';
  const blue2 = '#14497A'; // slightly lighter blue
  const green2 = '#23BFA3'; // slightly lighter green
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  const stopShift = 0.05 * Math.sin(t * 0.7);
  grad.addColorStop(Math.max(0, 0 + stopShift), blue);
  grad.addColorStop(Math.min(1, 0.5 + stopShift), blue2);
  grad.addColorStop(Math.min(1, 0.7 + stopShift), green2);
  grad.addColorStop(1, green);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

// --- Test 1: Sigil Seed (with gentle breathing effect and animated background) ---
(function() {
  const canvas = document.getElementById('canvas1');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const RADIUS = 50;
  const PERIOD = 6000; // ms, very slow
  function animate(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawAnimatedGradient(ctx, canvas.width, canvas.height, now);
    // Gentle opacity pulse (breathing)
    const t = (now % PERIOD) / PERIOD;
    const alpha = 0.7 + 0.2 * Math.sin(2 * Math.PI * t - Math.PI/2); // 0.5–0.9
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, RADIUS, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();

// --- Test 2: Behavior Rule (user speed + echo ripple + animated background) ---
(function() {
  const canvas = document.getElementById('canvas2');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const R_START = 10;
  const R_END = 200;
  let duration = 3000; // ms
  let startTime = performance.now();

  // UI: Expansion speed slider
  const slider = document.getElementById('speed2');
  const sliderVal = document.getElementById('speed2val');
  if (slider && sliderVal) {
    slider.addEventListener('input', function() {
      duration = parseFloat(slider.value) * 1000;
      sliderVal.textContent = slider.value;
    });
  }

  function animate(now) {
    const elapsed = (now - startTime) % duration;
    const t = elapsed / duration;
    // Main ripple
    const radius = R_START + (R_END - R_START) * t;
    const alpha = 1 - t; // Linear fade
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawAnimatedGradient(ctx, canvas.width, canvas.height, now);
    // Main ripple
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, radius, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    // Echo ripple (fainter, lags behind)
    const echoDelay = 0.18; // 18% behind
    let t2 = (t - echoDelay + 1) % 1;
    const radius2 = R_START + (R_END - R_START) * t2;
    const alpha2 = 0.18 * (1 - t2); // much fainter
    ctx.save();
    ctx.globalAlpha = alpha2;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, radius2, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();

// --- Test 3: Gesture Language (with animated background) ---
(function() {
  const canvas = document.getElementById('canvas3');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const DURATION = 3000; // ms
  const R_START = 10;
  const R_END = 200;
  const MAX_RIPPLES = 8;
  let ripples = [];

  // Web Audio API context (singleton)
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  // Play a gentle sine wave tone, volume based on y position (higher = louder)
  function playRippleTone(y) {
    const ctx = getAudioCtx();
    const duration = 0.5; // seconds
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    // Frequency: gentle, meditative range (e.g., 220-440 Hz)
    osc.type = 'sine';
    osc.frequency.value = 220 + 220 * Math.random();
    // Volume: map y (top=0) to [0.05, 0.18]
    const canvasHeight = canvas.height;
    const vol = 0.05 + 0.13 * (1 - y / canvasHeight);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  function spawnRipple(x, y) {
    if (ripples.length >= MAX_RIPPLES) ripples.shift();
    ripples.push({
      x, y,
      start: performance.now()
    });
    playRippleTone(y);
  }

  canvas.addEventListener('click', function(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    spawnRipple(x, y);
  });

  // Touch support for mobile
  canvas.addEventListener('touchstart', function(e) {
    if (e.touches.length > 0) {
      const rect = canvas.getBoundingClientRect();
      const x = (e.touches[0].clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.touches[0].clientY - rect.top) * (canvas.height / rect.height);
      spawnRipple(x, y);
    }
  });

  function animate(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawAnimatedGradient(ctx, canvas.width, canvas.height, now);
    ripples = ripples.filter(r => (now - r.start) < DURATION);
    for (const r of ripples) {
      const t = Math.min(1, (now - r.start) / DURATION);
      const radius = R_START + (R_END - R_START) * t;
      const alpha = 1 - t;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();

// --- Test 4: Atmosphere Constraint (user period + double pulse + animated background) ---
(function() {
  const canvas = document.getElementById('canvas4');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const RADIUS1 = 80;
  const RADIUS2 = 120;
  const OPACITY_MIN = 0.3;
  const OPACITY_MAX = 0.7;
  let period = 4000; // ms

  // UI: Pulse period slider
  const slider = document.getElementById('period4');
  const sliderVal = document.getElementById('period4val');
  if (slider && sliderVal) {
    slider.addEventListener('input', function() {
      period = parseFloat(slider.value) * 1000;
      sliderVal.textContent = slider.value;
    });
  }

  function animate(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawAnimatedGradient(ctx, canvas.width, canvas.height, now);
    // Main pulse
    const t = (now % period) / period;
    const alpha1 = OPACITY_MIN + (OPACITY_MAX - OPACITY_MIN) * 0.5 * (1 + Math.sin(2 * Math.PI * t - Math.PI/2));
    // Second pulse, out of phase
    const t2 = (t + 0.5) % 1;
    const alpha2 = OPACITY_MIN + (OPACITY_MAX - OPACITY_MIN) * 0.5 * (1 + Math.sin(2 * Math.PI * t2 - Math.PI/2));
    // Main circle
    ctx.save();
    ctx.globalAlpha = alpha1;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, RADIUS1, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    // Second, larger circle
    ctx.save();
    ctx.globalAlpha = 0.7 * alpha2;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(canvas.width/2, canvas.height/2, RADIUS2, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
