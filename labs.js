/* ============================================================
   ADVANCED ENGINEERING LABS MODULE
   1. Web Serial API (Real USB / ESP32 UART inside Serial Monitor)
   2. 2D RViz2 / ROS 2 LiDAR + Occupancy Grid SLAM + A* Planner
   3. Live MCP Protocol Inspector (JSON-RPC -> Read-Only SQLite)
   4. Interactive OTDR Optical Fiber Liquid Lab (FYP Digital Twin)
   5. Live Microphone FFT Spectrum Tab (Web Audio API)
   ============================================================ */

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------
   TAB SWITCHING FOR #labs SECTION
   ------------------------------------------------------------ */
const labTabs = document.querySelectorAll('[data-lab-tab]');
const labPanes = {
  slam: document.getElementById('lab-pane-slam'),
  mcp: document.getElementById('lab-pane-mcp'),
  otdr: document.getElementById('lab-pane-otdr')
};

function switchLabTab(key) {
  labTabs.forEach((b) => b.classList.toggle('active', b.getAttribute('data-lab-tab') === key));
  Object.entries(labPanes).forEach(([k, el]) => {
    if (el) el.classList.toggle('active', k === key);
  });
}

labTabs.forEach((btn) => {
  btn.addEventListener('click', () => switchLabTab(btn.getAttribute('data-lab-tab')));
});

/* ------------------------------------------------------------
   1. WEB SERIAL API — REAL USB / ESP32 UART BRIDGE
   ------------------------------------------------------------ */
(function initWebSerialBridge() {
  const serialBar = document.querySelector('.serial-bar');
  const serialOut = document.getElementById('serial-out');
  const serialInput = document.getElementById('serial-input');
  const serialClose = document.getElementById('serial-close');
  if (!serialBar || !serialOut || !serialInput || !serialClose) return;

  const usbBtn = document.createElement('button');
  usbBtn.type = 'button';
  usbBtn.className = 'serial-usb-btn';
  usbBtn.textContent = '🔌 Connect Real USB / ESP32';
  serialClose.parentElement.insertBefore(usbBtn, serialClose);

  let port = null;
  let reader = null;
  let writer = null;
  let reading = false;
  let rxBuffer = '';

  function logSerial(msg, cls = '') {
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.textContent = msg;
    serialOut.appendChild(div);
    serialOut.scrollTop = serialOut.scrollHeight;
  }

  async function disconnectUsb() {
    reading = false;
    try { if (reader) { await reader.cancel(); reader.releaseLock(); } } catch {}
    try { if (writer) { writer.releaseLock(); } } catch {}
    try { if (port) { await port.close(); } } catch {}
    port = null; reader = null; writer = null;
    usbBtn.classList.remove('connected');
    usbBtn.textContent = '🔌 Connect Real USB / ESP32';
    logSerial('[USB] Disconnected. Returned to simulated portfolio shell.', 's-dim');
  }

  async function connectUsb() {
    if (!('serial' in navigator)) {
      logSerial('[USB] Web Serial API requires desktop Chrome or Edge over HTTPS. Simulated shell remains active.', 's-warn');
      return;
    }
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: 115200 });
      usbBtn.classList.add('connected');
      usbBtn.textContent = '🟢 USB Live (115200) — Disconnect';
      logSerial('[USB] Hardware port opened at 115200 8N1. Streaming live RX; type below to TX.', 's-cmd');

      const encoder = new TextEncoderStream();
      encoder.readable.pipeTo(port.writable).catch(() => {});
      writer = encoder.writable.getWriter();

      const decoder = new TextDecoderStream();
      port.readable.pipeTo(decoder.writable).catch(() => {});
      reader = decoder.readable.getReader();
      reading = true;

      while (reading) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          rxBuffer += value;
          const lines = rxBuffer.split(/\r?\n/);
          rxBuffer = lines.pop();
          lines.forEach((line) => logSerial('RX < ' + line));
        }
      }
    } catch (err) {
      if (err && err.name !== 'NotFoundError') {
        logSerial('[USB] Connection error: ' + err.message, 's-warn');
      }
      await disconnectUsb();
    }
  }

  usbBtn.addEventListener('click', () => {
    if (port) disconnectUsb();
    else connectUsb();
  });

  // Intercept Enter in capture phase while real hardware is connected
  serialInput.addEventListener('keydown', async (e) => {
    if (!port || !writer || e.key !== 'Enter') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const payload = serialInput.value;
    serialInput.value = '';
    logSerial('TX > ' + payload, 's-cmd');
    try { await writer.write(payload + '\r\n'); }
    catch (err) { logSerial('[USB] TX failed: ' + err.message, 's-warn'); }
  }, true);
})();

/* ------------------------------------------------------------
   2. 2D RViz2 / ROS 2 LiDAR + SLAM + A* PATHFINDING SANDBOX
   ------------------------------------------------------------ */
(function initSlamSandbox() {
  const canvas = document.getElementById('slam-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const hudLeft = document.getElementById('slam-hud-left');
  const hudRight = document.getElementById('slam-hud-right');

  const COLS = 36, ROWS = 20, CELL = 24;
  canvas.width = COLS * CELL;
  canvas.height = ROWS * CELL;

  let walls = [];
  let seen = [];
  let tool = 'wall';
  let autoExplore = !REDUCED;
  let visible = true;
  let painting = false;

  const bot = { x: 4.5, y: 10.0, angle: 0, speed: 0.085 };
  let goal = null;
  let path = [];
  let rays = [];

  function allocGrid() {
    walls = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    seen = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    for (let r = 0; r < ROWS; r++) {
      walls[r][0] = 1; walls[r][COLS - 1] = 1;
    }
    for (let c = 0; c < COLS; c++) {
      walls[0][c] = 1; walls[ROWS - 1][c] = 1;
    }
  }

  function loadMazePreset() {
    allocGrid();
    // Lab rooms with doorways
    for (let r = 1; r < 14; r++) if (r !== 7 && r !== 8) walls[r][11] = 1;
    for (let r = 6; r < ROWS - 1; r++) if (r !== 12 && r !== 13) walls[r][23] = 1;
    for (let c = 12; c < 23; c++) if (c !== 17 && c !== 18) walls[10][c] = 1;
    for (let c = 25; c < 31; c++) walls[6][c] = 1;
    for (let c = 3; c < 8; c++) walls[14][c] = 1;
    bot.x = 4.5; bot.y = 7.5; bot.angle = 0;
    goal = { c: 30, r: 15 };
    path = findPath(Math.floor(bot.x), Math.floor(bot.y), goal.c, goal.r);
  }

  function clearWalls() {
    allocGrid();
    goal = null; path = [];
  }

  function resetMap() {
    seen = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  }

  function findPath(sc, sr, gc, gr) {
    if (gc < 1 || gc >= COLS - 1 || gr < 1 || gr >= ROWS - 1 || walls[gr][gc]) return [];
    const key = (c, r) => r * COLS + c;
    const open = [{ c: sc, r: sr, g: 0, f: Math.hypot(gc - sc, gr - sr) }];
    const came = new Map();
    const gScore = new Map([[key(sc, sr), 0]]);
    const closed = new Set();
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

    while (open.length) {
      open.sort((a, b) => a.f - b.f);
      const cur = open.shift();
      const ck = key(cur.c, cur.r);
      if (cur.c === gc && cur.r === gr) {
        const res = [];
        let k = ck;
        while (came.has(k)) {
          res.unshift({ x: (k % COLS) + 0.5, y: Math.floor(k / COLS) + 0.5 });
          k = came.get(k);
        }
        return res;
      }
      closed.add(ck);

      for (const [dc, dr] of dirs) {
        const nc = cur.c + dc, nr = cur.r + dr;
        if (nc < 1 || nc >= COLS - 1 || nr < 1 || nr >= ROWS - 1 || walls[nr][nc]) continue;
        if (dc !== 0 && dr !== 0 && (walls[cur.r][nc] || walls[nr][cur.c])) continue;
        const nk = key(nc, nr);
        if (closed.has(nk)) continue;
        const step = (dc && dr) ? 1.414 : 1;
        const tentG = cur.g + step;
        if (!gScore.has(nk) || tentG < gScore.get(nk)) {
          came.set(nk, ck);
          gScore.set(nk, tentG);
          open.push({ c: nc, r: nr, g: tentG, f: tentG + Math.hypot(gc - nc, gr - nr) });
        }
      }
    }
    return [];
  }

  function pickRandomGoal() {
    for (let tries = 0; tries < 40; tries++) {
      const c = 2 + Math.floor(Math.random() * (COLS - 4));
      const r = 2 + Math.floor(Math.random() * (ROWS - 4));
      if (!walls[r][c]) {
        const p = findPath(Math.floor(bot.x), Math.floor(bot.y), c, r);
        if (p.length > 3) { goal = { c, r }; path = p; return; }
      }
    }
  }

  function scanLidar() {
    rays = [];
    const numRays = 72, maxR = 11.5;
    for (let i = 0; i < numRays; i++) {
      const ang = (i / numRays) * Math.PI * 2;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      let dist = 0, hit = false;
      while (dist < maxR) {
        dist += 0.16;
        const rx = bot.x + dx * dist, ry = bot.y + dy * dist;
        const c = Math.floor(rx), r = Math.floor(ry);
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) break;
        if (walls[r][c]) {
          seen[r][c] = 2;
          hit = true;
          rays.push({ x: rx, y: ry, hit: true });
          break;
        }
        seen[r][c] = 1;
      }
      if (!hit) rays.push({ x: bot.x + dx * maxR, y: bot.y + dy * maxR, hit: false });
    }
  }

  function cellFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * COLS;
    const cy = ((e.clientY - rect.top) / rect.height) * ROWS;
    return { c: Math.max(1, Math.min(COLS - 2, Math.floor(cx))), r: Math.max(1, Math.min(ROWS - 2, Math.floor(cy))) };
  }

  function applyPointer(e, isDown) {
    const { c, r } = cellFromEvent(e);
    if (tool === 'goal' || e.button === 2) {
      if (!isDown) return;
      if (!walls[r][c]) {
        goal = { c, r };
        path = findPath(Math.floor(bot.x), Math.floor(bot.y), c, r);
      }
      return;
    }
    const val = (tool === 'erase' || e.shiftKey) ? 0 : 1;
    if (Math.floor(bot.x) === c && Math.floor(bot.y) === r) return;
    walls[r][c] = val;
    seen[r][c] = val ? 2 : 1;
    if (goal) path = findPath(Math.floor(bot.x), Math.floor(bot.y), goal.c, goal.r);
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => { painting = true; applyPointer(e, true); });
  canvas.addEventListener('pointermove', (e) => { if (painting) applyPointer(e, false); });
  window.addEventListener('pointerup', () => { painting = false; });

  document.querySelectorAll('[data-slam-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-slam-tool]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      tool = btn.getAttribute('data-slam-tool');
    });
  });

  const autoBtn = document.getElementById('slam-auto-btn');
  if (!autoExplore) { autoBtn.textContent = 'Auto-Explore: Off'; autoBtn.classList.remove('on'); }
  autoBtn.addEventListener('click', () => {
    autoExplore = !autoExplore;
    autoBtn.textContent = autoExplore ? 'Auto-Explore: On' : 'Auto-Explore: Off';
    autoBtn.classList.toggle('on', autoExplore);
    if (autoExplore && !path.length) pickRandomGoal();
  });
  document.getElementById('slam-maze-btn').addEventListener('click', loadMazePreset);
  document.getElementById('slam-clear-btn').addEventListener('click', clearWalls);
  document.getElementById('slam-reset-btn').addEventListener('click', resetMap);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas);
  }

  loadMazePreset();

  function tick() {
    requestAnimationFrame(tick);
    if (!visible || !labPanes.slam.classList.contains('active')) return;

    // Move along A* waypoints
    if (path.length) {
      const wp = path[0];
      const dx = wp.x - bot.x, dy = wp.y - bot.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.14) {
        path.shift();
        if (!path.length && autoExplore) pickRandomGoal();
      } else {
        bot.angle = Math.atan2(dy, dx);
        bot.x += (dx / dist) * bot.speed;
        bot.y += (dy / dist) * bot.speed;
      }
    } else if (autoExplore) {
      pickRandomGoal();
    }

    scanLidar();

    // Render RViz2 Occupancy Grid
    ctx.fillStyle = '#050a10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let knownFree = 0, totalFree = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!walls[r][c]) totalFree++;
        const x = c * CELL, y = r * CELL;
        if (seen[r][c] === 1) {
          knownFree++;
          ctx.fillStyle = '#0b1e29';
          ctx.fillRect(x, y, CELL, CELL);
        } else if (seen[r][c] === 2) {
          ctx.fillStyle = '#14532d';
          ctx.fillRect(x, y, CELL, CELL);
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
        } else if (walls[r][c]) {
          ctx.fillStyle = '#0f1722';
          ctx.fillRect(x, y, CELL, CELL);
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
        ctx.strokeRect(x, y, CELL, CELL);
      }
    }

    // Laser rays
    ctx.save();
    for (const ray of rays) {
      ctx.beginPath();
      ctx.moveTo(bot.x * CELL, bot.y * CELL);
      ctx.lineTo(ray.x * CELL, ray.y * CELL);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (ray.hit) {
        ctx.fillStyle = '#34d399';
        ctx.fillRect(ray.x * CELL - 2, ray.y * CELL - 2, 4, 4);
      }
    }
    ctx.restore();

    // Planned A* path (/plan)
    if (path.length) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bot.x * CELL, bot.y * CELL);
      path.forEach((p) => ctx.lineTo(p.x * CELL, p.y * CELL));
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();
    }

    // Nav2 Goal Marker
    if (goal) {
      const gx = (goal.c + 0.5) * CELL, gy = (goal.r + 0.5) * CELL;
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gx, gy, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // A2Bot Rover
    ctx.save();
    ctx.translate(bot.x * CELL, bot.y * CELL);
    ctx.rotate(bot.angle);
    ctx.fillStyle = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#050a10';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.stroke();
    ctx.restore();

    const cov = totalFree ? Math.round((knownFree / totalFree) * 100) : 0;
    hudLeft.innerHTML = `TOPIC: <strong>/scan</strong> (72 rays) &bull; <strong>/map</strong> COVERAGE: <strong>${cov}%</strong>`;
    hudRight.innerHTML = `NAV2 /plan: <strong>${path.length}</strong> waypoints`;
  }
  requestAnimationFrame(tick);
})();

/* ------------------------------------------------------------
   3. LIVE MCP PROTOCOL INSPECTOR (reliable-mcp-server)
   ------------------------------------------------------------ */
(function initMcpInspector() {
  const input = document.getElementById('mcp-query-input');
  const runBtn = document.getElementById('mcp-run-btn');
  const rpcOut = document.getElementById('mcp-rpc-out');
  const sqlOut = document.getElementById('mcp-sql-out');
  const resOut = document.getElementById('mcp-res-out');
  const s1 = document.getElementById('mcp-stage-1');
  const s2 = document.getElementById('mcp-stage-2');
  const s3 = document.getElementById('mcp-stage-3');
  const metaBar = document.getElementById('mcp-meta-bar');
  if (!input || !runBtn) return;

  const DB = [
    { id: 'U1', name: 'Reliable Read-Only MCP Server', tags: ['python', 'mcp', 'sqlite', 'pydantic', 'ai'], summary: 'SQLite mode=ro + PRAGMA query_only=ON + rate limiting + CI.' },
    { id: 'U2', name: 'Sky-Racer Micro-Quadcopter', tags: ['esp32', 'kicad', 'pcb', 'drone', 'betaflight'], summary: 'XIAO ESP32-S3 + ESP32-C3 ESP-NOW + 5V boost PCB + 98g frame.' },
    { id: 'U3', name: 'A2Bot Educational ROS 2 Fleet', tags: ['ros2', 'ros 2', 'robotics', 'kicad', 'rpi4', 'a2tech'], summary: '15-unit ROS 2 Humble fleet (RPi 4 + Arduino Nano, 12V/5V power).' },
    { id: 'U4', name: 'Smart Ventilation System (IDP)', tags: ['esp32', 'kicad', 'pcb', 'bme680', 'solar', 'mosfet'], summary: 'Isolated MOSFET fan drivers, LM2596 5V buck, 6V solar + CN3304 BMS.' },
    { id: 'U5', name: 'Optical Fiber RI Sensor (FYP)', tags: ['otdr', 'optics', 'fresnel', 'matlab', 'utm'], summary: 'OTDR Fresnel reflection sensor for 1.46-1.80 high-RI oil liquids.' },
    { id: 'U7', name: 'AI Business Data Assistant', tags: ['fastapi', 'python', 'gemini', 'ai', 'api'], summary: '5-endpoint FastAPI catalog + Google Gemini function calling.' },
    { id: 'U8', name: '24V Magnetic Sensor Board (AMR)', tags: ['24v', 'kicad', 'pcb', 'amr', 'rs485', 'modbus'], summary: '24V industrial KiCad PCB, PIC18F46K22, 16-ch Hall array, MAX485.' },
    { id: 'U9', name: 'ROBOCON Autocar Robot', tags: ['stm32', 'pcb', 'l293d', 'robotics', 'embedded'], summary: 'STM32 Blue Pill + zero-jumper L293D/LM324N driver PCBs.' }
  ];

  let reqId = 100;
  let tokens = 20;

  function executeMcp(rawQuery) {
    const q = (rawQuery || '').trim();
    if (!q) return;
    reqId++;
    tokens = Math.max(1, tokens - 1);
    const low = q.toLowerCase();
    const isInjection = /(drop\s+table|delete\s+from|insert\s+into|update\s+|alter\s+|;--)/i.test(q);

    [s1, s2, s3].forEach((el) => el.classList.remove('lit', 'blocked'));

    // Stage 1: JSON-RPC 2.0 Request
    const toolName = isInjection ? 'execute_readonly_sql' : 'search_engineering_portfolio';
    const rpcPayload = {
      jsonrpc: '2.0',
      id: reqId,
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: isInjection ? { sql: q } : { query: q, limit: 3 }
      }
    };
    rpcOut.textContent = JSON.stringify(rpcPayload, null, 2);
    s1.classList.add('lit');

    // Stage 2: Driver-Level Read-Only SQLite Guard
    setTimeout(() => {
      if (isInjection) {
        sqlOut.textContent =
`# Connection: file:portfolio.db?mode=ro (URI)
# Guard: PRAGMA query_only = ON;
# Validator: Pydantic v2 QuerySchema

[BLOCKED] Write/DDL statement rejected before execution:
  "${q}"

Error: ReadOnlyViolationError
Rule: Only parameterized SELECT allowed.`;
        s2.classList.add('blocked');
      } else {
        const safeTerm = low.replace(/[^a-z0-9. ]/g, '').slice(0, 32);
        sqlOut.textContent =
`# Connection: file:portfolio.db?mode=ro (URI)
# Guard: PRAGMA query_only = ON;
# Validator: Pydantic v2 OK

SELECT id, name, summary
FROM projects
WHERE tags LIKE :q OR summary LIKE :q
LIMIT :limit;

-- params: { "q": "%${safeTerm}%", "limit": 3 }`;
        s2.classList.add('lit');
      }
    }, 180);

    // Stage 3: Structured Response
    setTimeout(() => {
      const ms = (0.9 + Math.random() * 1.4).toFixed(2);
      if (isInjection) {
        resOut.textContent = JSON.stringify({
          jsonrpc: '2.0',
          id: reqId,
          error: {
            code: -32001,
            message: 'READ_ONLY_VIOLATION: Mutating SQL blocked by Pydantic + SQLite mode=ro.',
            audit_logged: true
          }
        }, null, 2);
        s3.classList.add('blocked');
        metaBar.innerHTML = `STATUS: <strong style="color:#f87171;">403 BLOCKED</strong> &bull; LATENCY: <strong>${ms} ms</strong> &bull; RATE LIMIT: <strong>${tokens}/20</strong> &bull; MODE: <strong>READ_ONLY</strong>`;
      } else {
        const words = low.split(/\s+/).filter((w) => w.length > 1);
        let hits = DB.filter((row) => {
          const hay = (row.name + ' ' + row.tags.join(' ') + ' ' + row.summary).toLowerCase();
          return words.some((w) => hay.includes(w));
        }).slice(0, 3);
        if (!hits.length) hits = DB.slice(0, 2);

        resOut.textContent = JSON.stringify({
          jsonrpc: '2.0',
          id: reqId,
          result: {
            isError: false,
            matches: hits.length,
            records: hits.map(({ id, name, summary }) => ({ id, name, summary }))
          }
        }, null, 2);
        s3.classList.add('lit');
        metaBar.innerHTML = `STATUS: <strong>200 OK</strong> &bull; LATENCY: <strong>${ms} ms</strong> &bull; RATE LIMIT: <strong>${tokens}/20</strong> &bull; SCHEMA: <strong>Pydantic v2 VALID</strong>`;
      }
    }, 360);
  }

  runBtn.addEventListener('click', () => executeMcp(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') executeMcp(input.value); });
  document.querySelectorAll('[data-mcp-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.getAttribute('data-mcp-q');
      input.value = q;
      executeMcp(q);
    });
  });

  executeMcp('24V KiCad PCB');
})();

/* ------------------------------------------------------------
   4. INTERACTIVE OTDR OPTICAL FIBER LIQUID LAB (FYP TWIN)
   ------------------------------------------------------------ */
(function initOtdrLab() {
  const canvas = document.getElementById('otdr-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const slider = document.getElementById('otdr-ri-slider');
  const mRi = document.getElementById('otdr-m-ri');
  const mRefl = document.getElementById('otdr-m-refl');
  const mRl = document.getElementById('otdr-m-rl');
  const mRegime = document.getElementById('otdr-m-regime');
  const vialBtns = document.querySelectorAll('[data-vial-ri]');

  const N_CORE = 1.4682; // SMF-28 silica core @ 1550 nm
  let targetRi = 1.510;
  let curRi = 1.510;
  let liquidColor = '#d97706';
  let liquidName = 'Engine Oil';
  let pulsePhase = 0;
  let visible = true;

  function selectVial(ri, color, name) {
    targetRi = ri;
    liquidColor = color;
    liquidName = name;
    slider.value = ri.toFixed(3);
  }

  vialBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      vialBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectVial(
        parseFloat(btn.getAttribute('data-vial-ri')),
        btn.getAttribute('data-vial-color'),
        btn.getAttribute('data-vial-name')
      );
    });
  });

  slider.addEventListener('input', () => {
    vialBtns.forEach((b) => b.classList.remove('active'));
    targetRi = parseFloat(slider.value);
    liquidName = targetRi >= 1.46 ? 'Custom High-RI Oil' : 'Custom Sample';
    liquidColor = targetRi >= 1.46 ? '#f59e0b' : '#38bdf8';
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas);
  }

  function render() {
    requestAnimationFrame(render);
    if (!visible || !labPanes.otdr.classList.contains('active')) return;

    curRi += (targetRi - curRi) * 0.14;
    const R = Math.pow((N_CORE - curRi) / (N_CORE + curRi), 2);
    const rlDb = -10 * Math.log10(Math.max(R, 1e-6));

    mRi.textContent = `${curRi.toFixed(3)} (${liquidName})`;
    mRefl.textContent = `${(R * 100).toFixed(3)} %`;
    mRl.textContent = rlDb > 58 ? '> 58 dB (Index Match)' : `${rlDb.toFixed(2)} dB`;
    if (Math.abs(curRi - N_CORE) < 0.015) mRegime.textContent = 'Index-Matched Null';
    else if (curRi >= 1.46) mRegime.textContent = 'Target High-RI Oil (1.46–1.80)';
    else mRegime.textContent = 'Low-RI Reference';

    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#050a10';
    ctx.fillRect(0, 0, w, h);

    // LEFT PANEL: Optical Fiber Probe & Liquid Vial
    const splitX = 270;
    ctx.strokeStyle = '#1e2d3d';
    ctx.beginPath(); ctx.moveTo(splitX, 0); ctx.lineTo(splitX, h); ctx.stroke();

    const vx = 72, vy = 135, vw = 126, vh = 132;
    // Liquid fill
    ctx.save();
    ctx.fillStyle = liquidColor;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(vx + 4, vy + 24, vw - 8, vh - 28);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = liquidColor;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(vx + 4, vy + 24); ctx.lineTo(vx + vw - 4, vy + 24); ctx.stroke();
    ctx.restore();

    // Glass beaker outline
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(vx, vy, vw, vh);

    // Silica fiber probe dipped into liquid
    const fx = vx + vw / 2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(fx, 18); ctx.lineTo(fx, vy + 66); ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, 18); ctx.lineTo(fx, vy + 66); ctx.stroke();

    // Animated 1550 nm pulse down & Fresnel reflection back up
    if (!REDUCED) pulsePhase = (pulsePhase + 0.025) % 2;
    const tipY = vy + 66;
    if (pulsePhase < 1) {
      const py = 20 + pulsePhase * (tipY - 20);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(fx, py, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      const py = tipY - (pulsePhase - 1) * (tipY - 20);
      const glowR = Math.min(1, Math.sqrt(R) * 6);
      ctx.fillStyle = `rgba(52, 211, 153, ${0.2 + glowR * 0.8})`;
      ctx.beginPath(); ctx.arc(fx, py, 3 + glowR * 4, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#9aa7b8';
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText('SMF-28 (n=1.468)', vx + 8, 36);
    ctx.fillText(liquidName, vx + 8, vy + vh + 20);

    // RIGHT PANEL: Live OTDR Trace (dB vs Distance km)
    const ox = splitX + 26, oy = 26, ow = w - ox - 24, oh = h - 62;
    ctx.strokeStyle = '#112233';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const gx = ox + (i / 6) * ow;
      ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + oh); ctx.stroke();
    }
    for (let j = 0; j <= 4; j++) {
      const gy = oy + (j / 4) * oh;
      ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox + ow, gy); ctx.stroke();
    }

    // Spike height derived directly from Fresnel Return Loss
    const spikeHeight = Math.max(0, Math.min(1, (55 - rlDb) / 42)) * (oh * 0.56);

    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#34d399';

    for (let px = 0; px <= ow; px += 2) {
      const frac = px / ow; // 0 .. 2.0 km
      let y;
      if (frac < 0.06) {
        // Launch connector pulse
        const launch = Math.exp(-Math.pow((frac - 0.025) * 65, 2)) * (oh * 0.45);
        y = oy + oh * 0.52 - launch;
      } else if (frac < 0.62) {
        // Fiber Rayleigh backscatter (-0.2 dB/km slope)
        const noise = (Math.sin(px * 0.7 + pulsePhase * 8) * 1.4);
        y = oy + oh * 0.52 + frac * 28 + noise;
      } else if (frac < 0.68) {
        // End-face Fresnel reflection spike at 1.25 km
        const peak = Math.exp(-Math.pow((frac - 0.64) * 95, 2)) * spikeHeight;
        y = oy + oh * 0.52 + 0.62 * 28 - peak;
      } else {
        // Post-fiber noise floor
        const nf = Math.sin(px * 1.3 + pulsePhase * 12) * 3.5;
        y = oy + oh * 0.88 + nf;
      }
      px === 0 ? ctx.moveTo(ox + px, y) : ctx.lineTo(ox + px, y);
    }
    ctx.stroke();
    ctx.restore();

    // Axis & spike labels
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText('OTDR TRACE (1550 nm) — Power (dB) vs Distance', ox, oy - 8);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`Fresnel Peak @ 1.25 km (${rlDb > 58 ? 'NULL' : '-' + rlDb.toFixed(1) + ' dB'})`, ox + ow * 0.44, oy + oh * 0.52 - spikeHeight - 10);
    ctx.fillStyle = '#64748b';
    ctx.fillText('0.0 km', ox, oy + oh + 18);
    ctx.fillText('1.25 km (Probe Tip)', ox + ow * 0.54, oy + oh + 18);
    ctx.fillText('2.0 km', ox + ow - 38, oy + oh + 18);
  }
  requestAnimationFrame(render);
})();

/* ------------------------------------------------------------
   5. BONUS: LIVE MIC FFT SPECTRUM TAB IN EXISTING OSCILLOSCOPE
   ------------------------------------------------------------ */
(function initMicFftTab() {
  const modeBar = document.querySelector('[aria-label="Oscilloscope Modes"]');
  const scopeFrame = document.querySelector('.scope-frame');
  const scopeCanvas = document.getElementById('scope-canvas');
  const sandboxShell = document.querySelector('.sandbox-shell');
  const modeLabel = document.getElementById('scope-mode-label');
  const metricsLabel = document.getElementById('scope-metrics');
  if (!modeBar || !scopeFrame || !scopeCanvas || !sandboxShell) return;

  const fftBtn = document.createElement('button');
  fftBtn.type = 'button';
  fftBtn.className = 'filter-btn';
  fftBtn.textContent = '🎙️ Mic FFT Spectrum';
  modeBar.appendChild(fftBtn);

  const fftCanvas = document.createElement('canvas');
  fftCanvas.width = 960;
  fftCanvas.height = 270;
  fftCanvas.style.display = 'none';
  scopeFrame.appendChild(fftCanvas);
  const fCtx = fftCanvas.getContext('2d');

  const ctrlFft = document.createElement('div');
  ctrlFft.style.display = 'none';
  ctrlFft.innerHTML = `
    <div class="scope-actions">
      <button class="action-btn" id="fft-mic-toggle" type="button">🎙️ Enable Live Microphone</button>
      <span class="section-sub" id="fft-status">Showing synthesized harmonic demo — click to use real mic (audio stays 100% local)</span>
    </div>`;
  sandboxShell.appendChild(ctrlFft);

  const micToggle = ctrlFft.querySelector('#fft-mic-toggle');
  const fftStatus = ctrlFft.querySelector('#fft-status');

  let fftActive = false;
  let audioCtx = null, analyser = null, micStream = null, freqData = null;
  let demoT = 0;

  function stopMic() {
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
    analyser = null; freqData = null;
    micToggle.textContent = '🎙️ Enable Live Microphone';
    fftStatus.textContent = 'Showing synthesized harmonic demo — click to use real mic (audio stays 100% local)';
  }

  async function toggleMic() {
    if (micStream) { stopMic(); return; }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const src = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      micToggle.textContent = '⏹ Stop Microphone';
      fftStatus.textContent = 'LIVE MIC ACTIVE — clap, hum, or speak to watch frequency bins react!';
    } catch {
      fftStatus.textContent = 'Microphone permission declined — running synthesized FFT sweep instead.';
    }
  }

  micToggle.addEventListener('click', toggleMic);

  fftBtn.addEventListener('click', () => {
    document.querySelectorAll('[data-scope-mode]').forEach((b) => b.classList.remove('active'));
    fftBtn.classList.add('active');
    ['ctrl-pid', 'ctrl-pwm', 'ctrl-adc'].forEach((id) => {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    scopeCanvas.style.display = 'none';
    fftCanvas.style.display = 'block';
    ctrlFft.style.display = 'block';
    fftActive = true;
  });

  document.querySelectorAll('[data-scope-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      fftActive = false;
      fftBtn.classList.remove('active');
      stopMic();
      fftCanvas.style.display = 'none';
      ctrlFft.style.display = 'none';
      scopeCanvas.style.display = 'block';
    });
  });

  function drawFft() {
    requestAnimationFrame(drawFft);
    if (!fftActive) return;

    const w = fftCanvas.width, h = fftCanvas.height;
    fCtx.fillStyle = '#04100a'; fCtx.fillRect(0, 0, w, h);
    fCtx.strokeStyle = '#0d2b1e'; fCtx.lineWidth = 1;
    for (let x = 0; x <= w; x += 60) { fCtx.beginPath(); fCtx.moveTo(x, 0); fCtx.lineTo(x, h); fCtx.stroke(); }
    for (let y = 0; y <= h; y += 45) { fCtx.beginPath(); fCtx.moveTo(0, y); fCtx.lineTo(w, y); fCtx.stroke(); }

    const bins = 64;
    const barW = (w - 40) / bins;
    let peakVal = 0, peakBin = 0;

    if (analyser && freqData) analyser.getByteFrequencyData(freqData);
    else demoT += 0.045;

    for (let i = 0; i < bins; i++) {
      let val;
      if (analyser && freqData) {
        val = freqData[i];
      } else {
        const center = 14 + Math.sin(demoT) * 10;
        const harm = 34 + Math.cos(demoT * 1.4) * 8;
        val = Math.min(255, Math.exp(-Math.pow((i - center) / 4, 2)) * 210 + Math.exp(-Math.pow((i - harm) / 5, 2)) * 135 + 18);
      }
      if (val > peakVal) { peakVal = val; peakBin = i; }

      const bh = (val / 255) * (h - 44);
      const x = 20 + i * barW;
      const y = h - 22 - bh;
      fCtx.fillStyle = i === peakBin ? '#38bdf8' : '#34d399';
      fCtx.fillRect(x + 1, y, Math.max(2, barW - 3), bh);
    }

    const sr = audioCtx ? audioCtx.sampleRate : 44100;
    const peakHz = Math.round((peakBin * (sr / 2)) / 128);
    if (modeLabel) modeLabel.textContent = analyser ? 'CH4: REAL-TIME WEB AUDIO FFT (256-PT)' : 'CH4: SYNTHESIZED HARMONIC FFT DEMO';
    if (metricsLabel) metricsLabel.textContent = `PEAK FREQ: ${peakHz} Hz  |  LEVEL: ${Math.round((peakVal / 255) * 100)}%`;
  }
  requestAnimationFrame(drawFft);
})();
