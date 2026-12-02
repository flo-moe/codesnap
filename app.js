// 1. Eigene Scratch-Blöcke definieren
Blockly.common.defineBlocksWithJsonArray([
  {
    "type": "create_cube",
    "message0": "erstelle Würfel in Farbe %1",
    "args0": [{ "type": "field_colour", "name": "COLOR", "colour": "#00ff88" }],
    "previousStatement": null, "nextStatement": null, "colour": "#4c97ff"
  },
  {
    "type": "create_sphere",
    "message0": "erstelle Kugel in Farbe %1",
    "args0": [{ "type": "field_colour", "name": "COLOR", "colour": "#ffab19" }],
    "previousStatement": null, "nextStatement": null, "colour": "#4c97ff"
  },
  {
    "type": "move_x",
    "message0": "gehe %1 Schritte nach rechts",
    "args0": [{ "type": "field_number", "name": "VAL", "value": 1 }],
    "previousStatement": null, "nextStatement": null, "colour": "#9966ff"
  },
  {
    "type": "rotate_obj",
    "message0": "drehe um %1 Grad",
    "args0": [{ "type": "field_number", "name": "DEG", "value": 15 }],
    "previousStatement": null, "nextStatement": null, "colour": "#9966ff"
  },
  {
    "type": "repeat_times",
    "message0": "wiederhole %1 mal %2 %3",
    "args0": [
      { "type": "field_number", "name": "TIMES", "value": 10, "min": 1 },
      { "type": "input_dummy" },
      { "type": "input_statement", "name": "DO" }
    ],
    "previousStatement": null, "nextStatement": null, "colour": "#ffab19"
  },
  {
    "type": "wait_sec",
    "message0": "warte %1 Sekunden",
    "args0": [{ "type": "field_number", "name": "SEC", "value": 0.1, "min": 0 }],
    "previousStatement": null, "nextStatement": null, "colour": "#ffab19"
  }
]);

// 2. Code-Übersetzer (Blöcke -> JavaScript)
const jsGen = Blockly.JavaScript;
jsGen.forBlock['create_cube'] = b => `createCube('${b.getFieldValue('COLOR')}');\n`;
jsGen.forBlock['create_sphere'] = b => `createSphere('${b.getFieldValue('COLOR')}');\n`;
jsGen.forBlock['move_x'] = b => `moveX(${b.getFieldValue('VAL')});\n`;
jsGen.forBlock['rotate_obj'] = b => `rotateObj(${b.getFieldValue('DEG')});\n`;
jsGen.forBlock['wait_sec'] = b => `await wait(${b.getFieldValue('SEC')});\n`;
jsGen.forBlock['repeat_times'] = function(b) {
  const times = b.getFieldValue('TIMES');
  const branch = jsGen.statementToCode(b, 'DO');
  return `for(let i=0; i<${times}; i++) {\n${branch}}\n`;
};

// 3. Toolbox (Kategorien links wie bei Scratch)
const toolbox = {
  "kind": "categoryToolbox",
  "contents": [
    { "kind": "category", "name": "3D-Objekte", "colour": "#4c97ff", "contents": [
      { "kind": "block", "type": "create_cube" },
      { "kind": "block", "type": "create_sphere" }
    ]},
    { "kind": "category", "name": "Bewegung", "colour": "#9966ff", "contents": [
      { "kind": "block", "type": "move_x" },
      { "kind": "block", "type": "rotate_obj" }
    ]},
    { "kind": "category", "name": "Steuerung", "colour": "#ffab19", "contents": [
      { "kind": "block", "type": "repeat_times" },
      { "kind": "block", "type": "wait_sec" }
    ]}
  ]
};

// 4. Scratch-Optik ("zelos" Renderer) starten
const workspace = Blockly.inject('blocklyDiv', {
  toolbox: toolbox,
  renderer: 'zelos',
  trashcan: true,
  zoom: { controls: true, wheel: true }
});

// 5. Three.js 3D-Bühne
const container = document.getElementById('canvas3d');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x13131f);
const grid = new THREE.GridHelper(10, 10, 0x4c97ff, 0x2d2d44);
grid.position.y = -1.5;
scene.add(grid);

const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
camera.position.set(0, 1.5, 5);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);

const light = new THREE.DirectionalLight(0xffffff, 1.2);
light.position.set(3, 6, 5);
scene.add(light);
scene.add(new THREE.AmbientLight(0x606070));

let objects = [];
let activeObj = null;
function animate() { requestAnimationFrame(animate); renderer.render(scene, camera); }
animate();

// Funktionen für die Blöcke
function resetScene() { objects.forEach(o => scene.remove(o)); objects = []; activeObj = null; }
function createCube(color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color }));
  scene.add(m); objects.push(m); activeObj = m;
}
function createSphere(color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 32), new THREE.MeshStandardMaterial({ color }));
  scene.add(m); objects.push(m); activeObj = m;
}
function moveX(v) { if (activeObj) activeObj.position.x += v; }
function rotateObj(deg) {
  if (activeObj) {
    const r = deg * (Math.PI / 180);
    activeObj.rotation.x += r; activeObj.rotation.y += r;
  }
}
const wait = sec => new Promise(r => setTimeout(r, sec * 1000));

async function runCode() {
  resetScene();
  const code = jsGen.workspaceToCode(workspace);
  const asyncFn = new Function(`return (async () => {\n${code}\n})()`);
  await asyncFn();
}
