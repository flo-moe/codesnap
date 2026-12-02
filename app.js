let program = [
  { id: 1, type: 'createCube', color: '#00ff88' },
  { id: 2, type: 'rotate', val: 45 },
  { id: 3, type: 'moveX', val: 1.5 }
];

function addBlock(type) {
  const defaults = {
    createCube: { color: '#00ff88' }, createSphere: { color: '#4c97ff' },
    moveX: { val: 1 }, moveY: { val: 1 }, rotate: { val: 45 },
    setColor: { color: '#ffab19' }, wait: { val: 0.5 }
  };
  program.push({ id: Date.now() + Math.random(), type, ...defaults[type] });
  renderWorkspace();
}

function updateVal(id, key, newVal) {
  const block = program.find(b => b.id === id);
  if (block) block[key] = key === 'color' ? newVal : parseFloat(newVal) || 0;
}

function removeBlock(id) {
  program = program.filter(b => b.id !== id);
  renderWorkspace();
}

let draggedIndex = null;

function renderWorkspace() {
  const list = document.getElementById('program-list');
  list.innerHTML = '';
  
  program.forEach((block, index) => {
    const div = document.createElement('div');
    div.className = 'active-block';
    div.draggable = true;

    if (['createCube', 'createSphere'].includes(block.type)) div.classList.add('cat-3d');
    else if (['moveX', 'moveY', 'rotate'].includes(block.type)) div.classList.add('cat-move');
    else if (block.type === 'setColor') div.classList.add('cat-look');
    else div.classList.add('cat-ctrl');

    let html = '<div class="block-inputs">';
    if (block.type === 'createCube') html += `🧊 Würfel <input type="color" value="${block.color}" onchange="updateVal(${block.id}, 'color', this.value)">`;
    else if (block.type === 'createSphere') html += `⚽ Kugel <input type="color" value="${block.color}" onchange="updateVal(${block.id}, 'color', this.value)">`;
    else if (block.type === 'moveX') html += `➡️ Bewege X <input type="number" step="0.5" value="${block.val}" onchange="updateVal(${block.id}, 'val', this.value)">`;
    else if (block.type === 'moveY') html += `⬆️ Bewege Y <input type="number" step="0.5" value="${block.val}" onchange="updateVal(${block.id}, 'val', this.value)">`;
    else if (block.type === 'rotate') html += `🔄 Drehe <input type="number" step="15" value="${block.val}" onchange="updateVal(${block.id}, 'val', this.value)"> °`;
    else if (block.type === 'setColor') html += `🎨 Farbe <input type="color" value="${block.color}" onchange="updateVal(${block.id}, 'color', this.value)">`;
    else if (block.type === 'wait') html += `⏳ Warte <input type="number" step="0.1" value="${block.val}" onchange="updateVal(${block.id}, 'val', this.value)"> s`;
    
    html += `</div><button class="delete-btn" onclick="removeBlock(${block.id})">✕</button>`;
    div.innerHTML = html;

    div.addEventListener('dragstart', () => { draggedIndex = index; div.classList.add('dragging'); });
    div.addEventListener('dragend', () => div.classList.remove('dragging'));
    div.addEventListener('dragover', e => e.preventDefault());
    div.addEventListener('drop', () => {
      if (draggedIndex !== null && draggedIndex !== index) {
        const moved = program.splice(draggedIndex, 1)[0];
        program.splice(index, 0, moved);
        renderWorkspace();
      }
    });
    list.appendChild(div);
  });
}

// Three.js Szene
const container = document.getElementById('canvas3d');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f0f18);

const grid = new THREE.GridHelper(10, 10, 0x2d2d44, 0x1e1e2f);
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
scene.add(new THREE.AmbientLight(0x505060));

let objects = [];
let activeObj = null;

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();

function resetScene() {
  objects.forEach(obj => scene.remove(obj));
  objects = [];
  activeObj = null;
}

async function runProgram() {
  resetScene();
  for (const block of program) {
    if (block.type === 'createCube') {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: block.color }));
      scene.add(mesh); objects.push(mesh); activeObj = mesh;
    } else if (block.type === 'createSphere') {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 32), new THREE.MeshStandardMaterial({ color: block.color }));
      scene.add(mesh); objects.push(mesh); activeObj = mesh;
    } else if (block.type === 'moveX' && activeObj) {
      activeObj.position.x += block.val;
    } else if (block.type === 'moveY' && activeObj) {
      activeObj.position.y += block.val;
    } else if (block.type === 'rotate' && activeObj) {
      const rad = block.val * (Math.PI / 180);
      activeObj.rotation.x += rad; activeObj.rotation.y += rad;
    } else if (block.type === 'setColor' && activeObj) {
      activeObj.material.color.set(block.color);
    } else if (block.type === 'wait') {
      await new Promise(r => setTimeout(r, block.val * 1000));
      continue;
    }
    await new Promise(r => setTimeout(r, 250));
  }
}

renderWorkspace();
