// ============================================================================
// DEVADARSH E — RETRO ARCADE PORTFOLIO ENGINE
// 1. Hand-Drawn Illustrated Scroll Runner (with Idle Bug Hunt & Squash Combat!)
// 2. Smooth 60FPS Idle Bug Corruption & Runner Repair Loop
// ============================================================================

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Mobile navigation toggle
const menuToggle = document.querySelector('.menu-toggle');
const hudNav = document.querySelector('.hud-nav');
if (menuToggle && hudNav) {
  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!expanded));
    hudNav.classList.toggle('open');
  });
  hudNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      hudNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Back to top
const backTopBtn = document.getElementById('backTopBtn');
if (backTopBtn) {
  backTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ============================================================================
// 1. ILLUSTRATED HAND-DRAWN SCROLL RUNNER (12-frame smooth sprite)
// ============================================================================
const scrollRunnerTrack = document.querySelector('.scroll-runner-track');
const runnerSprite = document.querySelector('.runner-sprite');
const runnerBody = document.querySelector('.scroll-runner');

const RUNNER_FRAMES = 12;
const IDLE_FRAME = 7;
const MIN_FPS = 11;
const MAX_FPS = 22;
const FOLLOW = 0.11;

let lastScrollY = window.scrollY;
let scrollVel = 0;
let facing = 1;
let runnerX = null;
let phase = IDLE_FRAME;
let lean = 0;
let runnerFrame = -1;
let lastRunnerT = performance.now();
let runnerVisible = false;
let cadence = 0;
let isMoving = false;
let stillSince = 0;

function setRunnerFrame(frame) {
  if (!runnerSprite || frame === runnerFrame) return;
  runnerFrame = frame;
  runnerSprite.style.backgroundPosition = (frame * 100 / (RUNNER_FRAMES - 1)) + '% 50%';
}

function runnerTargetX() {
  const doc = document.documentElement;
  const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
  const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
  const trackW = scrollRunnerTrack.offsetWidth;
  const margin = window.innerWidth * 0.035;
  const travel = Math.max(window.innerWidth - trackW - margin * 2, 0);
  return progress * travel;
}

function getRunnerAnchorScreenPos() {
  if (!scrollRunnerTrack) {
    return { x: window.innerWidth * 0.12, y: window.innerHeight - 68 };
  }
  const rect = scrollRunnerTrack.getBoundingClientRect();
  return {
    x: rect.left + rect.width * 0.5,
    y: rect.top + rect.height * 0.5
  };
}

function runnerTick(now) {
  const dt = Math.min((now - lastRunnerT) / 1000, 0.05);
  lastRunnerT = now;

  const y = window.scrollY;
  const delta = y - lastScrollY;
  lastScrollY = y;
  const instVel = dt > 0 ? Math.abs(delta) / dt : 0;
  scrollVel += (instVel - scrollVel) * Math.min(dt * 6, 1);

  if (delta !== 0) {
    facing = delta > 0 ? 1 : -1;
    stillSince = now;
    if (!runnerVisible) {
      runnerVisible = true;
      scrollRunnerTrack.classList.add('is-visible');
    }
  }

  const target = runnerTargetX();
  if (runnerX === null) runnerX = target;
  runnerX += (target - runnerX) * (1 - Math.pow(1 - FOLLOW, dt * 60));
  if (Math.abs(target - runnerX) < 0.05) runnerX = target;
  scrollRunnerTrack.style.transform = `translate3d(${Math.round(runnerX)}px, 0, 0)`;

  const gap = Math.abs(target - runnerX);
  if (!isMoving && (gap > 2 || scrollVel > 55)) isMoving = true;
  else if (isMoving && gap < 0.6 && scrollVel < 15 && now - stillSince > 220) isMoving = false;

  const speed01 = Math.min(Math.max(scrollVel, gap * 20) / 1800, 1);
  let targetFps = isMoving ? MIN_FPS + (MAX_FPS - MIN_FPS) * speed01 : 0;
  if (!isMoving) {
    const cur = Math.floor(phase) % RUNNER_FRAMES;
    if (cur !== IDLE_FRAME) targetFps = MIN_FPS * 0.7;
  }
  cadence += (targetFps - cadence) * Math.min(dt * 7, 1);
  if (cadence > 0.01) phase = (phase + cadence * dt) % RUNNER_FRAMES;
  if (!isMoving && Math.floor(phase) % RUNNER_FRAMES === IDLE_FRAME) {
    phase = IDLE_FRAME + 0.5;
    cadence = 0;
  }
  setRunnerFrame(Math.floor(phase) % RUNNER_FRAMES);

  const leanTarget = isMoving ? Math.min(scrollVel / 550, 3.5) : 0;
  lean += (leanTarget - lean) * Math.min(dt * 5, 1);
  runnerSprite.style.setProperty('--lean', lean.toFixed(2));
  runnerSprite.classList.toggle('reverse', facing < 0);

  requestAnimationFrame(runnerTick);
}

if (scrollRunnerTrack && runnerSprite && runnerBody) {
  setRunnerFrame(IDLE_FRAME);
  requestAnimationFrame((t) => {
    lastRunnerT = t;
    runnerTick(t);
  });
  window.addEventListener('resize', () => {
    runnerX = null;
  });
}

// ============================================================================
// 2. CANVAS SPRITE & IDLE LOOP CONTROLLER (BUG & SCROLL-RUNNER SQUASH)
// ============================================================================
const canvas = document.getElementById('arcadeStageCanvas');
const ctx = canvas.getContext('2d');
const statusPill = document.getElementById('systemStatusPill');
const statusText = document.getElementById('statusText');
const triggerBugBtn = document.getElementById('triggerBugBtn');
const corruptibles = Array.from(document.querySelectorAll('.corruptible'));

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const bugImg = new Image();
bugImg.src = './assets/bug-sprite.png';

const runnerImg = new Image();
runnerImg.src = './assets/gamer-runner.png';

const BUG_FW = 136;
const BUG_FH = 136;
const RUNNER_FW = 120; // 1440 / 12 frames
const RUNNER_FH = 140;

const IDLE_TRIGGER_MS = 10000;
const LOOP_COOLDOWN_MS = 9000;

let lastActivityTime = performance.now();
let state = 'IDLE_WAIT';
let stateTimer = 0;

const bug = {
  x: -100,
  y: 220,
  dir: 1,
  frame: 0,
  frameTimer: 0,
  squashed: false,
  alpha: 1,
  waypoints: [],
  wpIndex: 0
};

const hunter = {
  x: 100,
  y: 600,
  homeX: 100,
  homeY: 600,
  startX: 100,
  startY: 600,
  targetX: 400,
  targetY: 300,
  dir: 1,
  frame: IDLE_FRAME,
  frameTimer: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
  jumpProgress: 0
};

let particles = [];
let floatingTexts = [];

function setHudStatus(mode, label) {
  if (!statusPill || !statusText) return;
  statusPill.classList.remove('corrupted', 'repairing');
  if (mode) statusPill.classList.add(mode);
  statusText.textContent = label;
}

function setRunnerCombatMode(active) {
  if (!scrollRunnerTrack) return;
  scrollRunnerTrack.classList.toggle('in-combat', active);
}

function spawnParticles(x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 70 + Math.random() * 190;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: 3 + Math.random() * 4,
      color,
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9
    });
  }
}

function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({
    x,
    y,
    vy: -48,
    text,
    color,
    life: 1.1,
    maxLife: 1.1
  });
}

function getVisibleCards() {
  const vh = window.innerHeight;
  return corruptibles.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 70 && r.top < vh - 40;
  });
}

function corruptElement(el) {
  if (el.classList.contains('bug-glitched')) return;
  const tilt1 = (Math.random() * 3.4 - 1.7).toFixed(2);
  const tilt2 = (-tilt1 * 0.85).toFixed(2);
  const shiftX = Math.round(Math.random() * 10 - 5);
  const shiftY = Math.round(Math.random() * 8 - 4);
  el.style.setProperty('--bug-tilt', `rotate(${tilt1}deg) translate(${shiftX}px, ${shiftY}px)`);
  el.style.setProperty('--bug-tilt-alt', `rotate(${tilt2}deg) translate(${-shiftX}px, ${-shiftY}px)`);
  el.classList.remove('runner-repaired');
  el.classList.add('bug-glitched');
}

function repairElement(el) {
  if (!el.classList.contains('bug-glitched')) return;
  el.classList.remove('bug-glitched');
  el.style.removeProperty('--bug-tilt');
  el.style.removeProperty('--bug-tilt-alt');
  el.classList.add('runner-repaired');
  setTimeout(() => {
    el.classList.remove('runner-repaired');
  }, 900);
}

function repairAllImmediate() {
  corruptibles.forEach(repairElement);
}

function startBugInvasion() {
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const visible = getVisibleCards();

  const targets = visible.slice(0, 4).map((el) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.max(80, Math.min(vw - 80, r.left + r.width * (0.25 + Math.random() * 0.5))),
      y: Math.max(110, Math.min(vh - 80, r.top + r.height * 0.45)),
      el
    };
  });

  if (targets.length === 0) {
    targets.push({ x: vw * 0.35, y: vh * 0.45, el: null });
    targets.push({ x: vw * 0.68, y: vh * 0.55, el: null });
  }

  const parkX = Math.min(vw - 135, Math.max(vw * 0.52, targets[targets.length - 1].x));
  const parkY = targets[targets.length - 1].y;
  targets.push({ x: parkX, y: parkY, el: null, isPark: true });

  bug.waypoints = targets;
  bug.wpIndex = 0;
  bug.x = -75;
  bug.y = targets[0].y;
  bug.dir = 1;
  bug.squashed = false;
  bug.alpha = 1;
  bug.frame = 0;

  state = 'BUG_INVADE';
  stateTimer = 0;
  setHudStatus('corrupted', 'ALERT: BUG DETECTED!');
}

function dispatchRunnerToKillBug() {
  if (
    state === 'RUNNER_CHASE' ||
    state === 'RUNNER_LEAP' ||
    state === 'RUNNER_CELEBRATE' ||
    state === 'RUNNER_RETURN'
  ) {
    return;
  }

  const anchor = getRunnerAnchorScreenPos();
  hunter.homeX = anchor.x;
  hunter.homeY = anchor.y;
  hunter.x = anchor.x;
  hunter.y = anchor.y;
  hunter.dir = bug.x >= hunter.x ? 1 : -1;
  hunter.frame = IDLE_FRAME;
  hunter.scaleX = 1;
  hunter.scaleY = 1;
  hunter.rotation = 0;

  setRunnerCombatMode(true);
  state = 'RUNNER_CHASE';
  stateTimer = 0;
  setHudStatus('repairing', 'RUNNER ENGAGING!');
  spawnFloatingText(hunter.x, Math.max(90, hunter.y - 52), 'GOTCHA!', '#00f5ff');
}

if (triggerBugBtn) {
  triggerBugBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    lastActivityTime = performance.now();
    if (state === 'IDLE_WAIT' || state === 'COOLDOWN') {
      startBugInvasion();
    } else if (state === 'BUG_INVADE' || state === 'BUG_LURK') {
      dispatchRunnerToKillBug();
    }
  });
}

function onUserActivity(e) {
  if (e && e.target === triggerBugBtn) return;
  lastActivityTime = performance.now();
  if (state === 'BUG_INVADE' || state === 'BUG_LURK') {
    dispatchRunnerToKillBug();
  }
}

['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'].forEach((evt) => {
  window.addEventListener(evt, onUserActivity, { passive: true });
});

let prevTime = performance.now();

function update(dt, now) {
  stateTimer += dt;

  if (state === 'IDLE_WAIT') {
    if (now - lastActivityTime >= IDLE_TRIGGER_MS) {
      startBugInvasion();
    }
  } else if (state === 'BUG_INVADE') {
    const wp = bug.waypoints[bug.wpIndex];
    if (!wp) {
      state = 'BUG_LURK';
      stateTimer = 0;
    } else {
      const dx = wp.x - bug.x;
      const dy = wp.y - bug.y;
      const dist = Math.hypot(dx, dy);
      const speed = 270;

      if (dist < 12) {
        if (wp.el) {
          corruptElement(wp.el);
          spawnParticles(bug.x, bug.y, '#ff2a6d', 12);
          spawnFloatingText(bug.x, bug.y - 34, 'GLITCH!', '#ff2a6d');
        }
        bug.wpIndex++;
        if (bug.wpIndex >= bug.waypoints.length) {
          state = 'BUG_LURK';
          stateTimer = 0;
        }
      } else {
        bug.dir = dx >= 0 ? 1 : -1;
        bug.x += (dx / dist) * speed * dt;
        bug.y += (dy / dist) * speed * dt;
      }
    }

    bug.frameTimer += dt;
    if (bug.frameTimer >= 0.065) {
      bug.frameTimer = 0;
      bug.frame = (bug.frame + 1) % 6;
    }
  } else if (state === 'BUG_LURK') {
    bug.frame = Math.floor(stateTimer * 6) % 2 === 0 ? 6 : 0;
    if (stateTimer >= 0.9) {
      dispatchRunnerToKillBug();
    }
  } else if (state === 'RUNNER_CHASE') {
    // Sprint toward the bug until within leap/stomp range
    const offset = bug.x >= hunter.x ? -95 : 95;
    const approachX = bug.x + offset;
    const approachY = bug.y + 8;
    const dx = approachX - hunter.x;
    const dy = approachY - hunter.y;
    const dist = Math.hypot(dx, dy);
    const speed = 580;

    if (dist < 24) {
      hunter.startX = hunter.x;
      hunter.startY = hunter.y;
      hunter.targetX = bug.x;
      hunter.targetY = bug.y - 16;
      hunter.dir = bug.x >= hunter.x ? 1 : -1;
      hunter.jumpProgress = 0;
      state = 'RUNNER_LEAP';
      stateTimer = 0;
    } else {
      hunter.dir = dx >= 0 ? 1 : -1;
      hunter.x += (dx / dist) * speed * dt;
      hunter.y += (dy / dist) * speed * dt;
    }

    hunter.frameTimer += dt;
    if (hunter.frameTimer >= 0.045) {
      hunter.frameTimer = 0;
      hunter.frame = (hunter.frame + 1) % RUNNER_FRAMES;
    }
  } else if (state === 'RUNNER_LEAP') {
    // Arcing jump right onto the bug to squash it
    const leapDuration = 0.34;
    hunter.jumpProgress = Math.min(1, stateTimer / leapDuration);
    const t = hunter.jumpProgress;
    const arcHeight = 115 * Math.sin(Math.PI * t);

    hunter.x = hunter.startX + (hunter.targetX - hunter.startX) * t;
    hunter.y = hunter.startY + (hunter.targetY - hunter.startY) * t - arcHeight;
    hunter.frame = t < 0.55 ? 4 : 9;
    hunter.scaleX = t < 0.85 ? 0.94 : 1.18;
    hunter.scaleY = t < 0.85 ? 1.08 : 0.82;

    if (t >= 1) {
      if (!bug.squashed) {
        bug.squashed = true;
        bug.frame = 7; // Squashed frame in bug-sprite.png
        spawnParticles(bug.x, bug.y, '#00f5ff', 24);
        spawnParticles(bug.x, bug.y, '#ffbe2e', 16);
        spawnFloatingText(bug.x, bug.y - 44, 'STOMPED! +100', '#39ff14');
      }
      repairAllImmediate();
      setHudStatus('repairing', 'BUG SQUASHED · PATCHING...');
      state = 'RUNNER_CELEBRATE';
      stateTimer = 0;
    }
  } else if (state === 'RUNNER_CELEBRATE') {
    // Quick celebratory hop off the squashed bug while bug fades out
    bug.alpha = Math.max(0, 1 - stateTimer * 2.4);

    const bounceDuration = 0.42;
    const bt = Math.min(1, stateTimer / bounceDuration);
    const bounceY = 38 * Math.sin(Math.PI * bt);
    hunter.y = hunter.targetY - bounceY;
    hunter.scaleX = 1 + 0.12 * Math.sin(Math.PI * bt);
    hunter.scaleY = 1 - 0.1 * Math.sin(Math.PI * bt);
    hunter.frame = IDLE_FRAME;

    if (stateTimer >= bounceDuration) {
      hunter.scaleX = 1;
      hunter.scaleY = 1;
      const anchor = getRunnerAnchorScreenPos();
      hunter.homeX = anchor.x;
      hunter.homeY = anchor.y;
      state = 'RUNNER_RETURN';
      stateTimer = 0;
    }
  } else if (state === 'RUNNER_RETURN') {
    // Run smoothly back to the bottom scroll-track slot and resume idle pose
    const anchor = getRunnerAnchorScreenPos();
    hunter.homeX = anchor.x;
    hunter.homeY = anchor.y;

    const dx = hunter.homeX - hunter.x;
    const dy = hunter.homeY - hunter.y;
    const dist = Math.hypot(dx, dy);
    const speed = 560;

    if (dist < 16) {
      hunter.x = hunter.homeX;
      hunter.y = hunter.homeY;
      hunter.frame = IDLE_FRAME;
      hunter.dir = facing;
      setRunnerCombatMode(false);
      setHudStatus('', 'SYS: CLEAN');
      state = 'COOLDOWN';
      stateTimer = 0;
    } else {
      hunter.dir = dx >= 0 ? 1 : -1;
      hunter.x += (dx / dist) * speed * dt;
      hunter.y += (dy / dist) * speed * dt;

      hunter.frameTimer += dt;
      if (hunter.frameTimer >= 0.048) {
        hunter.frameTimer = 0;
        hunter.frame = (hunter.frame + 1) % RUNNER_FRAMES;
      }
    }
  } else if (state === 'COOLDOWN') {
    if (stateTimer * 1000 >= LOOP_COOLDOWN_MS) {
      if (now - lastActivityTime >= IDLE_TRIGGER_MS) {
        startBugInvasion();
      } else {
        state = 'IDLE_WAIT';
      }
    }
  }

  particles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
  });
  particles = particles.filter((p) => p.life > 0);

  floatingTexts.forEach((ft) => {
    ft.y += ft.vy * dt;
    ft.life -= dt;
  });
  floatingTexts = floatingTexts.filter((ft) => ft.life > 0);
}

function drawSprite(img, fw, fh, frameIndex, x, y, dir, scaleX = 0.85, scaleY = 0.85, alpha = 1) {
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir * scaleX, scaleY);
  ctx.drawImage(
    img,
    frameIndex * fw, 0, fw, fh,
    -fw / 2, -fh / 2, fw, fh
  );
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  if (
    ['BUG_INVADE', 'BUG_LURK', 'RUNNER_CHASE', 'RUNNER_LEAP', 'RUNNER_CELEBRATE'].includes(state) &&
    bug.alpha > 0
  ) {
    drawSprite(bugImg, BUG_FW, BUG_FH, bug.frame, bug.x, bug.y, bug.dir, 0.78, 0.78, bug.alpha);
  }

  if (['RUNNER_CHASE', 'RUNNER_LEAP', 'RUNNER_CELEBRATE', 'RUNNER_RETURN'].includes(state)) {
    const baseScale = window.innerWidth <= 560 ? 0.62 : 0.8;
    drawSprite(
      runnerImg,
      RUNNER_FW,
      RUNNER_FH,
      hunter.frame,
      hunter.x,
      hunter.y,
      hunter.dir,
      baseScale * hunter.scaleX,
      baseScale * hunter.scaleY,
      1
    );
  }

  particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  });

  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#06050e';
    ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });
}

function loop(now) {
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;
  update(dt, now);
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
