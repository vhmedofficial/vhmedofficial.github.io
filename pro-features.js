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


/* ============================================================
   RULE-BASED PCB DRC & JSON POOL LAB (IPC-2221 + EE CALC LINK)
   ============================================================ */
(() => {
  const EE_CALC_URL = 'https://vhmedofficial.github.io/ee-workbench-calc/';

  function initPcbDrcLab() {
    if (document.getElementById('pcb-drc-lab')) return;

    const anchorSec =
      document.getElementById('digital-logic-lab') ||
      document.getElementById('scope-canvas')?.closest('section') ||
      document.getElementById('workbench');
    if (!anchorSec) return;

    if (!document.getElementById('vh-pcb-drc-css')) {
      const style = document.createElement('style');
      style.id = 'vh-pcb-drc-css';
      style.textContent = `
        #pcb-drc-lab {
          max-width: 1120px;
          margin: 56px auto;
          padding: 0 20px;
        }
        .drc-card {
          background: rgba(11, 15, 20, 0.86);
          border: 1px solid rgba(56, 189, 248, 0.22);
          border-radius: 16px;
          padding: 22px;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.35);
        }
        .drc-head {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          margin-bottom: 16px;
        }
        .drc-kicker {
          font: 600 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #34d399;
          margin-bottom: 6px;
        }
        .drc-title {
          margin: 0;
          font-size: 1.35rem;
          color: #f8fafc;
        }
        .drc-sub {
          margin: 4px 0 0;
          font-size: 0.9rem;
          color: #94a3b8;
        }
        .drc-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
        }
        .drc-btn {
          background: rgba(15, 23, 42, 0.9);
          color: #e2e8f0;
          border: 1px solid rgba(148, 163, 184, 0.28);
          border-radius: 8px;
          padding: 7px 12px;
          font: 600 12px/1 ui-monospace, monospace;
          cursor: pointer;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: border-color 0.16s, background 0.16s, color 0.16s;
        }
        .drc-btn:hover {
          border-color: #38bdf8;
          color: #ffffff;
        }
        .drc-btn.active {
          background: rgba(56, 189, 248, 0.16);
          border-color: #38bdf8;
          color: #38bdf8;
        }
        .drc-btn.primary {
          background: rgba(56, 189, 248, 0.15);
          border-color: rgba(56, 189, 248, 0.55);
          color: #38bdf8;
        }
        .drc-presets {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
          padding: 12px 14px;
          background: rgba(15, 23, 42, 0.65);
          border: 1px solid rgba(148, 163, 184, 0.14);
          border-radius: 12px;
          margin-bottom: 16px;
        }
        .drc-label {
          font: 600 11px/1 ui-monospace, monospace;
          color: #94a3b8;
          text-transform: uppercase;
        }
        .drc-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.25fr);
          gap: 16px;
        }
        @media (max-width: 860px) {
          .drc-grid { grid-template-columns: 1fr; }
        }
        .drc-panel {
          background: rgba(15, 23, 42, 0.72);
          border: 1px solid rgba(148, 163, 184, 0.16);
          border-radius: 12px;
          padding: 14px;
        }
        .drc-slider-row {
          margin-bottom: 12px;
        }
        .drc-slider-top {
          display: flex;
          justify-content: space-between;
          font: 600 12px/1.2 ui-monospace, monospace;
          color: #cbd5e1;
          margin-bottom: 5px;
        }
        .drc-slider-top strong {
          color: #38bdf8;
        }
        .drc-slider-row input[type="range"] {
          width: 100%;
          accent-color: #38bdf8;
        }
        .drc-toggles {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          justify-content: space-between;
          margin-top: 8px;
          padding-top: 10px;
          border-top: 1px solid rgba(148, 163, 184, 0.14);
        }
        .drc-tgroup {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        .drc-svg-box {
          background: #04100a;
          border: 1px solid #184b36;
          border-radius: 10px;
          padding: 10px;
          margin-bottom: 12px;
        }
        .drc-svg-box svg {
          width: 100%;
          height: 112px;
          display: block;
        }
        .drc-rules {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 12px;
        }
        .drc-rule {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 9px 11px;
          border-radius: 9px;
          background: #09101a;
          border: 1px solid rgba(148, 163, 184, 0.18);
          font-family: ui-monospace, monospace;
          font-size: 12px;
          color: #e2e8f0;
        }
        .drc-rule small {
          display: block;
          font-size: 10.5px;
          color: #94a3b8;
          margin-top: 2px;
        }
        .drc-badge {
          font: 700 11px/1 ui-monospace, monospace;
          padding: 4px 8px;
          border-radius: 6px;
          white-space: nowrap;
        }
        .drc-badge.pass {
          background: rgba(52, 211, 153, 0.15);
          border: 1px solid #34d399;
          color: #34d399;
        }
        .drc-badge.warn {
          background: rgba(245, 158, 11, 0.15);
          border: 1px solid #f59e0b;
          color: #fbbf24;
        }
        .drc-badge.fail {
          background: rgba(239, 68, 68, 0.16);
          border: 1px solid #ef4444;
          color: #f87171;
        }
        .drc-json {
          margin: 8px 0 0;
          padding: 10px;
          background: #050a10;
          border: 1px solid rgba(148, 163, 184, 0.16);
          border-radius: 8px;
          font: 11px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace;
          color: #cbd5e1;
          overflow-x: auto;
          white-space: pre;
        }
        .wb-calc-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 12px;
          padding: 7px 11px;
          border-radius: 8px;
          border: 1px solid rgba(56, 189, 248, 0.45);
          background: rgba(56, 189, 248, 0.12);
          color: #38bdf8;
          font: 600 12px/1 ui-monospace, monospace;
          text-decoration: none;
        }
        .wb-calc-link:hover {
          background: rgba(56, 189, 248, 0.22);
          color: #ffffff;
        }
      `;
      document.head.appendChild(style);
    }

    const PRESETS = {
      amr: {
        name: '24V AMR Sensor Board',
        uuid: 'amr24v-pool-001',
        netClass: 'PWR_24V_INDUSTRIAL',
        v: 24, i: 2.5, w: 1.2, s: 0.35, oz: 1, layer: 'ext', dt: 10,
        bom: ['LM2596S-5.0', 'PIC18F46K22', 'MAX485ESA', '16x Hall Array']
      },
      drone: {
        name: 'Sky-Racer 1S Power Bus',
        uuid: 'skyracer-1s-002',
        netClass: 'VBAT_1S_BURST',
        v: 4.2, i: 8.0, w: 2.0, s: 0.25, oz: 1, layer: 'ext', dt: 20,
        bom: ['XIAO ESP32-S3', 'MPU-9250', '4x IRLB8721', '5V Boost']
      },
      a2bot: {
        name: 'A2Bot 12V Motor Bus',
        uuid: 'a2bot-12v-003',
        netClass: 'MOTOR_12V_RAIL',
        v: 12, i: 5.0, w: 1.8, s: 0.30, oz: 2, layer: 'ext', dt: 10,
        bom: ['RPi 4B', 'Arduino Nano', '12V->5V Buck', '2D LiDAR']
      },
      idp: {
        name: 'IDP 5V MOSFET Stage',
        uuid: 'idp-vent-004',
        netClass: 'PWR_5V_THT',
        v: 5, i: 1.5, w: 0.8, s: 0.20, oz: 1, layer: 'int', dt: 10,
        bom: ['ESP32 DevKit', 'BME680', 'Low-Side MOSFETs', 'CN3304 BMS']
      }
    };

    const state = { preset: 'amr', ...PRESETS.amr };

    const sec = document.createElement('section');
    sec.id = 'pcb-drc-lab';
    sec.setAttribute('aria-label', 'Rule-Based PCB Trace and Clearance DRC Lab');
    sec.innerHTML = `
      <div class="drc-card">
        <div class="drc-head">
          <div>
            <div class="drc-kicker">RULE-BASED PCB DRC • IPC-2221 + JSON POOL</div>
            <h2 class="drc-title">Trace Ampacity, Clearance &amp; Rule Engine</h2>
            <p class="drc-sub">Test copper width, spacing, and layer rules against IPC-2221 thermal limits and export structured Horizon/KiCad-style JSON constraints.</p>
          </div>
          <div class="drc-actions">
            <button type="button" class="drc-btn" id="drc-copy-json">Copy JSON Rule</button>
            <a class="drc-btn primary" href="${EE_CALC_URL}" target="_blank" rel="noopener">Open in EE Calc &rarr;</a>
          </div>
        </div>

        <div class="drc-presets" role="group" aria-label="Hardware board presets">
          <span class="drc-label">Board Preset:</span>
          <button type="button" class="drc-btn active" data-drc-preset="amr">24V AMR Board</button>
          <button type="button" class="drc-btn" data-drc-preset="drone">Sky-Racer 1S</button>
          <button type="button" class="drc-btn" data-drc-preset="a2bot">A2Bot 12V</button>
          <button type="button" class="drc-btn" data-drc-preset="idp">IDP 5V THT</button>
        </div>

        <div class="drc-grid">
          <div class="drc-panel">
            <div class="drc-slider-row">
              <div class="drc-slider-top"><span>Rail Voltage</span><strong id="drc-v-val">24.0 V</strong></div>
              <input type="range" id="drc-v" min="3.3" max="60" step="0.1" value="24" />
            </div>
            <div class="drc-slider-row">
              <div class="drc-slider-top"><span>Continuous Current</span><strong id="drc-i-val">2.5 A</strong></div>
              <input type="range" id="drc-i" min="0.5" max="12" step="0.1" value="2.5" />
            </div>
            <div class="drc-slider-row">
              <div class="drc-slider-top"><span>Actual Trace Width</span><strong id="drc-w-val">1.20 mm</strong></div>
              <input type="range" id="drc-w" min="0.2" max="4.0" step="0.05" value="1.2" />
            </div>
            <div class="drc-slider-row">
              <div class="drc-slider-top"><span>Conductor Clearance</span><strong id="drc-s-val">0.35 mm</strong></div>
              <input type="range" id="drc-s" min="0.10" max="1.00" step="0.05" value="0.35" />
            </div>

            <div class="drc-toggles">
              <div class="drc-tgroup">
                <span class="drc-label">Copper:</span>
                <button type="button" class="drc-btn active" data-drc-oz="1">1 oz</button>
                <button type="button" class="drc-btn" data-drc-oz="2">2 oz</button>
              </div>
              <div class="drc-tgroup">
                <span class="drc-label">Layer:</span>
                <button type="button" class="drc-btn active" data-drc-layer="ext">External</button>
                <button type="button" class="drc-btn" data-drc-layer="int">Internal</button>
              </div>
              <div class="drc-tgroup">
                <span class="drc-label">Max &Delta;T:</span>
                <button type="button" class="drc-btn active" data-drc-dt="10">10&deg;C</button>
                <button type="button" class="drc-btn" data-drc-dt="20">20&deg;C</button>
              </div>
            </div>
          </div>

          <div class="drc-panel">
            <div class="drc-svg-box" id="drc-svg-box"></div>
            <div class="drc-rules" id="drc-rules"></div>
            <div class="drc-label">Net-Class Rule &amp; Component Pool (JSON)</div>
            <pre class="drc-json" id="drc-json"></pre>
          </div>
        </div>
      </div>
    `;

    anchorSec.insertAdjacentElement('afterend', sec);

    const vEl = sec.querySelector('#drc-v');
    const iEl = sec.querySelector('#drc-i');
    const wEl = sec.querySelector('#drc-w');
    const sEl = sec.querySelector('#drc-s');
    const vVal = sec.querySelector('#drc-v-val');
    const iVal = sec.querySelector('#drc-i-val');
    const wVal = sec.querySelector('#drc-w-val');
    const sVal = sec.querySelector('#drc-s-val');
    const svgBox = sec.querySelector('#drc-svg-box');
    const rulesEl = sec.querySelector('#drc-rules');
    const jsonEl = sec.querySelector('#drc-json');
    const copyJsonBtn = sec.querySelector('#drc-copy-json');

    const presetBtns = sec.querySelectorAll('[data-drc-preset]');
    const ozBtns = sec.querySelectorAll('[data-drc-oz]');
    const layerBtns = sec.querySelectorAll('[data-drc-layer]');
    const dtBtns = sec.querySelectorAll('[data-drc-dt]');

    function ipcClearanceMm(volts, layer) {
      // IPC-2221B Table 6-1 (B1 Internal / B2 External Uncoated) + 0.15 mm standard fab floor
      if (layer === 'int') {
        return volts <= 30 ? 0.15 : 0.25;
      }
      if (volts <= 30) return 0.15;
      return 0.60;
    }

    function evaluateAndRender() {
      vVal.textContent = `${state.v.toFixed(1)} V`;
      iVal.textContent = `${state.i.toFixed(1)} A`;
      wVal.textContent = `${state.w.toFixed(2)} mm`;
      sVal.textContent = `${state.s.toFixed(2)} mm`;

      const k = state.layer === 'ext' ? 0.048 : 0.024;
      const thickMil = state.oz * 1.378;
      const thickMm = state.oz * 0.035;

      // IPC-2221 required cross-sectional area (mil^2) & width (mm)
      const reqAreaMil2 = Math.pow(state.i / (k * Math.pow(state.dt, 0.44)), 1 / 0.725);
      const reqWidthMm = (reqAreaMil2 / thickMil) * 0.0254;

      // Estimated temperature rise on actual trace width
      const actWidthMil = state.w / 0.0254;
      const actAreaMil2 = actWidthMil * thickMil;
      const estDt = Math.pow(state.i / (k * Math.pow(actAreaMil2, 0.725)), 1 / 0.44);

      // Clearance check
      const reqClearMm = ipcClearanceMm(state.v, state.layer);

      // Voltage drop over a 100 mm copper run (at ~25°C + estDt)
      const areaM2 = (state.w * 1e-3) * (thickMm * 1e-3);
      const rho = 1.724e-8 * (1 + 0.00393 * Math.min(120, estDt));
      const r100 = (rho * 0.1) / areaM2;
      const vDrop = state.i * r100;
      const vDropPct = (vDrop / state.v) * 100;

      const thermalStatus = state.w >= reqWidthMm ? 'pass' : (estDt <= state.dt * 1.6 ? 'warn' : 'fail');
      const clearStatus = state.s >= reqClearMm ? 'pass' : (state.s >= reqClearMm * 0.75 ? 'warn' : 'fail');
      const dropStatus = vDropPct <= 3.0 ? 'pass' : (vDropPct <= 5.0 ? 'warn' : 'fail');

      const traceColor =
        thermalStatus === 'pass' ? '#f59e0b' : (thermalStatus === 'warn' ? '#fb923c' : '#ef4444');
      const gapColor =
        clearStatus === 'pass' ? '#34d399' : (clearStatus === 'warn' ? '#fbbf24' : '#f87171');

      // Live PCB cross-section SVG
      const tracePx = Math.max(18, Math.min(130, state.w * 32));
      const gapPx = Math.max(10, Math.min(90, state.s * 85));
      const thickPx = state.oz === 2 ? 15 : 9;
      const cx = 220;
      const leftX = cx - gapPx / 2 - tracePx;
      const rightX = cx + gapPx / 2;
      const subY = 66;
      const cuY = state.layer === 'ext' ? subY - thickPx : subY + 12;

      svgBox.innerHTML = `
        <svg viewBox="0 0 440 112" aria-label="PCB cross-section preview">
          <rect x="20" y="${subY}" width="400" height="34" rx="4" fill="#0d3b26" stroke="#1e6b48" stroke-width="1.5" />
          <text x="220" y="${subY + 21}" text-anchor="middle" fill="#6ee7b7" font-size="10" font-family="ui-monospace, monospace">FR-4 SUBSTRATE (${state.layer === 'ext' ? 'EXTERNAL COPPER' : 'INTERNAL PLANE'})</text>
          <rect x="${leftX}" y="${cuY}" width="${tracePx}" height="${thickPx}" rx="2" fill="${traceColor}" />
          <rect x="${rightX}" y="${cuY}" width="${tracePx}" height="${thickPx}" rx="2" fill="${traceColor}" />
          <line x1="${leftX + tracePx}" y1="30" x2="${rightX}" y2="30" stroke="${gapColor}" stroke-width="2" />
          <line x1="${leftX + tracePx}" y1="24" x2="${leftX + tracePx}" y2="36" stroke="${gapColor}" stroke-width="1.5" />
          <line x1="${rightX}" y1="24" x2="${rightX}" y2="36" stroke="${gapColor}" stroke-width="1.5" />
          <text x="${cx}" y="20" text-anchor="middle" fill="${gapColor}" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">GAP ${state.s.toFixed(2)} mm (min ${reqClearMm.toFixed(2)} mm)</text>
          <text x="${leftX + tracePx / 2}" y="${cuY - 6}" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="ui-monospace, monospace">${state.w.toFixed(2)} mm · ${state.oz}oz</text>
          <text x="${rightX + tracePx / 2}" y="${cuY - 6}" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="ui-monospace, monospace">&Delta;T &approx; ${estDt.toFixed(1)}&deg;C</text>
        </svg>
      `;

      rulesEl.innerHTML = `
        <div class="drc-rule">
          <div>
            <strong>DRC-01 Thermal Ampacity (IPC-2221)</strong>
            <small>Need &ge; ${reqWidthMm.toFixed(2)} mm for ${state.i.toFixed(1)}A @ ${state.dt}&deg;C &middot; Est &Delta;T: ${estDt.toFixed(1)}&deg;C</small>
          </div>
          <span class="drc-badge ${thermalStatus}">${thermalStatus.toUpperCase()}</span>
        </div>
        <div class="drc-rule">
          <div>
            <strong>DRC-02 Conductor Clearance (IPC-2221B)</strong>
            <small>Need &ge; ${reqClearMm.toFixed(2)} mm for ${state.v.toFixed(1)}V (${state.layer === 'ext' ? 'External' : 'Internal'}) &middot; Actual: ${state.s.toFixed(2)} mm</small>
          </div>
          <span class="drc-badge ${clearStatus}">${clearStatus.toUpperCase()}</span>
        </div>
        <div class="drc-rule">
          <div>
            <strong>DRC-03 100 mm Rail Voltage Drop</strong>
            <small>R = ${(r100 * 1000).toFixed(1)} m&Omega; &middot; &Delta;V = ${(vDrop * 1000).toFixed(0)} mV (${vDropPct.toFixed(2)}% of rail)</small>
          </div>
          <span class="drc-badge ${dropStatus}">${dropStatus.toUpperCase()}</span>
        </div>
      `;

      const jsonObj = {
        uuid: state.uuid,
        board: state.name,
        net_class: state.netClass,
        rules: {
          copper_oz: state.oz,
          layer: state.layer === 'ext' ? 'F.Cu/B.Cu' : 'In1.Cu',
          min_width_mm: Number(reqWidthMm.toFixed(2)),
          actual_width_mm: Number(state.w.toFixed(2)),
          min_clearance_mm: Number(reqClearMm.toFixed(2)),
          actual_clearance_mm: Number(state.s.toFixed(2)),
          drc_status: [thermalStatus, clearStatus, dropStatus].includes('fail')
            ? 'FAIL'
            : ([thermalStatus, clearStatus, dropStatus].includes('warn') ? 'WARN' : 'PASS')
        },
        pool_parts: state.bom
      };
      jsonEl.textContent = JSON.stringify(jsonObj, null, 2);
    }

    function syncControlsFromState() {
      vEl.value = String(state.v);
      iEl.value = String(state.i);
      wEl.value = String(state.w);
      sEl.value = String(state.s);
      ozBtns.forEach((b) => b.classList.toggle('active', Number(b.getAttribute('data-drc-oz')) === state.oz));
      layerBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-drc-layer') === state.layer));
      dtBtns.forEach((b) => b.classList.toggle('active', Number(b.getAttribute('data-drc-dt')) === state.dt));
      evaluateAndRender();
    }

    vEl.addEventListener('input', () => { state.v = parseFloat(vEl.value); evaluateAndRender(); });
    iEl.addEventListener('input', () => { state.i = parseFloat(iEl.value); evaluateAndRender(); });
    wEl.addEventListener('input', () => { state.w = parseFloat(wEl.value); evaluateAndRender(); });
    sEl.addEventListener('input', () => { state.s = parseFloat(sEl.value); evaluateAndRender(); });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-drc-preset');
        Object.assign(state, { preset: key }, PRESETS[key]);
        presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
        syncControlsFromState();
      });
    });

    ozBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.oz = Number(btn.getAttribute('data-drc-oz'));
        syncControlsFromState();
      });
    });
    layerBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.layer = btn.getAttribute('data-drc-layer');
        syncControlsFromState();
      });
    });
    dtBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dt = Number(btn.getAttribute('data-drc-dt'));
        syncControlsFromState();
      });
    });

    copyJsonBtn.addEventListener('click', async () => {
      const txt = jsonEl.textContent;
      try {
        await navigator.clipboard.writeText(txt);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      copyJsonBtn.textContent = 'Copied ✓';
      if (typeof showToast === 'function') showToast('Copied JSON DRC rule spec!');
      setTimeout(() => { copyJsonBtn.textContent = 'Copy JSON Rule'; }, 1600);
    });

    // Inject 1-click EE Workbench Calc link into the 3D Workbench inspector panel
    const inspSpecs = document.getElementById('insp-specs');
    if (inspSpecs && !document.getElementById('wb-ee-calc-link')) {
      const a = document.createElement('a');
      a.id = 'wb-ee-calc-link';
      a.className = 'wb-calc-link';
      a.href = EE_CALC_URL;
      a.target = '_blank';
      a.rel = 'noopener';
      a.innerHTML = 'Open Rail in EE Workbench Calc &rarr;';
      inspSpecs.insertAdjacentElement('afterend', a);
    }

    syncControlsFromState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPcbDrcLab);
  } else {
    initPcbDrcLab();
  }
})();
