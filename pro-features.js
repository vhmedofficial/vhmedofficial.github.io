/* ==========================================================================
   PRO FEATURES — Pure Vanilla JS
   1. Live GitHub + npm Telemetry Bar (cached + graceful fallback)
   2. Ctrl+K Command Palette & Interactive npx vhmedofficial Mini-Terminal
   3. Drag-and-Drop Hardware / ROS 2 Pipeline Builder (dnd-kit inspired)
   4. Multi-Agent Hardware Diagnostic Tree & Context Map (affectUI inspired)
   ========================================================================== */
(() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const setNum = (el, val) => {
    if (!el) return;
    if (window.VHOdometer) window.VHOdometer.set(el, String(val));
    else el.textContent = String(val);
  };
  const sfx = (kind) => window.VHSfx?.[kind]?.();

  /* ────────────────────────────────────────────────────────────────────────
     FEATURE 1: LIVE GITHUB + NPM TELEMETRY BAR
     ──────────────────────────────────────────────────────────────────────── */
  function initTelemetryBar() {
    const toolsSec = document.getElementById('tools');
    const labsRoot = document.getElementById('pro-labs-root');
    const bar = document.createElement('div');
    bar.className = 'vh-tele-bar';
    bar.setAttribute('aria-label', 'Live GitHub and npm telemetry');
    bar.innerHTML = `
      <div class="vh-tele-item">
        <span class="vh-tele-k"><span class="vh-live-dot"></span>GitHub Repos</span>
        <span class="vh-tele-v" id="vh-stat-repos">16</span>
        <span class="vh-tele-sub">@vhmedofficial • Public</span>
      </div>
      <div class="vh-tele-item">
        <span class="vh-tele-k"><span class="vh-live-dot"></span>npm Weekly DL</span>
        <span class="vh-tele-v" id="vh-stat-npm">355</span>
        <span class="vh-tele-sub" id="vh-stat-npmver">npx vhmedofficial • v1.0.1</span>
      </div>
      <div class="vh-tele-item">
        <span class="vh-tele-k"><span class="vh-live-dot"></span>Latest Activity</span>
        <span class="vh-tele-v" id="vh-stat-repo-name">vhmedofficial.github.io</span>
        <span class="vh-tele-sub" id="vh-stat-ago">Live GitHub API</span>
      </div>
      <div class="vh-tele-item">
        <span class="vh-tele-k"><span class="vh-live-dot"></span>Quick Palette</span>
        <span class="vh-tele-v" style="cursor:pointer;color:#38bdf8;" id="vh-tele-open-cmd">Ctrl + K</span>
        <span class="vh-tele-sub">Jump, search, or run CLI</span>
      </div>
    `;

    if (toolsSec) {
      const head = toolsSec.querySelector('.section-head');
      if (head && head.nextSibling) toolsSec.insertBefore(bar, head.nextSibling);
      else toolsSec.prepend(bar);
    } else if (labsRoot) {
      labsRoot.parentNode.insertBefore(bar, labsRoot);
    } else {
      return;
    }

    bar.querySelector('#vh-tele-open-cmd').addEventListener('click', () => window.VHCommand?.open('search'));

    const CACHE_KEY = 'vh_live_telemetry_v1';
    const applyData = (d) => {
      setNum(bar.querySelector('#vh-stat-repos'), d.repos ?? 16);
      setNum(bar.querySelector('#vh-stat-npm'), d.npmDownloads ?? 355);
      bar.querySelector('#vh-stat-npmver').textContent = `npx vhmedofficial • v${d.npmVersion || '1.0.1'}`;
      if (d.lastRepo) bar.querySelector('#vh-stat-repo-name').textContent = d.lastRepo;
      if (d.lastAgo) bar.querySelector('#vh-stat-ago').textContent = d.lastAgo;
    };

    const relTime = (iso) => {
      const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
      if (mins < 60) return `Pushed ${mins}m ago`;
      const hrs = Math.round(mins / 60);
      if (hrs < 48) return `Pushed ${hrs}h ago`;
      return `Pushed ${Math.round(hrs / 24)}d ago`;
    };

    const fetchLive = async () => {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
          applyData(cached.data);
          return;
        }
      } catch {}

      const data = { repos: 16, npmDownloads: 355, npmVersion: '1.0.1', lastRepo: 'vhmedofficial.github.io', lastAgo: 'Cached snapshot' };
      const [ghUser, ghEvents, npmDl, npmMeta] = await Promise.allSettled([
        fetch('https://api.github.com/users/vhmedofficial').then((r) => r.ok ? r.json() : null),
        fetch('https://api.github.com/users/vhmedofficial/events/public?per_page=8').then((r) => r.ok ? r.json() : null),
        fetch('https://api.npmjs.org/downloads/point/last-week/vhmedofficial').then((r) => r.ok ? r.json() : null),
        fetch('https://registry.npmjs.org/vhmedofficial/latest').then((r) => r.ok ? r.json() : null)
      ]);

      if (ghUser.status === 'fulfilled' && ghUser.value?.public_repos) data.repos = ghUser.value.public_repos;
      if (ghEvents.status === 'fulfilled' && Array.isArray(ghEvents.value)) {
        const push = ghEvents.value.find((e) => e.type === 'PushEvent') || ghEvents.value[0];
        if (push?.repo?.name) {
          data.lastRepo = push.repo.name.replace('vhmedofficial/', '');
          data.lastAgo = relTime(push.created_at);
        }
      }
      if (npmDl.status === 'fulfilled' && typeof npmDl.value?.downloads === 'number') data.npmDownloads = npmDl.value.downloads;
      if (npmMeta.status === 'fulfilled' && npmMeta.value?.version) data.npmVersion = npmMeta.value.version;

      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch {}
      applyData(data);
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          fetchLive();
        }
      }, { threshold: 0.15 });
      io.observe(bar);
    } else {
      fetchLive();
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
     FEATURE 2: CTRL+K COMMAND PALETTE & LIVE NPX TERMINAL
     ──────────────────────────────────────────────────────────────────────── */
  function initCommandPalette() {
    const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || '');
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'vh-cmd-fab';
    fab.innerHTML = `<span>CMD</span><span class="vh-kbd">${isMac ? '⌘K' : 'Ctrl+K'}</span>`;
    document.body.appendChild(fab);

    const backdrop = document.createElement('div');
    backdrop.className = 'vh-cmd-backdrop';
    backdrop.innerHTML = `
      <div class="vh-cmd-modal" role="dialog" aria-modal="true" aria-label="Command palette">
        <div class="vh-cmd-top">
          <span style="color:#38bdf8;font-weight:700;">&gt;_</span>
          <input class="vh-cmd-input" id="vh-cmd-q" type="text" placeholder="Jump to lab, project, CV, or type '>' for terminal..." autocomplete="off" />
          <div class="vh-cmd-mode">
            <button type="button" data-m="search" class="active">Search</button>
            <button type="button" data-m="term">CLI</button>
          </div>
        </div>
        <div class="vh-cmd-list" id="vh-cmd-list"></div>
        <div class="vh-term-body" id="vh-term-body" style="display:none;">
          <pre class="vh-term-out" id="vh-term-out"></pre>
          <div class="vh-term-prompt">
            <span style="color:#34d399;font-weight:700;">vhmed@lab:~$</span>
            <input id="vh-term-in" type="text" placeholder="try: npx vhmedofficial | whoami | stack | projects | help" autocomplete="off" />
          </div>
        </div>
        <div class="vh-cmd-foot">
          <span>↑↓ Navigate • Enter Run • Esc Close</span>
          <span>vhmedofficial CLI v1.0.1</span>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const qIn = backdrop.querySelector('#vh-cmd-q');
    const listEl = backdrop.querySelector('#vh-cmd-list');
    const termBody = backdrop.querySelector('#vh-term-body');
    const termOut = backdrop.querySelector('#vh-term-out');
    const termIn = backdrop.querySelector('#vh-term-in');
    const modeBtns = backdrop.querySelectorAll('.vh-cmd-mode button');

    const scrollToEl = (sel) => {
      const el = document.querySelector(sel);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const COMMANDS = [
      { title: 'Run npx vhmedofficial (Live Terminal Card)', tag: 'CLI', kw: 'npx terminal card cli npm', run: () => { setMode('term'); runCli('npx vhmedofficial'); return true; } },
      { title: 'Jump: Drag-and-Drop Hardware & ROS 2 Pipeline', tag: 'LAB', kw: 'dnd pipeline hardware ros2 power buck', run: () => scrollToEl('#pro-pipeline-card') },
      { title: 'Jump: Multi-Agent Hardware Diagnostic Tree', tag: 'AI LAB', kw: 'agent tree diagnostic context map affectui fs1b', run: () => scrollToEl('#pro-agent-card') },
      { title: 'Jump: MCP Protocol & Guardrail Inspector', tag: 'MCP', kw: 'mcp sqlite guardrail sql trace waterfall', run: () => scrollToEl('#mcp-agent-root') },
      { title: 'Jump: Engineering Labs (SLAM, OTDR, Web Serial)', tag: 'LABS', kw: 'labs rviz2 otdr oscilloscope serial', run: () => scrollToEl('#labs') },
      { title: 'Jump: Open-Source Tools & CLI', tag: 'TOOLS', kw: 'tools calculator action dotfiles interview', run: () => scrollToEl('#tools') },
      { title: 'Jump: 3D CAD Workbench', tag: '3D', kw: '3d cad stl drone explode threejs', run: () => scrollToEl('#workbench, #cad, canvas') },
      { title: 'Launch: EE & PCB Workbench Calculator', tag: 'WEB APP', kw: 'calc ipc2221 lipo lm2596 gpa', run: () => window.open('https://vhmedofficial.github.io/ee-workbench-calc/', '_blank', 'noopener') },
      { title: 'Download: Resume / CV (PDF)', tag: 'PDF', kw: 'cv resume pdf download', run: () => window.open('./CV.pdf', '_blank', 'noopener') },
      { title: 'Open: GitHub Profile (@vhmedofficial)', tag: 'LINK', kw: 'github repos code', run: () => window.open('https://github.com/vhmedofficial', '_blank', 'noopener') },
      { title: 'Copy Command: npx vhmedofficial', tag: 'COPY', kw: 'copy clipboard npm', run: () => { navigator.clipboard?.writeText('npx vhmedofficial'); sfx('ok'); } },
      { title: 'Toggle Tactile Hardware SFX', tag: 'AUDIO', kw: 'sound audio sfx mute click', run: () => document.querySelector('.ui-sfx-fab')?.click() }
    ];

    let mode = 'search';
    let filtered = COMMANDS;
    let selIdx = 0;

    function setMode(next) {
      mode = next;
      modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.m === mode));
      listEl.style.display = mode === 'search' ? 'block' : 'none';
      termBody.style.display = mode === 'term' ? 'block' : 'none';
      if (mode === 'term') {
        if (!termOut.textContent) runCli('npx vhmedofficial');
        setTimeout(() => termIn.focus(), 20);
      } else {
        setTimeout(() => qIn.focus(), 20);
      }
    }

    function renderList() {
      const q = qIn.value.trim().toLowerCase();
      if (q.startsWith('>')) {
        qIn.value = '';
        setMode('term');
        return;
      }
      filtered = !q ? COMMANDS : COMMANDS.filter((c) => `${c.title} ${c.tag} ${c.kw}`.toLowerCase().includes(q));
      selIdx = Math.min(selIdx, Math.max(0, filtered.length - 1));
      listEl.innerHTML = filtered.length
        ? filtered.map((c, i) => `
          <button class="vh-cmd-item${i === selIdx ? ' selected' : ''}" data-i="${i}" type="button">
            <span>${esc(c.title)}</span>
            <span class="vh-cmd-tag">${esc(c.tag)}</span>
          </button>`).join('')
        : '<div style="padding:14px;color:#8b949e;font-size:0.78rem;">No matching commands — switch to CLI tab to run shell commands.</div>';

      listEl.querySelectorAll('.vh-cmd-item').forEach((btn) => {
        btn.addEventListener('click', () => execIdx(Number(btn.dataset.i)));
      });
    }

    function execIdx(i) {
      const cmd = filtered[i];
      if (!cmd) return;
      sfx('click');
      const keepOpen = cmd.run();
      if (!keepOpen) close();
    }

    function runCli(raw) {
      const cmd = raw.trim();
      if (!cmd) return;
      const l = cmd.toLowerCase();
      let out = '';
      if (l === 'clear') { termOut.textContent = ''; return; }
      else if (l === 'help') {
        out = 'Available commands:\n  npx vhmedofficial  — display interactive terminal card\n  whoami             — engineering profile summary\n  stack              — hardware, robotics & AI stack\n  projects           — flagship open-source links\n  sfx                — toggle tactile click audio\n  cv                 — open CV.pdf\n  clear              — clear console';
      } else if (l === 'npx vhmedofficial' || l === 'card') {
        out = [
          '╭──────────────────────────────────────────────────────────────╮',
          '│  AHMED MONTASER MOHAMED OSMAN   ● Junior EE @ A2TECH | UTM   │',
          '├──────────────────────────────────────────────────────────────┤',
          '│  Hardware:  KiCad PCBs, ESP32-S3/C3, STM32, 24V AMR, OTDR    │',
          '│  Robotics:  ROS 2 Humble/Jazzy, A2Bot Fleet, Gazebo, CAD     │',
          '│  AI / API:  Python, FastAPI, MCP SDK v2, Gemini, SQLite RO   │',
          '├──────────────────────────────────────────────────────────────┤',
          '│  Web:       https://vhmedofficial.github.io/                 │',
          '│  GitHub:    https://github.com/vhmedofficial                 │',
          '│  npm:       npx vhmedofficial (v1.0.1)                       │',
          '╰──────────────────────────────────────────────────────────────╯'
        ].join('\n');
      } else if (l === 'whoami') {
        out = 'Ahmed Montaser — Electrical Engineering student @ UTM & Junior EE @ A2TECH Sdn. Bhd.\nFocus: Embedded firmware, KiCad PCB design, ROS 2 autonomous mobile robots, OTDR fiber sensors, and zero-trust MCP AI tooling.';
      } else if (l === 'stack') {
        out = 'MCU/Embedded : STM32CubeIDE, ESP32-S3/C3, OpenCR, Arduino, CPLD/Quartus II\nEDA / CAD    : KiCad, LTspice, SolidWorks, CadQuery, OpenSCAD, Bambu Studio\nRobotics     : ROS 2 Humble/Jazzy, SLAM Toolbox, Nav2, Gazebo, RViz2\nSoftware/AI  : Python, FastAPI, C/C++, JavaScript, MCP SDK v2, SQLite';
      } else if (l === 'projects') {
        out = '• ee-workbench-calc        -> vhmedofficial.github.io/ee-workbench-calc/\n• oscilloscope-readme-action -> github.com/vhmedofficial/oscilloscope-readme-action (@v1)\n• reliable-mcp-server      -> github.com/vhmedofficial/reliable-mcp-server\n• sky-racer-drone          -> github.com/vhmedofficial/sky-racer-drone (98g custom PCB)';
      } else if (l === 'sfx') {
        document.querySelector('.ui-sfx-fab')?.click();
        out = `Tactile hardware SFX is now ${window.VHSfx?.isOn() ? 'ON' : 'OFF'}.`;
      } else if (l === 'cv') {
        window.open('./CV.pdf', '_blank', 'noopener');
        out = 'Opening ./CV.pdf...';
      } else {
        out = `Command not found: ${cmd}. Type "help" for available commands.`;
      }
      termOut.textContent += (termOut.textContent ? '\n\n' : '') + `$ ${cmd}\n${out}`;
      termBody.scrollTop = termBody.scrollHeight;
      sfx('ok');
    }

    function open(initialMode = 'search') {
      backdrop.classList.add('open');
      qIn.value = '';
      selIdx = 0;
      setMode(initialMode);
      renderList();
      sfx('click');
    }
    function close() {
      backdrop.classList.remove('open');
    }

    fab.addEventListener('click', () => open('search'));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    modeBtns.forEach((b) => b.addEventListener('click', () => { sfx('click'); setMode(b.dataset.m); }));
    qIn.addEventListener('input', () => { selIdx = 0; renderList(); });
    qIn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); selIdx = (selIdx + 1) % Math.max(1, filtered.length); renderList(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selIdx = (selIdx - 1 + filtered.length) % Math.max(1, filtered.length); renderList(); }
      else if (e.key === 'Enter') { e.preventDefault(); execIdx(selIdx); }
    });
    termIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runCli(termIn.value);
        termIn.value = '';
      }
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        backdrop.classList.contains('open') ? close() : open('search');
      } else if (e.key === 'Escape' && backdrop.classList.contains('open')) {
        close();
      }
    });

    window.VHCommand = { open, close };
  }

  /* ────────────────────────────────────────────────────────────────────────
     FEATURE 3: DRAG-AND-DROP HARDWARE & ROS 2 PIPELINE BUILDER
     ──────────────────────────────────────────────────────────────────────── */
  function buildPipelineCard(container) {
    const card = document.createElement('div');
    card.className = 'pro-shell';
    card.id = 'pro-pipeline-card';

    const PRESETS = {
      hw: [
        { id: 'psu', name: '24V LiFePO4 / Supply', role: 'Primary bus input (24.0 V DC)', metric: '24.0 V', enabled: true },
        { id: 'prot', name: 'PTC Fuse + TVS Diode', role: 'Overcurrent & inductive transient clamp', metric: '0.35 W', enabled: true },
        { id: 'buck', name: 'LM2596 Buck Regulator', role: 'Steps 24V bus -> 5.0V logic rail (82% eff)', metric: '5.0 V rail', enabled: true },
        { id: 'mcu', name: 'ESP32-S3 Controller', role: 'PWM gate control & sensor telemetry', metric: '0.18 A', enabled: true },
        { id: 'mosfet', name: 'Low-Side MOSFET + Flyback', role: 'IRLZ44N power stage & freewheeling diode', metric: '0.28 W', enabled: true },
        { id: 'load', name: '24V Fan / BLDC Actuator', role: 'High-current electromechanical load', metric: '1.80 A', enabled: true }
      ],
      ros: [
        { id: 'lidar', name: '2D LiDAR (/scan)', role: '360° laser rangefinder @ 10 Hz', metric: '4.2 ms', ms: 4.2, enabled: true },
        { id: 'odom', name: 'IMU + Wheel Encoders (/odom)', role: 'Differential drive pose fusion @ 50 Hz', metric: '1.8 ms', ms: 1.8, enabled: true },
        { id: 'slam', name: 'SLAM Toolbox (/map)', role: 'Online async 2D occupancy mapping', metric: '12.5 ms', ms: 12.5, enabled: true },
        { id: 'nav2', name: 'Nav2 Costmap & Planner', role: 'Global + local obstacle path planning', metric: '18.4 ms', ms: 18.4, enabled: true },
        { id: 'dds', name: 'Fast DDS Network Bridge', role: 'Multi-machine RPi4 <-> Workstation sync', metric: '2.1 ms', ms: 2.1, enabled: true },
        { id: 'base', name: 'OpenCR Base (/cmd_vel)', role: 'Closed-loop DYNAMIXEL velocity execution', metric: '3.5 ms', ms: 3.5, enabled: true }
      ]
    };

    let mode = 'hw';
    let nodes = structuredClone(PRESETS.hw);
    let dragIdx = null;

    card.innerHTML = `
      <div class="pro-head">
        <div class="pro-title">
          <span>Interactive Hardware &amp; ROS 2 Pipeline Builder</span>
          <span class="pro-pill">DRAG &amp; DROP • DRC LIVE</span>
        </div>
        <div class="pro-tabs">
          <button class="pro-btn active" data-pm="hw" type="button">24V Hardware Chain</button>
          <button class="pro-btn" data-pm="ros" type="button">ROS 2 Nav2 Stack</button>
          <button class="pro-btn" data-pm="reset" type="button">Reset Order</button>
        </div>
      </div>
      <div class="pipe-stats">
        <div class="pipe-stat"><small id="ps-k1">TOTAL POWER</small><strong id="ps-v1">0 W</strong></div>
        <div class="pipe-stat"><small id="ps-k2">BUS CURRENT</small><strong id="ps-v2">0 A</strong></div>
        <div class="pipe-stat"><small id="ps-k3">EFFICIENCY</small><strong id="ps-v3">0%</strong></div>
        <div class="pipe-stat"><small id="ps-k4">DRC STATUS</small><strong id="ps-v4" style="color:#34d399;">PASS</strong></div>
      </div>
      <div class="pipe-list" id="pipe-list"></div>
      <div class="pipe-drc" id="pipe-drc"></div>
    `;
    container.appendChild(card);

    const listEl = card.querySelector('#pipe-list');
    const drcEl = card.querySelector('#pipe-drc');

    function evaluate() {
      const active = nodes.filter((n) => n.enabled);
      const idx = (id) => active.findIndex((n) => n.id === id);

      if (mode === 'hw') {
        card.querySelector('#ps-k1').textContent = 'TOTAL POWER';
        card.querySelector('#ps-k2').textContent = 'BUS CURRENT';
        card.querySelector('#ps-k3').textContent = 'EFFICIENCY';
        card.querySelector('#ps-k4').textContent = 'DRC STATUS';

        const issues = [];
        let severity = 'ok';
        const iPsu = idx('psu'), iProt = idx('prot'), iBuck = idx('buck'), iMcu = idx('mcu'), iMos = idx('mosfet'), iLoad = idx('load');

        if (iPsu === -1) { issues.push('FAULT: 24V power source is bypassed — zero rail voltage.'); severity = 'fault'; }
        if (iBuck === -1 && iMcu !== -1) { issues.push('FAULT: LM2596 Buck disabled — feeding 24V directly into ESP32-S3 blows the regulator!'); severity = 'fault'; }
        if (iBuck !== -1 && iMcu !== -1 && iBuck > iMcu) { issues.push('FAULT: Ordering error — LM2596 Buck must sit upstream of ESP32-S3 to step 24V down to 5V.'); severity = 'fault'; }
        if (iMcu !== -1 && iMos !== -1 && iLoad !== -1 && iMos > iLoad) { issues.push('WARN: Low-side MOSFET driver placed after actuator load — check drain/source return path.'); if (severity === 'ok') severity = 'warn'; }
        if (iProt === -1 && iPsu !== -1) { issues.push('WARN: PTC Fuse + TVS Diode bypassed — board is unprotected against reverse polarity & inductive spikes.'); if (severity === 'ok') severity = 'warn'; }
        if (iPsu !== -1 && iProt !== -1 && iProt < iPsu) { issues.push('WARN: Protection stage sits before PSU input terminal.'); if (severity === 'ok') severity = 'warn'; }

        const hasPower = iPsu !== -1 && severity !== 'fault';
        const loadW = hasPower && iLoad !== -1 ? 24 * 1.8 : 0;
        const mcuW = hasPower && iMcu !== -1 ? 5 * 0.18 : 0;
        const lossW = hasPower ? (iBuck !== -1 ? mcuW * 0.22 : 0) + (iProt !== -1 ? 0.35 : 0) + (iMos !== -1 ? 0.28 : 0) : 0;
        const totalW = loadW + mcuW + lossW;
        const amps = hasPower ? totalW / 24 : 0;
        const eff = totalW > 0 ? ((loadW + mcuW) / totalW) * 100 : 0;

        setNum(card.querySelector('#ps-v1'), `${totalW.toFixed(1)} W`);
        setNum(card.querySelector('#ps-v2'), `${amps.toFixed(2)} A`);
        setNum(card.querySelector('#ps-v3'), `${eff.toFixed(1)}%`);

        const v4 = card.querySelector('#ps-v4');
        v4.textContent = severity === 'fault' ? 'FAULT' : severity === 'warn' ? 'WARN' : 'PASS';
        v4.style.color = severity === 'fault' ? '#f87171' : severity === 'warn' ? '#fbbf24' : '#34d399';

        drcEl.className = `pipe-drc${severity === 'ok' ? '' : ' ' + severity}`;
        drcEl.innerHTML = issues.length
          ? issues.map((x) => `• ${esc(x)}`).join('<br>')
          : '✓ Electrical Design Rule Check PASSED — 24V protection, LM2596 5V regulation, ESP32-S3 logic, and MOSFET low-side drive are sequenced cleanly.';
      } else {
        card.querySelector('#ps-k1').textContent = 'PIPELINE LATENCY';
        card.querySelector('#ps-k2').textContent = 'CONTROL RATE';
        card.querySelector('#ps-k3').textContent = 'ACTIVE NODES';
        card.querySelector('#ps-k4').textContent = 'TF2 TREE';

        const issues = [];
        let severity = 'ok';
        const iLidar = idx('lidar'), iOdom = idx('odom'), iSlam = idx('slam'), iNav = idx('nav2'), iBase = idx('base');

        if (iLidar === -1 && iSlam !== -1) { issues.push('FAULT: SLAM Toolbox enabled without /scan LiDAR topic.'); severity = 'fault'; }
        if (iOdom === -1 && (iSlam !== -1 || iNav !== -1)) { issues.push('FAULT: Missing /odom transform — TF2 chain (odom -> base_link) is broken.'); severity = 'fault'; }
        if (iSlam !== -1 && iNav !== -1 && iSlam > iNav) { issues.push('FAULT: Nav2 Planner executes before SLAM publishes /map -> odom transform.'); severity = 'fault'; }
        if (iBase === -1) { issues.push('WARN: OpenCR base controller bypassed — robot is in dry-run simulation only.'); if (severity === 'ok') severity = 'warn'; }
        if (iNav !== -1 && iBase !== -1 && iNav > iBase) { issues.push('WARN: /cmd_vel base node ordered ahead of Nav2 planner output.'); if (severity === 'ok') severity = 'warn'; }

        const totalMs = active.reduce((s, n) => s + (n.ms || 0), 0);
        const hz = totalMs > 0 ? Math.min(50, 1000 / totalMs) : 0;

        setNum(card.querySelector('#ps-v1'), `${totalMs.toFixed(1)} ms`);
        setNum(card.querySelector('#ps-v2'), `${hz.toFixed(1)} Hz`);
        setNum(card.querySelector('#ps-v3'), `${active.length}/${nodes.length}`);

        const v4 = card.querySelector('#ps-v4');
        v4.textContent = severity === 'fault' ? 'BROKEN' : severity === 'warn' ? 'DRY-RUN' : 'SYNCED';
        v4.style.color = severity === 'fault' ? '#f87171' : severity === 'warn' ? '#fbbf24' : '#34d399';

        drcEl.className = `pipe-drc${severity === 'ok' ? '' : ' ' + severity}`;
        drcEl.innerHTML = issues.length
          ? issues.map((x) => `• ${esc(x)}`).join('<br>')
          : '✓ ROS 2 TF2 & Topic Graph SYNCED — /scan + /odom feed SLAM Toolbox -> Nav2 -> /cmd_vel well within 20 Hz real-time budget.';
      }
    }

    function moveNode(from, to) {
      if (from === to || to < 0 || to >= nodes.length) return;
      const [item] = nodes.splice(from, 1);
      nodes.splice(to, 0, item);
      sfx('click');
      renderNodes();
    }

    function renderNodes() {
      listEl.innerHTML = nodes.map((n, i) => `
        <div class="pipe-node${n.enabled ? '' : ' disabled'}" draggable="true" data-i="${i}">
          <span class="pipe-grip" title="Drag to reorder">⋮⋮</span>
          <div class="pipe-meta">
            <strong>${i + 1}. ${esc(n.name)}</strong>
            <span>${esc(n.role)}</span>
          </div>
          <span class="pipe-metric">${esc(n.metric)}</span>
          <div class="pipe-ctrls">
            <button class="pipe-mini" data-act="up" data-i="${i}" type="button" title="Move up">↑</button>
            <button class="pipe-mini" data-act="dn" data-i="${i}" type="button" title="Move down">↓</button>
            <button class="pipe-mini${n.enabled ? '' : ' off'}" data-act="tog" data-i="${i}" type="button">${n.enabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>
      `).join('');

      listEl.querySelectorAll('.pipe-node').forEach((el) => {
        const i = Number(el.dataset.i);
        el.addEventListener('dragstart', (e) => {
          dragIdx = i;
          el.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        el.addEventListener('dragend', () => {
          el.classList.remove('dragging');
          listEl.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over'));
          dragIdx = null;
        });
        el.addEventListener('dragover', (e) => {
          e.preventDefault();
          el.classList.add('drag-over');
        });
        el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
        el.addEventListener('drop', (e) => {
          e.preventDefault();
          el.classList.remove('drag-over');
          if (dragIdx !== null) moveNode(dragIdx, i);
        });
      });

      listEl.querySelectorAll('.pipe-mini').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = Number(btn.dataset.i);
          const act = btn.dataset.act;
          if (act === 'up') moveNode(i, i - 1);
          else if (act === 'dn') moveNode(i, i + 1);
          else if (act === 'tog') {
            nodes[i].enabled = !nodes[i].enabled;
            sfx('click');
            renderNodes();
          }
        });
      });

      evaluate();
    }

    card.querySelectorAll('[data-pm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pm = btn.dataset.pm;
        sfx('click');
        if (pm === 'reset') {
          nodes = structuredClone(PRESETS[mode]);
        } else {
          mode = pm;
          nodes = structuredClone(PRESETS[mode]);
          card.querySelectorAll('[data-pm="hw"], [data-pm="ros"]').forEach((b) => b.classList.toggle('active', b.dataset.pm === mode));
        }
        renderNodes();
      });
    });

    renderNodes();
  }

  /* ────────────────────────────────────────────────────────────────────────
     FEATURE 4: MULTI-AGENT HARDWARE DIAGNOSTIC TREE & CONTEXT MAP
     ──────────────────────────────────────────────────────────────────────── */
  function buildAgentTreeCard(container) {
    const card = document.createElement('div');
    card.className = 'pro-shell';
    card.id = 'pro-agent-card';

    const CASES = {
      fs1b: {
        root: 'Orchestrator: Diagnose 24V Duct-Cleaner BLDC No-Spin Fault (FS-1B)',
        branches: [
          {
            agent: 'Power & Continuity Agent',
            ms: 142, tokens: 620,
            summary: 'Shorted motor harness leads + open phase winding on 24V sensorless BLDC',
            detail: 'Continuity check across U-V-W terminals returned infinite resistance on Phase W and 0.4 Ω short on damaged lead insulation. ESC over-current trip confirmed.'
          },
          {
            agent: 'Mechanical Routing Agent',
            ms: 118, tokens: 490,
            summary: 'Root cause identified: roller cable-routing pinch point',
            detail: 'Cable harness crossed unguarded roller pinch zone, shearing silicone jacket under repeated flex cycles. Recommended braided sleeve + rerouted strain relief.'
          },
          {
            agent: 'BOM & Replacement Agent (MCP RO)',
            ms: 94, tokens: 540,
            summary: 'Spec matched: 5065 270KV 24V BLDC drop-in replacement',
            detail: 'Queried read-only SQLite supplier catalog -> verified shaft torque, 24V KV match (6,480 RPM unloaded), and 18 AWG silicone lead upgrade.'
          }
        ],
        ctx: [
          { label: 'System Prompt', tokens: 820, color: '#38bdf8' },
          { label: 'MCP Tool Schemas', tokens: 1140, color: '#818cf8' },
          { label: 'Telemetry & Meter Logs', tokens: 1680, color: '#f59e0b' },
          { label: 'SQLite BOM Results', tokens: 960, color: '#34d399' },
          { label: 'Prior Chat Turns', tokens: 1540, color: '#f472b6', compactable: true }
        ]
      },
      slam: {
        root: 'Orchestrator: Debug A2Bot ROS 2 SLAM Map Drift & High Latency',
        branches: [
          {
            agent: 'Fast DDS Network Agent',
            ms: 88, tokens: 430,
            summary: 'Verified ROS_DOMAIN_ID sync & switched discovery to unicast',
            detail: 'Wi-Fi multicast packet loss between RPi4 and Ubuntu workstation caused /scan jitter. Applied Fast DDS unicast peer profile; packet drops fell to 0.0%.'
          },
          {
            agent: 'TF2 & Odometry Agent',
            ms: 131, tokens: 580,
            summary: 'Detected 3.4% wheel-radius calibration bias on DYNAMIXEL ticks',
            detail: 'Compared 2m straight-line encoder distance against LiDAR wall delta -> updated URDF wheel radius and verified stable odom -> base_link transform.'
          },
          {
            agent: 'SLAM Toolbox Tuning Agent',
            ms: 105, tokens: 510,
            summary: 'Tuned minimum_travel_distance & loop-closure search radius',
            detail: 'Adjusted scan matcher weights and throttle_scans=1 for smooth 10 Hz real-time occupancy grid generation on 8 GB RAM dual-boot laptop.'
          }
        ],
        ctx: [
          { label: 'System Prompt', tokens: 820, color: '#38bdf8' },
          { label: 'ROS 2 Tool Schemas', tokens: 1290, color: '#818cf8' },
          { label: 'TF2 & /scan Logs', tokens: 1920, color: '#f59e0b' },
          { label: 'YAML Param Diffs', tokens: 780, color: '#34d399' },
          { label: 'Prior Chat Turns', tokens: 1710, color: '#f472b6', compactable: true }
        ]
      }
    };

    const MAX_CTX = 8192;
    let activeCase = 'fs1b';
    let compacted = false;
    let runId = 0;

    card.innerHTML = `
      <div class="pro-head">
        <div class="pro-title">
          <span>Multi-Agent Hardware Diagnostic Tree &amp; Context Map</span>
          <span class="pro-pill">affectUI PATTERN</span>
        </div>
        <div class="pro-tabs">
          <button class="pro-btn active" data-ac="fs1b" type="button">Case 1: 24V BLDC Fault</button>
          <button class="pro-btn" data-ac="slam" type="button">Case 2: A2Bot SLAM Drift</button>
          <button class="pro-btn" id="ctx-compact-btn" type="button">Compact Context</button>
        </div>
      </div>

      <div class="agt-root-card">
        <div class="agt-row">
          <strong id="agt-root-title" style="color:#f0f6fc;"></strong>
          <span style="font-size:0.74rem;color:#94a3b8;">
            Rollup: <strong id="agt-total-ms" style="color:#34d399;">0 ms</strong> •
            <strong id="agt-total-tok" style="color:#38bdf8;">0 tok</strong>
          </span>
        </div>
      </div>

      <div class="agt-branches" id="agt-branches"></div>

      <div class="ctx-box">
        <div class="ctx-head">
          <span>LIVING CONTEXT WINDOW MAP (8,192 TOKENS)</span>
          <span>Used: <strong id="ctx-used" style="color:#f0f6fc;">0 tok</strong> (<strong id="ctx-pct" style="color:#38bdf8;">0%</strong>)</span>
        </div>
        <div class="ctx-bar" id="ctx-bar"></div>
        <div class="ctx-legend" id="ctx-legend"></div>
      </div>
    `;
    container.appendChild(card);

    const rootTitle = card.querySelector('#agt-root-title');
    const totalMsEl = card.querySelector('#agt-total-ms');
    const totalTokEl = card.querySelector('#agt-total-tok');
    const branchesEl = card.querySelector('#agt-branches');
    const ctxBar = card.querySelector('#ctx-bar');
    const ctxLegend = card.querySelector('#ctx-legend');
    const ctxUsed = card.querySelector('#ctx-used');
    const ctxPct = card.querySelector('#ctx-pct');
    const compactBtn = card.querySelector('#ctx-compact-btn');

    function renderContext() {
      const segs = CASES[activeCase].ctx.map((s) => ({
        ...s,
        tokens: compacted && s.compactable ? Math.round(s.tokens * 0.22) : s.tokens
      }));
      const used = segs.reduce((a, s) => a + s.tokens, 0);
      const pct = (used / MAX_CTX) * 100;

      setNum(ctxUsed, `${used.toLocaleString()} tok`);
      setNum(ctxPct, `${pct.toFixed(1)}%`);

      ctxBar.innerHTML = segs.map((s) =>
        `<div class="ctx-seg" title="${esc(s.label)}: ${s.tokens} tok" style="width:${(s.tokens / MAX_CTX) * 100}%;background:${s.color};"></div>`
      ).join('');

      ctxLegend.innerHTML = segs.map((s) =>
        `<span><span class="ctx-dot" style="background:${s.color};"></span>${esc(s.label)}: <strong>${s.tokens}</strong></span>`
      ).join('') + `<span><span class="ctx-dot" style="background:#1e293b;"></span>Free: <strong>${(MAX_CTX - used).toLocaleString()}</strong></span>`;

      compactBtn.textContent = compacted ? 'Restore Context' : 'Compact Context';
    }

    async function runCase(key) {
      activeCase = key;
      compacted = false;
      const myRun = ++runId;
      const c = CASES[key];
      rootTitle.textContent = c.root;
      setNum(totalMsEl, '0 ms');
      setNum(totalTokEl, '0 tok');
      renderContext();

      branchesEl.innerHTML = c.branches.map((b, i) => `
        <div class="agt-branch" id="agt-b-${i}">
          <button class="agt-branch-btn" type="button">
            <span><strong style="color:#38bdf8;">${esc(b.agent)}</strong> — <span class="agt-sum">Spawning sub-agent...</span></span>
            <span style="display:inline-flex;align-items:center;gap:8px;">
              <span class="agt-chip run">RUNNING</span>
              <span style="color:#64748b;">▾</span>
            </span>
          </button>
          <div class="agt-branch-body">${esc(b.detail)}</div>
        </div>
      `).join('');

      branchesEl.querySelectorAll('.agt-branch-btn').forEach((btn, i) => {
        btn.addEventListener('click', () => {
          sfx('click');
          branchesEl.querySelector(`#agt-b-${i}`)?.classList.toggle('open');
        });
      });

      let accMs = 0;
      let accTok = 0;
      for (let i = 0; i < c.branches.length; i++) {
        await new Promise((r) => setTimeout(r, 260));
        if (myRun !== runId) return;
        const b = c.branches[i];
        const el = branchesEl.querySelector(`#agt-b-${i}`);
        el.classList.add('done');
        el.querySelector('.agt-sum').textContent = b.summary;
        const chip = el.querySelector('.agt-chip');
        chip.className = 'agt-chip done';
        chip.textContent = `DONE • ${b.ms} ms`;
        accMs += b.ms;
        accTok += b.tokens;
        setNum(totalMsEl, `${accMs} ms`);
        setNum(totalTokEl, `${accTok.toLocaleString()} tok`);
        sfx('ok');
      }
    }

    card.querySelectorAll('[data-ac]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx('click');
        card.querySelectorAll('[data-ac]').forEach((b) => b.classList.toggle('active', b === btn));
        runCase(btn.dataset.ac);
      });
    });

    compactBtn.addEventListener('click', () => {
      compacted = !compacted;
      sfx('ok');
      renderContext();
    });

    runCase('fs1b');
  }

  /* BOOT ALL 4 PRO FEATURES */
  document.addEventListener('DOMContentLoaded', () => {
    initTelemetryBar();
    initCommandPalette();

    const mount = document.getElementById('pro-labs-root');
    if (mount) {
      mount.className = 'pro-grid';
      buildPipelineCard(mount);
      buildAgentTreeCard(mount);
    }
  });
})();
