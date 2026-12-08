// Data store for nodes and connections
const nodes = [
  { name: 'Sign Up', id: 1, x: 50, y: 500, width: 100, height: 80, text: 'Sign Up', color: '#2f3744', stroke: 'white', strokeWidth: 1},
  { name: 'Log In', id: 2, x: 200, y: 500, width: 100, height: 80, text: 'Log In', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { name: 'Landing Page', id: 3, x: 350, y: 500, width: 100, height: 80, text: 'Landing Page', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { name: 'File Server', id: 4, x: 500, y: 400, width: 100, height: 80, text: 'File Server', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { name: 'User Accounts', id: 5, x: 500, y: 600, width: 100, height: 80, text: 'User Accounts', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { name: 'Payroll DB', id: 6, x: 700, y: 600, width: 100, height: 80, text: 'Payroll DB', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { name: 'Shared Temp', id: 7, x: 700, y: 400, width: 100, height: 80, text: 'Shared Temp', color: '#2f3744', stroke: 'white', strokeWidth: 1 },
  { name: 'Admin Portal', id: 8, x: 900, y: 500, width: 100, height: 80, text: 'Admin Portal', color: '#2f3744', stroke: 'white', strokeWidth: 1 },

];

const connections = [
  { name: 'signup-to-login', id: 'arrow1', from: 'Sign Up', to: 'Log In' },
  { name: 'login-to-landing', id: 'arrow2', from: 'Log In', to: 'Landing Page' },
  { name: 'landing-to-file', id: 'arrow3', from: 'Landing Page', to: 'File Server' },
  { name: 'landing-to-user', id: 'arrow4', from: 'Landing Page', to: 'User Accounts' },
  { name: 'file-to-shared', id: 'arrow5', from: 'File Server', to: 'Shared Temp' },
  { name: 'user-to-payroll', id: 'arrow6', from: 'User Accounts', to: 'Payroll DB' },
  { name: 'landing-to-admin', id: 'arrow7', from: 'Landing Page', to: 'Admin Portal' },
];

// Create a stage (container for all layers)
const stage = new Konva.Stage({
  container: 'container',
  width: window.innerWidth,
  height: window.innerHeight,
});

// Create a layer
const bgLayer = new Konva.Layer();
const fgLayer = new Konva.Layer();
stage.add(bgLayer);
stage.add(fgLayer);

stage.container().style.backgroundColor = '#1e293b';

// Create a background rectangle that matches stage dimensions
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
bgLayer.add(bgRect);

// Add it to the layer FIRST so it stays in the background
bgLayer.add(bgRect)

const nodeMap = new Map(); // Quick lookup by ID: id -> Konva.Group
const arrowMap = new Map(); // Quick lookup by ID: id -> Konva.Arrow

// 1. Create Nodes (Boxes)
nodes.forEach(data => {
  const defaultStroke = data.stroke ?? 'transparent';
  const defaultStrokeWidth = data.strokeWidth ?? 1;
  
  const group = new Konva.Group({
    x: data.x,
    y: data.y,
    draggable: true,
  });

  const rect = new Konva.Rect({
    id: `${data.id}`,
    name: data.name,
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
    align: 'center',
    verticalAlign: 'middle',
    fill: 'white',
    fontSize: 14,
  });

  group.on('mouseover', function changeStroke() {
    const targetRect = this.findOne(`#${data.id}`);
    if (!targetRect) return;
    targetRect.stroke('#f88e38');
    targetRect.fill('#f88e388a');
    targetRect.strokeWidth(2);
    targetRect.dash([6, 4]);
    document.body.style.cursor = 'pointer';
  });

  group.on('mouseout', function resetStroke() {
    const targetRect = this.findOne(`#${data.id}`);
    if (!targetRect) return;
    targetRect.stroke(defaultStroke);
    targetRect.fill('#2f3744');
    targetRect.strokeWidth(defaultStrokeWidth);
    targetRect.dash([]);
    document.body.style.cursor = 'default';
  });

  group.add(rect);
  group.add(label);
  fgLayer.add(group);

  // Store reference
  nodeMap.set(data.name, group);

  // Rerender arrows whenever ANY box moves
  group.on('dragmove', updateAllArrows);
});

// 2. Create Arrows
connections.forEach(conn => {
  const arrow = new Konva.Arrow({
    id: conn.id,
    name: conn.name,
    x: 0,
    y: 0,
    points: [0, 0, 0, 0],
    pointerLength: 0,
    pointerWidth: 0,
    dash: [12, 8],
    fill: 'green',
    stroke: 'green',
    strokeWidth: 4,
    value: true,
  });

  bgLayer.add(arrow);
  arrowMap.set(conn.name, { arrow, from: conn.from, to: conn.to });
});

// 3. Central update function
function updateAllArrows() {
  arrowMap.forEach(({ arrow, from, to }) => {
    const fromNode = nodeMap.get(from);
    const toNode = nodeMap.get(to);

    if (!fromNode || !toNode) return;

    // Calculate center points based on group positions
    const x1 = fromNode.x() + 50; // Half of width (100 / 2)
    const y1 = fromNode.y() + 40; // Half of height (80 / 2)

    const x2 = toNode.x() + 50;
    const y2 = toNode.y() + 40;

    arrow.points([x1, y1, x2, y2]);
  });
}

// Initial draw
updateAllArrows();
numPrinciples = 8;

// signup->login, login->landingpage, landingpage->fileserver, landingpage->useraccounts, fileserver->sharedtemp, useraccounts->payrolldb, landingpage->adminportal
principle1List = [0, 0, 1, 1, 0, 1, 1];
principle2List = [0, 0, 0, 0, 0, 0, 1];
principle3List = [0, 0, 0, 0, 0, 1, 1];
principle4List = [0, 1, 0, 0, 1, 0, 0];
principle5List = [0, 0, 0, 0, 1, 0, 0];
principle6List = [0, 0, 1, 1, 0, 0, 0];
principle7List = [1, 1, 0, 0, 0, 0, 0];
principle8List = [1, 1, 0, 1, 0, 0, 0];


const principleLists = {
  1: principle1List,
  2: principle2List,
  3: principle3List,
  4: principle4List,
  5: principle5List,
  6: principle6List,
  7: principle7List,
  8: principle8List,
};

const principleStates = {
  1: true,
  2: true,
  3: true,
  4: true,
  5: true,
  6: true,
  7: true,
  8: true,
};

function updateAllArrowColors() {
  for (let i = 0; i < connections.length; i++) {
    const arrow = arrowMap.get(connections[i].name).arrow;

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

    if (allTrue) {
      arrow.to({
        fill: 'green',
        stroke: 'green',
        value: true,
        duration: 0.5,
      });
    }
    else {
      arrow.to({
        fill: 'red',
        stroke: 'red',
        value: false,
        duration: 0.5,
      });
    }
  }
}

function Togglebutton(principleNum) {
  if (!(principleNum in principleStates)) return;

  principleStates[principleNum] = !principleStates[principleNum];
  if (principleStates[principleNum]) {
    document.getElementById("prinicpleNum").innerHTML = Number(document.getElementById("prinicpleNum").innerHTML) + 1;
  }
  else {
    document.getElementById("prinicpleNum").innerHTML = Number(document.getElementById("prinicpleNum").innerHTML) - 1;
  }
  updateAllArrowColors();
}

const flowAnim = new Konva.Animation((frame) => {
  const offset = -(frame.time / 1000) * 40;
  for (const conn of connections) {
    arrowMap.get(conn.name)?.arrow.dashOffset(offset);
  }
}, bgLayer);

flowAnim.start();

async function Playbutton(btn)  {
  if (btn.value == "pause_circle") {
    btn.value = "play_arrow";
  }
  else {
    btn.value = "pause_circle";
    void btn.offsetWidth; 
  }

  btn.classList.toggle('pulsate');

  const dict = new Map();
  for (let i = 0; i < connections.length; i++) {
      const arrow = arrowMap.get(connections[i].name).arrow;
      dict.set(connections[i].from + " to " + connections[i].to, arrow.attrs.value); // Sending entire names rather than short names
    }

  // Created an Array to retrieve all 8 principles and their state, only added if false
  const offPrinciples = [];
  for (let j = 1; j <= numPrinciples; j++) {
    if (!principleStates[j]) {
      offPrinciples.push(document.getElementsByClassName("switchLabel")[j - 1].innerHTML);
    }
  }
  
  //Created array to retrieve "guards" of each node by its respective principle
    const guards = {};
  for (let i = 0; i < connections.length; i++) {
    const names = [];
    for (let j = 1; j <= numPrinciples; j++) {
      if (principleLists[j][i] == 1) {
        names.push(document.getElementsByClassName("switchLabel")[j - 1].innerHTML);
      }
    }
    guards[connections[i].from + " to " + connections[i].to] = names;
  }

  // Package data turned into object and off principles and guarded connections
  const dataToSend = {
    connections: Object.fromEntries(dict),
    principlesOff: offPrinciples,
    guardedBy: guards
  };

  // Visuals
  document.getElementById("storyPanel").style.display = "block";
  document.getElementById("storyText").innerText = "Hacking in progress...";

  try {
    const response = await fetch("http://127.0.0.1:8000", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dataToSend)
    });

    const reply = await response.json();
    console.log("Python responded:", reply);
    //Claudes reply
    document.getElementById("storyText").innerText = reply.story;
  } catch (err) {
    console.error("Could not reach Python script. Is it running?", err);
  }

  // Resets button after Claude finishes report
  btn.value = "play_arrow";
  btn.classList.remove('pulsate');

}