// Data store for nodes and connections
// (box1 to box5 are the original network; box6 to box8 sit behind it; 'origin' is where the AI agent starts)
const nodes = [
  { id: 'box1', x: 50, y: 500, width: 100, height: 80, text: 'Sign Up', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box2', x: 200, y: 500, width: 100, height: 80, text: 'Log In', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box3', x: 350, y: 500, width: 100, height: 80, text: 'Landing Page', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box4', x: 500, y: 400, width: 100, height: 80, text: 'File Server', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box5', x: 500, y: 600, width: 100, height: 80, text: 'User Accounts', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box6', x: 650, y: 400, width: 100, height: 80, text: 'Shared Temp', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box7', x: 800, y: 500, width: 100, height: 80, text: 'Admin Panel', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'box8', x: 650, y: 600, width: 100, height: 80, text: 'Payroll DB', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { id: 'origin', x: 125, y: 340, width: 100, height: 80, text: 'AI Agent', color: '#0f172a', stroke: '#FBBF24', strokeWidth: 2 }
];

// The order matters: each principle list below has one entry per connection, in this order.
const connections = [
  { id: 'arrow1', from: 'box1', to: 'box2' },
  { id: 'arrow2', from: 'box2', to: 'box3' },
  { id: 'arrow3', from: 'box3', to: 'box4' },
  { id: 'arrow4', from: 'box3', to: 'box5' },
  { id: 'arrow5', from: 'box4', to: 'box6' },
  { id: 'arrow6', from: 'box3', to: 'box7' },
  { id: 'arrow7', from: 'box5', to: 'box8' },
  // The agent's way in from the internet. Not tied to any principle.
  { id: 'arrow8', from: 'origin', to: 'box1', neutral: true },
  { id: 'arrow9', from: 'origin', to: 'box2', neutral: true }
];

const ORIGIN_ID = 'origin';
const NEUTRAL_LINK_COLOR = '#64748b';

// Create a stage (container for all layers). It is sized to its column by fitStage() below.
const containerEl = document.getElementById('container');
const stage = new Konva.Stage({
  container: 'container',
  width: containerEl.clientWidth || 1,
  height: containerEl.clientHeight || 1,
});

// Create a layer
const bgLayer = new Konva.Layer();
const fgLayer = new Konva.Layer();
const topLayer = new Konva.Layer({ listening: false }); // agent token, trail numbers, status tags
stage.add(bgLayer);
stage.add(fgLayer);
stage.add(topLayer);

stage.container().style.backgroundColor = '#1e293b';

// Create a background rectangle that covers the stage (fitStage() keeps it covering after resizes)
const bgRect = new Konva.Rect({
  x: 0,
  y: 0,
  width: stage.width(),
  height: stage.height(),
  fillLinearGradientStartPoint: { x: 0, y: 0 },
  fillLinearGradientEndPoint: { x: stage.width(), y: stage.height() },
  fillLinearGradientColorStops: [
    0, '#1e293b',
    0.5, '#0f172a',
    1, 'rgba(15, 23, 42, 0)',
  ],
  listening: false,
});

// Add it to the layer FIRST so it stays in the background
bgLayer.add(bgRect);

const nodeMap = new Map(); // Quick lookup by ID: id -> Konva.Group
const arrowMap = new Map(); // Quick lookup by ID: id -> Konva.Arrow
const nodeData = new Map(); // Quick lookup by ID: id -> data entry from nodes

// Agent status per box (set by agent.js). Hovering a box restores this look when the mouse leaves.
const STATUS_LOOK = {
  probed:   { color: '#FBBF24', ink: '#1A1206', label: 'PROBED' },
  blocked:  { color: '#60A5FA', ink: '#06142A', label: 'BLOCKED' },
  breached: { color: '#F87171', ink: '#2A0805', label: 'BREACHED' },
  patched:  { color: '#4ADE80', ink: '#062A14', label: 'PATCHED' },
};
const boxStatus = {};
let hoveredId = null; // the box under the mouse keeps its hover look until the mouse leaves

// The look a box returns to: its status outline if it has one, otherwise its default stroke
function applyBoxLook(id) {
  const data = nodeData.get(id);
  const rect = nodeMap.get(id).findOne(`#${id}-rect`);
  const look = STATUS_LOOK[boxStatus[id]];
  rect.fill(data.color);
  rect.dash(id === ORIGIN_ID ? [6, 4] : []);
  rect.stroke(look ? look.color : (data.stroke ?? 'transparent'));
  rect.strokeWidth(look ? 4 : (data.strokeWidth ?? 1));
}

// 1. Create Nodes (Boxes)
nodes.forEach(data => {
  const group = new Konva.Group({
    x: data.x,
    y: data.y,
    draggable: true,
  });

  const rect = new Konva.Rect({
    id: `${data.id}-rect`,
    width: data.width,
    height: data.height,
    fill: data.color,
    stroke: data.stroke,
    strokeWidth: data.strokeWidth,
    cornerRadius: 4,
    shadowBlur: 5,
  });

  const label = new Konva.Text({
    text: data.text,
    width: data.width,
    height: data.height,
    padding: 6,
    align: 'center',
    verticalAlign: 'middle',
    fill: 'white',
    fontSize: 14,
  });

  group.on('mouseover', function changeStroke() {
    hoveredId = data.id;
    const targetRect = this.findOne(`#${data.id}-rect`);
    if (!targetRect) return;
    targetRect.stroke('#f88e38');
    targetRect.fill('#f88e388a');
    targetRect.strokeWidth(2);
    targetRect.dash([6, 4]);
    document.body.style.cursor = 'pointer';
  });

  group.on('mouseout', function resetStroke() {
    hoveredId = null;
    applyBoxLook(data.id);
    document.body.style.cursor = 'default';
  });

  group.add(rect);
  group.add(label);
  fgLayer.add(group);

  // Store reference
  nodeMap.set(data.id, group);
  nodeData.set(data.id, data);
  applyBoxLook(data.id);

  // Rerender arrows whenever ANY box moves
  group.on('dragmove', () => {
    updateAllArrows();
    redrawAgentLayer();
  });
});

// 2. Create Arrows
connections.forEach(conn => {
  const color = conn.neutral ? NEUTRAL_LINK_COLOR : 'green';
  const arrow = new Konva.Arrow({
    id: conn.id,
    x: 0,
    y: 0,
    points: [0, 0, 0, 0],
    pointerLength: 0,
    pointerWidth: 0,
    dash: [12, 8],
    fill: color,
    stroke: color,
    strokeWidth: 4,
  });

  bgLayer.add(arrow);
  arrowMap.set(conn.id, { arrow, from: conn.from, to: conn.to });
});

// Center of a node, from its current position and its real size
function nodeCenter(id) {
  const group = nodeMap.get(id);
  const data = nodeData.get(id);
  return { x: group.x() + data.width / 2, y: group.y() + data.height / 2 };
}

// 3. Central update function
function updateAllArrows() {
  arrowMap.forEach(({ arrow, from, to }) => {
    if (!nodeMap.get(from) || !nodeMap.get(to)) return;

    // Calculate center points based on group positions and each box's size
    const a = nodeCenter(from);
    const b = nodeCenter(to);

    arrow.points([a.x, a.y, b.x, b.y]);
  });
}

// Initial draw
updateAllArrows();

// Which connections each principle protects (1 = protects that connection, in the order of `connections`).
// A connection turns red when any principle that protects it is switched off.
const numPrinciples = 8;

const principleLists = {
  1: [0, 1, 0, 1, 0, 0, 1, 0, 0], // Least Privilege: Log In to User Accounts to Payroll DB
  2: [0, 0, 1, 0, 0, 1, 0, 0, 0], // Open Design: File Server, Admin Panel
  3: [1, 1, 0, 0, 0, 1, 0, 0, 0], // Separation of Privilege: Log In, Admin Panel
  4: [0, 1, 0, 0, 0, 1, 0, 0, 0], // Fail-Safe Defaults: the way to Admin Panel
  5: [0, 0, 1, 1, 1, 0, 0, 0, 0], // Least Common Mechanism: Shared Temp, User Accounts
  6: [1, 1, 0, 1, 0, 0, 0, 0, 0], // Economy of Mechanism: Log In, User Accounts
  7: [0, 0, 1, 1, 0, 0, 0, 0, 0], // Least Astonishment: File Server, User Accounts
  8: [0, 0, 1, 1, 0, 0, 1, 0, 0], // Complete Mediation: File Server to Payroll DB
};

const principleStates = {};
for (let j = 1; j <= numPrinciples; j++) principleStates[j] = true;

function updateAllArrowColors() {
  for (let i = 0; i < connections.length; i++) {
    const arrow = arrowMap.get(connections[i].id).arrow;

    let associatedCount = 0;
    let allTrue = true;

    for (let j = 1; j <= numPrinciples; j++) {
      const list = principleLists[j];
      if (list && list[i] == 1) {
        associatedCount++;
        if (!principleStates[j]) {
          allTrue = false;
        }
      }
    }

    // Skip arrows with no associated principles, or color green only when every linked principle is true
    if (associatedCount === 0) continue;

    const targetColor = allTrue ? 'green' : 'red';
    arrow.to({
      fill: targetColor,
      stroke: targetColor,
      duration: 1,
    });
  }
}

// Called by the switches in index.html. The agent (agent.js) owns the on/off state,
// so the switches and the arrow colors always match what the simulation is doing.
function Togglebutton(principleNum) {
  if (!(principleNum in principleStates)) return;
  Agent.toggle(principleNum);
}

// Sync the switches and arrow colors with the agent's state.
function updatePrincipleSwitches(on) {
  let changed = false;
  for (let j = 1; j <= numPrinciples; j++) {
    const isOn = !!on[j];
    const input = document.getElementById(`principle${j}`);
    if (input) input.checked = isOn;
    if (principleStates[j] !== isOn) {
      principleStates[j] = isOn;
      changed = true;
    }
  }
  if (changed) updateAllArrowColors();
}

const flowAnim = new Konva.Animation((frame) => {
  const offset = -(frame.time / 1000) * 40;
  for (const conn of connections) {
    arrowMap.get(conn.id)?.arrow.dashOffset(offset);
  }
}, bgLayer);

flowAnim.start();

// Play / pause auto-play (see agent.js)
function Playbutton() {
  Agent.playPause();
}


// ---------------------------------------------------------------------------
// Fit the map to its column, and refit when the window changes size
// ---------------------------------------------------------------------------

const MAP_MARGIN = { left: 30, right: 40, top: 40, bottom: 50 }; // room for the agent token and status tags

function fitStage() {
  const W = containerEl.clientWidth;
  const H = containerEl.clientHeight;
  if (!W || !H) return;

  const minX = Math.min(...nodes.map(n => n.x)) - MAP_MARGIN.left;
  const minY = Math.min(...nodes.map(n => n.y)) - MAP_MARGIN.top;
  const maxX = Math.max(...nodes.map(n => n.x + n.width)) + MAP_MARGIN.right;
  const maxY = Math.max(...nodes.map(n => n.y + n.height)) + MAP_MARGIN.bottom;
  const s = Math.min(W / (maxX - minX), H / (maxY - minY));

  stage.size({ width: W, height: H });
  stage.scale({ x: s, y: s });
  stage.position({
    x: (W - (maxX - minX) * s) / 2 - minX * s,
    y: (H - (maxY - minY) * s) / 2 - minY * s,
  });

  // Keep the background gradient covering the whole stage
  bgRect.position({ x: -stage.x() / s, y: -stage.y() / s });
  bgRect.size({ width: W / s, height: H / s });
  bgRect.fillLinearGradientEndPoint({ x: W / s, y: H / s });
  stage.batchDraw();
}

if (window.ResizeObserver) {
  new ResizeObserver(fitStage).observe(containerEl);
} else {
  window.addEventListener('resize', fitStage);
}
fitStage();


// ---------------------------------------------------------------------------
// Agent visuals: box status, the agent's numbered trail, and the agent token
// (the agent's logic lives in agent.js; this part only draws what it reports)
// ---------------------------------------------------------------------------

const TRAIL_COLOR = '#E2E8F0';
const AGENT_COLOR = '#FBBF24';
const INK = '#0f172a';

const trailGroup = new Konva.Group({ listening: false });
bgLayer.add(trailGroup); // above the connections, below the boxes
const badgeGroup = new Konva.Group();
const tagGroup = new Konva.Group();
topLayer.add(tagGroup, badgeGroup);

let lastAgentState = null;
let lastAgentAt = null;

// Undirected adjacency, so the trail follows the connections instead of cutting across boxes
const adjacency = {};
nodes.forEach(n => { adjacency[n.id] = []; });
connections.forEach(c => { adjacency[c.from].push(c.to); adjacency[c.to].push(c.from); });

// Shortest route between two boxes along the connections (breadth-first search)
function routeBetween(from, to) {
  if (from === to) return [from];
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === to) break;
    for (const n of adjacency[cur]) {
      if (!(n in prev)) { prev[n] = cur; queue.push(n); }
    }
  }
  if (!(to in prev)) return [from, to];
  const path = [];
  for (let at = to; at !== null; at = prev[at]) path.unshift(at);
  return path;
}

// Where the line from a box's center toward a point leaves the box (plus pad)
function edgePoint(id, toward, pad) {
  const a = nodeCenter(id);
  const data = nodeData.get(id);
  const dx = toward.x - a.x, dy = toward.y - a.y;
  if (dx === 0 && dy === 0) return a;
  const hw = data.width / 2 + pad, hh = data.height / 2 + pad;
  const t = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

// Shift a segment sideways (to the left of travel) so trips in opposite directions don't overlap
function shiftLeft(pts, d) {
  const dx = pts[2] - pts[0], dy = pts[3] - pts[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = dy / len * d, ny = -dx / len * d;
  return [pts[0] + nx, pts[1] + ny, pts[2] + nx, pts[3] + ny];
}

function drawTrail(trail) {
  trailGroup.destroyChildren();
  badgeGroup.destroyChildren();
  const used = {};

  for (let i = 1; i < trail.length; i++) {
    const path = routeBetween(trail[i - 1], trail[i]);
    const legs = [];
    for (let k = 1; k < path.length; k++) {
      const from = path[k - 1], to = path[k];
      const isFinal = k === path.length - 1;
      const p1 = edgePoint(from, nodeCenter(to), 2);
      // Middle legs run into the next box's center, hidden under it, so the legs join up
      const p2 = isFinal ? edgePoint(to, nodeCenter(from), 6) : nodeCenter(to);
      const visEnd = edgePoint(to, nodeCenter(from), 6);
      legs.push({
        key: `${from}>${to}`,
        pts: shiftLeft([p1.x, p1.y, p2.x, p2.y], 5),
        visible: shiftLeft([p1.x, p1.y, visEnd.x, visEnd.y], 5),
      });
    }

    legs.forEach((leg, k) => {
      const opts = { points: leg.pts, stroke: TRAIL_COLOR, strokeWidth: 3 };
      if (k === legs.length - 1) {
        trailGroup.add(new Konva.Arrow({ ...opts, fill: TRAIL_COLOR, pointerLength: 11, pointerWidth: 11 }));
      } else {
        trailGroup.add(new Konva.Line(opts));
      }
    });

    // The move's number sits beside the middle of its first leg.
    // Repeat trips on the same leg stack further out, so numbers never cover each other.
    const first = legs[0];
    const n = used[first.key] || 0;
    used[first.key] = n + 1;
    const p = shiftLeft(first.visible, 13 + n * 26);
    const badge = new Konva.Group({ x: (p[0] + p[2]) / 2, y: (p[1] + p[3]) / 2 });
    badge.add(new Konva.Circle({ radius: 12, fill: TRAIL_COLOR, stroke: INK, strokeWidth: 2 }));
    const num = new Konva.Text({ text: String(i), fontSize: 12, fontStyle: 'bold', fill: INK });
    num.offsetX(num.width() / 2);
    num.offsetY(num.height() / 2);
    badge.add(num);
    badgeGroup.add(badge);
  }
}

// Status: a colored outline on the box and a tag underneath it
function drawStatuses(zones) {
  tagGroup.destroyChildren();
  nodes.forEach(data => {
    if (data.id === ORIGIN_ID) return;
    boxStatus[data.id] = zones[data.id];
    if (data.id !== hoveredId) applyBoxLook(data.id);

    const look = STATUS_LOOK[zones[data.id]];
    if (!look) return;
    const group = nodeMap.get(data.id);
    const text = new Konva.Text({ x: 8, y: 4, text: look.label, fontSize: 11, fontStyle: 'bold', fill: look.ink });
    const w = text.width() + 16;
    const tag = new Konva.Group({ x: group.x() + data.width / 2 - w / 2, y: group.y() + data.height + 6 });
    tag.add(new Konva.Rect({ width: w, height: 20, cornerRadius: 10, fill: look.color }));
    tag.add(text);
    tagGroup.add(tag);
  });
  fgLayer.batchDraw();
}

// The agent token, at the top-right corner of the box it is working on
const agentToken = new Konva.Group();
const agentPulse = new Konva.Circle({ radius: 16, stroke: AGENT_COLOR, strokeWidth: 3, opacity: 0.7 });
agentToken.add(agentPulse);
agentToken.add(new Konva.Circle({ radius: 16, fill: AGENT_COLOR, stroke: INK, strokeWidth: 2 }));
const agentLabel = new Konva.Text({ text: 'AI', fontSize: 12, fontStyle: 'bold', fill: INK });
agentLabel.offsetX(agentLabel.width() / 2);
agentLabel.offsetY(agentLabel.height() / 2);
agentToken.add(agentLabel);
topLayer.add(agentToken);

new Konva.Animation(frame => {
  const t = (frame.time % 1400) / 1400;
  agentPulse.radius(16 + 14 * t);
  agentPulse.opacity(0.7 * (1 - t));
}, topLayer).start();

let agentTween = null;
function placeAgent(id, animate) {
  const group = nodeMap.get(id);
  const data = nodeData.get(id);
  const target = { x: group.x() + data.width, y: group.y() };
  if (agentTween) { agentTween.destroy(); agentTween = null; }
  if (animate) {
    agentTween = new Konva.Tween({ node: agentToken, duration: 0.6, x: target.x, y: target.y, easing: Konva.Easings.EaseInOut });
    agentTween.play();
  } else {
    agentToken.position(target);
  }
}

// Redraw everything that depends on box positions (used while a box is dragged)
function redrawAgentLayer() {
  if (!lastAgentState) return;
  drawTrail(lastAgentState.trail);
  drawStatuses(lastAgentState.zones);
  placeAgent(lastAgentState.agentAt, false);
}

// Called by agent.js whenever its state changes
function renderAgentOnMap(state) {
  drawTrail(state.trail);
  drawStatuses(state.zones);
  // The agent updates its state in place, so compare with a saved value
  if (lastAgentAt !== state.agentAt) placeAgent(state.agentAt, lastAgentAt !== null);
  lastAgentAt = state.agentAt;
  lastAgentState = state;
  topLayer.batchDraw();
  bgLayer.batchDraw();
}

placeAgent(ORIGIN_ID, false);
