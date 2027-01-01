const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMAIL_ADDR = 'ahmedmontasermohamed@graduate.utm.my';

/* ============================================================
   TOAST & 1-CLICK COPY UTILITIES
   ============================================================ */
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label || 'Copied to clipboard!');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(label || 'Copied to clipboard!');
  }
}

document.getElementById('copy-email-btn').addEventListener('click', () => {
  copyText(EMAIL_ADDR, 'Copied: ' + EMAIL_ADDR);
});

document.querySelectorAll('[data-copy-id]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-copy-id');
    copyText(id, 'Credential ID copied!');
  });
});

/* ============================================================
   1. GERBER X-RAY TOGGLE & LIVE PCB TRACE ROUTING
   ============================================================ */
const xrayToggle = document.getElementById('xray-toggle');
xrayToggle.addEventListener('click', () => {
  const on = document.body.classList.toggle('gerber-xray');
  xrayToggle.classList.toggle('active', on);
  xrayToggle.setAttribute('aria-pressed', String(on));
});

const boardEl = document.getElementById('projects-board');
const traceSvg = document.getElementById('pcb-traces-svg');
const skillNodes = document.querySelectorAll('.skill-node');
const filterButtons = document.querySelectorAll('[data-filter]');
const projectCards = document.querySelectorAll('#project-grid .card');

let lockedSkill = 'all';
let activeSkill = 'all';

function drawPcbTraces(skillKey) {
  traceSvg.innerHTML = '';
  if (!skillKey || skillKey === 'all') {
    projectCards.forEach((c) => c.classList.remove('trace-hit', 'trace-dim'));
    return;
  }

  const bRect = boardEl.getBoundingClientRect();
  const srcBtn = document.querySelector(`.skill-node[data-skill="${skillKey}"]`);
  if (!srcBtn) return;
  const sRect = srcBtn.getBoundingClientRect();
  const x1 = sRect.left + sRect.width / 2 - bRect.left;
  const y1 = sRect.bottom - bRect.top;

  let matchIndex = 0;
  projectCards.forEach((card) => {
    if (card.classList.contains('hidden')) return;
    const list = (card.getAttribute('data-skills') || '').split(',');
    const hit = list.includes(skillKey);
    card.classList.toggle('trace-hit', hit);
    card.classList.toggle('trace-dim', !hit);
    if (!hit) return;

    const cRect = card.getBoundingClientRect();
    const x2 = cRect.left + cRect.width / 2 - bRect.left;
    const y2 = cRect.top - bRect.top;
    const busY = y1 + 10 + (matchIndex % 3) * 5;
    const dx = x2 - x1;
    const sign = dx >= 0 ? 1 : -1;
    const chamfer = Math.min(14, Math.abs(dx) / 2, Math.max(4, (y2 - busY) / 3));

    const d = (Math.abs(dx) < 8 || y2 <= busY + chamfer * 2)
      ? `M ${x1} ${y1} L ${x1} ${busY} L ${x2} ${busY} L ${x2} ${y2}`
      : `M ${x1} ${y1} L ${x1} ${busY} L ${x1 + sign * chamfer} ${busY + chamfer} L ${x2 - sign * chamfer} ${busY + chamfer} L ${x2} ${busY + chamfer * 2} L ${x2} ${y2}`;

    const ns = 'http://www.w3.org/2000/svg';
    const basePath = document.createElementNS(ns, 'path');
    basePath.setAttribute('d', d);
    basePath.setAttribute('class', 'trace-base');
    traceSvg.appendChild(basePath);

    const pulsePath = document.createElementNS(ns, 'path');
    pulsePath.setAttribute('d', d);
    pulsePath.setAttribute('class', 'trace-pulse');
    pulsePath.style.animationDelay = `${(matchIndex * 0.14).toFixed(2)}s`;
    traceSvg.appendChild(pulsePath);

    const padEnd = document.createElementNS(ns, 'circle');
    padEnd.setAttribute('cx', x2);
    padEnd.setAttribute('cy', y2);
    padEnd.setAttribute('r', '4');
    padEnd.setAttribute('fill', '#0b0f14');
    padEnd.setAttribute('stroke', '#f59e0b');
    padEnd.setAttribute('stroke-width', '2');
    traceSvg.appendChild(padEnd);
    matchIndex++;
  });
}

function setSkillUi(skillKey) {
  activeSkill = skillKey;
  skillNodes.forEach((n) => n.classList.toggle('active', n.getAttribute('data-skill') === skillKey));
  drawPcbTraces(skillKey);
}

skillNodes.forEach((node) => {
  const sk = node.getAttribute('data-skill');
  node.addEventListener('mouseenter', () => { if (lockedSkill === 'all') setSkillUi(sk); });
  node.addEventListener('mouseleave', () => { if (lockedSkill === 'all') setSkillUi('all'); });
  node.addEventListener('click', () => {
    lockedSkill = (lockedSkill === sk && sk !== 'all') ? 'all' : sk;
    setSkillUi(lockedSkill);
  });
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.getAttribute('data-filter');
    projectCards.forEach((card) => {
      const match = filter === 'all' || card.getAttribute('data-category') === filter;
      card.classList.toggle('hidden', !match);
    });
    drawPcbTraces(activeSkill);
  });
});

window.addEventListener('resize', () => drawPcbTraces(activeSkill));

/* ============================================================
   HARDWARE CASE-STUDY MODALS + LIVE SKY-RACER GALLERY
   ============================================================ */
const CASE_STUDIES = {
  skyracer: {
    ref: 'U2 • UAV-S3',
    title: 'Sky-Racer Micro-Quadcopter',
    subtitle: 'Sky-Racer Drone Workshop • UTM (Apr 4 – May 3, 2026)',
    summary: 'Built a custom brushed micro-quadcopter from scratch using a Seeed Studio XIAO ESP32-S3 on the drone and an ESP32-C3 Super Mini handheld ESP-NOW transmitter. Earned the Top Token Award by completing every workshop milestone ahead of deadline.',
    specs: [
      ['Flight / TX MCUs', 'XIAO ESP32-S3 & ESP32-C3'],
      ['Power Architecture', 'BETAFPV LAVA 1S LiPo + 5V Boost'],
      ['Frame Mass Trim', '109g → 98g (-11g)'],
      ['Tuning & Link', 'Betaflight PID / 2.4G ESP-NOW']
    ],
    tradeoffs: [
      'Selected a lightweight BETAFPV LAVA 1S LiPo pouch seated directly inside the center chassis bay to sustain high brushed-motor discharge under the 100g target.',
      'Integrated the kit-supplied 5V boost converter, MPU-9250 IMU, and 4x IRLB8721 low-side MOSFET driver perfboards (with gate resistor, flyback diode, and decoupling cap) on a hand-etched custom KiCad PCB.',
      'Manually trimmed non-structural plastic from the printed SolidWorks chassis post-test-flight to recover 11g of thrust margin while locking 3D-printed prop guards between the motor cup lockers.'
    ],
    githubGallery: 'https://api.github.com/repos/vhmedofficial/sky-racer-drone/contents/images',
    wbModel: 'drone',
    repoUrl: 'https://github.com/vhmedofficial/sky-racer-drone'
  },
  a2bot: {
    ref: 'U3 • A2BOT-15',
    title: 'A2Bot Educational ROS 2 Fleet',
    subtitle: 'Industrial Deliverable • A2TECH Sdn. Bhd. (2026)',
    summary: 'Architected the electrical subsystem and production harness documentation for a 15-unit educational ROS 2 Humble mobile robot fleet combining a Raspberry Pi 4 high-level compute node with an Arduino Nano low-level controller.',
    specs: [
      ['Fleet Scale', '15 Production Units'],
      ['Compute Split', 'RPi 4 (ROS 2) + Arduino Nano'],
      ['Power Network', '12V Main Bus → 5V Regulated'],
      ['Sensors', '2D LiDAR, IMU, Camera']
    ],
    tradeoffs: [
      'Separated 12V motor power from the 5V Raspberry Pi 4 logic rail to prevent voltage-sag brownouts during high-torque wheel starts.',
      'Standardized KiCad schematics, BOM, and labeled harnesses across all 15 builds to cut assembly time and simplify field troubleshooting.',
      'Paired ROS 2 SLAM/navigation on Raspberry Pi 4 with deterministic Arduino Nano motor control.'
    ],
    wbModel: 'a2bot'
  },
  ventilation: {
    ref: 'U4 • IDP-VENT',
    title: 'Smart Ventilation System in an Enclosed Space',
    subtitle: 'Integrated Design Project • UTM (Mar 2026 – Jun 2026)',
    summary: 'Designed the complete electrical schematic, custom through-hole KiCad motor driver PCB, and solar-backed power stage for an enclosed-space smart ventilation system controlled by an ESP32 and BME680 environmental sensor.',
    specs: [
      ['Controller & Sensor', 'ESP32 + BME680 (VOC/Temp/RH)'],
      ['Fan Switching', 'Isolated Low-Side MOSFETs'],
      ['Logic Regulation', 'LM2596 5V Buck Converter'],
      ['Hybrid Power', '6V Solar + CN3304 BMS']
    ],
    tradeoffs: [
      'Isolated high-current MOSFET fan drive stages from ESP32 GPIO lines with flyback protection to eliminate inductive reset glitches.',
      'Routed vibration-resistant 20 AWG wiring and kept the BME680 physically decoupled from power-stage heat for accurate airflow/VOC readings.',
      'Designed with through-hole (THT) components and global net labels in KiCad for reliable hand-soldering and multi-copy Inkscape fabrication.'
    ]
  },
  otdr: {
    ref: 'U5 • FYP-OTDR',
    title: 'Optical Fiber Refractive Index Sensor (FYP)',
    subtitle: 'Final Year Project • Universiti Teknologi Malaysia (Ongoing)',
    summary: 'Developing a remote OTDR-based Fresnel reflection optical fiber sensor system engineered to measure high-refractive-index (1.46–1.80) oil-based liquids via a two-layer normal-incidence optical reflection model.',
    specs: [
      ['Sensing Principle', 'Fresnel Reflection + OTDR'],
      ['Target RI Range', '1.46 – 1.80 (Oil-Based Liquids)'],
      ['Optical Model', 'Two-Layer Normal Incidence'],
      ['Analysis Stack', 'MATLAB Signal Modeling']
    ],
    tradeoffs: [
      'Addresses the ambiguity and low contrast standard bare-silica tips face when liquid refractive index approaches or exceeds the fiber core (~1.46).',
      'Uses OTDR time-domain trace isolation to separate end-face Fresnel reflections from fiber splice and bend attenuation.',
      'Paired with the interactive Hero Optics Playground and Oscilloscope OTDR mode on this site.'
    ]
  },
  amr: {
    ref: 'U8 • AMR-24V',
    title: '24V Magnetic Sensor Board for AMR',
    subtitle: 'Custom Industrial Hardware • UTM (May 2026)',
    summary: 'Designed a 24V industrial-grade KiCad PCB for Autonomous Mobile Robot (AMR) magnetic tape line-following navigation, integrating a 16-channel Hall sensor array with isolated RS485 Modbus RTU communication.',
    specs: [
      ['Supply Voltage', '24V Industrial DC Rail'],
      ['MCU & Sensing', 'PIC18F46K22 + 16-Ch Hall Array'],
      ['Power Stage', 'LM2596 24V → 5V Buck'],
      ['Fieldbus', 'Isolated MAX485 RS485 Modbus']
    ],
    tradeoffs: [
      'Built natively for 24V factory AMR buses instead of 5V hobby logic to survive long cable runs and switching noise.',
      'Used differential RS485 (MAX485) with Modbus RTU framing for noise-immune telemetry back to the AMR navigation controller.',
      'Matched sensor pitch across all 16 Hall elements for smooth sub-centimeter lateral error calculation.'
    ],
    wbModel: 'amr'
  },
  robocon: {
    ref: 'U9 • STM32-CAR',
    title: 'ROBOCON Autocar Challenge Robot',
    subtitle: 'Individual Hardware Build • UTM (Feb – Mar 2026)',
    summary: 'Individually engineered an autonomous STM32 Blue Pill hybrid line-tracking and Bluetooth-controlled servo-arm vehicle with custom zero-jumper L293D motor driver and LM324N comparator PCBs.',
    specs: [
      ['Microcontroller', 'STM32F103C8T6 (Blue Pill)'],
      ['Control Modes', 'Autonomous Line + HC-06 BT'],
      ['Custom PCBs', 'Zero-Jumper L293D / LM324N'],
      ['Scope', '100% Individual Build']
    ],
    tradeoffs: [
      'Routed single-layer L293D and LM324N driver PCBs with zero jumper wires to improve mechanical reliability during rapid fabrication.',
      'Offloaded IR sensor thresholding to hardware LM324N comparators to keep STM32 interrupt timing clean and predictable.',
      'Combined autonomous line tracking with manual HC-06 Bluetooth override for servo-arm manipulation.'
    ]
  }
};

const caseBackdrop = document.getElementById('case-backdrop');
const caseClose = document.getElementById('case-close');
const caseRef = document.getElementById('case-ref');
const caseTitle = document.getElementById('case-title');
const caseSub = document.getElementById('case-subtitle');
const caseSummary = document.getElementById('case-summary');
const caseSpecs = document.getElementById('case-specs');
const caseTradeoffs = document.getElementById('case-tradeoffs');
const caseGalleryWrap = document.getElementById('case-gallery-wrap');
const caseGallery = document.getElementById('case-gallery');
const caseActions = document.getElementById('case-actions');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCap = document.getElementById('lightbox-caption');

let cachedDronePhotos = null;

async function loadSkyRacerGallery() {
  caseGalleryWrap.style.display = 'block';
  caseGallery.innerHTML = '<span class="section-sub">Loading build photos from sky-racer-drone...</span>';
  try {
    if (!cachedDronePhotos) {
      const res = await fetch(CASE_STUDIES.skyracer.githubGallery);
      if (!res.ok) throw new Error('GitHub API status ' + res.status);
      const files = await res.json();
      cachedDronePhotos = files.filter((f) => /\.(jpe?g|png|webp)$/i.test(f.name) && f.download_url);
    }
    if (!cachedDronePhotos.length) {
      caseGalleryWrap.style.display = 'none';
      return;
    }
    caseGallery.innerHTML = '';
    cachedDronePhotos.forEach((file) => {
      const img = document.createElement('img');
      img.className = 'case-thumb';
      img.src = file.download_url;
      img.alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
      img.loading = 'lazy';
      img.addEventListener('click', () => {
        lightboxImg.src = file.download_url;
        lightboxCap.textContent = img.alt;
        lightbox.classList.add('open');
      });
      caseGallery.appendChild(img);
    });
  } catch {
    caseGallery.innerHTML = '<a class="card-link" href="https://github.com/vhmedofficial/sky-racer-drone#build-gallery" target="_blank" rel="noopener">Open Build Gallery on GitHub &rarr;</a>';
  }
}

function openCaseModal(key) {
  const data = CASE_STUDIES[key];
  if (!data) return;
  caseRef.textContent = data.ref;
  caseTitle.textContent = data.title;
  caseSub.textContent = data.subtitle;
  caseSummary.textContent = data.summary;

  caseSpecs.innerHTML = '';
  data.specs.forEach(([k, v]) => {
    const li = document.createElement('li');
    const s1 = document.createElement('span'); s1.textContent = k;
    const s2 = document.createElement('span'); s2.textContent = v;
    li.append(s1, s2);
    caseSpecs.appendChild(li);
  });

  caseTradeoffs.innerHTML = '';
  data.tradeoffs.forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    caseTradeoffs.appendChild(li);
  });

  caseActions.innerHTML = '';
  if (data.wbModel) {
    const wbBtn = document.createElement('button');
    wbBtn.type = 'button';
    wbBtn.className = 'action-btn';
    wbBtn.textContent = 'Open in 3D Workbench →';
    wbBtn.addEventListener('click', () => {
      caseBackdrop.classList.remove('open');
      window.dispatchEvent(new CustomEvent('wb-select', { detail: { model: data.wbModel, explode: 75 } }));
      document.getElementById('workbench').scrollIntoView({ behavior: 'smooth' });
    });
    caseActions.appendChild(wbBtn);
  }
  if (data.repoUrl) {
    const a = document.createElement('a');
    a.className = 'card-link';
    a.href = data.repoUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'View Firmware Repository →';
    caseActions.appendChild(a);
  }

  if (data.githubGallery) {
    loadSkyRacerGallery();
  } else {
    caseGalleryWrap.style.display = 'none';
    caseGallery.innerHTML = '';
  }

  caseBackdrop.classList.add('open');
}

document.querySelectorAll('[data-case]').forEach((btn) => {
  btn.addEventListener('click', () => openCaseModal(btn.getAttribute('data-case')));
});
caseClose.addEventListener('click', () => caseBackdrop.classList.remove('open'));
caseBackdrop.addEventListener('click', (e) => { if (e.target === caseBackdrop) caseBackdrop.classList.remove('open'); });
document.getElementById('lightbox-close').addEventListener('click', () => lightbox.classList.remove('open'));
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.classList.remove('open'); });

/* ============================================================
   CERTIFICATION CATEGORY FILTERS
   ============================================================ */
const certFilterBtns = document.querySelectorAll('[data-cert-filter]');
const certCards = document.querySelectorAll('.cert-card');

function applyCertFilter(cat) {
  certFilterBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-cert-filter') === cat));
  certCards.forEach((card) => {
    const cats = (card.getAttribute('data-cert-cat') || '').split(',');
    const show = cat === 'all' || cats.includes(cat);
    card.classList.toggle('hidden', !show);
  });
}

certFilterBtns.forEach((btn) => {
  btn.addEventListener('click', () => applyCertFilter(btn.getAttribute('data-cert-filter')));
});
applyCertFilter('core');

/* ============================================================
   5. INTERACTIVE RAY-OPTICS & FRESNEL HERO BACKGROUND
   ============================================================ */
function initOpticsHero() {
  const canvas = document.getElementById('optics-canvas');
  const ctx = canvas.getContext('2d');
  const heroEl = document.getElementById('hero');
  const iorSlider = document.getElementById('ior-slider');
  const iorVal = document.getElementById('ior-val');
  const shapeBtns = document.querySelectorAll('[data-optic]');

  let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const optic = { x: 0, y: 0, shape: 'prism', n: 1.58, angle: -0.18, dragging: false, dx: 0, dy: 0 };
  let heroVisible = true;
  let driftT = 0;

  function resize() {
    W = heroEl.clientWidth;
    H = heroEl.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!optic.x) { optic.x = W * 0.8; optic.y = H * 0.44; }
    renderOptics();
  }

  function getPolygon() {
    const pts = [];
    const cx = optic.x, cy = optic.y;
    const rot = optic.angle + (REDUCED_MOTION ? 0 : Math.sin(driftT) * 0.04);
    const cosR = Math.cos(rot), sinR = Math.sin(rot);
    const pushRot = (lx, ly) => pts.push({ x: cx + lx * cosR - ly * sinR, y: cy + lx * sinR + ly * cosR });

    if (optic.shape === 'prism') {
      const R = Math.min(82, Math.max(54, W * 0.068));
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        pushRot(Math.cos(a) * R, Math.sin(a) * R);
      }
    } else if (optic.shape === 'lens') {
      const halfH = 74, bulge = 26, steps = 12;
      for (let i = 0; i <= steps; i++) { const t = (i / steps) * 2 - 1; pushRot(bulge * (1 - t * t), t * halfH); }
      for (let i = steps - 1; i >= 1; i--) { const t = (i / steps) * 2 - 1; pushRot(-bulge * (1 - t * t), t * halfH); }
    } else {
      const hw = 105, hh = 24;
      pushRot(-hw, -hh); pushRot(hw, -hh); pushRot(hw, hh); pushRot(-hw, hh);
    }
    return pts;
  }

  function intersectRayPoly(ox, oy, dx, dy, poly) {
    let bestT = Infinity, hit = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const ex = b.x - a.x, ey = b.y - a.y;
      const denom = dx * ey - dy * ex;
      if (Math.abs(denom) < 1e-7) continue;
      const qpx = a.x - ox, qpy = a.y - oy;
      const t = (qpx * ey - qpy * ex) / denom;
      const u = (qpx * dy - qpy * dx) / denom;
      if (t > 0.5 && u >= 0 && u <= 1 && t < bestT) {
        bestT = t;
        let nx = -ey, ny = ex;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len; ny /= len;
        const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
        if ((mx - optic.x) * nx + (my - optic.y) * ny < 0) { nx = -nx; ny = -ny; }
        hit = { t, x: ox + dx * t, y: oy + dy * t, nx, ny };
      }
    }
    return hit;
  }

  function traceRay(ox, oy, dx, dy, nCur, intensity, depth, poly, hue) {
    if (depth > 5 || intensity < 0.04) return;
    const hit = intersectRayPoly(ox, oy, dx, dy, poly);
    if (!hit) {
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + dx * (W + H), oy + dy * (W + H));
      ctx.strokeStyle = `hsla(${hue}, 92%, 64%, ${Math.min(0.62, intensity * 0.55)})`;
      ctx.lineWidth = Math.max(1, intensity * 2.1); ctx.stroke();
      return;
    }

    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(hit.x, hit.y);
    ctx.strokeStyle = `hsla(${hue}, 92%, 66%, ${Math.min(0.75, intensity * 0.65)})`;
    ctx.lineWidth = Math.max(1.1, intensity * 2.3); ctx.stroke();

    ctx.beginPath(); ctx.arc(hit.x, hit.y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${hue}, 95%, 78%, ${intensity * 0.7})`; ctx.fill();

    const entering = (dx * hit.nx + dy * hit.ny) < 0;
    const nx = entering ? hit.nx : -hit.nx;
    const ny = entering ? hit.ny : -hit.ny;
    const n1 = entering ? 1.0 : optic.n;
    const n2 = entering ? optic.n : 1.0;
    const cosI = Math.min(1, Math.max(0, -(dx * nx + dy * ny)));
    const eta = n1 / n2;
    const k = 1 - eta * eta * (1 - cosI * cosI);
    const rx = dx + 2 * cosI * nx, ry = dy + 2 * cosI * ny;
    const r0 = Math.pow((n1 - n2) / (n1 + n2), 2);
    const refl = r0 + (1 - r0) * Math.pow(1 - cosI, 5);

    if (k < 0) {
      traceRay(hit.x + rx * 0.6, hit.y + ry * 0.6, rx, ry, n1, intensity * 0.9, depth + 1, poly, 158);
    } else {
      const sq = Math.sqrt(k);
      let tx = eta * dx + (eta * cosI - sq) * nx;
      let ty = eta * dy + (eta * cosI - sq) * ny;
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      traceRay(hit.x + tx * 0.6, hit.y + ty * 0.6, tx, ty, n2, intensity * (1 - refl), depth + 1, poly, hue);
      if (intensity * Math.max(refl, 0.12) > 0.05) {
        traceRay(hit.x + rx * 0.6, hit.y + ry * 0.6, rx, ry, n1, intensity * Math.max(refl, 0.15), depth + 1, poly, 160);
      }
    }
  }

  function renderOptics() {
    ctx.clearRect(0, 0, W, H);
    const poly = getPolygon();
    ctx.save();
    ctx.beginPath();
    poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.fill(); ctx.stroke();
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.fillText(`n=${optic.n.toFixed(2)}`, optic.x - 20, optic.y + 4);
    ctx.restore();

    const rayCount = 5, spread = 16;
    const baseY = optic.y - ((rayCount - 1) * spread) / 2;
    const aimAngle = Math.atan2(optic.y - (H * 0.45), optic.x + 80) * 0.35;
    const dx = Math.cos(aimAngle), dy = Math.sin(aimAngle);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < rayCount; i++) {
      traceRay(-10, baseY + i * spread, dx, dy, 1.0, 0.9, 0, poly, 192 + i * 7);
    }
    ctx.restore();
  }

  function getCoords(e) {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = getCoords(e);
    if (Math.hypot(p.x - optic.x, p.y - optic.y) < 110) {
      optic.dragging = true;
      optic.dx = optic.x - p.x;
      optic.dy = optic.y - p.y;
      canvas.setPointerCapture(e.pointerId);
    } else {
      optic.x = p.x; optic.y = p.y; renderOptics();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!optic.dragging) return;
    const p = getCoords(e);
    optic.x = Math.max(60, Math.min(W - 60, p.x + optic.dx));
    optic.y = Math.max(50, Math.min(H - 60, p.y + optic.dy));
    renderOptics();
  });
  canvas.addEventListener('pointerup', () => { optic.dragging = false; });

  iorSlider.addEventListener('input', () => {
    optic.n = parseFloat(iorSlider.value);
    iorVal.textContent = optic.n.toFixed(2);
    renderOptics();
  });
  shapeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      shapeBtns.forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      optic.shape = b.getAttribute('data-optic');
      renderOptics();
    });
  });

  window.addEventListener('resize', resize);
  resize();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => { heroVisible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(heroEl);
  }
  if (!REDUCED_MOTION) {
    (function loop() {
      if (heroVisible && !optic.dragging) { driftT += 0.014; renderOptics(); }
      requestAnimationFrame(loop);
    })();
  }
}

/* ============================================================
   3. PHOSPHOR OSCILLOSCOPE & LIVE PID SANDBOX
   ============================================================ */
function initScopeSandbox() {
  const canvas = document.getElementById('scope-canvas');
  const ctx = canvas.getContext('2d');
  const modeLabel = document.getElementById('scope-mode-label');
  const metricsLabel = document.getElementById('scope-metrics');
  const modeBtns = document.querySelectorAll('[data-scope-mode]');

  let mode = 'pid', scopeVisible = true, phase = 0;
  let angle = 28, vel = 0, integral = 0, prevErr = 28, peakOvershoot = 0;
  const history = new Array(260).fill(0);

  let filterOn = true, filtLast = 0;
  const rawBuf = new Array(260).fill(0);
  const filtBuf = new Array(260).fill(0);

  const kpEl = document.getElementById('kp-slider'), kpVal = document.getElementById('kp-val');
  const kiEl = document.getElementById('ki-slider'), kiVal = document.getElementById('ki-val');
  const kdEl = document.getElementById('kd-slider'), kdVal = document.getElementById('kd-val');
  const pwmF = document.getElementById('pwm-freq-slider'), pwmFVal = document.getElementById('pwm-freq-val');
  const pwmD = document.getElementById('pwm-duty-slider'), pwmDVal = document.getElementById('pwm-duty-val');
  const adcN = document.getElementById('adc-noise-slider'), adcNVal = document.getElementById('adc-noise-val');
  const adcA = document.getElementById('adc-alpha-slider'), adcAVal = document.getElementById('adc-alpha-val');
  const filterBtn = document.getElementById('adc-filter-btn');

  function setPid(kp, ki, kd) {
    kpEl.value = kp; kiEl.value = ki; kdEl.value = kd;
    angle = 35; vel = 0; integral = 0; prevErr = 35; peakOvershoot = 0;
  }

  document.getElementById('pid-gust-btn').addEventListener('click', () => {
    angle += (Math.random() > 0.3 ? 35 : -35); peakOvershoot = 0;
  });
  document.getElementById('pid-tuned-btn').addEventListener('click', () => setPid(3.6, 0.4, 1.8));
  document.getElementById('pid-osc-btn').addEventListener('click', () => setPid(10.5, 2.2, 0.1));
  document.getElementById('pid-slow-btn').addEventListener('click', () => setPid(0.8, 0.0, 3.8));
  filterBtn.addEventListener('click', () => {
    filterOn = !filterOn;
    filterBtn.textContent = filterOn ? 'Noise Filter: ON' : 'Noise Filter: OFF';
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.getAttribute('data-scope-mode');
      document.getElementById('ctrl-pid').style.display = mode === 'pid' ? 'block' : 'none';
      document.getElementById('ctrl-pwm').style.display = mode === 'pwm' ? 'block' : 'none';
      document.getElementById('ctrl-adc').style.display = mode === 'adc' ? 'block' : 'none';
      if (mode === 'pid') angle = 32;
    });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => { scopeVisible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas);
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!scopeVisible) return;

    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#04100a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0d2b1e'; ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = '#184b36'; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); ctx.setLineDash([]);

    if (mode === 'pid') {
      const kp = parseFloat(kpEl.value), ki = parseFloat(kiEl.value), kd = parseFloat(kdEl.value);
      kpVal.textContent = kp.toFixed(1); kiVal.textContent = ki.toFixed(1); kdVal.textContent = kd.toFixed(1);

      const dt = 0.028, err = -angle;
      integral = Math.max(-40, Math.min(40, integral + err * dt));
      const deriv = (err - prevErr) / dt; prevErr = err;
      const u = kp * err + ki * integral + kd * deriv;
      vel = Math.max(-180, Math.min(180, vel + (u * 1.35 - vel * 0.35) * dt));
      angle = Math.max(-55, Math.min(55, angle + vel * dt));
      if (angle < 0) peakOvershoot = Math.max(peakOvershoot, Math.abs(angle));
      history.push(angle); history.shift();

      modeLabel.textContent = `CH1: DRONE PITCH PID  |  Kp=${kp.toFixed(1)} Ki=${ki.toFixed(1)} Kd=${kd.toFixed(1)}`;
      metricsLabel.textContent = `PITCH: ${angle.toFixed(1)}°  |  OVERSHOOT: ${peakOvershoot.toFixed(1)}°`;

      ctx.save(); ctx.beginPath(); ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.4;
      ctx.shadowBlur = 10; ctx.shadowColor = '#34d399';
      for (let i = 0; i < history.length; i++) {
        const x = (i / (history.length - 1)) * (w - 150);
        const y = h / 2 - (history[i] / 55) * (h * 0.42);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();

      const cx = w - 76, cy = h / 2;
      ctx.save(); ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)'; ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate((angle * Math.PI) / 180);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(36, 0); ctx.stroke();
      ctx.fillStyle = '#34d399'; ctx.fillRect(-10, -6, 20, 12);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-44, -8); ctx.lineTo(-28, -8); ctx.moveTo(28, -8); ctx.lineTo(44, -8); ctx.stroke();
      ctx.restore();
    } else if (mode === 'pwm') {
      const freq = parseFloat(pwmF.value), duty = parseFloat(pwmD.value) / 100;
      pwmFVal.textContent = `${freq.toFixed(1)} kHz`; pwmDVal.textContent = `${Math.round(duty * 100)}%`;
      modeLabel.textContent = `CH2: IRLB8721 LOW-SIDE PWM  |  ${freq.toFixed(1)} kHz`;
      metricsLabel.textContent = `DUTY: ${Math.round(duty * 100)}%  |  V_AVG (1S 3.7V): ${(3.7 * duty).toFixed(2)} V`;

      ctx.save(); ctx.beginPath(); ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.4;
      ctx.shadowBlur = 10; ctx.shadowColor = '#34d399';
      for (let x = 0; x <= w; x += 2) {
        const cyc = ((x / w) * freq + phase * 0.12) % 1;
        const y = cyc < duty ? h * 0.22 : h * 0.78;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();
    } else {
      const noise = parseFloat(adcN.value) / 100, alpha = parseFloat(adcA.value);
      adcNVal.textContent = `${Math.round(noise * 100)}%`; adcAVal.textContent = alpha.toFixed(2);
      const frac = (phase * 0.012) % 1;
      const peak = Math.exp(-Math.pow((frac - 0.35) * 18, 2)) * 0.95;
      const sample = (0.45 - frac * 0.65) + peak + (Math.random() - 0.5) * noise * 1.1;
      filtLast = filtLast + alpha * (sample - filtLast);
      rawBuf.push(sample); rawBuf.shift(); filtBuf.push(filtLast); filtBuf.shift();

      modeLabel.textContent = `CH3: OTDR FRESNEL BACKSCATTER  |  FILTER: ${filterOn ? 'EMA LOW-PASS' : 'RAW ADC'}`;
      metricsLabel.textContent = `NOISE: ${Math.round(noise * 100)}%  |  ALPHA: ${alpha.toFixed(2)}`;

      ctx.beginPath();
      ctx.strokeStyle = filterOn ? 'rgba(52, 211, 153, 0.25)' : '#34d399';
      ctx.lineWidth = filterOn ? 1.2 : 2.2;
      for (let i = 0; i < rawBuf.length; i++) {
        const x = (i / (rawBuf.length - 1)) * w;
        const y = h * 0.56 - rawBuf[i] * (h * 0.32);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (filterOn) {
        ctx.save(); ctx.beginPath(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
        ctx.shadowBlur = 10; ctx.shadowColor = '#38bdf8';
        for (let i = 0; i < filtBuf.length; i++) {
          const x = (i / (filtBuf.length - 1)) * w;
          const y = h * 0.56 - filtBuf[i] * (h * 0.32);
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke(); ctx.restore();
      }
    }
    if (!REDUCED_MOTION) phase += 0.35;
  }
  requestAnimationFrame(frame);
}

/* ============================================================
   4. DUAL-BOOT SERIAL DEBUG MONITOR (115200 BAUD)
   ============================================================ */
const serialBackdrop = document.getElementById('serial-backdrop');
const serialOut = document.getElementById('serial-out');
const serialInput = document.getElementById('serial-input');
let serialBooted = false;

function sPrint(text, cls = '') {
  const div = document.createElement('div');
  if (cls) div.className = cls;
  div.textContent = text;
  serialOut.appendChild(div);
  serialOut.scrollTop = serialOut.scrollHeight;
}

function sLink(label, href) {
  const div = document.createElement('div');
  const a = document.createElement('a');
  a.className = 's-link'; a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label;
  div.appendChild(a); serialOut.appendChild(div);
  serialOut.scrollTop = serialOut.scrollHeight;
}

function toggleSerial(force) {
  const open = typeof force === 'boolean' ? force : !serialBackdrop.classList.contains('open');
  serialBackdrop.classList.toggle('open', open);
  if (open) {
    if (!serialBooted) {
      serialBooted = true;
      sPrint('[0.000] PORTFOLIO BOOTLOADER v3.1 — 115200 8N1', 's-dim');
      sPrint('[0.042] MCU: ESP32-S3 / STM32 / ROS 2 HUMBLE READY');
      sPrint('[0.088] TYPE A COMMAND OR CLICK A CHIP BELOW (help, ls projects/, cat resume.txt)');
    }
    setTimeout(() => serialInput.focus(), 30);
  }
}

function runSerialCommand(raw) {
  const cmd = raw.trim().toLowerCase();
  if (!cmd) return;
  sPrint(`ahmed@a2tech:~$ ${raw}`, 's-cmd');
  if (cmd === 'help') {
    sPrint('Commands: ls projects/ | cat resume.txt | inspect --pcb | status | otdr --spec | xray | clear');
  } else if (cmd === 'ls projects/' || cmd === 'ls') {
    sPrint('drwxr-xr-x  U1  reliable-mcp-server/          [Python, MCP SDK v2, SQLite]');
    sPrint('drwxr-xr-x  U2  sky-racer-drone/              [ESP32-S3/C3, KiCad, 98g STL]');
    sPrint('drwxr-xr-x  U3  a2bot-ros2-fleet/             [ROS 2 Humble, RPi4, 15 units]');
    sPrint('drwxr-xr-x  U4  smart-ventilation-idp/        [ESP32, KiCad, BME680, Solar]');
    sPrint('drwxr-xr-x  U5  otdr-fresnel-sensor-fyp/      [OTDR, n=1.46-1.80, MATLAB]');
    sPrint('drwxr-xr-x  U8  amr-24v-magnetic-board/       [KiCad 24V, PIC18F, RS485]');
    sLink('-> Open GitHub Repositories', 'https://github.com/vhmedofficial?tab=repositories');
  } else if (cmd === 'cat resume.txt' || cmd === 'resume') {
    sPrint('NAME:      Ahmed Montaser Mohamed Osman');
    sPrint('ROLE:      Junior Electrical Engineer (Part-Time) @ A2TECH Sdn. Bhd.');
    sPrint('DEGREE:    B.Eng. Electrical Engineering @ UTM (Expected Feb 2028)');
    sPrint('EMAIL:     ' + EMAIL_ADDR);
    sLink('-> Download Full CV (CV.pdf)', './CV.pdf');
  } else if (cmd === 'inspect --pcb' || cmd === 'pcb') {
    sPrint('+-----------------------+      +-----------------------+');
    sPrint('| 24V / 12V / 1S LiPo   | ---> | LM2596 / 5V BOOST     |');
    sPrint('+-----------------------+      +-----------+-----------+');
    sPrint('                                           | 5V / 3.3V Logic');
    sPrint('  [IRLB8721 Low-Side FET] <--- PWM --- [ESP32-S3 / STM32 / PIC18F]');
    sPrint('  [MPU-9250 / Hall Array] --- I2C/RS485 ---^');
    sPrint('Tip: Click "X-Ray Gerber" in the navbar to inspect copper planes.', 's-warn');
  } else if (cmd === 'status') {
    sPrint('SYSTEM: ONLINE | X-RAY: ' + (document.body.classList.contains('gerber-xray') ? 'ACTIVE' : 'OFF') + ' | REDUCED_MOTION: ' + REDUCED_MOTION);
    sPrint('ACTIVE: FYP OTDR Sensor, A2Bot Hardware Redesign, X2CATOR Harness');
  } else if (cmd === 'otdr --spec') {
    sPrint('FYP MODEL: Two-Layer Normal-Incidence Fresnel Reflection Optical Fiber Sensor');
    sPrint('TARGET RI: 1.46 to 1.80 (Oil-Based Liquids) | INSTRUMENT: OTDR');
  } else if (cmd === 'xray') {
    xrayToggle.click();
    sPrint('Toggled Gerber X-Ray mode.', 's-warn');
  } else if (cmd === 'clear') {
    serialOut.innerHTML = '';
  } else {
    sPrint(`sh: command not found: ${raw} (try 'help')`, 's-warn');
  }
}

document.getElementById('serial-toggle').addEventListener('click', () => toggleSerial());
document.getElementById('serial-close').addEventListener('click', () => toggleSerial(false));
serialBackdrop.addEventListener('click', (e) => { if (e.target === serialBackdrop) toggleSerial(false); });
document.querySelectorAll('[data-run]').forEach((b) => {
  b.addEventListener('click', () => runSerialCommand(b.getAttribute('data-run')));
});
serialInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { runSerialCommand(serialInput.value); serialInput.value = ''; }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (lightbox.classList.contains('open')) lightbox.classList.remove('open');
    else if (caseBackdrop.classList.contains('open')) caseBackdrop.classList.remove('open');
    else if (serialBackdrop.classList.contains('open')) toggleSerial(false);
  } else if (e.key === '`' && document.activeElement.tagName !== 'INPUT') {
    e.preventDefault(); toggleSerial();
  }
});

/* ============================================================
   2. LAZY-LOADED THREE.JS 3D WORKBENCH + CAD MODEL SWITCHER
   ============================================================ */
const WB_MODELS = {
  drone: {
    stlLink: './drone-chassis.STL',
    repoLink: 'https://github.com/vhmedofficial/sky-racer-drone',
    parts: {
      p1: { num: '01', label: 'Airframe', kicker: 'SKY-RACER 01 • AIRFRAME', title: '3D-Printed Gray Chassis (STL) + Guards', desc: 'Custom SolidWorks PET-G X-frame printed on Bambu Lab and hand-trimmed post-print to shave 11g off total mass, paired with 4 snap-on blue 3-spoke prop guards locked between the motor cup tabs.', specs: [['Trimmed Mass', '109g → 98g (-10.1%)'], ['CAD File', 'drone-chassis.STL'], ['Award', 'Top Token Award (UTM)']] },
      p2: { num: '02', label: 'Flight PCB', kicker: 'SKY-RACER 02 • AVIONICS', title: 'Etched PCB + XIAO ESP32-S3 + MPU-9250', desc: 'Hand-etched FR-4 PCB hosting header-mounted Seeed XIAO ESP32-S3 with 2.4G A-02 external antenna, MPU-9250 IMU, 5V boost module, and 4x arm-root IRLB8721 MOSFET driver boards (gate resistor, flyback diode, ceramic cap).', specs: [['Flight / IMU', 'XIAO ESP32-S3 + MPU-9250'], ['RF Link', '2.4G A-02 External FPC'], ['Drive Stage', '4x IRLB8721 Driver Boards']] },
      p3: { num: '03', label: '1S LiPo', kicker: 'SKY-RACER 03 • POWER', title: 'BETAFPV LAVA 1S (3.7V) LiPo Pouch', desc: 'Center-cavity high-discharge 1S LiPo stick slotted straight through the chassis bay and secured via nylon zip-tie, feeding both brushed motors and the 5V step-up logic rail.', specs: [['Pack', 'BETAFPV LAVA 1S LiPo'], ['Nominal / Max', '3.7V / 4.2V High-C'], ['Mount', 'Internal Center Bay']] },
      p4: { num: '04', label: 'Propulsion', kicker: 'SKY-RACER 04 • PROPULSION', title: '4x Coreless Motors, Black Props & Guards', desc: 'High-RPM brushed coreless motors seated in cylindrical arm cups with tapered black 2-blade micro propellers and bright blue 3-spoke protective shrouds.', specs: [['Control Loop', 'Betaflight PID'], ['Drive', 'Low-Side MOSFET PWM'], ['Protection', '4x Locked 3-Spoke Guards']] }
    }
  },
  a2bot: {
    stlLink: null,
    repoLink: null,
    parts: {
      p1: { num: '01', label: 'Base Deck', kicker: 'A2BOT 01 • CHASSIS', title: 'Differential-Drive Mobile Base', desc: 'Ruggedized educational AMR chassis deployed across a 15-unit ROS 2 fleet at A2TECH Sdn. Bhd.', specs: [['Fleet Volume', '15 Units Built'], ['Drive', '2WD Differential + Caster'], ['Harnesses', 'Custom Labeled Looms']] },
      p2: { num: '02', label: '12V/5V Power', kicker: 'A2BOT 02 • POWER', title: '12V-to-5V Dual-Rail Power Deck', desc: 'Isolated 12V motor distribution and regulated 5V high-current bus preventing Raspberry Pi 4 brownouts.', specs: [['Main Rail', '12V Battery Input'], ['Compute Rail', '5V Regulated Buck'], ['Design', 'KiCad Schematics + BOM']] },
      p3: { num: '03', label: 'RPi4 + Nano', kicker: 'A2BOT 03 • COMPUTE', title: 'Dual-Compute ROS 2 Humble Stack', desc: 'Raspberry Pi 4 handles ROS 2 SLAM and navigation while Arduino Nano manages deterministic low-level motor/encoder loops.', specs: [['High-Level', 'Raspberry Pi 4 (ROS 2)'], ['Low-Level', 'Arduino Nano'], ['Sensors', 'IMU + Camera']] },
      p4: { num: '04', label: '2D LiDAR', kicker: 'A2BOT 04 • PERCEPTION', title: 'Top-Mounted 360° 2D LiDAR Turret', desc: 'Unobstructed 360° planar laser scanner feeding SLAM Toolbox and Nav2 obstacle avoidance.', specs: [['Mapping', 'SLAM Toolbox'], ['Middleware', 'ROS 2 Humble'], ['Mounting', 'Elevated Standoff Ring']] }
    }
  },
  amr: {
    stlLink: null,
    repoLink: null,
    parts: {
      p1: { num: '01', label: '24V PCB', kicker: 'AMR BOARD 01 • SUBSTRATE', title: '24V Industrial KiCad PCB', desc: 'Custom KiCad layout engineered for factory-floor Autonomous Mobile Robot magnetic tape guidance.', specs: [['Supply Rail', '24V Industrial DC'], ['EDA Tool', 'KiCad'], ['Role', 'AMR Line Following']] },
      p2: { num: '02', label: '16-Ch Hall', kicker: 'AMR BOARD 02 • SENSORS', title: '16-Channel Hall Effect Sensor Array', desc: 'Linearly spaced Hall sensor bar detecting magnetic guide tape position for continuous lateral error feedback.', specs: [['Channels', '16 Hall Sensors'], ['Target', 'Industrial Magnetic Tape'], ['Output', 'Digital Tracking Vector']] },
      p3: { num: '03', label: 'LM2596 5V', kicker: 'AMR BOARD 03 • POWER', title: 'LM2596 24V-to-5V Buck Stage', desc: 'High-efficiency step-down regulator converting noisy 24V AMR battery buses into clean 5V logic power.', specs: [['Input / Out', '24V DC → 5V Regulated'], ['Regulator', 'LM2596 Buck'], ['Protection', 'Input Filtering & Reverse']] },
      p4: { num: '04', label: 'PIC + RS485', kicker: 'AMR BOARD 04 • COMMS', title: 'PIC18F46K22 + Isolated MAX485', desc: 'Microcontroller sampling all 16 channels and streaming noise-immune telemetry over RS485 Modbus RTU.', specs: [['MCU', 'PIC18F46K22'], ['Transceiver', 'Isolated MAX485'], ['Protocol', 'RS485 Modbus RTU']] }
    }
  }
};

const workbenchEl = document.getElementById('workbench');
const stage = document.getElementById('cad-stage');
const statusEl = document.getElementById('cad-status');
const pinsLayer = document.getElementById('cad-pins-layer');
const explodeSlider = document.getElementById('explode-slider');
const explodeVal = document.getElementById('explode-val');
const wireBtn = document.getElementById('cad-wire-btn');
const spinBtn = document.getElementById('cad-spin-btn');
const flipBtn = document.getElementById('cad-flip-btn');
const resetBtn = document.getElementById('cad-reset-btn');
const stlLinkEl = document.getElementById('cad-stl-link');
const repoLinkEl = document.getElementById('cad-repo-link');
const modelTabs = document.querySelectorAll('[data-cad-model]');

const inspKicker = document.getElementById('insp-kicker');
const inspTitle = document.getElementById('insp-title');
const inspDesc = document.getElementById('insp-desc');
const inspSpecs = document.getElementById('insp-specs');

let wbBooted = false, autoSpin = !REDUCED_MOTION, wireframe = false;
let targetExplode = 0, currentExplode = 0;
let activeModel = 'drone', selectedPart = 'p1';
let THREE, STLLoader, GLTFLoader, OrbitControls;
let renderer, scene, camera, controls, rootGroup;
let modelContainers = {}, activeParts = {}, activeMats = [], activeAnchors = {}, pinEls = {};
let cachedDroneGeom = null;

let bareMode = false;
let highlightPartFn = null;
let applyBareModeFn = null;

const bareBtn = document.createElement('button');
bareBtn.type = 'button';
bareBtn.id = 'cad-bare-btn';
bareBtn.className = wireBtn.className.replace(/\bon\b/g, '').trim();
bareBtn.textContent = 'Chassis Only: Off';
wireBtn.insertAdjacentElement('afterend', bareBtn);

function syncBareBtnUi() {
  if (activeModel === 'a2bot') {
    bareBtn.style.display = 'none';
  } else {
    bareBtn.style.display = '';
    const lbl = activeModel === 'amr' ? 'Board Only' : 'Chassis Only';
    bareBtn.textContent = `${lbl}: ${bareMode ? 'On' : 'Off'}`;
    bareBtn.classList.toggle('on', bareMode);
  }
}

bareBtn.addEventListener('click', () => {
  bareMode = !bareMode;
  if (applyBareModeFn) applyBareModeFn();
  syncBareBtnUi();
});

if (!autoSpin) { spinBtn.textContent = 'Auto-Spin: Off'; spinBtn.classList.remove('on'); }

function updateInspector(partKey) {
  selectedPart = partKey;
  const meta = WB_MODELS[activeModel].parts[partKey];
  if (!meta) return;
  inspKicker.textContent = meta.kicker;
  inspTitle.textContent = meta.title;
  inspDesc.textContent = meta.desc;
  inspSpecs.innerHTML = '';
  meta.specs.forEach(([k, v]) => {
    const li = document.createElement('li');
    const s1 = document.createElement('span'); s1.textContent = k;
    const s2 = document.createElement('span'); s2.textContent = v;
    li.append(s1, s2); inspSpecs.appendChild(li);
  });
  Object.entries(pinEls).forEach(([k, el]) => el.classList.toggle('active', k === partKey));
   if (highlightPartFn) highlightPartFn(activeModel, partKey);
}

function buildPinsForModel(modelKey) {
  pinsLayer.innerHTML = '';
  pinEls = {};
  Object.entries(WB_MODELS[modelKey].parts).forEach(([k, meta]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cad-pin' + (k === 'p1' ? ' active' : '');
    btn.innerHTML = `<span>${meta.num}</span> ${meta.label}`;
    btn.addEventListener('click', (e) => { e.stopPropagation(); updateInspector(k); });
    pinsLayer.appendChild(btn);
    pinEls[k] = btn;
  });
  stlLinkEl.style.display = WB_MODELS[modelKey].stlLink ? 'inline' : 'none';
  repoLinkEl.style.display = WB_MODELS[modelKey].repoLink ? 'inline' : 'none';
  updateInspector('p1');
}

function switchCadModel(modelKey) {
  activeModel = modelKey;
  modelTabs.forEach((b) => b.classList.toggle('active', b.getAttribute('data-cad-model') === modelKey));
  if (!wbBooted) { bootWorkbench(); return; }

  Object.entries(modelContainers).forEach(([k, grp]) => { grp.visible = (k === modelKey); });
  buildPinsForModel(modelKey);
   bareMode = false;
if (applyBareModeFn) applyBareModeFn();
syncBareBtnUi();
}

async function bootWorkbench() {
  if (wbBooted) return;
  wbBooted = true;
  statusEl.textContent = 'Lazy-loading Three.js + CAD geometry...';

  try {
    const [tMod, stlMod, gltfMod, orbMod] = await Promise.all([
      import('three'),
      import('three/addons/loaders/STLLoader.js'),
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/controls/OrbitControls.js')
    ]);
    THREE = tMod;
    STLLoader = stlMod.STLLoader;
    GLTFLoader = gltfMod.GLTFLoader;
    OrbitControls = orbMod.OrbitControls;
  } catch {
    statusEl.textContent = '3D engine could not load offline — use the Download STL link below.';
    return;
  }

  const w = stage.clientWidth || 620, h = stage.clientHeight || 410;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(44, w / h, 0.05, 100);
  camera.position.set(3.9, 2.7, 3.9);

  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { statusEl.textContent = 'WebGL unavailable — use Download STL below.'; return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  stage.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.minDistance = 1.6; controls.maxDistance = 12;

  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x0f172a, 1.15));
  const l1 = new THREE.DirectionalLight(0xffffff, 1.45); l1.position.set(5, 9, 6); scene.add(l1);
  const l2 = new THREE.DirectionalLight(0x38bdf8, 0.95); l2.position.set(-6, 5, -5); scene.add(l2);
  const l3 = new THREE.DirectionalLight(0x34d399, 0.65); l3.position.set(0, -5, 4); scene.add(l3);
   
// Off-axis camera-linked light so undersides & dark solder mask stay bright at every orbit angle
  const camKeyLight = new THREE.DirectionalLight(0xf8fafc, 0.85);
  camKeyLight.position.set(1.8, 2.2, 2.5);
  camera.add(camKeyLight);
  scene.add(camera);
   
  const grid = new THREE.GridHelper(7, 18, 0x38bdf8, 0x1a2636);
  grid.position.y = -1.35;
  scene.add(grid);

  rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const makeMat = (opts) => { const m = new THREE.MeshStandardMaterial(opts); activeMats.push(m); return m; };

  /* Procedural canvas textures for faithful Sky-Racer hardware graphics */
  const makeCanvasTex = (wPx, hPx, drawFn) => {
    const c = document.createElement('canvas');
    c.width = wPx; c.height = hPx;
    drawFn(c.getContext('2d'), wPx, hPx);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const lavaTopTex = makeCanvasTex(512, 160, (ctx, cw, ch) => {
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#bef264';
    ctx.fillRect(0, 0, 195, ch);
    ctx.fillStyle = '#111827';
    for (let x = 0; x < 195; x += 26) {
      for (let y = 0; y < ch; y += 26) {
        if (((x / 26) + (y / 26)) % 2 === 0) ctx.fillRect(x, y, 22, 22);
      }
    }
    ctx.fillStyle = '#bef264';
    ctx.fillRect(28, 34, 148, 92);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 34, 148, 92);
    ctx.fillStyle = '#111827';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('LAVA', 34, 100);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 30px monospace';
    ctx.fillText('BETAFPV', 345, 76);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px monospace';
    ctx.fillText('1S 3.8V LiHV', 345, 112);
  });

  const antennaTex = makeCanvasTex(256, 128, (ctx, cw, ch) => {
    ctx.fillStyle = '#15181e';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, cw - 6, ch - 6);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 30px sans-serif';
    ctx.fillText('seeed studio', 24, 58);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 17px monospace';
    ctx.fillText('seeedstudio.com  2.4G A-02', 14, 102);
  });

  const imuTex = makeCanvasTex(160, 220, (ctx, cw, ch) => {
    ctx.fillStyle = '#1759a8';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.fillStyle = '#111827';
    ctx.fillRect(56, 84, 48, 48);
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(24, 24 + i * 24, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 14px monospace';
    ctx.fillText('MPU-9250', 44, 186);
  });

  // Green perfboard texture with silver through-hole pad grid for the 4 motor driver boards
  const perfboardTex = makeCanvasTex(256, 160, (ctx, cw, ch) => {
    ctx.fillStyle = '#198241';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, cw - 8, ch - 8);
    for (let x = 22; x <= cw - 20; x += 28) {
      for (let y = 24; y <= ch - 20; y += 28) {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f291a';
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // IRLB8721 TO-220 laser-etched package face texture
  const mosfetTopTex = makeCanvasTex(192, 192, (ctx, cw, ch) => {
    ctx.fillStyle = '#181b21';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#252a34';
    ctx.fillRect(0, 0, cw, 38);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '700 28px monospace';
    ctx.fillText('IRLB8721', 26, 98);
    ctx.font = '700 22px monospace';
    ctx.fillText('IOR X507A', 30, 134);
    ctx.font = '600 18px monospace';
    ctx.fillText('09P0', 68, 164);
  });

  const makePropeller = (radius, bladeMat, hubMat, cw = true) => {
    const g = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.085, 16), hubMat);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), hubMat);
    cap.position.y = 0.042;
    g.add(hub, cap);

    const s = new THREE.Shape();
    s.moveTo(0.04, -0.026);
    s.quadraticCurveTo(radius * 0.48, -0.068, radius * 0.94, -0.040);
    s.quadraticCurveTo(radius, 0, radius * 0.94, 0.040);
    s.quadraticCurveTo(radius * 0.48, 0.064, 0.04, 0.026);
    s.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false });
    bladeGeo.rotateX(Math.PI / 2);
    bladeGeo.translate(0, 0.008, 0);

    const dir = cw ? 1 : -1;
    const b1 = new THREE.Mesh(bladeGeo, bladeMat);
    b1.rotation.x = dir * 0.16;
    const b2 = new THREE.Mesh(bladeGeo, bladeMat);
    b2.rotation.y = Math.PI;
    b2.rotation.x = -dir * 0.16;
    g.add(b1, b2);
    return g;
  };

  /* 3-spoke prop guard: collar slots cleanly between the two motor-cup lockers,
     spokes rise gently so the outer shroud frames the propeller plane */
  const makePropGuard = (guardR, collarR, inwardAngle, guardMat) => {
    const g = new THREE.Group();
    const collar = new THREE.Mesh(new THREE.TorusGeometry(collarR, 0.040, 10, 26), guardMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1, 1, 1.25);
    collar.position.y = 0;
    g.add(collar);

    const outer = new THREE.Mesh(new THREE.TorusGeometry(guardR, 0.034, 10, 44), guardMat);
    outer.rotation.x = Math.PI / 2;
    outer.scale.set(1, 1, 0.72);
    outer.position.y = 0.07;
    g.add(outer);

    const spokeLen = Math.max(0.12, guardR - collarR);
    const spokeTilt = Math.atan2(0.07, spokeLen);
    for (let s = 0; s < 3; s++) {
      const a = inwardAngle + (s * Math.PI * 2) / 3;
      const spokePivot = new THREE.Group();
      spokePivot.rotation.y = -a;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(spokeLen, 0.034, 0.042), guardMat);
      spoke.position.set(collarR + spokeLen * 0.5, 0.035, 0);
      spoke.rotation.z = spokeTilt;
      spokePivot.add(spoke);
      g.add(spokePivot);
    }
    return g;
  };

  const makeTube = (pts, r, mat) =>
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 7, false), mat);

  /* MODEL 1: SKY-RACER DRONE (real ./drone-chassis.STL + photo-matched hardware) */
  const droneRoot = new THREE.Group();
  const dFrame = new THREE.Group();
  const dFrameMat = makeMat({ color: 0x858e9b, metalness: 0.14, roughness: 0.56 });
  droneRoot.add(dFrame);

  const dArmWires = new THREE.Group();
  dFrame.add(dArmWires);

  const etchedPcbMat = makeMat({ color: 0x968b38, metalness: 0.22, roughness: 0.44 });
  const perfGreenMat = makeMat({ map: perfboardTex, metalness: 0.18, roughness: 0.42 });
  const perfSideMat = makeMat({ color: 0x157338, metalness: 0.15, roughness: 0.5 });
  const mosfetFaceMat = makeMat({ map: mosfetTopTex, metalness: 0.22, roughness: 0.42 });
  const darkIcMat = makeMat({ color: 0x161920, metalness: 0.28, roughness: 0.45 });
  const rfShieldMat = makeMat({ color: 0xd1d8e0, metalness: 0.85, roughness: 0.22 });
  const blueImuMat = makeMat({ map: imuTex, metalness: 0.18, roughness: 0.4 });
  const antFrontMat = makeMat({ map: antennaTex, metalness: 0.1, roughness: 0.5 });
  const antBackMat = makeMat({ color: 0xd6bc82, metalness: 0.05, roughness: 0.72 });
  const redWireMat = makeMat({ color: 0xef4444, roughness: 0.42 });
  const blackWireMat = makeMat({ color: 0x181c23, roughness: 0.5 });
  const blueWireMat = makeMat({ color: 0x2563eb, roughness: 0.45 });
  const resBlueMat = makeMat({ color: 0x2299dd, metalness: 0.15, roughness: 0.35 });
  const resBandRedMat = makeMat({ color: 0x991b1b, roughness: 0.5 });
  const capYellowMat = makeMat({ color: 0xeab308, metalness: 0.12, roughness: 0.28 });
  const zipTieMat = makeMat({ color: 0xe7e5d8, roughness: 0.55 });
  const brassMat = makeMat({ color: 0xc29b48, metalness: 0.78, roughness: 0.28 });
  const guardBlueMat = makeMat({ color: 0x0ea5e9, metalness: 0.12, roughness: 0.36 });
  const propBlackMat = makeMat({ color: 0x171b22, metalness: 0.22, roughness: 0.38 });
  const motCanMat = makeMat({ color: 0xb9c2cd, metalness: 0.78, roughness: 0.24 });

  // Reusable TO-220 metal tab geometry with mounting hole
  const tabShape = new THREE.Shape();
  const tabW = 0.124, tabL = 0.072;
  tabShape.moveTo(0, -tabW * 0.5);
  tabShape.lineTo(tabL, -tabW * 0.5);
  tabShape.lineTo(tabL, tabW * 0.5);
  tabShape.lineTo(0, tabW * 0.5);
  tabShape.closePath();
  const tabHole = new THREE.Path();
  tabHole.absarc(tabL * 0.52, 0, 0.022, 0, Math.PI * 2, true);
  tabShape.holes.push(tabHole);
  const tabGeo = new THREE.ExtrudeGeometry(tabShape, { depth: 0.015, bevelEnabled: false });
  tabGeo.rotateX(-Math.PI / 2);

  /* Custom motor driver perfboard: green perfboard + IRLB8721 TO-220 (holed tab)
     + blue metal-film resistor + black silver-banded diode + yellow ceramic cap */
  const makeMotorDriverBoard = () => {
    const g = new THREE.Group();

    // 1. Green perfboard carrier
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.020, 0.148),
      [perfSideMat, perfSideMat, perfGreenMat, perfGreenMat, perfSideMat, perfSideMat]
    );
    board.position.y = 0.010;
    g.add(board);

 // 2. Vertical IRLB8721 TO-220 MOSFET (standing upright with 3 pins + holed top tab)
    const fetBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.102, 0.124),
      [mosfetFaceMat, mosfetFaceMat, darkIcMat, darkIcMat, darkIcMat, darkIcMat]
    );
    fetBody.position.set(0.055, 0.089, 0);
    g.add(fetBody);

    [-0.036, 0, 0.036].forEach((pz) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.028, 6), rfShieldMat);
      pin.position.set(0.055, 0.028, pz);
      g.add(pin);
    });

    const fetTab = new THREE.Mesh(tabGeo, rfShieldMat);
    fetTab.rotation.z = Math.PI / 2;
    fetTab.position.set(0.077, 0.140, 0);
    g.add(fetTab);

    // 3. Blue 1/4W metal-film resistor with bands & bent axial silver leads
    const resX = -0.038;
    const resBody = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.064, 12), resBlueMat);
    resBody.rotation.x = Math.PI / 2;
    resBody.position.set(resX, 0.036, 0);
    const resCap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 12), resBlueMat);
    resCap1.rotation.x = Math.PI / 2;
    resCap1.position.set(resX, 0.036, -0.028);
    const resCap2 = resCap1.clone();
    resCap2.position.z = 0.028;
    const resBand1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.007, 12), resBandRedMat);
    resBand1.rotation.x = Math.PI / 2;
    resBand1.position.set(resX, 0.036, -0.014);
    const resBand2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.007, 12), darkIcMat);
    resBand2.rotation.x = Math.PI / 2;
    resBand2.position.set(resX, 0.036, 0.0);
    const resBand3 = resBand1.clone();
    resBand3.position.z = 0.014;
    const resLeads = makeTube([
      new THREE.Vector3(resX, 0.018, -0.052),
      new THREE.Vector3(resX, 0.036, -0.048),
      new THREE.Vector3(resX, 0.036, 0.048),
      new THREE.Vector3(resX, 0.018, 0.052)
    ], 0.0036, rfShieldMat);
    g.add(resBody, resCap1, resCap2, resBand1, resBand2, resBand3, resLeads);

    // 4. Black axial flyback diode with silver cathode band
    const dioX = -0.078;
    const dioBody = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.058, 12), darkIcMat);
    dioBody.rotation.x = Math.PI / 2;
    dioBody.position.set(dioX, 0.034, 0);
    const dioBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0136, 0.0136, 0.011, 12), rfShieldMat);
    dioBand.rotation.x = Math.PI / 2;
    dioBand.position.set(dioX, 0.034, -0.018);
    const dioLeads = makeTube([
      new THREE.Vector3(dioX, 0.018, -0.048),
      new THREE.Vector3(dioX, 0.034, -0.044),
      new THREE.Vector3(dioX, 0.034, 0.044),
      new THREE.Vector3(dioX, 0.018, 0.048)
    ], 0.0036, rfShieldMat);
    g.add(dioBody, dioBand, dioLeads);

    // 5. Yellow ceramic disc capacitor
    const capX = -0.112;
    const capBlob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), capYellowMat);
    capBlob.scale.set(0.76, 0.62, 1.15);
    capBlob.position.set(capX, 0.036, 0);
    const capLeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.022, 6), rfShieldMat);
    capLeg1.position.set(capX, 0.022, -0.018);
    const capLeg2 = capLeg1.clone();
    capLeg2.position.z = 0.018;
    g.add(capBlob, capLeg1, capLeg2);

    return g;
  };

  // Central Flight PCB Assembly (Hand-etched FR-4 + XIAO ESP32-S3 + 2.4G Antenna + MPU-9250 + 5V Boost)
  const dPcb = new THREE.Group();
  const pcbSlab = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.78), etchedPcbMat);
  dPcb.add(pcbSlab);

  const hdr1 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.10, 0.40), darkIcMat);
  hdr1.position.set(-0.26, 0.075, -0.04);
  const hdr2 = hdr1.clone(); hdr2.position.x = -0.03;
  const hdr3 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 0.36), darkIcMat);
  hdr3.position.set(0.14, 0.065, 0.04);
  dPcb.add(hdr1, hdr2, hdr3);

  const xiaoGroup = new THREE.Group();
  xiaoGroup.position.set(-0.145, 0.13, -0.04);
  xiaoGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.032, 0.40), darkIcMat));
  const rfCan = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.046, 0.21), rfShieldMat);
  rfCan.position.set(0, 0.038, 0.05);
  const usbC = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.11), rfShieldMat);
  usbC.position.set(0, 0.038, -0.17);
  xiaoGroup.add(rfCan, usbC);
  dPcb.add(xiaoGroup);

  const imuBoard = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.36), blueImuMat);
  imuBoard.position.set(0.21, 0.115, 0.04);
  dPcb.add(imuBoard);

  const boostGroup = new THREE.Group();
  boostGroup.position.set(-0.145, 0.105, 0.27);
  boostGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.17), darkIcMat));
  const inductor = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.055, 12), darkIcMat);
  inductor.position.set(-0.04, 0.04, 0);
  boostGroup.add(inductor);
  dPcb.add(boostGroup);

  // Seeed Studio 2.4G A-02 external FPC antenna on curved coax pigtail
  const coaxCable = makeTube([
    new THREE.Vector3(-0.08, 0.16, 0.08),
    new THREE.Vector3(-0.02, 0.33, 0.15),
    new THREE.Vector3(0.06, 0.48, 0.19)
  ], 0.010, blackWireMat);
  const antPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.22, 0.013),
    [darkIcMat, darkIcMat, darkIcMat, darkIcMat, antFrontMat, antBackMat]
  );
  antPlate.position.set(0.09, 0.54, 0.20);
  antPlate.rotation.set(-0.18, -0.45, 0.22);
  dPcb.add(coaxCable, antPlate);

  dPcb.userData = { baseY: 0.20 };
  dPcb.position.y = dPcb.userData.baseY;
  droneRoot.add(dPcb);

  // 4x Arm-Root IRLB8721 Motor Driver Boards (green perfboard + MOSFET + resistor + diode + cap)
  const dMosfets = new THREE.Group();
  dMosfets.userData = { baseY: 0.12 };
  droneRoot.add(dMosfets);

  // Cavity-Seated BETAFPV LAVA 1S LiPo Pack (slotted directly inside the central bay hole)
  const dBat = new THREE.Group();
  const lavaMat = makeMat({ map: lavaTopTex, metalness: 0.12, roughness: 0.38 });
  const batBlackMat = makeMat({ color: 0x161920, metalness: 0.18, roughness: 0.45 });
  const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 1.46), batBlackMat);
  const batLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.24), lavaMat);
  batLabel.rotation.x = -Math.PI / 2;
  batLabel.rotation.z = -Math.PI / 2;
  batLabel.position.y = 0.062;
  const batPlug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.16), darkIcMat);
  batPlug.position.set(0.05, 0.01, 0.83);
  const batRedLead = makeTube([
    new THREE.Vector3(0.03, 0.01, 0.72),
    new THREE.Vector3(0.12, 0.05, 0.90),
    new THREE.Vector3(0.06, 0.03, 0.82)
  ], 0.015, redWireMat);
  const batBlkLead = makeTube([
    new THREE.Vector3(-0.03, 0.01, 0.72),
    new THREE.Vector3(-0.02, -0.02, 0.88),
    new THREE.Vector3(0.02, 0.01, 0.82)
  ], 0.015, blackWireMat);
  dBat.add(batBody, batLabel, batPlug, batRedLead, batBlkLead);
  dBat.userData = { baseY: -0.02 };
  dBat.position.y = dBat.userData.baseY;
  droneRoot.add(dBat);

  // 4 brushed motors + black 2-blade props + separate blue 3-spoke prop guards
  const dMotors = new THREE.Group(), motorPods = [];
  const dGuards = new THREE.Group(), guardPods = [];
  const quadrants = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

  const rebuildMotorPodContents = (pod, propRadius, cw) => {
    while (pod.children.length) pod.remove(pod.children[0]);
    const motorMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.32, 20), motCanMat);
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.032, 18), brassMat);
    topCap.position.y = 0.168;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.07, 12), rfShieldMat);
    shaft.position.y = 0.205;
    const prop = makePropeller(propRadius, propBlackMat, darkIcMat, cw);
    prop.position.y = 0.242;
    prop.rotation.y = cw ? 0.4 : 1.9;
    pod.add(motorMesh, topCap, shaft, prop);
    pod.userData.prop = prop;
    pod.userData.motorMesh = motorMesh;
    pod.userData.cw = cw;
  };

  quadrants.forEach(([sx, sz], idx) => {
    const cw = idx % 2 === 0;
    const pod = new THREE.Group();
    rebuildMotorPodContents(pod, 0.60, cw);
    pod.userData = { ...pod.userData, sx, sz, bx: sx * 1.12, bz: sz * 1.12, by: 0.04 };
    pod.position.set(pod.userData.bx, pod.userData.by, pod.userData.bz);
    dMotors.add(pod);
    motorPods.push(pod);

    const guard = makePropGuard(0.68, 0.15, Math.atan2(-sz, -sx), guardBlueMat);
    guard.userData = { bx: sx * 1.12, bz: sz * 1.12, by: 0.12 };
    guard.position.set(guard.userData.bx, guard.userData.by, guard.userData.bz);
    dGuards.add(guard);
    guardPods.push(guard);
  });

  droneRoot.add(dGuards, dMotors);
  rootGroup.add(droneRoot);

  new STLLoader().load(
    './drone-chassis.STL',
    (geom) => {
      geom.computeVertexNormals();
      geom.center();
      geom.computeBoundingBox();
      const rawSz = new THREE.Vector3();
      geom.boundingBox.getSize(rawSz);
      const scale = 3.2 / (Math.max(rawSz.x, rawSz.y, rawSz.z) || 1);

      geom.scale(scale, scale, scale);
      if (rawSz.z < rawSz.y && rawSz.z < rawSz.x) {
        geom.rotateX(-Math.PI / 2);
      }
      geom.center();
      geom.computeBoundingBox();
      cachedDroneGeom = geom;

      const mesh = new THREE.Mesh(geom, dFrameMat);
      dFrame.add(mesh);

      // Measure exact motor cups, arm-root heights, and central battery cavity bounds from STL vertices
      const posAttr = geom.attributes.position;
      const cupMaxY = [-Infinity, -Infinity, -Infinity, -Infinity];
      const armRootTopY = [-Infinity, -Infinity, -Infinity, -Infinity];
      let hubTopY = -Infinity, hubBotY = Infinity;
      let hubMinX = Infinity, hubMaxX = -Infinity, hubMinZ = Infinity, hubMaxZ = -Infinity;

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i), vy = posAttr.getY(i), vz = posAttr.getZ(i);
        const r = Math.hypot(vx, vz);
        if (r < 0.45) {
          if (vy > hubTopY) hubTopY = vy;
          if (vy < hubBotY) hubBotY = vy;
          if (vx < hubMinX) hubMinX = vx;
          if (vx > hubMaxX) hubMaxX = vx;
          if (vz < hubMinZ) hubMinZ = vz;
          if (vz > hubMaxZ) hubMaxZ = vz;
       } else if (r >= 0.64 && r <= 0.88) {
          const qi = (vx >= 0 ? (vz >= 0 ? 0 : 3) : (vz >= 0 ? 1 : 2));
          if (vy > armRootTopY[qi]) armRootTopY[qi] = vy;
        } else if (r > 0.80) {
          const qi = (vx >= 0 ? (vz >= 0 ? 0 : 3) : (vz >= 0 ? 1 : 2));
          if (vy > cupMaxY[qi]) cupMaxY[qi] = vy;
        }
      }

      const bounds = quadrants.map(() => ({
        minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity, count: 0
      }));
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i), vy = posAttr.getY(i), vz = posAttr.getZ(i);
        if (Math.hypot(vx, vz) > 0.80) {
          const qi = (vx >= 0 ? (vz >= 0 ? 0 : 3) : (vz >= 0 ? 1 : 2));
          if (vy >= cupMaxY[qi] - 0.04) {
            const b = bounds[qi];
            if (vx < b.minX) b.minX = vx;
            if (vx > b.maxX) b.maxX = vx;
            if (vz < b.minZ) b.minZ = vz;
            if (vz > b.maxZ) b.maxZ = vz;
            b.count++;
          }
        }
      }

      const cupCenters = motorPods.map((pod, qi) => {
        const b = bounds[qi];
        if (b.count > 4) {
          const cx = (b.minX + b.maxX) * 0.5;
          const cz = (b.minZ + b.maxZ) * 0.5;
          const outerR = ((b.maxX - b.minX) + (b.maxZ - b.minZ)) * 0.25;
          return { cx, cz, outerR, topY: cupMaxY[qi] };
        }
        return { cx: pod.userData.bx, cz: pod.userData.bz, outerR: 0.15, topY: 0.20 };
      });

      let minAdjDist = Infinity;
      for (let i = 0; i < cupCenters.length; i++) {
        for (let j = i + 1; j < cupCenters.length; j++) {
          const d = Math.hypot(cupCenters[i].cx - cupCenters[j].cx, cupCenters[i].cz - cupCenters[j].cz);
          if (d < minAdjDist) minAdjDist = d;
        }
      }
      const guardR = Math.max(0.54, Math.min(0.80, minAdjDist * 0.38));
      const propR = guardR * 0.88;

      while (dGuards.children.length) dGuards.remove(dGuards.children[0]);
      guardPods.length = 0;
      while (dMosfets.children.length) dMosfets.remove(dMosfets.children[0]);
      while (dArmWires.children.length) dArmWires.remove(dArmWires.children[0]);

      const topRef = Number.isFinite(hubTopY) ? hubTopY : 0.18;
      const botRef = Number.isFinite(hubBotY) ? hubBotY : -0.18;
      const validArmYs = armRootTopY.filter(Number.isFinite);
      const avgArmY = validArmYs.length ? validArmYs.reduce((a, b) => a + b, 0) / validArmYs.length : topRef;

      cupCenters.forEach((cup, qi) => {
        const pod = motorPods[qi];
        const fitScale = Math.max(0.65, Math.min(1.45, (cup.outerR * 0.68) / 0.105));
        rebuildMotorPodContents(pod, propR, qi % 2 === 0);
        pod.userData.bx = cup.cx;
        pod.userData.bz = cup.cz;
        pod.userData.by = cup.topY - 0.14;
        pod.userData.motorMesh.scale.set(fitScale, 1, fitScale);
        pod.position.set(cup.cx, pod.userData.by, cup.cz);

        // 1. Prop guard collar slotted between the two motor-cup lockers
        const inwardAngle = Math.atan2(-cup.cz, -cup.cx);
        const guard = makePropGuard(guardR * 0.98, cup.outerR * 1.01, inwardAngle, guardBlueMat);
        guard.userData = { bx: cup.cx, bz: cup.cz, by: cup.topY - 0.055 };
        guard.position.set(cup.cx, guard.userData.by, cup.cz);
        dGuards.add(guard);
        guardPods.push(guard);

    // 2. Raycast straight down to mate motor driver board flush onto the arm-root shelf
     const armAngle = Math.atan2(cup.cz, cup.cx);
     const perpX = -Math.sin(armAngle);
     const perpZ = Math.cos(armAngle);
     const raycaster = new THREE.Raycaster();
     const rayMesh = new THREE.Mesh(geom);
     const downDir = new THREE.Vector3(0, -1, 0);
     let shelfY = Infinity;

     for (const t of [0.34, 0.38, 0.42, 0.46]) {
       for (const off of [-0.04, 0, 0.04]) {
         raycaster.set(new THREE.Vector3(cup.cx * t + perpX * off, topRef + 1.0, cup.cz * t + perpZ * off), downDir);
         for (const h of raycaster.intersectObject(rayMesh, false)) {
           if (h.face && h.face.normal.y > 0.85 && h.point.y > botRef + 0.002 && h.point.y < topRef - 0.08) {
             if (h.point.y < shelfY) shelfY = h.point.y;
           }
         }
       }
     }
     if (!Number.isFinite(shelfY)) shelfY = botRef + 0.06;

     const fetPivot = new THREE.Group();
     fetPivot.position.set(cup.cx * 0.40, shelfY + 0.002, cup.cz * 0.40);
     fetPivot.rotation.y = -armAngle;
     const driverBoard = makeMotorDriverBoard();
     driverBoard.scale.setScalar(0.84);
     fetPivot.add(driverBoard);
     dMosfets.add(fetPivot);

        // Under-arm red & blue motor wires routed inside arm channel
        const wireY = botRef + 0.018;
        const sideX = -Math.sin(armAngle) * 0.024;
        const sideZ = Math.cos(armAngle) * 0.024;
        dArmWires.add(
          makeTube([
            new THREE.Vector3(cup.cx * 0.36 + sideX, wireY, cup.cz * 0.36 + sideZ),
            new THREE.Vector3(cup.cx * 0.68 + sideX, wireY - 0.008, cup.cz * 0.68 + sideZ),
            new THREE.Vector3(cup.cx * 0.95 + sideX, wireY + 0.015, cup.cz * 0.95 + sideZ)
          ], 0.010, redWireMat),
          makeTube([
            new THREE.Vector3(cup.cx * 0.36 - sideX, wireY, cup.cz * 0.36 - sideZ),
            new THREE.Vector3(cup.cx * 0.68 - sideX, wireY - 0.008, cup.cz * 0.68 - sideZ),
            new THREE.Vector3(cup.cx * 0.95 - sideX, wireY + 0.015, cup.cz * 0.95 - sideZ)
          ], 0.010, blueWireMat)
        );
      });

      // Auto-align longitudinal LAVA battery & PCB with the STL center hub's long axis
      const hubSpanX = hubMaxX - hubMinX;
      const hubSpanZ = hubMaxZ - hubMinZ;
      if (Number.isFinite(hubSpanX) && Number.isFinite(hubSpanZ) && hubSpanX > hubSpanZ + 0.04) {
        dBat.rotation.y = Math.PI / 2;
        dPcb.rotation.y = Math.PI / 2;
      }

      // 3. Seat BETAFPV LAVA battery directly inside the central chassis hole/cavity
      const hubHeight = Math.max(0.14, topRef - botRef);
      const batScaleY = Math.min(1.0, (hubHeight * 0.68) / 0.12);
   dBat.scale.set(1, batScaleY, 1);
   const actualBatH = 0.12 * batScaleY;

   dPcb.userData.baseY = topRef + 0.03;
 dMosfets.userData.baseY = 0;
   dBat.userData.baseY = botRef + actualBatH * 0.5 + 0.052;

      dPcb.position.y = dPcb.userData.baseY;
      dMosfets.position.y = dMosfets.userData.baseY;
      dBat.position.y = dBat.userData.baseY;

    

      statusEl.classList.add('hidden');
    },
    undefined,
    () => {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.24), dFrameMat); b1.rotation.y = Math.PI / 4;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.24), dFrameMat); b2.rotation.y = -Math.PI / 4;
      dFrame.add(b1, b2); statusEl.classList.add('hidden');
    }
  );

/* MODEL 2: A2BOT ROS 2 DUAL-COMPUTE PLATFORM (DETAILED PROCEDURAL BUILD) */
  const a2Root = new THREE.Group(); a2Root.visible = false;

  const a2DeckMat = makeMat({ color: 0x1b2432, metalness: 0.35, roughness: 0.48 });
  const a2TireMat = makeMat({ color: 0x14181f, metalness: 0.08, roughness: 0.82 });
  const a2RimMat = makeMat({ color: 0x38bdf8, metalness: 0.32, roughness: 0.38 });
  const a2MetalMat = makeMat({ color: 0xd1d8e0, metalness: 0.85, roughness: 0.22 });
  const a2BrassMat = makeMat({ color: 0xc29b48, metalness: 0.8, roughness: 0.26 });
  const a2DarkMat = makeMat({ color: 0x11161d, metalness: 0.3, roughness: 0.45 });
  const a2RpiMat = makeMat({ color: 0x0f7644, metalness: 0.2, roughness: 0.42 });
  const a2NanoMat = makeMat({ color: 0x1d4ed8, metalness: 0.22, roughness: 0.4 });
  const a2TermMat = makeMat({ color: 0x16a34a, metalness: 0.12, roughness: 0.48 });
  const a2YellowMat = makeMat({ color: 0xfacc15, metalness: 0.15, roughness: 0.38 });
  const a2CopperMat = makeMat({ color: 0xd97706, metalness: 0.78, roughness: 0.28 });
  const a2RedMat = makeMat({ color: 0xef4444, roughness: 0.42 });
  const a2BlkWireMat = makeMat({ color: 0x181c23, roughness: 0.5 });
  const a2CyanLedMat = makeMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 });
  const a2GreenLedMat = makeMat({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.9 });

  const a2WaffleTex = makeCanvasTex(256, 256, (ctx, cw, ch) => {
    ctx.fillStyle = '#1b2432';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, cw - 20, ch - 20);
    for (let x = 28; x <= cw - 28; x += 25) {
      for (let y = 28; y <= ch - 28; y += 25) {
        ctx.fillStyle = '#090e17';
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px monospace';
    ctx.fillText('A2BOT // ROS 2', 52, ch - 18);
  });
  const a2WaffleMat = makeMat({ map: a2WaffleTex, metalness: 0.22, roughness: 0.5 });

  const a2BatTex = makeCanvasTex(256, 128, (ctx, cw, ch) => {
    ctx.fillStyle = '#11161d';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 74, ch);
    ctx.fillStyle = '#111827';
    ctx.font = '900 30px sans-serif';
    ctx.fillText('12V', 10, 74);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px monospace';
    ctx.fillText('A2BOT 3S LiPo', 86, 56);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px monospace';
    ctx.fillText('11.1V 2200mAh', 86, 90);
  });
  const a2BatLabelMat = makeMat({ map: a2BatTex, metalness: 0.14, roughness: 0.4 });

  const makeA2Deck = (halfW, chamfer, thick) => {
    const grp = new THREE.Group();
    const s = new THREE.Shape();
    const h = halfW, c = chamfer;
    s.moveTo(-h + c, -h); s.lineTo(h - c, -h);
    s.lineTo(h, -h + c);  s.lineTo(h, h - c);
    s.lineTo(h - c, h);   s.lineTo(-h + c, h);
    s.lineTo(-h, h - c);  s.lineTo(-h, -h + c);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: thick, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -thick * 0.5, 0);
    grp.add(new THREE.Mesh(geo, a2DeckMat));

    const overlay = new THREE.Mesh(new THREE.PlaneGeometry((halfW - chamfer * 0.45) * 1.85, (halfW - chamfer * 0.45) * 1.85), a2WaffleMat);
    overlay.rotation.x = -Math.PI / 2;
    overlay.position.y = thick * 0.5 + 0.014;
    grp.add(overlay);
    return grp;
  };

  const addA2Standoffs = (parent, height, span = 0.62) => {
    [[span, span], [-span, span], [-span, -span], [span, -span]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, height, 6), a2BrassMat);
      post.position.set(sx, 0.03 + height * 0.5, sz);
      parent.add(post);
    });
  };

  // --- DECK 1: DIFFERENTIAL-DRIVE BASE + TREADED WHEELS + CASTERS ---
  const a2Base = new THREE.Group();
  a2Base.add(makeA2Deck(0.92, 0.24, 0.065));
  addA2Standoffs(a2Base, 0.21);

  [-1, 1].forEach((side) => {
    // Geared drive motor housing
    const motBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.19, 0.24), a2DarkMat);
    motBox.position.set(side * 0.72, -0.06, 0);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 12), a2MetalMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(side * 0.94, -0.06, 0);
    a2Base.add(motBox, axle);

    // Wheel assembly (rubber tire + radial treads + 5-spoke cyan rim + hub bolt)
    const wheel = new THREE.Group();
    wheel.position.set(side * 1.07, -0.06, 0);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 28), a2TireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.19, 20), a2RimMat);
    rim.rotation.z = Math.PI / 2;
    const innerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.205, 16), a2DarkMat);
    innerHub.rotation.z = Math.PI / 2;
    const hubBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 6), a2MetalMat);
    hubBolt.rotation.z = Math.PI / 2;
    wheel.add(tire, rim, innerHub, hubBolt);

    for (let t = 0; t < 16; t++) {
      const a = (t / 16) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.024, 0.042), a2TireMat);
      lug.position.set(0, Math.cos(a) * 0.36, Math.sin(a) * 0.36);
      lug.rotation.x = -a;
      wheel.add(lug);
    }
    a2Base.add(wheel);
  });

  // Front & rear mini ball casters aligned with wheel floor plane (y = -0.42)
  [-0.70, 0.70].forEach((cz) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 16), a2DarkMat);
    cup.position.set(0, -0.15, cz);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), a2MetalMat);
    ball.position.set(0, -0.31, cz);
    a2Base.add(cup, ball);
  });
  a2Root.add(a2Base);

  // --- DECK 2: 12V-TO-5V DUAL-RAIL POWER DECK ---
  const a2Pwr = new THREE.Group();
  a2Pwr.add(makeA2Deck(0.88, 0.22, 0.055));
  addA2Standoffs(a2Pwr, 0.31);

  // 12V 3S LiPo Pack + XT60 connector
  const a2Bat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.15, 0.46), a2DarkMat);
  a2Bat.position.set(-0.08, 0.11, -0.22);
  const a2BatTop = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.42), a2BatLabelMat);
  a2BatTop.rotation.x = -Math.PI / 2;
  a2BatTop.position.set(-0.08, 0.187, -0.22);
  const xt60 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), a2YellowMat);
  xt60.position.set(0.49, 0.09, -0.22);
  a2Pwr.add(a2Bat, a2BatTop, xt60);

  // LM2596 12V -> 5V Buck Stage + toroid coil + caps + screw terminals
  const buckGrp = new THREE.Group();
  buckGrp.position.set(-0.06, 0.05, 0.32);
  buckGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.032, 0.36), a2NanoMat));
  const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.028, 10, 20), a2CopperMat);
  toroid.position.set(-0.06, 0.085, 0);
  const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.12, 14), a2MetalMat);
  cap1.position.set(-0.22, 0.075, -0.06);
  const cap2 = cap1.clone(); cap2.position.set(0.12, 0.075, -0.06);
  const termIn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.18), a2TermMat);
  termIn.position.set(0.28, 0.06, 0);
  const termOut = termIn.clone(); termOut.position.set(-0.28, 0.06, 0.08);
  const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), a2GreenLedMat);
  pwrLed.position.set(0.14, 0.04, 0.10);
  buckGrp.add(toroid, cap1, cap2, termIn, termOut, pwrLed);
  a2Pwr.add(buckGrp);

  // Routed 18 AWG power loom (XT60 -> Buck Input)
  a2Pwr.add(
    makeTube([
      new THREE.Vector3(0.54, 0.09, -0.18),
      new THREE.Vector3(0.56, 0.14, 0.12),
      new THREE.Vector3(0.26, 0.11, 0.28)
    ], 0.015, a2RedMat),
    makeTube([
      new THREE.Vector3(0.54, 0.09, -0.26),
      new THREE.Vector3(0.62, 0.12, 0.10),
      new THREE.Vector3(0.26, 0.11, 0.36)
    ], 0.015, a2BlkWireMat)
  );
  a2Pwr.position.y = 0.24;
  a2Root.add(a2Pwr);

  // --- DECK 3: RASPBERRY PI 4B + ARDUINO NANO + CAMERA ---
  const a2Comp = new THREE.Group();
  a2Comp.add(makeA2Deck(0.86, 0.22, 0.055));
  addA2Standoffs(a2Comp, 0.33);

  // Raspberry Pi 4B
  const rpiGrp = new THREE.Group();
  rpiGrp.position.set(-0.14, 0.05, -0.08);
  rpiGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.036, 0.56), a2RpiMat));
  const rpiSoc = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.16), a2MetalMat);
  rpiSoc.position.set(-0.08, 0.038, 0.02);
  const rpiGpio = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.075, 0.07), a2DarkMat);
  rpiGpio.position.set(-0.05, 0.052, -0.22);
  const rpiEth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), a2MetalMat);
  rpiEth.position.set(0.34, 0.088, -0.15);
  const rpiUsb1 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.13), a2MetalMat);
  rpiUsb1.position.set(0.34, 0.092, 0.02);
  const rpiUsb2 = rpiUsb1.clone(); rpiUsb2.position.z = 0.18;
  const rpiUsbc = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.09), a2MetalMat);
  rpiUsbc.position.set(-0.30, 0.042, 0.24);
  rpiGrp.add(rpiSoc, rpiGpio, rpiEth, rpiUsb1, rpiUsb2, rpiUsbc);
  a2Comp.add(rpiGrp);

  // Arduino Nano low-level controller
  const nanoGrp = new THREE.Group();
  nanoGrp.position.set(0.46, 0.055, 0.28);
  nanoGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.19), a2NanoMat));
  const nanoMcu = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.08), a2DarkMat);
  nanoMcu.rotation.y = Math.PI / 4; nanoMcu.position.set(0, 0.025, 0);
  const nanoUsb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.052, 0.08), a2MetalMat);
  nanoUsb.position.set(-0.19, 0.04, 0);
  const nanoLed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), a2CyanLedMat);
  nanoLed.position.set(0.12, 0.03, 0);
  nanoGrp.add(nanoMcu, nanoUsb, nanoLed);
  a2Comp.add(nanoGrp);

  // USB serial cable connecting RPi4 -> Arduino Nano
  a2Comp.add(
    makeTube([
      new THREE.Vector3(0.28, 0.14, 0.10),
      new THREE.Vector3(0.42, 0.17, 0.16),
      new THREE.Vector3(0.26, 0.095, 0.28)
    ], 0.014, a2BlkWireMat)
  );

  // Front-facing perception camera bracket + lens
  const camGrp = new THREE.Group();
  camGrp.position.set(0, 0.14, 0.78);
  camGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.04), a2DarkMat));
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 18), a2MetalMat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = 0.05;
  const camGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 16), a2CyanLedMat);
  camGlass.rotation.x = Math.PI / 2;
  camGlass.position.z = 0.088;
  camGrp.add(camLens, camGlass);
  a2Comp.add(camGrp);

  a2Comp.position.y = 0.58;
  a2Root.add(a2Comp);

  // --- DECK 4: ELEVATED 360° 2D LIDAR TURRET ---
  const a2Lidar = new THREE.Group();
  a2Lidar.add(makeA2Deck(0.84, 0.22, 0.05));

  const lidarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.09, 32), a2DarkMat);
  lidarBase.position.y = 0.075;
  const lidarGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.40, 0.40, 0.14, 32),
    makeMat({ color: 0x09131c, metalness: 0.65, roughness: 0.15, transparent: true, opacity: 0.45 })
  );
  lidarGlass.position.y = 0.18;

  // Spinning optical rotor inside glass band
  const a2LidarRotor = new THREE.Group();
  a2LidarRotor.position.y = 0.18;
  a2LidarRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.11, 20), a2DeckMat));
  const txLens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 12), a2MetalMat);
  txLens.rotation.z = Math.PI / 2; txLens.position.set(0.22, 0, 0.06);
  const rxLens = txLens.clone(); rxLens.position.z = -0.06;
  const laserDot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), a2GreenLedMat);
  laserDot.position.set(0.32, 0, 0.06);
  a2LidarRotor.add(txLens, rxLens, laserDot);

  const lidarCap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.065, 32), a2DarkMat);
  lidarCap.position.y = 0.28;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.024, 12, 36), a2GreenLedMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.255;

  a2Lidar.add(lidarBase, lidarGlass, a2LidarRotor, lidarCap, ring);
  a2Lidar.userData = { rotor: a2LidarRotor };
  a2Lidar.position.y = 0.94;
  a2Root.add(a2Lidar);
  rootGroup.add(a2Root);

  /* MODEL 3: 24V AMR MAGNETIC SENSOR BOARD (real ./amr-board.glb + procedural fallback) */
  const amrRoot = new THREE.Group(); amrRoot.visible = false;
  const amrFallback = new THREE.Group();

  const amrPcb = new THREE.Group();
  amrPcb.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.95), makeMat({ color: 0x065f46, metalness: 0.25, roughness: 0.38 })));
  amrFallback.add(amrPcb);

  const amrHalls = new THREE.Group();
  const hallMat = makeMat({ color: 0x38bdf8, metalness: 0.5, roughness: 0.3 });
  for (let i = 0; i < 16; i++) {
    const hChip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.14), hallMat);
    hChip.position.set(-1.5 + i * 0.2, -0.09, 0.32);
    amrHalls.add(hChip);
  }
  amrFallback.add(amrHalls);

  const amrBuck = new THREE.Group();
  amrBuck.add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.52), makeMat({ color: 0xf59e0b, metalness: 0.45, roughness: 0.35 })));
  amrBuck.position.set(-1.05, 0.16, -0.1); amrFallback.add(amrBuck);

  const amrMcu = new THREE.Group();
  amrMcu.add(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.45), makeMat({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 })));
  const maxChip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.28), makeMat({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 }));
  maxChip.position.set(0.75, 0, 0); amrMcu.add(maxChip);
  amrMcu.position.set(0.45, 0.13, -0.12); amrFallback.add(amrMcu);
  amrRoot.add(amrFallback);

  let amrGlbLoaded = false;
  let amrGlbBounds = null;
  const amrGlbParts = [];
const amrBoardMeshes = [];
  new GLTFLoader().load(
    './amr-board.glb',
    (gltf) => {
      const model = gltf.scene;
      const glbWrap = new THREE.Group();
      glbWrap.add(model);

      glbWrap.updateMatrixWorld(true);
      const rawSize = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      if (rawSize.z < rawSize.x && rawSize.z < rawSize.y) {
        model.rotation.x = -Math.PI / 2;
      }

      glbWrap.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const scale = 3.6 / (Math.max(size.x, size.y, size.z) || 1);

      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      glbWrap.updateMatrixWorld(true);

      amrGlbBounds = new THREE.Box3().setFromObject(glbWrap);

      const meshInfo = [];
      let largestArea = 0;
      let boardMeshInfo = null;

      model.traverse((child) => {
        if (!child.isMesh) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (!m) return;
          if (!activeMats.includes(m)) {
            if (typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, 0.45);
            if (typeof m.roughness === 'number') m.roughness = Math.max(m.roughness, 0.35);
            m.wireframe = wireframe;
            m.needsUpdate = true;
            activeMats.push(m);
          }
        });

        const mb = new THREE.Box3().setFromObject(child);
        const ms = mb.getSize(new THREE.Vector3());
        const mc = mb.getCenter(new THREE.Vector3());
        const area = ms.x * ms.z;
        const info = { mesh: child, area, center: mc };
        meshInfo.push(info);
        if (area > largestArea) {
          largestArea = area;
          boardMeshInfo = info;
        }
      });

      const pcbCenterY = boardMeshInfo
        ? boardMeshInfo.center.y
        : amrGlbBounds.getCenter(new THREE.Vector3()).y;

      meshInfo.forEach(({ mesh, area, center: mc }) => {
       if (area >= largestArea * 0.45 || !mesh.parent) {
        amrBoardMeshes.push(mesh);
        return;
      }
        const dirY = mc.y >= pcbCenterY - 0.02 ? 1 : -1;
        const liftY = dirY * (0.55 + Math.min(0.45, Math.abs(mc.y - pcbCenterY) * 0.6));
        const invParent = mesh.parent.matrixWorld.clone().invert();
        const p0 = new THREE.Vector3(0, 0, 0).applyMatrix4(invParent);
        const p1 = new THREE.Vector3(0, liftY, 0).applyMatrix4(invParent);
        amrGlbParts.push({
          mesh,
          base: mesh.position.clone(),
          offset: p1.sub(p0)
        });
      });

      amrRoot.add(glbWrap);
      amrFallback.visible = false;
      amrGlbLoaded = true;
       if (applyBareModeFn) applyBareModeFn();
    },
    undefined,
    (err) => console.warn('Could not load ./amr-board.glb (using fallback):', err)
  );

  rootGroup.add(amrRoot);

  modelContainers = { drone: droneRoot, a2bot: a2Root, amr: amrRoot };
  activeParts = {
    drone: { dFrame, dPcb, dBat, dMosfets, motorPods, guardPods },
    a2bot: { a2Base, a2Pwr, a2Comp, a2Lidar },
    amr: { amrPcb, amrHalls, amrBuck, amrMcu }
  };

  Object.entries(modelContainers).forEach(([k, g]) => { g.visible = (k === activeModel); });
  buildPinsForModel(activeModel);
  flipBtn.textContent = 'Flip 180°';
const probeGlowColor = new THREE.Color(0x38bdf8);
  let probePulse = null;

  const collectMats = (objs) => {
    const set = new Set();
    objs.forEach((o) => {
      if (!o) return;
      o.traverse((ch) => {
        if (!ch.isMesh || !ch.material) return;
        (Array.isArray(ch.material) ? ch.material : [ch.material]).forEach((m) => {
          if (m && m.emissive) set.add(m);
        });
      });
    });
    return Array.from(set);
  };

  const restoreProbeMats = (mats) => {
    if (!mats) return;
    mats.forEach((m) => {
      if (m.userData._origEmissive) m.emissive.copy(m.userData._origEmissive);
      if (typeof m.userData._origEmissiveInt === 'number') m.emissiveIntensity = m.userData._origEmissiveInt;
    });
  };

  highlightPartFn = (modelKey, partKey) => {
    if (probePulse) restoreProbeMats(probePulse.mats);
    let targets = [];
    if (modelKey === 'drone') {
      if (partKey === 'p1') targets = [dFrame];
      else if (partKey === 'p2') targets = [dPcb, dMosfets];
      else if (partKey === 'p3') targets = [dBat];
      else if (partKey === 'p4') targets = [dMotors, dGuards];
    } else if (modelKey === 'a2bot') {
      if (partKey === 'p1') targets = [a2Base];
      else if (partKey === 'p2') targets = [a2Pwr];
      else if (partKey === 'p3') targets = [a2Comp];
      else if (partKey === 'p4') targets = [a2Lidar];
    } else if (modelKey === 'amr') {
      if (amrGlbLoaded) {
        targets = partKey === 'p1' ? amrBoardMeshes : amrGlbParts.map((p) => p.mesh);
      } else {
        if (partKey === 'p1') targets = [amrPcb];
        else if (partKey === 'p2') targets = [amrHalls];
        else if (partKey === 'p3') targets = [amrBuck];
        else if (partKey === 'p4') targets = [amrMcu];
      }
    }
    const mats = collectMats(targets);
    mats.forEach((m) => {
      if (!m.userData._origEmissive) {
        m.userData._origEmissive = m.emissive.clone();
        m.userData._origEmissiveInt = m.emissiveIntensity ?? 1;
      }
    });
    probePulse = mats.length ? { mats, start: performance.now(), dur: 950 } : null;
  };

  applyBareModeFn = () => {
    const hideDroneParts = activeModel === 'drone' && bareMode;
    dPcb.visible = !hideDroneParts;
    dMosfets.visible = !hideDroneParts;
    dBat.visible = !hideDroneParts;
    dMotors.visible = !hideDroneParts;
    dGuards.visible = !hideDroneParts;

    const hideAmrParts = activeModel === 'amr' && bareMode;
    if (amrGlbLoaded) {
      amrGlbParts.forEach((p) => { p.mesh.visible = !hideAmrParts; });
    } else {
      amrHalls.visible = !hideAmrParts;
      amrBuck.visible = !hideAmrParts;
      amrMcu.visible = !hideAmrParts;
    }
  };
  syncBareBtnUi();
  window.addEventListener('resize', () => {
    const nw = stage.clientWidth || 620, nh = stage.clientHeight || 410;
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
  });

  function updatePins() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const matW = modelContainers[activeModel].matrixWorld;
    let anchors;

    if (activeModel === 'drone') {
      let rightPod = motorPods[0], leftPod = motorPods[0];
      let maxSX = -Infinity, minSX = Infinity;
      motorPods.forEach((pod) => {
        const pv = pod.position.clone().applyMatrix4(matW).project(camera);
        if (pv.x > maxSX) { maxSX = pv.x; rightPod = pod; }
        if (pv.x < minSX) { minSX = pv.x; leftPod = pod; }
      });
      anchors = {
        p1: new THREE.Vector3(leftPod.userData.bx * 0.65, 0.02, leftPod.userData.bz * 0.65),
        p2: new THREE.Vector3(0, dPcb.position.y + 0.56, 0),
        p3: new THREE.Vector3(0, dBat.position.y - 0.16, 0),
        p4: rightPod.position.clone().add(new THREE.Vector3(0, 0.36, 0))
      };
    } else if (activeModel === 'a2bot') {
      anchors = {
        p1: new THREE.Vector3(-1.25, a2Base.position.y, 0.4),
        p2: new THREE.Vector3(0.65, a2Pwr.position.y + 0.1, 0),
        p3: new THREE.Vector3(-0.5, a2Comp.position.y + 0.18, 0),
        p4: new THREE.Vector3(0, a2Lidar.position.y + 0.22, 0)
      };
    } else if (amrGlbLoaded && amrGlbBounds) {
      const sz = amrGlbBounds.getSize(new THREE.Vector3());
      const topY = amrGlbBounds.max.y + currentExplode * 0.6;
      const botY = amrGlbBounds.min.y - currentExplode * 0.4;
      anchors = {
        p1: new THREE.Vector3(0, 0.04, sz.z * 0.46),
        p2: new THREE.Vector3(0, botY - 0.08, sz.z * 0.32),
        p3: new THREE.Vector3(-sz.x * 0.34, topY + 0.12, -sz.z * 0.12),
        p4: new THREE.Vector3(sz.x * 0.30, topY + 0.12, -sz.z * 0.12)
      };
    } else {
      anchors = {
        p1: new THREE.Vector3(0, 0.05, 0.45),
        p2: new THREE.Vector3(0, amrHalls.position.y - 0.16, 0.35),
        p3: new THREE.Vector3(-1.05, amrBuck.position.y + 0.2, -0.1),
        p4: new THREE.Vector3(0.65, amrMcu.position.y + 0.18, -0.12)
      };
    }

    const projected = [];
    Object.entries(anchors).forEach(([k, pos]) => {
      const el = pinEls[k]; if (!el) return;
      const v = pos.clone().applyMatrix4(matW).project(camera);
      if (v.z > 1) { el.style.display = 'none'; return; }
      projected.push({
        el,
        x: Math.max(66, Math.min(sw - 66, (v.x * 0.5 + 0.5) * sw)),
        y: Math.max(22, Math.min(sh - 22, (-v.y * 0.5 + 0.5) * sh))
      });
    });

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i], b = projected[j];
          if (Math.abs(a.x - b.x) < 112 && Math.abs(a.y - b.y) < 30) {
            const push = (32 - Math.abs(a.y - b.y)) * 0.55;
            if (a.y <= b.y) { a.y -= push; b.y += push; }
            else { a.y += push; b.y -= push; }
          }
        }
      }
    }

    projected.forEach((p) => {
      p.el.style.display = 'inline-flex';
      p.el.style.left = `${p.x}px`;
      p.el.style.top = `${Math.max(20, Math.min(sh - 20, p.y))}px`;
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    if (window.VHBezier) {
      const diff = targetExplode - currentExplode;
      const step = Math.abs(diff) < 0.001 ? diff : diff * (0.10 + 0.14 * window.VHBezier.easeOutExpo(Math.min(1, Math.abs(diff) * 1.4)));
      currentExplode += step;
    } else {
      currentExplode += (targetExplode - currentExplode) * 0.12;
    }

    if (activeModel === 'drone') {
      dPcb.position.y = (dPcb.userData.baseY ?? 0.20) + currentExplode * 0.92;
      dMosfets.position.y = (dMosfets.userData.baseY ?? 0.12) + currentExplode * 0.64;
      dBat.position.y = (dBat.userData.baseY ?? -0.02) - currentExplode * 0.85;

      guardPods.forEach((g) => {
        const u = g.userData;
        g.position.set(u.bx, u.by + currentExplode * 0.42, u.bz);
      });

      motorPods.forEach((pod) => {
        const u = pod.userData;
        pod.position.set(u.bx, u.by + currentExplode * 0.88, u.bz);
        if (!REDUCED_MOTION && u.prop) u.prop.rotation.y += (u.cw ? 0.16 : -0.16);
      });
    } else if (activeModel === 'a2bot') {
      a2Base.position.y = -currentExplode * 0.45;
      a2Pwr.position.y = 0.24 + currentExplode * 0.18;
      a2Comp.position.y = 0.58 + currentExplode * 0.72;
      a2Lidar.position.y = 0.94 + currentExplode * 1.25;
       if (!REDUCED_MOTION && a2Lidar.userData.rotor) a2Lidar.userData.rotor.rotation.y += 0.14;
    } else if (amrGlbLoaded) {
      amrGlbParts.forEach((part) => {
        part.mesh.position.copy(part.base).addScaledVector(part.offset, currentExplode);
      });
    } else {
      amrHalls.position.y = -currentExplode * 0.75;
      amrBuck.position.y = 0.16 + currentExplode * 0.85;
      amrMcu.position.y = 0.13 + currentExplode * 0.95;
    }

    if (autoSpin) rootGroup.rotation.y += 0.0045;
    rootGroup.updateMatrixWorld(true);
    controls.update();
     if (probePulse) {
      const t = (performance.now() - probePulse.start) / probePulse.dur;
      if (t >= 1) {
        restoreProbeMats(probePulse.mats);
        probePulse = null;
      } else {
        const glow = Math.sin(t * Math.PI) * 0.72;
        probePulse.mats.forEach((m) => {
          m.emissive.copy(m.userData._origEmissive).lerp(probeGlowColor, glow);
          m.emissiveIntensity = (m.userData._origEmissiveInt ?? 1) + glow * 0.9;
        });
      }
    }
    renderer.render(scene, camera);
    updatePins();
  }
  animate();
}

modelTabs.forEach((btn) => {
  btn.addEventListener('click', () => switchCadModel(btn.getAttribute('data-cad-model')));
});

explodeSlider.addEventListener('input', () => {
  const pct = parseInt(explodeSlider.value, 10);
  explodeVal.textContent = `${pct}%`;
  targetExplode = pct / 100;
});

function setExplodePreset(pct) {
  explodeSlider.value = String(pct);
  if (window.VHOdometer) window.VHOdometer.set(explodeVal, `${pct}%`);
  else explodeVal.textContent = `${pct}%`;
  targetExplode = pct / 100;
}

document.getElementById('explode-collapse-btn').addEventListener('click', () => setExplodePreset(0));
document.getElementById('explode-full-btn').addEventListener('click', () => setExplodePreset(85));

wireBtn.addEventListener('click', () => {
  wireframe = !wireframe;
  activeMats.forEach((m) => { m.wireframe = wireframe; });
  wireBtn.textContent = wireframe ? 'Wireframe: On' : 'Wireframe: Off';
  wireBtn.classList.toggle('on', wireframe);
});
spinBtn.addEventListener('click', () => {
  autoSpin = !autoSpin;
  spinBtn.textContent = autoSpin ? 'Auto-Spin: On' : 'Auto-Spin: Off';
  spinBtn.classList.toggle('on', autoSpin);
});
flipBtn.addEventListener('click', () => {
  if (modelContainers[activeModel]) modelContainers[activeModel].rotation.x += Math.PI;
});
resetBtn.addEventListener('click', () => {
  if (!camera || !controls) return;
  if (modelContainers[activeModel]) modelContainers[activeModel].rotation.set(0, 0, 0);
  camera.position.set(3.9, 2.7, 3.9); controls.target.set(0, 0, 0); controls.update();
});

window.addEventListener('wb-select', (e) => {
  const { model, explode } = e.detail || {};
  if (model) switchCadModel(model);
  if (typeof explode === 'number') {
    explodeSlider.value = String(explode);
    explodeVal.textContent = `${explode}%`;
    targetExplode = explode / 100;
  }
});

document.getElementById('inspect-drone-btn').addEventListener('click', () => {
  window.dispatchEvent(new CustomEvent('wb-select', { detail: { model: 'drone', explode: 75 } }));
  workbenchEl.scrollIntoView({ behavior: 'smooth' });
});

if ('IntersectionObserver' in window) {
  const wbObs = new IntersectionObserver((en) => {
    if (en[0].isIntersecting) { bootWorkbench(); wbObs.disconnect(); }
  }, { rootMargin: '260px' });
  wbObs.observe(workbenchEl);
} else {
  bootWorkbench();
}

const startCanvases = () => { initOpticsHero(); initScopeSandbox(); };
if ('requestIdleCallback' in window) requestIdleCallback(startCanvases, { timeout: 500 });
else setTimeout(startCanvases, 60);
