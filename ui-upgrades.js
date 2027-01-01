/* ==========================================================================
   UI UPGRADES — Pure Vanilla JS (No Build Step Required)
   Adapts patterns from: bezier-easing, NumberFlow, Motion, Animate UI,
   Magic UI, affectUI, and React Bits Sound Lab.
   ========================================================================== */
(() => {
  const REDUCED = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  /* 1. CUBIC-BEZIER EASING ENGINE (gre/bezier-easing Newton-Raphson math) */
  function createBezier(x1, y1, x2, y2) {
    const calcA = (a1, a2) => 1 - 3 * a2 + 3 * a1;
    const calcB = (a1, a2) => 3 * a2 - 6 * a1;
    const calcC = (a1) => 3 * a1;
    const bez = (t, a1, a2) => ((calcA(a1, a2) * t + calcB(a1, a2)) * t + calcC(a1)) * t;
    const slope = (t, a1, a2) => 3 * calcA(a1, a2) * t * t + 2 * calcB(a1, a2) * t + calcC(a1);

    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) {
        const s = slope(t, x1, x2);
        if (Math.abs(s) < 1e-6) break;
        t -= (bez(t, x1, x2) - x) / s;
        t = Math.max(0, Math.min(1, t));
      }
      return bez(t, y1, y2);
    };
  }

  window.VHBezier = {
    cubic: createBezier,
    easeOutExpo: createBezier(0.16, 1, 0.3, 1),
    easeOutQuint: createBezier(0.22, 1, 0.36, 1),
    easeInOut: createBezier(0.65, 0, 0.35, 1)
  };

  /* 2. TACTILE HARDWARE SFX ENGINE (Web Audio API — Zero External Audio Files) */
  const SFX = (() => {
    let ctx = null;
    let enabled = localStorage.getItem('vh_sfx') === 'on';

    const ensureCtx = () => {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    };

    const tone = (freq, dur, type = 'triangle', gainVal = 0.035, delay = 0) => {
      if (!enabled || REDUCED) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + dur);
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + dur);
    };

    return {
      isOn: () => enabled,
      toggle() {
        enabled = !enabled;
        localStorage.setItem('vh_sfx', enabled ? 'on' : 'off');
        if (enabled) this.ok();
        return enabled;
      },
      click: () => tone(1150, 0.022, 'triangle', 0.03),
      ok: () => { tone(660, 0.055, 'sine', 0.03, 0); tone(990, 0.075, 'sine', 0.03, 0.045); },
      block: () => { tone(240, 0.08, 'sawtooth', 0.028, 0); tone(175, 0.11, 'sawtooth', 0.028, 0.075); }
    };
  })();
  window.VHSfx = SFX;

  /* 3. ODOMETER ROLLING NUMBERS (NumberFlow Pattern) */
  const Odometer = {
    set(el, valueStr) {
      if (!el) return;
      const text = String(valueStr);
      if (REDUCED) { el.textContent = text; return; }

      let wrap = el.querySelector(':scope > .nf-wrap');
      const needsRebuild = !wrap || wrap.dataset.pattern !== text.replace(/\d/g, '#');

      if (needsRebuild) {
        wrap = document.createElement('span');
        wrap.className = 'nf-wrap';
        wrap.dataset.pattern = text.replace(/\d/g, '#');

        for (const ch of text) {
          if (/\d/.test(ch)) {
            const slot = document.createElement('span');
            slot.className = 'nf-slot';
            const col = document.createElement('span');
            col.className = 'nf-col';
            for (let d = 0; d <= 9; d++) {
              const s = document.createElement('span');
              s.textContent = String(d);
              col.appendChild(s);
            }
            col.style.transform = 'translateY(0em)';
            slot.appendChild(col);
            wrap.appendChild(slot);
          } else {
            const st = document.createElement('span');
            st.className = 'nf-static';
            st.textContent = ch;
            wrap.appendChild(st);
          }
        }
        el.innerHTML = '';
        el.appendChild(wrap);
      }

      const cols = wrap.querySelectorAll('.nf-col');
      const digits = text.match(/\d/g) || [];
      requestAnimationFrame(() => {
        cols.forEach((col, i) => {
          const d = parseInt(digits[i] ?? '0', 10);
          col.style.transform = `translateY(${-d * 1.15}em)`;
        });
      });
    }
  };
  window.VHOdometer = Odometer;

  /* 4. TOP SCROLL-LINKED PCB SIGNAL BUS */
  function initPcbBus() {
    const bus = document.createElement('div');
    bus.id = 'ui-pcb-bus';
    bus.innerHTML = '<div id="ui-pcb-bus-fill"></div>';
    document.body.prepend(bus);
    const fill = document.getElementById('ui-pcb-bus-fill');
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      fill.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* 5. SLIDING SPRING TAB INDICATOR */
  function initSlidingTabs() {
    const containers = new Set();
    document.querySelectorAll('[data-cad-model]').forEach((b) => containers.add(b.parentElement));
    document.querySelectorAll('[role="tablist"], .lab-tabs, .cad-tabs').forEach((el) => containers.add(el));

    containers.forEach((track) => {
      if (!track) return;
      const btns = Array.from(track.querySelectorAll(':scope > button'));
      if (btns.length < 2) return;

      track.classList.add('ui-tab-track');
      const pill = document.createElement('span');
      pill.className = 'ui-tab-pill';
      pill.setAttribute('aria-hidden', 'true');
      track.prepend(pill);

     const movePill = (target) => {
        if (!target) return;
        const radius = getComputedStyle(target).borderRadius;
        pill.style.borderRadius = radius || '999px';
        pill.style.width = `${target.offsetWidth}px`;
        pill.style.height = `${target.offsetHeight}px`;
        pill.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
      };

      const findActive = () =>
        btns.find((b) => b.classList.contains('active') || b.classList.contains('on') || b.getAttribute('aria-selected') === 'true') || btns[0];

      requestAnimationFrame(() => movePill(findActive()));
      document.fonts?.ready.then(() => movePill(findActive()));
      if (window.ResizeObserver) {
        new ResizeObserver(() => movePill(findActive())).observe(track);
      }
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          SFX.click();
          requestAnimationFrame(() => movePill(btn));
        });
      });
      window.addEventListener('resize', () => movePill(findActive()));
      window.addEventListener('wb-select', () => setTimeout(() => movePill(findActive()), 40));
    });
  }

  /* 6. MORPHING COPY BUTTONS (npx vhmedofficial) */
  function initMorphCopy() {
    const clipSvg = '<svg class="ico-clip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    const checkSvg = '<svg class="ico-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';

    document.querySelectorAll('button').forEach((btn) => {
      if (!/npx vhmedofficial/i.test(btn.textContent || '')) return;
      btn.removeAttribute('onclick');
      btn.classList.add('ui-copy-btn');
      const label = btn.textContent.trim();
      btn.innerHTML = `<span class="ui-copy-icon">${clipSvg}${checkSvg}</span><span class="ui-copy-lbl">${label}</span>`;
      let timer = null;
      btn.addEventListener('click', () => {
        navigator.clipboard?.writeText('npx vhmedofficial');
        SFX.ok();
        btn.classList.add('copied');
        btn.querySelector('.ui-copy-lbl').textContent = 'Copied: npx vhmedofficial';
        clearTimeout(timer);
        timer = setTimeout(() => {
          btn.classList.remove('copied');
          btn.querySelector('.ui-copy-lbl').textContent = label;
        }, 1800);
      });
    });
  }

  /* 7. FLOATING SFX TOGGLE BUTTON */
  function initSfxFab() {
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.className = `ui-sfx-fab${SFX.isOn() ? ' on' : ''}`;
    fab.innerHTML = `<span class="ui-sfx-dot"></span><span>SFX: ${SFX.isOn() ? 'ON' : 'OFF'}</span>`;
    fab.addEventListener('click', () => {
      const on = SFX.toggle();
      fab.classList.toggle('on', on);
      fab.lastElementChild.textContent = `SFX: ${on ? 'ON' : 'OFF'}`;
    });
    document.body.appendChild(fab);

    ['explode-collapse-btn', 'explode-full-btn'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => SFX.click());
    });
  }

  /* 8. affectUI-GRADE INTERACTIVE MCP AGENT TRACE INSPECTOR */
  function initMcpInspector() {
    const mount = document.getElementById('mcp-agent-root');
    if (!mount) return;

    const SCENARIOS = {
      inventory: {
        name: 'query_hardware_inventory',
        ok: true,
        status: '200 OK',
        summary: '3 active robotics parts returned (read-only)',
        phases: ['Checking sliding-window rate limit...', 'Validating Pydantic v2 schema...', 'Executing SQLite mode=ro query...'],
        finalPhase: 'Verified read-only tool call completed',
        steps: [
          { label: 'Rate Limiter (60/min)', start: 0, width: 16, ms: 2.1, ok: true },
          { label: 'Pydantic v2 Validate', start: 16, width: 22, ms: 3.4, ok: true },
          { label: 'SQLite (mode=ro)', start: 38, width: 48, ms: 6.8, ok: true },
          { label: 'JSON Audit Log', start: 86, width: 14, ms: 1.5, ok: true }
        ],
        args: { category: 'microcontroller', min_stock: 1 },
        result: {
          mode: 'RO_ENFORCED',
          rows: [
            { sku: 'MCU-ESP32S3', part: 'Seeed XIAO ESP32-S3', stock: 4, unit_myr: 36.0 },
            { sku: 'MCU-STM32F1', part: 'STM32F103C8T6 Blue Pill', stock: 6, unit_myr: 14.5 },
            { sku: 'PWR-LM2596', part: '24V->5V Buck Module', stock: 9, unit_myr: 8.0 }
          ]
        }
      },
      otdr: {
        name: 'fetch_otdr_calibration',
        ok: true,
        status: '200 OK',
        summary: 'High-RI oil reference table loaded (n = 1.46–1.80)',
        phases: ['Checking sliding-window rate limit...', 'Validating RI range [1.46, 1.80]...', 'Querying SQLite mode=ro...'],
        finalPhase: 'Calibration dataset verified',
        steps: [
          { label: 'Rate Limiter (60/min)', start: 0, width: 14, ms: 1.8, ok: true },
          { label: 'Pydantic v2 Validate', start: 14, width: 20, ms: 2.6, ok: true },
          { label: 'SQLite (mode=ro)', start: 34, width: 52, ms: 5.9, ok: true },
          { label: 'JSON Audit Log', start: 86, width: 14, ms: 1.2, ok: true }
        ],
        args: { sensor: 'SMF-28_Fresnel_OTDR', ri_min: 1.46, ri_max: 1.80 },
        result: {
          core_ri: 1.4682,
          samples: [
            { medium: 'Silica Match Oil', n2: 1.47, return_loss_db: 64.2 },
            { medium: 'Cargo Oil Ref A', n2: 1.54, return_loss_db: 32.4 },
            { medium: 'High-RI Standard', n2: 1.78, return_loss_db: 20.4 }
          ]
        }
      },
      attack: {
        name: 'execute_sql_statement',
        ok: false,
        status: '403 BLOCKED',
        summary: 'Write/DDL attempt rejected by PRAGMA query_only=ON',
        phases: ['Checking sliding-window rate limit...', 'Inspecting SQL AST via Pydantic v2...', 'Enforcing SQLite PRAGMA query_only=ON...'],
        finalPhase: 'Zero-trust guardrail blocked write operation',
        steps: [
          { label: 'Rate Limiter (60/min)', start: 0, width: 20, ms: 1.9, ok: true },
          { label: 'Pydantic v2 Guard', start: 20, width: 32, ms: 3.1, ok: false },
          { label: 'SQLite query_only=ON', start: 52, width: 28, ms: 1.4, ok: false },
          { label: 'Security Audit Log', start: 80, width: 20, ms: 2.0, ok: true }
        ],
        args: { raw_sql: 'DROP TABLE hardware_inventory; --' },
        result: {
          error: 'READ_ONLY_VIOLATION',
          driver_flag: 'file:inventory.db?mode=ro',
          pragma: 'PRAGMA query_only = ON',
          action: 'Blocked before execution and written to append-only audit log'
        }
      }
    };

    mount.innerHTML = `
      <div class="mcp-shell">
        <div class="mcp-header">
          <div class="mcp-title">
            <span>MCP Agent Trace &amp; Guardrail Inspector</span>
            <span class="mcp-badge">reliable-mcp-server • SDK v2</span>
          </div>
          <span style="font-size:0.74rem;color:#8b949e;">Total Latency: <strong id="mcp-total-ms" style="color:#34d399;">0.0 ms</strong></span>
        </div>

        <div class="mcp-actions">
          <button class="mcp-run-btn" data-sc="inventory" type="button">▶ Query Inventory (200 OK)</button>
          <button class="mcp-run-btn" data-sc="otdr" type="button">▶ OTDR Calibration (200 OK)</button>
          <button class="mcp-run-btn danger" data-sc="attack" type="button">⚠ Simulate DROP TABLE (403)</button>
        </div>

        <div class="mcp-thinking done" id="mcp-thinking">
          <span class="mcp-spinner"></span>
          <span class="mcp-shimmer" id="mcp-phase">Ready — click a tool call above to trace live execution</span>
        </div>

        <div class="mcp-waterfall" id="mcp-wf"></div>
        <div class="mcp-tool-card" id="mcp-card"></div>
        <div id="mcp-decision-slot"></div>
      </div>
    `;

    const thinkEl = mount.querySelector('#mcp-thinking');
    const phaseEl = mount.querySelector('#mcp-phase');
    const totalEl = mount.querySelector('#mcp-total-ms');
    const wfEl = mount.querySelector('#mcp-wf');
    const cardEl = mount.querySelector('#mcp-card');
    const decSlot = mount.querySelector('#mcp-decision-slot');
    let runToken = 0;

    async function runScenario(key) {
      const sc = SCENARIOS[key];
      if (!sc) return;
      const myToken = ++runToken;
      SFX.click();
      decSlot.innerHTML = '';
      thinkEl.className = 'mcp-thinking';

      for (const p of sc.phases) {
        if (myToken !== runToken) return;
        phaseEl.textContent = p;
        await new Promise((r) => setTimeout(r, REDUCED ? 20 : 210));
      }
      if (myToken !== runToken) return;

      const totalMs = sc.steps.reduce((acc, s) => acc + s.ms, 0).toFixed(1);
      thinkEl.className = `mcp-thinking ${sc.ok ? 'done' : 'blocked'}`;
      phaseEl.textContent = sc.finalPhase;
      Odometer.set(totalEl, `${totalMs} ms`);
      sc.ok ? SFX.ok() : SFX.block();

      wfEl.innerHTML = `
        <div class="mcp-wf-head"><span>TRACE WATERFALL</span><span>STEP LATENCY</span></div>
        ${sc.steps.map((s) => `
          <div class="mcp-wf-row">
            <span>${s.label}</span>
            <div class="mcp-wf-track">
              <div class="mcp-wf-bar ${s.ok ? 'ok' : 'err'}" style="left:${s.start}%;width:${s.width}%;"></div>
            </div>
            <span class="mcp-wf-ms">${s.ms.toFixed(1)} ms</span>
          </div>`).join('')}
      `;
      requestAnimationFrame(() => {
        wfEl.querySelectorAll('.mcp-wf-bar').forEach((bar, i) => {
          setTimeout(() => bar.classList.add('show'), REDUCED ? 0 : i * 75);
        });
      });

      const payloadText = JSON.stringify({ tool: sc.name, arguments: sc.args, response: sc.result }, null, 2);
      cardEl.className = 'mcp-tool-card';
      cardEl.innerHTML = `
        <button class="mcp-tool-row" type="button">
          <span><strong style="color:#38bdf8;">${sc.name}()</strong> — ${sc.summary}</span>
          <span style="display:inline-flex;align-items:center;gap:8px;">
            <span class="mcp-status ${sc.ok ? 'ok' : 'err'}">${sc.status}</span>
            <span style="color:#64748b;">▾</span>
          </span>
        </button>
        <div class="mcp-tool-body">
          <div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
            <button class="mcp-run-btn" type="button" id="mcp-copy-json">Copy JSON</button>
          </div>
          <pre>${payloadText.replace(/</g, '&lt;')}</pre>
        </div>
      `;
      cardEl.querySelector('.mcp-tool-row').addEventListener('click', () => {
        SFX.click();
        cardEl.classList.toggle('open');
      });
      cardEl.querySelector('#mcp-copy-json').addEventListener('click', (e) => {
        navigator.clipboard?.writeText(payloadText);
        SFX.ok();
        e.target.textContent = 'Copied!';
        setTimeout(() => { e.target.textContent = 'Copy JSON'; }, 1400);
      });

      if (!sc.ok) {
        decSlot.innerHTML = `
          <div class="mcp-decision" id="mcp-dec-card">
            <div class="mcp-decision-meta">
              <strong>Decision Inbox • Guardrail Alert</strong>
              <small>Blocked destructive SQL from untrusted LLM tool call. Confirm incident handling:</small>
            </div>
            <div class="mcp-decision-btns">
              <button class="mcp-run-btn" type="button" data-act="log">Confirm Block &amp; Log</button>
              <button class="mcp-run-btn" type="button" data-act="open">Inspect Payload</button>
            </div>
          </div>
        `;
        decSlot.querySelector('[data-act="log"]').addEventListener('click', () => {
          SFX.ok();
          const dc = decSlot.querySelector('#mcp-dec-card');
          dc.classList.add('resolved');
          dc.innerHTML = '<div class="mcp-decision-meta"><strong style="color:#34d399;">✓ Incident logged to append-only JSON audit trail</strong><small>Zero rows modified • SQLite remained strictly read-only</small></div>';
        });
        decSlot.querySelector('[data-act="open"]').addEventListener('click', () => {
          SFX.click();
          cardEl.classList.add('open');
        });
      }
    }

    mount.querySelectorAll('[data-sc]').forEach((btn) => {
      btn.addEventListener('click', () => runScenario(btn.dataset.sc));
    });
    runScenario('inventory');
  }

  /* BOOT ALL ENHANCEMENTS */
  document.addEventListener('DOMContentLoaded', () => {
    initPcbBus();
    initSlidingTabs();
    initMorphCopy();
    initSfxFab();
    initMcpInspector();
  });
})();
