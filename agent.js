// The AI agent: plans and plays its moves, handles patches, and drives the feed and controls.
// Controls: Play/Pause (auto-play), Next step (one move; also Space or Right Arrow), Reset.
// It reads attack scripts from attacks.js and draws on the map through script.js
// (renderAgentOnMap and updatePrincipleSwitches).
//
// Right now the agent is scripted. Later the back end will pick the moves, using the same step shape.

const AGENT_CONFIG = {
  stepDelayMs: 3500,      // Auto-play: time between moves
  autoLaunch: true,       // start the agent automatically when a principle is switched off
  armDelayMs: 1500,       // pause between switching a principle off and the agent starting
  firstStepDelayMs: 400,  // pause between Launch and the first move
  feedVisible: 6,         // feed entries kept on screen
};

const Agent = (() => {
  const cfg = AGENT_CONFIG;
  const targetIds = nodes.map(n => n.id).filter(id => id !== ORIGIN_ID);
  let queue = [];   // the whole run: steps already played plus steps still to play
  let idx = 0;      // index of the next step
  let stepTimers = [];
  let armTimer = null;

  const allOn = () => {
    const on = {};
    PRINCIPLES.forEach(p => { on[p.num] = true; });
    return on;
  };
  const freshZones = () => {
    const z = {};
    nodes.forEach(n => { z[n.id] = 'idle'; });
    return z;
  };
  const blankRun = status => ({
    zones: freshZones(),
    trail: [ORIGIN_ID],
    agentAt: ORIGIN_ID,
    log: [],
    status,
    pending: false,
    stepNum: 0,
    stepTotal: 0,
  });

  const state = Object.assign(blankRun('idle'), { on: allOn(), mode: 'presenter' }); // mode: 'presenter' (step by step) or 'auto' (playing)

  const nodeName = id => nodes.find(n => n.id === id).text;
  const running = () => queue.length > 0 && idx < queue.length;
  const breachedCount = zones => targetIds.filter(id => zones[id] === 'breached').length;

  function set(patch) {
    Object.assign(state, patch);
    render();
  }

  function clearStepTimers() {
    stepTimers.forEach(clearTimeout);
    stepTimers = [];
  }

  function clearAll() {
    clearStepTimers();
    if (armTimer) { clearTimeout(armTimer); armTimer = null; }
    queue = [];
    idx = 0;
  }

  // ---------- planning ----------

  function buildSteps(on) {
    const off = PRINCIPLES.filter(p => !on[p.num]);
    const active = PRINCIPLES.filter(p => on[p.num]);
    const steps = [{ at: ORIGIN_ID, kind: 'info', text: 'Agent online. Mapping the target network…' }];

    const tryBlocked = p => {
      steps.push({ at: p.attack.blocked.at, kind: 'probe', text: p.attack.tryText, tag: p.name });
      steps.push({ at: p.attack.blocked.at, kind: 'blocked', text: p.attack.blocked.text, tag: p.name });
    };

    if (off.length === 0) {
      steps.push({ at: ORIGIN_ID, kind: 'info', text: `All ${PRINCIPLES.length} principles active. Trying common attacks anyway…` });
      ALL_ON_ATTEMPTS.forEach(num => tryBlocked(getPrinciple(num)));
    } else {
      steps.push({ at: ORIGIN_ID, kind: 'info', text: `Recon: ${off.length} of ${PRINCIPLES.length} principles look weak. Choosing exploits.` });
      // Try one defended system first, so the room sees a block before the breaches
      if (active.length) tryBlocked(active[0]);
      off.forEach(p => {
        steps.push({ kind: 'info', text: `New target: ${p.name} is OFF.`, tag: p.name, principle: p.num });
        p.attack.steps.forEach(s => {
          steps.push({ at: s.at, kind: s.kind, text: s.text, tag: p.name, principle: p.num });
        });
      });
    }
    steps.push({ kind: 'summary' });
    return steps;
  }

  // ---------- playing ----------

  function applyStep(s, i, done) {
    const zones = { ...state.zones };
    let text = s.text;

    if (s.kind === 'summary') {
      const n = breachedCount(zones);
      text = n === 0
        ? `Attack failed. 0 of ${targetIds.length} systems compromised. Agent disengages.`
        : `${n} of ${targetIds.length} systems compromised. Agent is stealing data.`;
    } else if (s.at) {
      const cur = zones[s.at];
      if (s.kind === 'breach') zones[s.at] = 'breached';
      else if (s.kind === 'blocked' && cur !== 'breached' && cur !== 'patched') zones[s.at] = 'blocked';
      else if (s.kind === 'probe' && cur === 'idle') zones[s.at] = 'probed';
    }

    const at = s.at || state.agentAt;
    const trail = state.trail[state.trail.length - 1] !== at ? [...state.trail, at] : state.trail;
    const num = i + 1;

    set({
      zones,
      trail,
      agentAt: at,
      log: [...state.log, {
        t: `STEP ${String(num).padStart(2, '0')}`,
        kind: s.kind === 'summary' ? 'info' : s.kind,
        text,
        tag: s.tag || '',
      }],
      status: done ? 'finished' : (state.mode === 'auto' ? 'probing' : 'paused'),
      pending: !done,
      stepNum: num,
    });
  }

  function advance() {
    if (idx >= queue.length) return;
    const i = idx;
    idx = i + 1;
    const done = idx >= queue.length;
    applyStep(queue[i], i, done);
    if (done) {
      queue = [];
      idx = 0;
      return;
    }
    if (state.mode === 'auto') stepTimers.push(setTimeout(advance, cfg.stepDelayMs));
  }

  function run(onArg) {
    const on = onArg || state.on;
    clearAll();
    queue = buildSteps(on);
    idx = 0;
    set(Object.assign(blankRun('probing'), { pending: true, stepTotal: queue.length }));
    stepTimers.push(setTimeout(advance, cfg.firstStepDelayMs));
  }

  // The security team switches a principle back on after the agent has started
  function patch(num) {
    const p = getPrinciple(num);
    const isRunning = running();
    let foiled = false;

    if (isRunning) {
      const rest = queue.slice(idx);
      const kept = rest.filter(s => s.principle !== num);
      foiled = kept.length < rest.length;
      if (foiled) {
        const counter = [
          { at: p.attack.blocked.at, kind: 'probe', text: p.attack.tryText, tag: p.name },
          { at: p.attack.blocked.at, kind: 'blocked', text: `Hotfix in place. ${p.attack.blocked.text}`, tag: p.name },
        ];
        if (kept.some(s => s.kind !== 'summary')) {
          counter.push({ kind: 'info', text: 'Agent adapts: that gap is closed. Looking for another way in…' });
        }
        queue = [...queue.slice(0, idx), ...counter, ...kept];
      }
    }

    set({
      on: { ...state.on, [num]: true },
      zones: { ...state.zones, [p.weakAt]: 'patched' },
      stepTotal: isRunning ? queue.length : state.stepTotal,
      log: [...state.log, {
        t: 'DEFENSE',
        kind: 'patch',
        text: `Security team re-enabled ${p.name}. Hotfix deployed on ${nodeName(p.weakAt)}.` +
          (foiled ? ' The agent’s next move there will fail.' : ''),
        tag: p.name,
      }],
    });
  }

  // ---------- page ----------

  const $ = id => document.getElementById(id);
  const STATUS_LABEL = {
    idle: 'Idle', ready: 'Ready', arming: 'Arming…',
    probing: 'Probing', paused: 'Paused - press Next', finished: 'Finished',
  };
  const BADGE_LABEL = { info: 'INFO', probe: 'PROBE', blocked: 'BLOCKED', breach: 'BREACH', patch: 'PATCHED' };

  function renderFeed() {
    const feed = $('feed');
    feed.textContent = '';
    if (state.log.length === 0) {
      const li = document.createElement('li');
      li.className = 'feed-idle';
      li.textContent = 'Agent idle. Switch a principle off, or press Launch Agent.';
      feed.appendChild(li);
      return;
    }
    const recent = state.log.slice(-cfg.feedVisible);
    recent.forEach((e, i) => {
      const li = document.createElement('li');
      li.className = `entry ${e.kind}${i === recent.length - 1 ? ' newest' : ''}`;

      const meta = document.createElement('div');
      meta.className = 'entry-meta';
      const t = document.createElement('span');
      t.className = 'entry-step';
      t.textContent = e.t;
      const badge = document.createElement('span');
      badge.className = `badge ${e.kind}`;
      badge.textContent = BADGE_LABEL[e.kind] || 'INFO';
      const tag = document.createElement('span');
      tag.className = 'entry-principle';
      tag.textContent = e.tag;
      meta.append(t, badge, tag);

      const text = document.createElement('div');
      text.className = 'entry-text';
      text.textContent = e.text;

      li.append(meta, text);
      feed.appendChild(li);
    });
  }

  function render() {
    updatePrincipleSwitches(state.on);
    renderAgentOnMap(state);

    // Play button: shows pause while the agent is auto-playing (or about to start in auto-play)
    const playing = state.mode === 'auto' && (state.pending || state.status === 'arming');
    const play = $('playButton');
    play.value = playing ? 'pause_circle' : 'play_arrow';
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    play.title = playing ? 'Pause' : 'Play';

    const next = $('btn-next');
    next.disabled = !state.pending;
    if (state.pending) {
      next.textContent = state.stepNum > 0 ? `Next step  ${state.stepNum + 1} / ${state.stepTotal}` : 'Next step';
    } else {
      next.textContent = state.status === 'finished' ? 'Run complete' : 'Next step';
    }

    const status = $('agent-status');
    status.textContent = STATUS_LABEL[state.status] || state.status;
    status.dataset.status = state.status;
    $('step-counter').textContent = state.stepTotal ? `Step ${state.stepNum} / ${state.stepTotal}` : '';
    $('breach-count').textContent = `${breachedCount(state.zones)} / ${targetIds.length} systems breached`;

    renderFeed();
  }

  // ---------- controls ----------

  // The play button calls Playbutton() in script.js, which calls api.playPause()
  $('btn-next').addEventListener('click', () => api.next());
  $('btn-reset').addEventListener('click', () => api.reset());

  // Space or Right Arrow advances while moves are waiting, wherever focus is.
  // This also stops Space from flipping a focused switch in the middle of a run.
  const advanceKey = e =>
    !e.altKey && !e.ctrlKey && !e.metaKey &&
    (e.key === ' ' || e.key === 'ArrowRight') &&
    !(e.target && (e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) &&
    state.pending;
  document.addEventListener('keydown', e => {
    if (!advanceKey(e)) return;
    e.preventDefault();
    if (!e.repeat) api.next();
  });
  document.addEventListener('keyup', e => {
    if (e.key === ' ' && state.pending) e.preventDefault();
  });

  // ---------- public ----------

  const api = {
    state,

    toggle(num) {
      // Switching a principle back ON after the agent has acted is a patch, not a restart
      if (!state.on[num] && state.log.length > 0) { patch(num); return; }
      const on = { ...state.on, [num]: !state.on[num] };
      clearAll();
      set(Object.assign(blankRun(cfg.autoLaunch ? 'arming' : 'ready'), { on }));
      if (cfg.autoLaunch) {
        armTimer = setTimeout(() => { armTimer = null; run(on); }, cfg.armDelayMs);
      }
    },

    launch() { run(); },

    // Play: start a run (or resume one) in auto-play. Pause: stop after the current move.
    playPause() {
      const playing = state.mode === 'auto' && (state.pending || state.status === 'arming');
      if (playing) { api.setMode('presenter'); return; }
      api.setMode('auto');
      if (!running() && !armTimer) run();
    },

    next() {
      if (!running()) return;
      clearStepTimers();
      advance();
    },

    reset() {
      clearAll();
      set(Object.assign(blankRun('idle'), { on: allOn() }));
    },

    setMode(m) {
      if (m === state.mode) return;
      clearStepTimers();
      const isRunning = running();
      set({ mode: m, status: isRunning ? (m === 'auto' ? 'probing' : 'paused') : state.status });
      if (m === 'auto' && isRunning) stepTimers.push(setTimeout(advance, cfg.stepDelayMs));
    },
  };

  render();
  return api;
})();
