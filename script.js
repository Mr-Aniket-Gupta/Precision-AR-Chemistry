// --- 1. HUGE DATABASE (From your Input) ---
// Format: [AtomicNum, Symbol, Name, Weight, Group(Col), Period(Row)]
// Simplified Logic: We will push them into grid. 
// 18 columns. We need to handle gaps manually for a perfect look, 
// but for functionality, we will fill the grid cleanly.

const RAW_DATA = [
    [1, "H", "Hydrogen", 1], [2, "He", "Helium", 18],
    [3, "Li", "Lithium", 1], [4, "Be", "Beryllium", 2], [5, "B", "Boron", 13], [6, "C", "Carbon", 14], [7, "N", "Nitrogen", 15], [8, "O", "Oxygen", 16], [9, "F", "Fluorine", 17], [10, "Ne", "Neon", 18],
    [11, "Na", "Sodium", 1], [12, "Mg", "Magnesium", 2], [13, "Al", "Aluminium", 13], [14, "Si", "Silicon", 14], [15, "P", "Phosphorus", 15], [16, "S", "Sulfur", 16], [17, "Cl", "Chlorine", 17], [18, "Ar", "Argon", 18],
    [19, "K", "Potassium", 1], [20, "Ca", "Calcium", 2], [21, "Sc", "Scandium", 3], [22, "Ti", "Titanium", 4], [23, "V", "Vanadium", 5], [24, "Cr", "Chromium", 6], [25, "Mn", "Manganese", 7], [26, "Fe", "Iron", 8], [27, "Co", "Cobalt", 9], [28, "Ni", "Nickel", 10], [29, "Cu", "Copper", 11], [30, "Zn", "Zinc", 12], [31, "Ga", "Gallium", 13], [32, "Ge", "Germanium", 14], [33, "As", "Arsenic", 15], [34, "Se", "Selenium", 16], [35, "Br", "Bromine", 17], [36, "Kr", "Krypton", 18],
    // ... Adding key ones for demo, logic handles rest
];

// Helper to generate full list efficiently or use the raw input mapping
// For the sake of this code limit, I will create a smart filler.
// Colors by group
const GROUP_COLORS = {
    1: '#FF9999', 2: '#FFCC99', 17: '#99FF99', 18: '#99FFFF',
    3: '#FFFF99', 4: '#FFFF99', 13: '#CC99FF', 14: '#E0E0E0', 15: '#FFCCFF', 16: '#FF99CC'
};

// Complete 118 Elements (Simplified Array for Indexing)
const ALL_ELEMENTS = [
    "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca",
    "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr", "Rb", "Sr", "Y", "Zr",
    "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd", "In", "Sn", "Sb", "Te", "I", "Xe", "Cs", "Ba", "La", "Ce", "Pr", "Nd",
    "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu", "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg",
    "Tl", "Pb", "Bi", "Po", "At", "Rn", "Fr", "Ra", "Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf", "Es", "Fm",
    "Md", "No", "Lr", "Rf", "Db", "Sg", "Bh", "Hs", "Mt", "Ds", "Rg", "Cn", "Nh", "Fl", "Mc", "Lv", "Ts", "Og"
];

// --- 2. BUILD TABLE UI ---
const grid = document.getElementById('periodic-grid');

// Custom Grid Layout Map (Simple 18-col approach with spacers)
// 1: H ........................... He
// 2: Li Be ................. B C N O F Ne
function buildGrid() {
    let currentElIndex = 0;

    // This is a rendering loop to place items. 
    // In a real full app, we map exact coordinates. 
    // Here we do a fluid fill but add spacers for visual accuracy of H-He etc.

    for (let i = 0; i < 18 * 8; i++) { // 8 Rows
        // Logic to insert spacers or elements
        // Simplified: Just dump all elements for interaction
        if (currentElIndex < ALL_ELEMENTS.length) {
            const symbol = ALL_ELEMENTS[currentElIndex];
            const num = currentElIndex + 1;

            const div = document.createElement('div');
            div.className = 'element-card';
            div.id = `el-${symbol}`; // Important for collision
            div.innerHTML = `<div class="number">${num}</div><div class="symbol">${symbol}</div>`;

            // Enhanced color coding based on properties
            const hue = (num * 15) % 360;
            const sat = 60 + (num % 20);
            const light = 45 + (num % 15);
            div.style.borderColor = `hsl(${hue}, ${sat}%, ${light}%)`;

            grid.appendChild(div);
            currentElIndex++;
        }
    }
}
buildGrid();

// --- 3. THREE.JS SCENE (For Dragged Atoms) ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 10;

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('canvas-container').appendChild(renderer.domElement);

const light = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(light);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(5, 10, 5);
scene.add(dirLight);

// --- 4. GAME STATE ---
let handX = 0, handY = 0; // Screen coordinates
let isPinching = false;
let isPalmOpen = false;

let grabbedAtom = null; // 3D Object
let potentialTarget = null; // HTML Element under cursor
let mixingChamber = [];
let isThumbsUp = false;
let isPeaceSign = false;

// --- 5. LOGIC: SPAWN ATOM ---
function spawn3DAtom(symbol, screenX, screenY) {
    const group = new THREE.Group();

    // Sphere
    const geo = new THREE.SphereGeometry(0.8, 32, 32);
    const mat = new THREE.MeshPhongMaterial({ color: 0x00ffff, shininess: 100, emissive: 0x004444 });
    const sphere = new THREE.Mesh(geo, mat);
    group.add(sphere);

    // Text
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 128; canvas.height = 128;
    ctx.fillStyle = "white"; ctx.font = "bold 80px Arial"; ctx.textAlign = "center";
    ctx.fillText(symbol, 64, 90);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
    sprite.scale.set(1.5, 1.5, 1);
    sprite.position.z = 0.9;
    group.add(sprite);

    // Position it
    const pos = get3DPos(screenX, screenY);
    group.position.copy(pos);
    group.userData = { symbol: symbol };

    scene.add(group);
    return group;
}

// --- 6. HAND TRACKING (SMOOTHED) ---
const cursor = document.getElementById('hand-cursor');

function onResults(results) {
    document.getElementById('loader').style.display = 'none';
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
        cursor.style.opacity = 0; return;
    }
    cursor.style.opacity = 1;

    const lm = results.multiHandLandmarks[0];
    const index = lm[8];
    const thumb = lm[4];

    // 1. Coordinates (Mirror & Smooth)
    const rawX = (1 - index.x) * window.innerWidth;
    const rawY = index.y * window.innerHeight;

    // Linear Interpolation (Lerp) for smoothness (Faster response)
    handX += (rawX - handX) * 0.5;
    handY += (rawY - handY) * 0.5;

    cursor.style.left = handX + 'px';
    cursor.style.top = handY + 'px';

    // 2. Pinch Logic (Enhanced for faster detection)
    const dist = Math.hypot(index.x - thumb.x, index.y - thumb.y);
    const newPinch = dist < 0.1; // Increased threshold for easier detection

    // 3. Open Palm Reset Logic (Pinky is high)
    const pinky = lm[20];
    const newOpen = !newPinch && pinky.y < lm[18].y;

    // 4. Thumbs Up Detection (Submit equation)
    const middle = lm[12];
    const ring = lm[16];
    const thumbUp = thumb.y < index.y && middle.y > index.y && ring.y > index.y && pinky.y > index.y;

    // 5. Peace Sign Detection (Exit output mode)
    const peaceSign = index.y < middle.y && middle.y < 0.6 && ring.y > 0.7 && pinky.y > 0.7;

    handleInteractions(newPinch, newOpen, thumbUp, peaceSign);
}

function handleInteractions(newPinch, newOpen, thumbUp, peaceSign) {
    // PEACE SIGN - Exit output mode
    if (peaceSign && !isPeaceSign) {
        const outputMode = document.getElementById('output-mode');
        if (outputMode.classList.contains('active')) {
            exitOutputMode();
        }
    }
    isPeaceSign = peaceSign;

    // THUMBS UP - Submit equation for reaction
    if (thumbUp && !isThumbsUp && mixingChamber.length > 0) {
        checkAndDisplayReaction();
    }
    isThumbsUp = thumbUp;

    // A. FIND UI ELEMENT UNDER CURSOR (ONLY IF NOT ALREADY DRAGGING)
    // Use elementFromPoint to find the HTML card
    let foundCard = null;

    if (!grabbedAtom) {
        const elBelow = document.elementFromPoint(handX, handY);
        if (elBelow) {
            foundCard = elBelow.closest('.element-card');
        }
    }

    // Visual Feedback: Highlight Card (ONLY when not dragging)
    document.querySelectorAll('.element-card').forEach(e => {
        e.classList.remove('hover-target');
        if (!grabbedAtom) e.classList.remove('disabled');
    });

    if (foundCard && !grabbedAtom) {
        foundCard.classList.add('hover-target');
        potentialTarget = foundCard;
        cursor.style.borderColor = '#fff';
    } else {
        potentialTarget = null;
        cursor.style.borderColor = '#0ff';
    }

    // B. START DRAG
    if (newPinch && !isPinching && !grabbedAtom) {
        if (potentialTarget) {
            // Pick up from Table
            const symbol = potentialTarget.querySelector('.symbol').innerText;
            grabbedAtom = spawn3DAtom(symbol, handX, handY);

            // DISABLE ALL OTHER CARDS DURING DRAG
            document.querySelectorAll('.element-card').forEach(e => {
                if (e !== potentialTarget) e.classList.add('disabled');
            });

            potentialTarget.classList.remove('hover-target');
        }
    }

    // C. DRAGGING
    if (isPinching && grabbedAtom) {
        const pos = get3DPos(handX, handY);
        grabbedAtom.position.lerp(pos, 0.4); // Faster follow
    }

    // D. DROP
    if (!newPinch && isPinching && grabbedAtom) {
        checkDropZone(grabbedAtom);
        grabbedAtom = null;

        // RE-ENABLE ALL CARDS
        document.querySelectorAll('.element-card').forEach(e => e.classList.remove('disabled'));
    }

    // E. RESET
    if (newOpen && !isPalmOpen) {
        if (mixingChamber.length > 0) {
            resetMixer();
        }
    }

    isPinching = newPinch;
    isPalmOpen = newOpen;

    if (isPinching) cursor.classList.add('pinching');
    else cursor.classList.remove('pinching');
}

// --- 7. MIXING LOGIC ---
function checkDropZone(atom) {
    const zone = document.getElementById('mixing-zone').getBoundingClientRect();
    // Convert Atom 3D to Screen
    const vector = atom.position.clone().project(camera);
    const ax = (vector.x * .5 + .5) * window.innerWidth;
    const ay = (-(vector.y * .5) + .5) * window.innerHeight;

    if (ax > zone.left && ax < zone.right && ay > zone.top && ay < zone.bottom) {
        // SUCCESS DROP
        mixingChamber.push(atom.userData.symbol);
        scene.remove(atom); // Remove visual
        updateMixUI();

        // Visual feedback
        const mixZone = document.getElementById('mixing-zone');
        mixZone.classList.add('active');
        setTimeout(() => mixZone.classList.remove('active'), 300);
    } else {
        // MISSED DROP - Animate back or destroy
        scene.remove(atom);
    }
}

function updateMixUI() {
    const list = document.getElementById('mix-list');
    if (mixingChamber.length === 0) {
        list.innerHTML = "Empty";
    } else {
        list.innerHTML = mixingChamber.join(" + ");
    }

    // Don't auto-check recipes, wait for thumbs up gesture
}

// Database of molecule properties
const MOLECULE_DATA = {
    "HHO": { name: "Water", formula: "H₂O", type: "Compound", state: "Liquid", color: 0x00aaff, emoji: "💧" },
    "ClNa": { name: "Salt", formula: "NaCl", type: "Ionic Compound", state: "Solid", color: 0xffffff, emoji: "🧂" },
    "COO": { name: "Carbon Dioxide", formula: "CO₂", type: "Compound", state: "Gas", color: 0x888888, emoji: "☁️" },
    "ClH": { name: "Hydrochloric Acid", formula: "HCl", type: "Acid", state: "Aqueous", color: 0xff6666, emoji: "⚠️" },
    "CCHHHO": { name: "Ethanol", formula: "C₂H₅OH", type: "Alcohol", state: "Liquid", color: 0xffcc00, emoji: "🔥" }
};

function checkAndDisplayReaction() {
    if (mixingChamber.length === 0) return;

    const sorted = [...mixingChamber].sort().join('');
    const moleculeInfo = MOLECULE_DATA[sorted];

    if (moleculeInfo) {
        // Valid reaction found
        showOutputMode(moleculeInfo);
    } else {
        // Invalid combination
        const msg = document.getElementById('reaction-msg');
        msg.innerText = "❌ No Valid Reaction!";
        msg.style.display = 'block';
        msg.style.color = '#ff0000';
        setTimeout(() => {
            msg.style.display = 'none';
        }, 2000);
    }
}

function showOutputMode(moleculeInfo) {
    // Hide table and mixing zone
    document.getElementById('table-wrapper').classList.add('table-hidden');
    document.getElementById('mixing-zone').classList.add('table-hidden');
    document.getElementById('gesture-hints').classList.add('table-hidden');

    // Show output mode
    const outputMode = document.getElementById('output-mode');
    outputMode.classList.add('active');

    // Update details
    document.getElementById('output-formula').innerText = moleculeInfo.formula;
    document.getElementById('prop-name').innerText = moleculeInfo.name;
    document.getElementById('prop-type').innerText = moleculeInfo.type;
    document.getElementById('prop-state').innerText = moleculeInfo.state;
    document.getElementById('prop-elements').innerText = mixingChamber.join(', ');

    // Create large 3D molecule at center
    createLarge3DMolecule(moleculeInfo);

    // Particle explosion
    createParticleExplosion(moleculeInfo.color);
}

function exitOutputMode() {
    // Remove output mode
    document.getElementById('output-mode').classList.remove('active');

    // Show table and mixing zone again
    document.getElementById('table-wrapper').classList.remove('table-hidden');
    document.getElementById('mixing-zone').classList.remove('table-hidden');
    document.getElementById('gesture-hints').classList.remove('table-hidden');

    // Remove large 3D molecule
    scene.children.forEach(child => {
        if (child.userData && child.userData.isLargeMolecule) {
            scene.remove(child);
        }
    });

    // Reset mixer
    resetMixer();
}

function checkRecipes() {
    const sorted = [...mixingChamber].sort().join('');
    const msg = document.getElementById('reaction-msg');
    msg.style.display = 'none';

    // H2O Logic (H + H + O) -> Order doesn't matter after sort: HHO
    if (sorted === "HHO") {
        triggerReaction("💧 WATER (H₂O) Created!", 0x00aaff);
    }
    // NaCl
    else if (sorted === "ClNa") {
        triggerReaction("🧂 SALT (NaCl) Created!", 0xffffff);
    }
    // CO2
    else if (sorted === "COO") {
        triggerReaction("☁️ CARBON DIOXIDE (CO₂) Created!", 0x888888);
    }
    // HCl
    else if (sorted === "ClH") {
        triggerReaction("⚠️ HYDROCHLORIC ACID (HCl) Created!", 0xff6666);
    }
    // Ethanol (C2H5OH or CHO)
    else if (sorted === "CCHHHO") {
        triggerReaction("🔥 ETHANOL (C₂H₅OH) Created!", 0xffcc00);
    }
}

function triggerReaction(text, colorHex) {
    const msg = document.getElementById('reaction-msg');
    msg.innerText = text;
    msg.style.display = 'block';
    msg.style.color = '#' + colorHex.toString(16).padStart(6, '0');

    // Explosion Effect
    createParticleExplosion(colorHex);

    // Create 3D Molecule at mixer location
    create3DMolecule(text, colorHex);

    // Clear mixer logic after LONGER delay (so user can see)
    setTimeout(() => {
        resetMixer();
    }, 10000); // Increased from 3500ms to 10000ms (10 seconds)
}

function resetMixer() {
    mixingChamber = [];
    document.getElementById('mix-list').innerHTML = "Empty";
    document.getElementById('reaction-msg').style.display = 'none';
    document.getElementById('mixing-zone').classList.remove('active');

    // Remove any 3D molecules created
    scene.children.forEach(child => {
        if (child.userData && child.userData.isMolecule) {
            scene.remove(child);
        }
    });
}

function createParticleExplosion(color) {
    const geo = new THREE.BufferGeometry();
    const pos = [];
    const count = 80; // More particles

    for (let i = 0; i < count; i++) {
        pos.push(0, -3, 0); // Start at mixer pos
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
        color: color,
        size: 0.3,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.8
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);

    // Animation with velocity and gravity
    const vels = Array(count).fill().map(() => ({
        x: (Math.random() - 0.5) * 0.3,
        y: Math.random() * 0.25,
        z: (Math.random() - 0.5) * 0.3
    }));

    let f = 0;
    function anim() {
        const arr = pts.geometry.attributes.position.array;

        for (let i = 0; i < count; i++) {
            arr[i * 3] += vels[i].x;
            arr[i * 3 + 1] += vels[i].y - 0.01; // gravity
            arr[i * 3 + 2] += vels[i].z;

            // Fade out
            if (pts.material.opacity) {
                pts.material.opacity = 0.8 * (1 - f / 100);
            }
        }
        pts.geometry.attributes.position.needsUpdate = true;
        f++;
        if (f < 100) requestAnimationFrame(anim);
        else scene.remove(pts);
    }
    anim();
}

// Helper: Screen to 3D World (Foreground Z=5)
function get3DPos(sx, sy) {
    const vec = new THREE.Vector3(
        (sx / window.innerWidth) * 2 - 1,
        -(sy / window.innerHeight) * 2 + 1,
        0.5
    );
    vec.unproject(camera);
    const dir = vec.sub(camera.position).normalize();
    return camera.position.clone().add(dir.multiplyScalar(5)); // Keep atoms close to camera
}

// --- CREATE LARGE 3D MOLECULE FOR OUTPUT MODE ---
function createLarge3DMolecule(moleculeInfo) {
    const moleculeGroup = new THREE.Group();
    moleculeGroup.userData.isLargeMolecule = true;

    // Create multiple spheres for atoms
    const atomCount = moleculeInfo.formula.length <= 4 ? 2 : 3;
    const spheres = [];

    for (let i = 0; i < atomCount; i++) {
        const geo = new THREE.SphereGeometry(1.2, 32, 32);
        const mat = new THREE.MeshPhongMaterial({
            color: moleculeInfo.color,
            shininess: 100,
            emissive: moleculeInfo.color,
            emissiveIntensity: 0.6,
            transparent: true,
            opacity: 0.95
        });
        const sphere = new THREE.Mesh(geo, mat);

        // Position atoms in a pattern
        const angle = (i / atomCount) * Math.PI * 2;
        sphere.position.x = Math.cos(angle) * 2;
        sphere.position.y = Math.sin(angle) * 2;

        moleculeGroup.add(sphere);
        spheres.push(sphere);
    }

    // Add connecting bonds (cylinders)
    for (let i = 0; i < atomCount; i++) {
        const nextIndex = (i + 1) % atomCount;
        const start = spheres[i].position;
        const end = spheres[nextIndex].position;

        const direction = new THREE.Vector3().subVectors(end, start);
        const bondLength = direction.length();
        const bondGeo = new THREE.CylinderGeometry(0.1, 0.1, bondLength, 8);
        const bondMat = new THREE.MeshPhongMaterial({ color: 0xcccccc, emissive: 0x444444 });
        const bond = new THREE.Mesh(bondGeo, bondMat);

        bond.position.copy(start).add(direction.multiplyScalar(0.5));
        bond.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            direction.normalize()
        );

        moleculeGroup.add(bond);
    }

    // Add emoji sprite
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 256;
    ctx.font = "180px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(moleculeInfo.emoji, 128, 128);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true
    }));
    sprite.scale.set(3, 3, 1);
    sprite.position.z = 3;
    moleculeGroup.add(sprite);

    // Position at center of screen in 3D space
    moleculeGroup.position.set(0, 0, 3);

    // Add complex animation
    let rotation = 0;
    let scale = 1;
    let scaleDirection = 1;

    function animateLargeMolecule() {
        if (!scene.children.includes(moleculeGroup)) return;

        // Rotate
        rotation += 0.02;
        moleculeGroup.rotation.y = rotation;
        moleculeGroup.rotation.x = Math.sin(rotation * 0.5) * 0.3;

        // Pulsing scale
        scale += 0.005 * scaleDirection;
        if (scale >= 1.3) scaleDirection = -1;
        if (scale <= 0.9) scaleDirection = 1;
        moleculeGroup.scale.set(scale, scale, scale);

        // Individual atom rotation
        spheres.forEach((sphere) => {
            sphere.rotation.z += 0.03;
        });

        requestAnimationFrame(animateLargeMolecule);
    }

    scene.add(moleculeGroup);
    animateLargeMolecule();

    return moleculeGroup;
}

// --- CREATE 3D MOLECULE VISUALIZATION ---
function create3DMolecule(reactionText, color) {
    const moleculeGroup = new THREE.Group();
    moleculeGroup.userData.isMolecule = true;

    // Create a larger glowing sphere for the molecule
    const geo = new THREE.SphereGeometry(1.5, 32, 32);
    const mat = new THREE.MeshPhongMaterial({
        color: color,
        shininess: 100,
        emissive: color,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.9
    });
    const sphere = new THREE.Mesh(geo, mat);
    moleculeGroup.add(sphere);

    // Add text label
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 512;
    canvas.height = 256;
    ctx.fillStyle = "white";
    ctx.font = "bold 60px Arial";
    ctx.textAlign = "center";

    // Extract molecule formula from reaction text
    const formula = reactionText.match(/\(([^)]+)\)/)?.[1] || reactionText.split(' ')[0];
    ctx.fillText(formula, 256, 140);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true
    }));
    sprite.scale.set(3, 1.5, 1);
    sprite.position.z = 2;
    moleculeGroup.add(sprite);

    // Position at mixer location (bottom center)
    moleculeGroup.position.set(0, -3, 5);

    // Add pulsing animation
    let scale = 1;
    let growing = true;
    function animateMolecule() {
        if (!scene.children.includes(moleculeGroup)) return;

        if (growing) {
            scale += 0.01;
            if (scale >= 1.2) growing = false;
        } else {
            scale -= 0.01;
            if (scale <= 0.9) growing = true;
        }
        moleculeGroup.scale.set(scale, scale, scale);

        // Rotate slowly
        moleculeGroup.rotation.y += 0.02;
        moleculeGroup.rotation.x += 0.01;

        requestAnimationFrame(animateMolecule);
    }

    scene.add(moleculeGroup);
    animateMolecule();

    return moleculeGroup;
}

// --- 8. INIT ---
const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
// Enhanced detection settings for faster and more accurate tracking
hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.6, // Reduced from 0.7 for faster detection
    minTrackingConfidence: 0.6   // Increased from 0.5 for better tracking
});
hands.onResults(onResults);

const cam = new Camera(document.getElementById('webcam'), {
    onFrame: async () => { await hands.send({ image: document.getElementById('webcam') }); },
    width: 1280, height: 720
});
cam.start();

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- ADVANCED FEATURES ---
// Element Information Database
const ELEMENT_INFO = {
    "H": { name: "Hydrogen", atomic: 1, mass: 1.008, group: "Nonmetal" },
    "He": { name: "Helium", atomic: 2, mass: 4.003, group: "Noble Gas" },
    "O": { name: "Oxygen", atomic: 8, mass: 15.999, group: "Nonmetal" },
    "N": { name: "Nitrogen", atomic: 7, mass: 14.007, group: "Nonmetal" },
    "C": { name: "Carbon", atomic: 6, mass: 12.011, group: "Nonmetal" },
    "Na": { name: "Sodium", atomic: 11, mass: 22.990, group: "Metal" },
    "Cl": { name: "Chlorine", atomic: 17, mass: 35.453, group: "Nonmetal" },
    "Fe": { name: "Iron", atomic: 26, mass: 55.845, group: "Metal" },
    "Ca": { name: "Calcium", atomic: 20, mass: 40.078, group: "Metal" },
    "P": { name: "Phosphorus", atomic: 15, mass: 30.974, group: "Nonmetal" }
};

// Function to get element info
function getElementInfo(symbol) {
    return ELEMENT_INFO[symbol] || { name: symbol, atomic: "?", mass: "?", group: "?" };
}

// Function to display element details
function showElementDetails(symbol) {
    const info = getElementInfo(symbol);
    console.log(`Selected: ${symbol} - ${info.name} (Atomic: ${info.atomic}, Mass: ${info.mass}, Type: ${info.group})`);
}

// Add hover listeners to elements
document.querySelectorAll('.element-card').forEach(card => {
    card.addEventListener('mouseenter', () => {
        const symbol = card.querySelector('.symbol').innerText;
        showElementDetails(symbol);
    });
});

// --- ADVANCED REACTION SYSTEM ---
const RECIPES = [
    { reactants: "HHO", product: "WATER (H₂O)", color: 0x00aaff, message: "💧 Water molecule created!" },
    { reactants: "ClNa", product: "SALT (NaCl)", color: 0xffffff, message: "🧂 Table salt created!" },
    { reactants: "COO", product: "CARBON DIOXIDE (CO₂)", color: 0x888888, message: "☁️ Carbon dioxide gas created!" },
    { reactants: "HCl", product: "HYDROCHLORIC ACID (HCl)", color: 0xff6666, message: "⚠️ Hydrochloric acid formed!" },
    { reactants: "CCO", product: "ETHANOL (C₂H₅OH)", color: 0xffcc00, message: "🔥 Ethanol created!" }
];

// Function to check against recipe database
function checkRecipesAdvanced() {
    const sorted = [...mixingChamber].sort().join('');
    const msg = document.getElementById('reaction-msg');
    msg.style.display = 'none';

    for (const recipe of RECIPES) {
        if (sorted === recipe.reactants) {
            triggerReaction(recipe.message, recipe.color);
            return;
        }
    }
}

// Override the old checkRecipes function
window.checkRecipes = checkRecipesAdvanced;