/********************************************************************************
 *                                                                              *
 *  ██████╗ ██████╗  █████╗ ███╗   ██╗    █████╗ ██╗   ██╗                      *
 *  ██╔══██╗██╔══██╗██╔══██╗████╗  ██║   ██╔══██╗██║   ██║                      *
 *  ██████╔╝██████╔╝███████║██╔██╗ ██║   ███████║██║   ██║                      *
 *  ██╔═══╝ ██╔══██╗██╔══██║██║╚██╗██║   ██╔══██║╚██╗ ██╔╝                      *
 *  ██║     ██║  ██║██║  ██║██║ ╚████║██╗██║  ██║ ╚████╔╝                       *
 *  ╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝╚═╝  ╚═╝  ╚═══╝                        *
 *                                                                              *
 *                    INTERACTIVE 3D AR SIMULATION ENGINE                       *
 *                   Developed & Engineered by PRANAV                           *
 *                                                                              *
 ********************************************************************************/

// --- STATE ---
let state = {
    hand: false, face: false, fist: false, mouthOpen: false,
    palm: new THREE.Vector3(),
    charge: 0.0,
    lastFist: false,
    headTilt: 0,
    pointing: false,
    laserActive: false,
    currentLandmarks: null,
    pointingFrames: 0,
    pinch: false,
    pinchFrames: 0,
    peace: false,
    peaceFrames: 0,
    thumbsUp: false,
    thumbsUpFrames: 0,
    shieldActive: false,
    hand2: false,
    palm2: new THREE.Vector3(),
    currentLandmarks2: null,
    portalActive: false,
    portalSize: 0,
    portalCenter: new THREE.Vector3(),
    openPalm: false,
    openPalmFrames: 0,
    sigilActive: false,
    timeReverse: false,
    timeReverseFrames: 0
};

let blackHoleTimer = 0;
let blackHoleActive = false;
let blackHoleTriggered = false;
const BLACK_HOLE_THRESHOLD = 2.0; // seconds

// --- 1. AUDIO ENGINE ---
let audioCtx, engineOsc, engineLFO, engineGain;
let audioEnabled = false;

function initAudio() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();

        // IDLE ENGINE
        engineOsc = audioCtx.createOscillator();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 60;

        engineLFO = audioCtx.createOscillator();
        engineLFO.type = 'square';
        engineLFO.frequency.value = 15;
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.value = 500;

        engineLFO.connect(lfoGain);
        lfoGain.connect(engineOsc.frequency);

        engineGain = audioCtx.createGain();
        engineGain.gain.value = 0;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400;

        engineOsc.connect(filter);
        filter.connect(engineGain);
        engineGain.connect(audioCtx.destination);

        engineOsc.start();
        engineLFO.start();

        audioEnabled = true;
    } catch (e) { console.error("Audio Init Failed"); }
}

// --- THE NEW BLAST LOGIC ---
function playBlast(chargeLevel) {
    if (!audioEnabled) return;
    const t0 = audioCtx.currentTime;

    // Threshold lower to ensure Red Bar triggers big sound
    if (chargeLevel > 0.9) {
        // === BIG SOUND (RED BAR) ===
        console.log("PLAYING BIG BLAST");

        // Flash Screen
        const flash = document.getElementById('flash');
        flash.style.opacity = 1.0;
        setTimeout(() => flash.style.opacity = 0, 150);

        // 1. SUB BASS DROP (The "Thump")
        const sub = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(150, t0);
        sub.frequency.exponentialRampToValueAtTime(10, t0 + 1.5); // Long drop
        subGain.gain.setValueAtTime(1.0, t0);
        subGain.gain.exponentialRampToValueAtTime(0.01, t0 + 1.5);
        sub.connect(subGain);
        subGain.connect(audioCtx.destination);
        sub.start();
        sub.stop(t0 + 1.6);

        // 2. SAWTOOTH CRUNCH (The "Laser")
        const saw = audioCtx.createOscillator();
        const sawGain = audioCtx.createGain();
        saw.type = 'sawtooth';
        saw.frequency.setValueAtTime(500, t0);
        saw.frequency.exponentialRampToValueAtTime(50, t0 + 0.5);
        sawGain.gain.setValueAtTime(0.5, t0);
        sawGain.gain.exponentialRampToValueAtTime(0.01, t0 + 0.5);
        saw.connect(sawGain);
        sawGain.connect(audioCtx.destination);
        saw.start();
        saw.stop(t0 + 0.6);

        // 3. EXPLOSION NOISE
        const bufSize = audioCtx.sampleRate * 1.5;
        const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5; // Louder noise

        const noise = audioCtx.createBufferSource();
        noise.buffer = buf;
        const noiseGn = audioCtx.createGain();
        noiseGn.gain.setValueAtTime(1.0, t0);
        noiseGn.gain.exponentialRampToValueAtTime(0.01, t0 + 1.2);

        noise.connect(noiseGn);
        noiseGn.connect(audioCtx.destination);
        noise.start();
        noise.stop(t0 + 1.6);

    } else {
        // === TINY SOUND (YELLOW BAR) ===
        console.log("PLAYING WEAK POP");

        // Short, high pitched blip
        const osc = audioCtx.createOscillator();
        const gn = audioCtx.createGain();
        osc.frequency.setValueAtTime(400, t0);
        osc.frequency.exponentialRampToValueAtTime(100, t0 + 0.1);
        gn.gain.setValueAtTime(0.3, t0);
        gn.gain.exponentialRampToValueAtTime(0.01, t0 + 0.1); // Super short

        osc.connect(gn);
        gn.connect(audioCtx.destination);
        osc.start();
        osc.stop(t0 + 0.15);
    }
}

function updateSound() {
    if (!audioEnabled) return;

    if (state.charge > 0.05) {
        const vol = Math.min(state.charge * 0.4, 0.4);
        const freq = 60 + (state.charge * 150);
        const lfoRate = 15 + (state.charge * 20);

        engineGain.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.1);
        engineOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.1);
        engineLFO.frequency.setTargetAtTime(lfoRate, audioCtx.currentTime, 0.1);
    } else {
        engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.1);
    }
}

// --- 2. THREE.JS ---
const canvas = document.querySelector('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 40;

const pCount = 4000;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(pCount * 3);
const pBase = new Float32Array(pCount * 3);
const pColor = new Float32Array(pCount * 3);
for (let i = 0; i < pCount * 3; i++) {
    pBase[i] = (Math.random() - 0.5) * 80; pPos[i] = pBase[i]; pColor[i] = 0.5;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pColor, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.6, vertexColors: true, blending: THREE.AdditiveBlending }));
scene.add(particles);

const maxArcs = 15;
const arcGeo = new THREE.BufferGeometry();
const arcPositions = new Float32Array(maxArcs * 6);
arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
const arcMat = new THREE.LineSegments(
    arcGeo,
    new THREE.LineBasicMaterial({
        color: 0xffff00,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    })
);
scene.add(arcMat);

const ringGeo = new THREE.RingGeometry(0.1, 0.4, 32);
const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00ffff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
});
const shockRing = new THREE.Mesh(ringGeo, ringMat);
shockRing.visible = false;
scene.add(shockRing);

let ringActive = false;
let ringStartTime = 0;
const RING_DURATION = 800;

const TRAIL_LENGTH = 40;
const trailPositions = new Float32Array(TRAIL_LENGTH * 3);
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));

const trailMat = new THREE.LineBasicMaterial({
    color: 0x00ffff,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    linewidth: 2
});

const trailLine = new THREE.Line(trailGeo, trailMat);
scene.add(trailLine);

// LASER — 3 layered beams
function makeLaserLayer(color) {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(6);
    geo.setAttribute('position',
        new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending
    });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    return { geo, mat, line };
}

const laserCore = makeLaserLayer(0xffffff); // white core
const laserMid = makeLaserLayer(0xff2200); // red mid
const laserOuter = makeLaserLayer(0xff0000); // dark red outer

// LASER PARTICLE STREAM
const LASER_STREAM_COUNT = 80;
const laserStreamGeo = new THREE.BufferGeometry();
const laserStreamPos = new Float32Array(LASER_STREAM_COUNT * 3);
const laserStreamCol = new Float32Array(LASER_STREAM_COUNT * 3);
laserStreamGeo.setAttribute('position',
    new THREE.BufferAttribute(laserStreamPos, 3));
laserStreamGeo.setAttribute('color',
    new THREE.BufferAttribute(laserStreamCol, 3));
const laserStreamMat = new THREE.PointsMaterial({
    size: 0.4,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending
});
const laserStream = new THREE.Points(
    laserStreamGeo, laserStreamMat);
scene.add(laserStream);

// Stream particle state
const streamParticles = Array.from(
    { length: LASER_STREAM_COUNT }, () => ({
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 0
    }));

// IMPACT SPARKS
const SPARK_COUNT = 30;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(SPARK_COUNT * 3);
const sparkCol = new Float32Array(SPARK_COUNT * 3);
sparkGeo.setAttribute('position',
    new THREE.BufferAttribute(sparkPos, 3));
sparkGeo.setAttribute('color',
    new THREE.BufferAttribute(sparkCol, 3));
const sparkMat = new THREE.PointsMaterial({
    size: 0.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending
});
const sparkSystem = new THREE.Points(sparkGeo, sparkMat);
scene.add(sparkSystem);

const sparks = Array.from({ length: SPARK_COUNT }, () => ({
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    life: 0
}));

// SCREEN VIGNETTE — red edge glow when laser active
const vignetteDiv = document.createElement('div');
vignetteDiv.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 50;
    opacity: 0;
    box-shadow: inset 0 0 120px 40px rgba(255, 0, 0, 0.5);
    transition: opacity 0.1s;
`;
document.body.appendChild(vignetteDiv);

let trailPoints = [];

const singularityGeo = new THREE.SphereGeometry(0.5, 16, 16);
const singularityMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.0
});
const singularitySphere = new THREE.Mesh(singularityGeo, singularityMat);
scene.add(singularitySphere);

const singularityGlowGeo = new THREE.SphereGeometry(0.8, 16, 16);
const singularityGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff00ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    wireframe: true
});
const singularityGlow = new THREE.Mesh(singularityGlowGeo, singularityGlowMat);
scene.add(singularityGlow);

const composer = new THREE.EffectComposer(renderer);
composer.addPass(new THREE.RenderPass(scene, camera));
composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85));

// PEACE SPLIT BEAMS — 2 beams
function makeSplitBeam(color) {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(6);
    geo.setAttribute('position',
        new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending
    });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    return { geo, mat, line };
}

// Beam 1 — index finger — cyan
const splitBeam1Core = makeSplitBeam(0xffffff);
const splitBeam1Glow = makeSplitBeam(0x00ffff);
const splitBeam1Outer = makeSplitBeam(0x0088ff);

// Beam 2 — middle finger — magenta
const splitBeam2Core = makeSplitBeam(0xffffff);
const splitBeam2Glow = makeSplitBeam(0xff00ff);
const splitBeam2Outer = makeSplitBeam(0x8800ff);

// Split blast particle stream
const SPLIT_STREAM_COUNT = 60;

function makeSplitStream() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(SPLIT_STREAM_COUNT * 3);
    const col = new Float32Array(SPLIT_STREAM_COUNT * 3);
    geo.setAttribute('position',
        new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color',
        new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
        size: 0.35,
        vertexColors: true,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    return { geo, mat, pos, col, points };
}

const splitStream1 = makeSplitStream();
const splitStream2 = makeSplitStream();

const splitParticles1 = Array.from(
    { length: SPLIT_STREAM_COUNT }, () => ({
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 0
    }));
const splitParticles2 = Array.from(
    { length: SPLIT_STREAM_COUNT }, () => ({
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 0
    }));

// Green vignette for peace
const peaceVignetteDiv = document.createElement('div');
peaceVignetteDiv.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 50;
    opacity: 0;
    box-shadow: inset 0 0 120px 40px 
        rgba(0, 255, 200, 0.35);
    transition: opacity 0.1s;
`;
document.body.appendChild(peaceVignetteDiv);

// NAME REVEAL VISUALS (PRANAV)
const nameTargets = [];

(function computeNameTargets() {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    
    // Draw Text
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 80px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRANAV', 200, 50);
    
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    
    // Create random offsets for a 3D volume effect instead of a flat plane
    for (let y = 0; y < canvas.height; y += 3) {
        for (let x = 0; x < canvas.width; x += 3) {
            const i = (y * canvas.width + x) * 4;
            if (imgData[i] > 128) {
                // Map to 3D space
                const tx = (x - 200) * 0.15;
                const ty = -(y - 50) * 0.15;
                const tz = (Math.random() - 0.5) * 2.0;
                nameTargets.push(new THREE.Vector3(tx, ty, tz));
            }
        }
    }
    // Fallback just in case canvas text fails
    if (nameTargets.length === 0) {
        for(let i=0; i<100; i++) {
             nameTargets.push(new THREE.Vector3((Math.random()-0.5)*10, (Math.random()-0.5)*10, 0));
        }
    }
})();

// God Mode vignette
const nameVignetteDiv = document.createElement('div');
nameVignetteDiv.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 50;
    opacity: 0;
    box-shadow: inset 0 0 160px 60px rgba(0, 255, 255, 0.3);
    transition: opacity 0.2s;
`;
document.body.appendChild(nameVignetteDiv);

// PORTAL VISUALS (Mirror Dimension Tear)
const portalGeo = new THREE.RingGeometry(0.1, 1, 32);
const portalMat = new THREE.MeshBasicMaterial({
    color: 0xffaa00, // Fiery orange/yellow Doctor Strange color
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    wireframe: true
});
const portalMesh = new THREE.Mesh(portalGeo, portalMat);
scene.add(portalMesh);

const portalInnerGeo = new THREE.CircleGeometry(0.8, 32);
const portalInnerMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide
});
const portalInner = new THREE.Mesh(portalInnerGeo, portalInnerMat);
portalInner.position.z = -0.1; // slightly behind the ring
scene.add(portalInner);

const portalGlowGeo = new THREE.RingGeometry(0.5, 1.2, 32);
const portalGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff5500,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
});
const portalGlow = new THREE.Mesh(portalGlowGeo, portalGlowMat);
scene.add(portalGlow);

// SIGIL VISUALS (Doctor Strange Mandala)
const sigilGroup = new THREE.Group();
scene.add(sigilGroup);

// Create 3 concentric rings for the mandala
function createSigilRing(radius, segments, color) {
    const geo = new THREE.RingGeometry(radius - 0.2, radius, segments, 1);
    const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        wireframe: true
    });
    const mesh = new THREE.Mesh(geo, mat);
    sigilGroup.add(mesh);
    return mesh;
}

const sigilRing1 = createSigilRing(6, 12, 0xffaa00);
const sigilRing2 = createSigilRing(4, 8, 0xff5500);
const sigilRing3 = createSigilRing(2.5, 6, 0xffff00);

// Orange vignette for sigil
const sigilVignetteDiv = document.createElement('div');
sigilVignetteDiv.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 50;
    opacity: 0;
    box-shadow: inset 0 0 140px 50px rgba(255, 120, 0, 0.3);
    transition: opacity 0.2s;
`;
document.body.appendChild(sigilVignetteDiv);

// TIME REVERSAL BUFFER (Eye of Agamotto)
const HISTORY_FRAMES = 120; // 2 seconds at 60fps
const historyBuffer = new Float32Array(HISTORY_FRAMES * pCount * 3);
let historyIndex = 0;
let historyCount = 0;

// TIME SPELL VISUALS (Eye of Agamotto Runes)
const timeSpellGroup = new THREE.Group();
scene.add(timeSpellGroup);

function createTimeRing(radius, segments, dash) {
    const geo = new THREE.RingGeometry(radius - 0.5, radius, segments, 1);
    const mat = new THREE.MeshBasicMaterial({
        color: 0x00ff88,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        wireframe: dash
    });
    const mesh = new THREE.Mesh(geo, mat);
    timeSpellGroup.add(mesh);
    return mesh;
}

const timeRing1 = createTimeRing(18, 24, false);
const timeRing2 = createTimeRing(24, 16, true);
const timeRing3 = createTimeRing(32, 32, true);

const eyeGeo = new THREE.SphereGeometry(6, 16, 16);
const eyeMat = new THREE.MeshBasicMaterial({
    color: 0x00ff00,
    transparent: true,
    opacity: 0.0,
    wireframe: true,
    blending: THREE.AdditiveBlending
});
const timeEye = new THREE.Mesh(eyeGeo, eyeMat);
timeSpellGroup.add(timeEye);

// Green vignette for time reversal
const timeReverseVignetteDiv = document.createElement('div');
timeReverseVignetteDiv.style.cssText = `
    position: fixed;
    top: -10%; left: -10%;
    width: 120%; height: 120%;
    pointer-events: none;
    z-index: 50;
    opacity: 0;
    border-radius: 50%;
    box-shadow: inset 0 0 250px 100px rgba(0, 255, 100, 0.6);
    border: 15px dashed rgba(0, 255, 100, 0.3);
    transition: opacity 0.1s, transform 0.1s;
    transform: scale(1.0);
`;
document.body.appendChild(timeReverseVignetteDiv);

// --- 3. INPUT ---
const btn = document.getElementById('btn');
btn.onclick = async function () {
    btn.innerText = "LOADING AI MODELS...";
    btn.style.color = "#ff0";
    btn.style.borderColor = "#ff0";
    initAudio();
    startAI();
};

// --- 4. AI ---
async function startAI() {
    const hSt = document.getElementById('hand-st');
    const fSt = document.getElementById('face-st');
    const tSt = document.getElementById('tilt-st');

    // HANDS
    const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
    hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.5 });
    hands.onResults(res => {
        if (res.multiHandLandmarks.length > 0) {
            state.hand = true;
            const lm = res.multiHandLandmarks[0];
            state.palm.set((1 - lm[0].x - 0.5) * 50, (0.5 - lm[0].y) * 40, lm[0].z * -40);

            if (res.multiHandLandmarks.length > 1) {
                state.hand2 = true;
                const lm2 = res.multiHandLandmarks[1];
                state.currentLandmarks2 = lm2;
                state.palm2.set((1 - lm2[0].x - 0.5) * 50, (0.5 - lm2[0].y) * 40, lm2[0].z * -40);
            } else {
                state.hand2 = false;
                state.currentLandmarks2 = null;
            }

            const d = Math.sqrt(Math.pow(lm[12].x - lm[0].x, 2) + Math.pow(lm[12].y - lm[0].y, 2));
            state.fist = d < 0.15;

            // --- ACCURATE GESTURE DETECTION ---
            // Uses distance from wrist — rotation/tilt independent

            function fingerExtended(tipIdx, baseIdx, wrist, lm) {
                const tip = lm[tipIdx];
                const base = lm[baseIdx];
                const w = wrist;

                const tipDist = Math.sqrt(
                    Math.pow(tip.x - w.x, 2) +
                    Math.pow(tip.y - w.y, 2) +
                    Math.pow(tip.z - w.z, 2)
                );
                const baseDist = Math.sqrt(
                    Math.pow(base.x - w.x, 2) +
                    Math.pow(base.y - w.y, 2) +
                    Math.pow(base.z - w.z, 2)
                );
                return tipDist > baseDist * 1.5;
            }

            const wrist = lm[0];
            const indexExtended = fingerExtended(8, 5, wrist, lm);
            const middleExtended = fingerExtended(12, 9, wrist, lm);
            const ringExtended = fingerExtended(16, 13, wrist, lm);
            const pinkyExtended = fingerExtended(20, 17, wrist, lm);

            // Pointing = only index extended, rest closed, not fist
            const rawPointing = indexExtended &&
                !middleExtended &&
                !ringExtended &&
                !pinkyExtended &&
                !state.fist;

            // Smoothing — require 5 consecutive frames
            if (rawPointing) {
                state.pointingFrames = Math.min(
                    state.pointingFrames + 1, 8);
            } else {
                state.pointingFrames = Math.max(
                    state.pointingFrames - 2, 0);
            }
            state.pointing = state.pointingFrames >= 5;

            // PINCH DETECTION
            const thumbTip = lm[4];
            const idxTip = lm[8];
            const pinchDist = Math.sqrt(
                Math.pow(thumbTip.x - idxTip.x, 2) +
                Math.pow(thumbTip.y - idxTip.y, 2) +
                Math.pow(thumbTip.z - idxTip.z, 2)
            );
            const rawPinch = pinchDist < 0.06 && !state.fist;

            if (rawPinch) {
                state.pinchFrames = Math.min(
                    state.pinchFrames + 1, 8);
            } else {
                state.pinchFrames = Math.max(
                    state.pinchFrames - 2, 0);
            }
            state.pinch = state.pinchFrames >= 4;

            // DUAL PINCH (PORTAL TEAR) DETECTION
            if (state.hand2 && state.currentLandmarks2) {
                const lm2 = state.currentLandmarks2;
                const thumbTip2 = lm2[4];
                const idxTip2 = lm2[8];
                const pinchDist2 = Math.sqrt(
                    Math.pow(thumbTip2.x - idxTip2.x, 2) +
                    Math.pow(thumbTip2.y - idxTip2.y, 2) +
                    Math.pow(thumbTip2.z - idxTip2.z, 2)
                );
                const rawPinch2 = pinchDist2 < 0.06;

                if (state.pinch && rawPinch2 && !state.fist) {
                    state.portalActive = true;
                } else {
                    state.portalActive = false;
                }
            } else {
                state.portalActive = false;
            }

            // PEACE / VICTORY DETECTION
            // Index + Middle extended, Ring + Pinky closed
            const indexExt = fingerExtended(8, 5, wrist, lm);
            const middleExt = fingerExtended(12, 9, wrist, lm);
            const ringExt = fingerExtended(16, 13, wrist, lm);
            const pinkyExt = fingerExtended(20, 17, wrist, lm);

            const rawPeace = indexExt && middleExt &&
                !ringExt && !pinkyExt &&
                !state.fist;

            if (rawPeace) {
                state.peaceFrames = Math.min(
                    state.peaceFrames + 1, 8);
            } else {
                state.peaceFrames = Math.max(
                    state.peaceFrames - 2, 0);
            }
            state.peace = state.peaceFrames >= 5;

            // THUMBS UP DETECTION
            // Thumb tip high above wrist, all fingers closed
            const thumbTipLm = lm[4];
            const thumbBaseLm = lm[2];
            const wristLm = lm[0];

            // Thumb extended upward = tip significantly 
            // above wrist in Y axis
            const thumbUpward = thumbTipLm.y <
                wristLm.y - 0.15;

            // All 4 fingers closed
            const f1Closed = !fingerExtended(8, 5, wristLm, lm);
            const f2Closed = !fingerExtended(12, 9, wristLm, lm);
            const f3Closed = !fingerExtended(16, 13, wristLm, lm);
            const f4Closed = !fingerExtended(20, 17, wristLm, lm);

            const rawThumbsUp = thumbUpward &&
                f1Closed && f2Closed &&
                f3Closed && f4Closed;

            if (rawThumbsUp) {
                state.thumbsUpFrames = Math.min(
                    state.thumbsUpFrames + 1, 10);
            } else {
                state.thumbsUpFrames = Math.max(
                    state.thumbsUpFrames - 2, 0);
            }
            state.thumbsUp = state.thumbsUpFrames >= 6;

            // OPEN PALM (SIGIL) DETECTION
            // All 4 fingers + thumb extended
            const rawOpenPalm = indexExt && middleExt && ringExt && pinkyExt && !state.fist;

            if (rawOpenPalm) {
                state.openPalmFrames = Math.min(state.openPalmFrames + 1, 8);
            } else {
                state.openPalmFrames = Math.max(state.openPalmFrames - 2, 0);
            }
            state.openPalm = state.openPalmFrames >= 5;

            // TIME REVERSAL DETECTION (Rock On / Spider-Man gesture)
            // Index and Pinky extended, Middle and Ring closed
            const rawTimeReverse = indexExt && !middleExt && !ringExt && pinkyExt && !state.fist;

            if (rawTimeReverse) {
                state.timeReverseFrames = Math.min(state.timeReverseFrames + 1, 8);
            } else {
                state.timeReverseFrames = Math.max(state.timeReverseFrames - 2, 0);
            }
            state.timeReverse = state.timeReverseFrames >= 5;

            hSt.innerText = state.fist ? "GRAVITY (HOLD)" : "BLAST (READY)";
            hSt.className = state.fist ? "green" : "white";

            const modeSt = document.getElementById('mode-st');
            if (state.timeReverse) {
                modeSt.innerText = 'TIME REVERSAL';
                modeSt.className = 'green';
            } else if (state.portalActive) {
                modeSt.innerText = 'PORTAL TEAR';
                modeSt.className = 'red';
            } else if (state.openPalm) {
                modeSt.innerText = 'MAGIC SIGIL';
                modeSt.className = 'white';
            } else if (state.pointing) {
                modeSt.innerText = 'LASER';
                modeSt.className = 'red';
            } else if (state.peace) {
                modeSt.innerText = 'SPLIT BLAST';
                modeSt.className = 'green';
            } else if (state.thumbsUp) {
                modeSt.innerText = 'GOD MODE';
                modeSt.className = 'green';
            } else if (state.fist) {
                modeSt.innerText = 'GRAVITY';
                modeSt.className = 'green';
            } else {
                modeSt.innerText = 'BLAST';
                modeSt.className = 'white';
            }

            state.currentLandmarks = lm;
        } else {
            state.hand = false;
            state.hand2 = false;
            state.currentLandmarks2 = null;
            state.portalActive = false;
            hSt.innerText = "SEARCHING"; hSt.className = "";
        }
    });
    await hands.initialize();

    // FACE
    const face = new FaceMesh({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}` });
    face.setOptions({ maxNumFaces: 1, refineLandmarks: true });
    face.onResults(res => {
        if (res.multiFaceLandmarks.length > 0) {
            state.face = true;
            const lm = res.multiFaceLandmarks[0];
            const upper = lm[13]; const lower = lm[14];
            state.mouthOpen = Math.sqrt(Math.pow(upper.x - lower.x, 2) + Math.pow(upper.y - lower.y, 2)) > 0.04;

            const dy = lm[263].y - lm[33].y;
            const dx = lm[263].x - lm[33].x;
            state.headTilt = Math.atan2(dy, dx);
            const deg = (state.headTilt * 180 / Math.PI).toFixed(0);

            fSt.innerText = state.mouthOpen ? "CHRONOS LOCK" : "TRACKING";
            fSt.className = state.mouthOpen ? "white" : "green";
            tSt.innerText = deg + "°";
        } else {
            state.face = false;
            fSt.innerText = "SEARCHING"; fSt.className = "";
        }
    });
    await face.initialize();

    startCamera(hands, face);
    document.getElementById('overlay').style.display = 'none';
    document.getElementById('watermark').style.display = 'block';
}

async function startCamera(hands, face) {
    const video = document.getElementById('input-video');
    const previewCtx = document.getElementById('cam-preview').getContext('2d');
    const mediapipeCtx = document.getElementById('mediapipe-canvas').getContext('2d');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    video.srcObject = stream;
    await video.play();

    let frameCount = 0;
    async function process() {
        previewCtx.drawImage(video, 0, 0, 640, 480);
        mediapipeCtx.drawImage(video, 0, 0, 640, 480);

        if (frameCount % 3 === 0) {
            await hands.send({ image: document.getElementById('mediapipe-canvas') });
            await face.send({ image: document.getElementById('mediapipe-canvas') });
        }
        frameCount++;

        requestAnimationFrame(process);
    }
    process();
}

function triggerScreenShake(intensity, duration) {
    const canvas = document.querySelector('#c');
    const startTime = performance.now();

    function shake() {
        const elapsed = performance.now() - startTime;
        if (elapsed < duration) {
            const power = (1 - elapsed / duration) * intensity;
            const x = (Math.random() - 0.5) * power;
            const y = (Math.random() - 0.5) * power;
            canvas.style.transform = `translate(${x}px, ${y}px)`;
            requestAnimationFrame(shake);
        } else {
            canvas.style.transform = 'translate(0px, 0px)';
        }
    }
    shake();
}

function triggerShockwave() {
    shockRing.position.copy(state.palm);
    shockRing.scale.set(0.1, 0.1, 0.1);
    shockRing.visible = true;
    ringMat.opacity = 1.0;
    ringActive = true;
    ringStartTime = performance.now();
}

function updateTrail() {
    if (state.hand) {
        trailPoints.push(new THREE.Vector3(
            state.palm.x,
            state.palm.y,
            state.palm.z
        ));
        if (trailPoints.length > TRAIL_LENGTH) {
            trailPoints.shift();
        }
    } else {
        if (trailPoints.length > 0) {
            trailPoints.shift();
        }
    }

    const positions = trailGeo.attributes.position.array;
    for (let i = 0; i < TRAIL_LENGTH; i++) {
        if (i < trailPoints.length) {
            positions[i * 3] = trailPoints[i].x;
            positions[i * 3 + 1] = trailPoints[i].y;
            positions[i * 3 + 2] = trailPoints[i].z;
        } else {
            positions[i * 3] = 0;
            positions[i * 3 + 1] = 0;
            positions[i * 3 + 2] = 0;
        }
    }

    // Fade trail color based on charge state
    if (state.fist) {
        trailMat.color.setHex(0xffff00); // Yellow during charge
    } else {
        trailMat.color.setHex(0x00ffff); // Cyan during normal
    }

    trailMat.opacity = state.hand ? 0.8 : 0.0;
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.setDrawRange(0, trailPoints.length);
}

function setLaserLinePos(layer, sx, sy, sz, ex, ey, ez) {
    const p = layer.geo.attributes.position.array;
    p[0] = sx; p[1] = sy; p[2] = sz;
    p[3] = ex; p[4] = ey; p[5] = ez;
    layer.geo.attributes.position.needsUpdate = true;
}

let laserImpactX = 0, laserImpactY = 0, laserImpactZ = 0;
let laserImpactFound = false;
let streamSpawnTimer = 0;

function updateLaser(lm) {
    const active = lm && state.pointing;

    // Vignette
    vignetteDiv.style.opacity = active ?
        (0.6 + Math.random() * 0.15).toString() : '0';

    if (!active) {
        laserCore.mat.opacity = 0;
        laserMid.mat.opacity = 0;
        laserOuter.mat.opacity = 0;
        laserStreamMat.opacity = 0;
        state.laserActive = false;

        // Let sparks finish naturally
        updateSparks();
        return;
    }

    state.laserActive = true;

    // Beam origin = index fingertip
    const tip = lm[8];
    const mid2 = lm[6]; // second joint for direction

    const sx = (1 - tip.x - 0.5) * 50;
    const sy = (0.5 - tip.y) * 40;
    const sz = tip.z * -40;

    const mx = (1 - mid2.x - 0.5) * 50;
    const my = (0.5 - mid2.y) * 40;

    // Direction from mid-joint to tip = finger pointing dir
    let dirX = sx - mx;
    let dirY = sy - my;
    let dirZ = 0;
    const dirLen = Math.sqrt(
        dirX * dirX + dirY * dirY) + 0.001;
    dirX /= dirLen;
    dirY /= dirLen;

    const BEAM_LENGTH = 90;
    const ex = sx + dirX * BEAM_LENGTH;
    const ey = sy + dirY * BEAM_LENGTH;
    const ez = sz;

    // Flicker — core always solid, outer flickers
    const flicker = 0.85 + Math.random() * 0.15;
    setLaserLinePos(laserCore, sx, sy, sz, ex, ey, ez);
    setLaserLinePos(laserMid, sx, sy, sz, ex, ey, ez);
    setLaserLinePos(laserOuter, sx, sy, sz, ex, ey, ez);

    laserCore.mat.opacity = 1.0 * flicker;
    laserMid.mat.opacity = 0.6 * flicker;
    laserOuter.mat.opacity = 0.25 * flicker;

    // Bloom boost when laser active
    composer.passes[1].strength = 3.5;

    // PARTICLE STREAM — emit along beam
    streamSpawnTimer++;
    if (streamSpawnTimer % 2 === 0) {
        for (let s = 0; s < streamParticles.length; s++) {
            if (streamParticles[s].life <= 0) {
                const t = Math.random();
                streamParticles[s].x = sx + dirX * t * 20;
                streamParticles[s].y = sy + dirY * t * 20;
                streamParticles[s].z = sz +
                    (Math.random() - 0.5) * 2;
                streamParticles[s].vx = dirX *
                    (2 + Math.random() * 3);
                streamParticles[s].vy = dirY *
                    (2 + Math.random() * 3);
                streamParticles[s].vz =
                    (Math.random() - 0.5) * 0.5;
                streamParticles[s].maxLife =
                    15 + Math.random() * 10;
                streamParticles[s].life =
                    streamParticles[s].maxLife;
                break;
            }
        }
    }

    // Update stream particles
    laserImpactFound = false;
    for (let s = 0; s < streamParticles.length; s++) {
        const sp = streamParticles[s];
        if (sp.life > 0) {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.z += sp.vz;
            sp.life--;

            const progress = sp.life / sp.maxLife;
            laserStreamPos[s * 3] = sp.x;
            laserStreamPos[s * 3 + 1] = sp.y;
            laserStreamPos[s * 3 + 2] = sp.z;
            // Hot white -> red -> fade
            laserStreamCol[s * 3] = 1.0;
            laserStreamCol[s * 3 + 1] = progress * 0.3;
            laserStreamCol[s * 3 + 2] = progress * 0.1;
        } else {
            laserStreamPos[s * 3] = 0;
            laserStreamPos[s * 3 + 1] = 0;
            laserStreamPos[s * 3 + 2] = 0;
        }
    }
    laserStreamGeo.attributes.position.needsUpdate = true;
    laserStreamGeo.attributes.color.needsUpdate = true;
    laserStreamMat.opacity = 1.0;

    // IMPACT — find first particle beam hits
    const pos = pGeo.attributes.position.array;
    const col = pGeo.attributes.color.array;
    let closestHitDist = Infinity;

    for (let i = 0; i < pCount; i++) {
        const ix = i * 3;
        const px = pos[ix] - sx;
        const py = pos[ix + 1] - sy;

        const dot = px * dirX + py * dirY;
        if (dot < 0 || dot > BEAM_LENGTH) continue;

        const closestX = sx + dirX * dot;
        const closestY = sy + dirY * dot;

        const distToBeam = Math.sqrt(
            Math.pow(pos[ix] - closestX, 2) +
            Math.pow(pos[ix + 1] - closestY, 2)
        );

        if (distToBeam < 2.5) {
            // Blast particle perpendicular to beam
            const perpX = pos[ix] - closestX;
            const perpY = pos[ix + 1] - closestY;
            const perpLen = Math.sqrt(
                perpX * perpX + perpY * perpY) + 0.001;
            pos[ix] += (perpX / perpLen) * 3.0;
            pos[ix + 1] += (perpY / perpLen) * 3.0;

            // Flash white then red
            col[ix] = 1;
            col[ix + 1] = 1;
            col[ix + 2] = 1;

            // Track closest hit for spark origin
            if (dot < closestHitDist) {
                closestHitDist = dot;
                laserImpactX = closestX;
                laserImpactY = closestY;
                laserImpactZ = sz;
                laserImpactFound = true;
            }
        }
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;

    // Spawn impact sparks at hit point
    if (laserImpactFound) {
        for (let k = 0; k < 3; k++) {
            for (let s = 0; s < sparks.length; s++) {
                if (sparks[s].life <= 0) {
                    sparks[s].x = laserImpactX;
                    sparks[s].y = laserImpactY;
                    sparks[s].z = laserImpactZ;
                    sparks[s].vx = (Math.random() - 0.5) * 4;
                    sparks[s].vy = (Math.random() - 0.5) * 4;
                    sparks[s].vz = (Math.random() - 0.5) * 2;
                    sparks[s].life = 10 +
                        Math.floor(Math.random() * 10);
                    break;
                }
            }
        }
    }

    updateSparks();
}

function updateSparks() {
    for (let s = 0; s < sparks.length; s++) {
        if (sparks[s].life > 0) {
            sparks[s].x += sparks[s].vx;
            sparks[s].y += sparks[s].vy;
            sparks[s].z += sparks[s].vz;
            sparks[s].vy -= 0.1; // gravity
            sparks[s].life--;

            sparkPos[s * 3] = sparks[s].x;
            sparkPos[s * 3 + 1] = sparks[s].y;
            sparkPos[s * 3 + 2] = sparks[s].z;
            const fade = sparks[s].life / 20;
            sparkCol[s * 3] = 1.0;
            sparkCol[s * 3 + 1] = fade * 0.5;
            sparkCol[s * 3 + 2] = 0;
        } else {
            sparkPos[s * 3] = 0;
            sparkPos[s * 3 + 1] = 0;
            sparkPos[s * 3 + 2] = 0;
        }
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.color.needsUpdate = true;
    sparkMat.opacity = 1.0;
}

// Freeze functionality removed

function setSplitBeamPos(beam, sx, sy, sz,
    ex, ey, ez) {
    const p = beam.geo.attributes.position.array;
    p[0] = sx; p[1] = sy; p[2] = sz;
    p[3] = ex; p[4] = ey; p[5] = ez;
    beam.geo.attributes.position.needsUpdate = true;
}

function hideSplitBeams() {
    [splitBeam1Core, splitBeam1Glow, splitBeam1Outer,
        splitBeam2Core, splitBeam2Glow, splitBeam2Outer
    ].forEach(b => b.mat.opacity = 0);
    splitStream1.mat.opacity = 0;
    splitStream2.mat.opacity = 0;
    peaceVignetteDiv.style.opacity = '0';
}

function updateSplitStream(particles, stream,
    sx, sy, sz,
    dirX, dirY,
    r, g, b) {
    // Spawn new particle
    for (let s = 0; s < particles.length; s++) {
        if (particles[s].life <= 0) {
            const t = Math.random() * 15;
            particles[s].x = sx + dirX * t;
            particles[s].y = sy + dirY * t;
            particles[s].z = sz +
                (Math.random() - 0.5) * 1.5;
            particles[s].vx = dirX *
                (2.5 + Math.random() * 3);
            particles[s].vy = dirY *
                (2.5 + Math.random() * 3);
            particles[s].vz =
                (Math.random() - 0.5) * 0.4;
            particles[s].maxLife =
                12 + Math.random() * 8;
            particles[s].life =
                particles[s].maxLife;
            break;
        }
    }

    // Update all particles
    for (let s = 0; s < particles.length; s++) {
        const sp = particles[s];
        if (sp.life > 0) {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.z += sp.vz;
            sp.life--;
            const fade = sp.life / sp.maxLife;
            stream.pos[s * 3] = sp.x;
            stream.pos[s * 3 + 1] = sp.y;
            stream.pos[s * 3 + 2] = sp.z;
            stream.col[s * 3] = r;
            stream.col[s * 3 + 1] = g * fade;
            stream.col[s * 3 + 2] = b * fade;
        } else {
            stream.pos[s * 3] = 0;
            stream.pos[s * 3 + 1] = 0;
            stream.pos[s * 3 + 2] = 0;
        }
    }
    stream.geo.attributes.position.needsUpdate = true;
    stream.geo.attributes.color.needsUpdate = true;
    stream.mat.opacity = 1.0;
}

let splitSpawnTimer = 0;

function updatePeace() {
    const lm = state.currentLandmarks;

    if (!state.peace || !state.hand || !lm) {
        hideSplitBeams();
        return;
    }

    splitSpawnTimer++;

    // Get fingertip and mid-joint positions
    // for accurate finger direction
    const i_tip = lm[8];  // index tip
    const i_mid = lm[6];  // index mid joint
    const m_tip = lm[12]; // middle tip
    const m_mid = lm[10]; // middle mid joint

    // Convert to scene coordinates
    const i_tipX = (1 - i_tip.x - 0.5) * 50;
    const i_tipY = (0.5 - i_tip.y) * 40;
    const i_tipZ = i_tip.z * -40;

    const i_midX = (1 - i_mid.x - 0.5) * 50;
    const i_midY = (0.5 - i_mid.y) * 40;

    const m_tipX = (1 - m_tip.x - 0.5) * 50;
    const m_tipY = (0.5 - m_tip.y) * 40;
    const m_tipZ = m_tip.z * -40;

    const m_midX = (1 - m_mid.x - 0.5) * 50;
    const m_midY = (0.5 - m_mid.y) * 40;

    // Direction vectors for each finger
    let dir1X = i_tipX - i_midX;
    let dir1Y = i_tipY - i_midY;
    const len1 = Math.sqrt(
        dir1X * dir1X + dir1Y * dir1Y) + 0.001;
    dir1X /= len1; dir1Y /= len1;

    let dir2X = m_tipX - m_midX;
    let dir2Y = m_tipY - m_midY;
    const len2 = Math.sqrt(
        dir2X * dir2X + dir2Y * dir2Y) + 0.001;
    dir2X /= len2; dir2Y /= len2;

    const BEAM_LEN = 85;
    const flicker = 0.85 + Math.random() * 0.15;

    // BEAM 1 — index finger — cyan
    const end1X = i_tipX + dir1X * BEAM_LEN;
    const end1Y = i_tipY + dir1Y * BEAM_LEN;

    setSplitBeamPos(splitBeam1Core,
        i_tipX, i_tipY, i_tipZ,
        end1X, end1Y, i_tipZ);
    setSplitBeamPos(splitBeam1Glow,
        i_tipX, i_tipY, i_tipZ,
        end1X, end1Y, i_tipZ);
    setSplitBeamPos(splitBeam1Outer,
        i_tipX, i_tipY, i_tipZ,
        end1X, end1Y, i_tipZ);

    splitBeam1Core.mat.opacity = 1.0 * flicker;
    splitBeam1Glow.mat.opacity = 0.6 * flicker;
    splitBeam1Outer.mat.opacity = 0.25 * flicker;

    // BEAM 2 — middle finger — magenta
    const end2X = m_tipX + dir2X * BEAM_LEN;
    const end2Y = m_tipY + dir2Y * BEAM_LEN;

    setSplitBeamPos(splitBeam2Core,
        m_tipX, m_tipY, m_tipZ,
        end2X, end2Y, m_tipZ);
    setSplitBeamPos(splitBeam2Glow,
        m_tipX, m_tipY, m_tipZ,
        end2X, end2Y, m_tipZ);
    setSplitBeamPos(splitBeam2Outer,
        m_tipX, m_tipY, m_tipZ,
        end2X, end2Y, m_tipZ);

    splitBeam2Core.mat.opacity = 1.0 * flicker;
    splitBeam2Glow.mat.opacity = 0.6 * flicker;
    splitBeam2Outer.mat.opacity = 0.25 * flicker;

    // Particle streams along both beams
    if (splitSpawnTimer % 2 === 0) {
        updateSplitStream(
            splitParticles1, splitStream1,
            i_tipX, i_tipY, i_tipZ,
            dir1X, dir1Y,
            1.0, 1.0, 1.0); // cyan-white

        updateSplitStream(
            splitParticles2, splitStream2,
            m_tipX, m_tipY, m_tipZ,
            dir2X, dir2Y,
            1.0, 0.2, 1.0); // magenta-white
    }

    // Particle physics — both beams blast particles
    const pos = pGeo.attributes.position.array;
    const col = pGeo.attributes.color.array;

    for (let i = 0; i < pCount; i++) {
        const ix = i * 3;

        // Check beam 1
        const p1x = pos[ix] - i_tipX;
        const p1y = pos[ix + 1] - i_tipY;
        const dot1 = p1x * dir1X + p1y * dir1Y;

        if (dot1 > 0 && dot1 < BEAM_LEN) {
            const c1x = i_tipX + dir1X * dot1;
            const c1y = i_tipY + dir1Y * dot1;
            const d1 = Math.sqrt(
                Math.pow(pos[ix] - c1x, 2) +
                Math.pow(pos[ix + 1] - c1y, 2));

            if (d1 < 2.5) {
                const px = pos[ix] - c1x;
                const py = pos[ix + 1] - c1y;
                const pl = Math.sqrt(
                    px * px + py * py) + 0.001;
                pos[ix] += (px / pl) * 2.5;
                pos[ix + 1] += (py / pl) * 2.5;
                col[ix] = 0;
                col[ix + 1] = 1;
                col[ix + 2] = 1;
            }
        }

        // Check beam 2
        const p2x = pos[ix] - m_tipX;
        const p2y = pos[ix + 1] - m_tipY;
        const dot2 = p2x * dir2X + p2y * dir2Y;

        if (dot2 > 0 && dot2 < BEAM_LEN) {
            const c2x = m_tipX + dir2X * dot2;
            const c2y = m_tipY + dir2Y * dot2;
            const d2 = Math.sqrt(
                Math.pow(pos[ix] - c2x, 2) +
                Math.pow(pos[ix + 1] - c2y, 2));

            if (d2 < 2.5) {
                const px = pos[ix] - c2x;
                const py = pos[ix + 1] - c2y;
                const pl = Math.sqrt(
                    px * px + py * py) + 0.001;
                pos[ix] += (px / pl) * 2.5;
                pos[ix + 1] += (py / pl) * 2.5;
                col[ix] = 1;
                col[ix + 1] = 0;
                col[ix + 2] = 1;
            }
        }
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;

    // Bloom boost
    composer.passes[1].strength = 3.0;

    peaceVignetteDiv.style.opacity =
        (0.5 + Math.random() * 0.1).toString();
}

let portalRot = 0;

function updatePortal() {
    if (!state.portalActive) {
        state.portalSize = Math.max(state.portalSize - 0.5, 0);
    } else {
        const dx = state.palm.x - state.palm2.x;
        const dy = state.palm.y - state.palm2.y;
        const dz = state.palm.z - state.palm2.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        const targetSize = Math.max((dist - 10) * 0.5, 0);
        state.portalSize += (targetSize - state.portalSize) * 0.1;

        const midX = (state.palm.x + state.palm2.x) / 2;
        const midY = (state.palm.y + state.palm2.y) / 2;
        const midZ = (state.palm.z + state.palm2.z) / 2;
        state.portalCenter.set(midX, midY, midZ);
    }

    if (state.portalSize > 0.1) {
        portalMesh.visible = true;
        portalInner.visible = true;
        portalGlow.visible = true;

        portalMesh.position.copy(state.portalCenter);
        portalInner.position.copy(state.portalCenter);
        portalGlow.position.copy(state.portalCenter);

        const s = state.portalSize;
        portalMesh.scale.set(s, s, s);
        portalInner.scale.set(s, s, s);
        portalGlow.scale.set(s, s, s);

        portalMesh.lookAt(camera.position);
        portalInner.lookAt(camera.position);
        portalGlow.lookAt(camera.position);

        portalRot += 0.05;
        portalMesh.rotation.z = portalRot;
        portalGlow.rotation.z = -portalRot * 0.5;

        const op = Math.min(state.portalSize / 10, 1.0);
        portalMat.opacity = op * 0.8;
        portalInnerMat.opacity = op * 0.95;
        portalGlowMat.opacity = op * 0.6;

        const pos = pGeo.attributes.position.array;
        const col = pGeo.attributes.color.array;

        for (let i = 0; i < pCount; i++) {
            const ix = i * 3;

            const px = pos[ix] - state.portalCenter.x;
            const py = pos[ix + 1] - state.portalCenter.y;
            const pz = pos[ix + 2] - state.portalCenter.z;
            const distToCenter = Math.sqrt(px * px + py * py + pz * pz);

            if (distToCenter < state.portalSize * 3) {
                pos[ix] -= px * 0.1;
                pos[ix + 1] -= py * 0.1;
                pos[ix + 2] -= pz * 0.1;

                col[ix] = 1.0;
                col[ix + 1] = 0.5;
                col[ix + 2] = 0.0;
            }

            if (distToCenter < state.portalSize) {
                pos[ix] += (Math.random() - 0.5) * 50;
                pos[ix + 1] += (Math.random() - 0.5) * 50;
                pos[ix + 2] -= 100;
            }
        }
        pGeo.attributes.position.needsUpdate = true;
        pGeo.attributes.color.needsUpdate = true;

        composer.passes[1].strength = 3.5;
    } else {
        portalMesh.visible = false;
        portalInner.visible = false;
        portalGlow.visible = false;
    }
}

let nameActiveLerp = 0;

function updateName() {
    if (!state.thumbsUp || nameTargets.length === 0) {
        nameActiveLerp += (0 - nameActiveLerp) * 0.1;
        nameVignetteDiv.style.opacity = '0';
        return;
    }

    nameActiveLerp += (1 - nameActiveLerp) * 0.05;
    nameVignetteDiv.style.opacity = (nameActiveLerp * 0.8).toString();
    composer.passes[1].strength = 3.5;
}

let sigilRot = 0;
let sigilActiveLerp = 0;

function updateSigil() {
    if (!state.openPalm || !state.hand || !state.currentLandmarks) {
        state.sigilActive = false;
        sigilActiveLerp += (0 - sigilActiveLerp) * 0.1;
    } else {
        state.sigilActive = true;
        sigilActiveLerp += (1 - sigilActiveLerp) * 0.1;

        // Position at palm
        sigilGroup.position.copy(state.palm);

        // Rotate rings
        sigilRot += 0.02;
        sigilRing1.rotation.z = sigilRot;
        sigilRing2.rotation.z = -sigilRot * 1.5;
        sigilRing3.rotation.z = sigilRot * 2.0;

        // Face camera but tilt slightly
        sigilGroup.lookAt(camera.position);
        sigilGroup.rotateX(0.2);

        // Particle effect: Push particles away from sigil gently
        if (sigilActiveLerp > 0.5) {
            const pos = pGeo.attributes.position.array;
            const col = pGeo.attributes.color.array;
            for (let i = 0; i < pCount; i++) {
                const ix = i * 3;

                const dx = pos[ix] - state.palm.x;
                const dy = pos[ix + 1] - state.palm.y;
                const dz = pos[ix + 2] - state.palm.z;
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                if (dist > 6 && dist < 15) {
                    // gentle push outwards to create an empty sphere around sigil
                    pos[ix] += (dx / dist) * 0.2;
                    pos[ix + 1] += (dy / dist) * 0.2;
                    pos[ix + 2] += (dz / dist) * 0.2;

                    // turn orange/yellow
                    col[ix] += (1.0 - col[ix]) * 0.05;
                    col[ix + 1] += (0.6 - col[ix + 1]) * 0.05;
                    col[ix + 2] += (0.0 - col[ix + 2]) * 0.05;
                }
            }
            pGeo.attributes.position.needsUpdate = true;
            pGeo.attributes.color.needsUpdate = true;
            composer.passes[1].strength = 2.0;
        }
    }

    if (sigilActiveLerp > 0.01) {
        sigilGroup.visible = true;

        const s = 1 + sigilActiveLerp * 0.5;
        sigilGroup.scale.set(s, s, s);

        const baseOp = sigilActiveLerp * 0.8;
        sigilRing1.material.opacity = baseOp;
        sigilRing2.material.opacity = baseOp * 0.9;
        sigilRing3.material.opacity = baseOp;

        sigilVignetteDiv.style.opacity = (sigilActiveLerp * 0.4).toString();
    } else {
        sigilGroup.visible = false;
        sigilVignetteDiv.style.opacity = "0";
    }
}

// --- 5. ANIMATION LOOP ---
function animate() {
    requestAnimationFrame(animate);

    // CHARGE LOGIC
    if (state.hand && state.fist && !state.mouthOpen) {
        state.charge = Math.min(state.charge + 0.01, 1.0);

        if (state.charge >= 1.0) {
            blackHoleTimer += 0.016; // ~1 frame at 60fps
            if (blackHoleTimer >= BLACK_HOLE_THRESHOLD) {
                blackHoleActive = true;
            }
        } else {
            blackHoleTimer = 0;
            blackHoleActive = false;
        }
    } else if (!state.mouthOpen) {
        state.charge = Math.max(state.charge - 0.05, 0.0);
        blackHoleTimer = 0;
        blackHoleActive = false;
    }

    // Update singularity visual
    if (blackHoleActive) {
        singularitySphere.position.copy(state.palm);
        singularityGlow.position.copy(state.palm);
        singularityMat.opacity = 0.95;
        singularityGlowMat.opacity = 0.6 + Math.sin(Date.now() * 0.01) * 0.3;
        singularityGlow.rotation.y += 0.05;
        singularityGlow.rotation.x += 0.03;
    } else {
        singularityMat.opacity = 0;
        singularityGlowMat.opacity = 0;
    }

    const bar = document.getElementById('charge-bar');
    bar.style.width = (state.charge * 100) + "%";
    bar.style.backgroundColor = state.charge > 0.95 ? "#f00" : "#ff0";

    // TRIGGER BLAST (Trigger on Release)
    if (state.lastFist && !state.fist && state.hand && !state.mouthOpen) {
        if (blackHoleActive) {
            // MEGA BLACK HOLE RELEASE
            blackHoleActive = false;
            blackHoleTimer = 0;

            // Step 1: Implosion — slam ALL particles to palm instantly
            const pos = pGeo.attributes.position.array;
            for (let i = 0; i < pCount; i++) {
                const ix = i * 3;
                pos[ix] = state.palm.x + (Math.random() - 0.5) * 0.5;
                pos[ix + 1] = state.palm.y + (Math.random() - 0.5) * 0.5;
                pos[ix + 2] = state.palm.z + (Math.random() - 0.5) * 0.5;
            }
            pGeo.attributes.position.needsUpdate = true;

            // Step 2: After 200ms, explode outward from palm
            setTimeout(() => {
                const pos2 = pGeo.attributes.position.array;
                for (let i = 0; i < pCount; i++) {
                    const ix = i * 3;
                    const angle = Math.random() * Math.PI * 2;
                    const elevation = (Math.random() - 0.5) * Math.PI;
                    const speed = 20 + Math.random() * 40;
                    pos2[ix] = state.palm.x + Math.cos(angle) * Math.cos(elevation) * speed;
                    pos2[ix + 1] = state.palm.y + Math.sin(elevation) * speed;
                    pos2[ix + 2] = state.palm.z + Math.sin(angle) * Math.cos(elevation) * speed;
                }
                pGeo.attributes.position.needsUpdate = true;
            }, 200);

            playBlast(1.0);
            triggerScreenShake(50, 1000);
            triggerShockwave();

        } else {
            // Normal blast
            playBlast(state.charge);
            triggerScreenShake(state.charge > 0.9 ? 25 : 8, state.charge > 0.9 ? 600 : 200);
            triggerShockwave();

            const pos = pGeo.attributes.position.array;
            for (let i = 0; i < pCount * 3; i++) {
                pos[i] = pBase[i];
            }
            pGeo.attributes.position.needsUpdate = true;
        }
    }
    state.lastFist = state.fist;

    updateSound();

    // LIGHTNING ARCS
    const arcPos = arcGeo.attributes.position.array;
    if (state.fist && state.charge > 0.3 && state.hand) {
        for (let a = 0; a < maxArcs; a++) {
            const i1 = Math.floor(Math.random() * pCount) * 3;
            const i2 = Math.floor(Math.random() * pCount) * 3;
            arcPos[a * 6 + 0] = pPos[i1];
            arcPos[a * 6 + 1] = pPos[i1 + 1];
            arcPos[a * 6 + 2] = pPos[i1 + 2];
            arcPos[a * 6 + 3] = pPos[i2];
            arcPos[a * 6 + 4] = pPos[i2 + 1];
            arcPos[a * 6 + 5] = pPos[i2 + 2];
        }
        arcMat.material.opacity = 0.4 + state.charge * 0.6;
        arcGeo.attributes.position.needsUpdate = true;
        arcMat.visible = true;
    } else {
        arcMat.visible = false;
    }

    // SHOCKWAVE RING
    if (ringActive) {
        const elapsed = performance.now() - ringStartTime;
        const progress = elapsed / RING_DURATION;
        if (progress < 1.0) {
            const scale = 1 + progress * 40;
            shockRing.scale.set(scale, scale, scale);
            ringMat.opacity = (1 - progress) * 0.8;
            shockRing.lookAt(camera.position);
        } else {
            shockRing.visible = false;
            ringActive = false;
        }
    }

    updateTrail();
    updateLaser(state.currentLandmarks);
    updatePeace();
    updateName();
    updatePortal();
    updateSigil();

    // PHYSICS
    const pos = pGeo.attributes.position.array;
    const col = pGeo.attributes.color.array;
    let bloomStr = state.laserActive ? 3.5 : 1.0;

    if (state.timeReverse && historyCount > 0) {
        // REWIND TIME (Eye of Agamotto)
        historyIndex = (historyIndex - 1 + HISTORY_FRAMES) % HISTORY_FRAMES;
        const offset = historyIndex * pCount * 3;
        const savedPos = historyBuffer.subarray(offset, offset + pCount * 3);
        pos.set(savedPos);
        historyCount--;

        // Glitch trail effect - don't update all colors, just make them flicker bright green
        for (let i = 0; i < pCount; i++) {
            const ix = i * 3;
            if (Math.random() > 0.3) {
                col[ix] = 0.0;
                col[ix + 1] = 1.0;
                col[ix + 2] = 0.2 + Math.random() * 0.8; // Neon green rewind glow with cyan flashes
            }
        }

        timeReverseVignetteDiv.style.opacity = '1';
        timeReverseVignetteDiv.style.transform = `scale(${1.0 + Math.random() * 0.1})`; // Vignette heartbeat
        composer.passes[1].strength = 4.5 + Math.random() * 2.0; // Heavy pulsing bloom for rewind

        // Massive Camera Shake
        camera.position.x = (Math.random() - 0.5) * 5;
        camera.position.y = (Math.random() - 0.5) * 5;

        // Activate and position Time Spell Visuals
        if (state.hand) {
            timeSpellGroup.visible = true;
            timeSpellGroup.position.copy(state.palm);
            timeSpellGroup.lookAt(camera.position);

            // Fast backward rotation
            timeSpellGroup.rotation.z -= 0.15;

            // Pulse rings
            const pulseScale = 1.0 + Math.sin(Date.now() * 0.02) * 0.2;
            timeRing1.scale.set(pulseScale, pulseScale, pulseScale);
            timeRing2.scale.set(1 / pulseScale, 1 / pulseScale, 1 / pulseScale);
            timeRing3.scale.set(pulseScale, pulseScale, pulseScale);

            timeRing1.material.opacity = 0.8;
            timeRing2.material.opacity = 0.6;
            timeRing3.material.opacity = 0.9;
            timeEye.material.opacity = 1.0;
        }

        pGeo.attributes.position.needsUpdate = true;
        pGeo.attributes.color.needsUpdate = true;
        composer.render();
        return; // Skip normal physics entirely
    } else {
        timeReverseVignetteDiv.style.opacity = '0';
        timeReverseVignetteDiv.style.transform = 'scale(1.0)';
        timeSpellGroup.visible = false;

        // Reset camera shake smoothly
        camera.position.x += (0 - camera.position.x) * 0.2;
        camera.position.y += (0 - camera.position.y) * 0.2;
    }

    let windX = 0, windY = 0;
    if (state.face && !state.mouthOpen) {
        windX = Math.sin(state.headTilt) * 2.0;
        windY = Math.cos(state.headTilt) * -0.5;
    }

    if (state.face && state.mouthOpen) {
        // TIME STOP
        bloomStr = 0.2;
        for (let i = 0; i < pCount; i++) {
            const ix = i * 3;
            col[ix] = 1; col[ix + 1] = 1; col[ix + 2] = 1;
        }
    } else {
        // ACTIVE
        const timeNow = Date.now() * 0.005;
        for (let i = 0; i < pCount; i++) {
            const ix = i * 3;
            if (state.thumbsUp && nameTargets.length > 0) {
                const target = nameTargets[i % nameTargets.length];
                const tx = target.x;
                const ty = target.y;
                const tz = target.z;
                
                const noise = Math.sin(timeNow + i) * 0.5;
                const lerpSpeed = 0.12;
                
                pos[ix] += (tx - pos[ix]) * lerpSpeed;
                pos[ix + 1] += (ty + noise - pos[ix + 1]) * lerpSpeed;
                pos[ix + 2] += (tz - pos[ix + 2]) * lerpSpeed;
                
                col[ix] += (0.0 - col[ix]) * 0.2;
                col[ix + 1] += (1.0 - col[ix + 1]) * 0.2;
                col[ix + 2] += (0.9 - col[ix + 2]) * 0.2;
                continue;
            }
            pos[ix] += ((pBase[ix] - pos[ix]) * 0.05) + windX;
            pos[ix + 1] += ((pBase[ix + 1] - pos[ix + 1]) * 0.05) + windY;
            pos[ix + 2] += (pBase[ix + 2] - pos[ix + 2]) * 0.05;

            let r = 0, g = 1, b = 1;

            if (state.hand) {
                const dx = pos[ix] - state.palm.x;
                const dy = pos[ix + 1] - state.palm.y;
                const dz = pos[ix + 2] - state.palm.z;
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                if (state.fist) { // SPIRAL SUCK
                    if (dist < (15 + state.charge * 50)) {
                        const pull = 0.03 + (state.charge * 0.15);

                        // Tangential perpendicular vector for orbit
                        const tx = -dy / (dist + 0.001);
                        const ty = dx / (dist + 0.001);
                        const tz = 0;

                        // Spiral = pull toward center + orbit tangent
                        const orbitStrength = 0.08 + state.charge * 0.1;
                        pos[ix] -= dx * pull - tx * orbitStrength;
                        pos[ix + 1] -= dy * pull - ty * orbitStrength;
                        pos[ix + 2] -= dz * pull;

                        r = 1; g = 1; b = 0; bloomStr = 1.5 + state.charge;
                    }
                } else { // BLAST
                    if (dist < 40) {
                        pos[ix] += dx * 0.5; pos[ix + 1] += dy * 0.5; pos[ix + 2] += dz * 0.5;
                        r = 1; g = 0.2; b = 0; bloomStr = 4.0;
                    }
                }
            }
            col[ix] += (r - col[ix]) * 0.1; col[ix + 1] += (g - col[ix + 1]) * 0.1; col[ix + 2] += (b - col[ix + 2]) * 0.1;
        }
    }

    // Save history for Time Reversal
    if (!state.timeReverse) {
        const offset = historyIndex * pCount * 3;
        historyBuffer.set(pos, offset);
        historyIndex = (historyIndex + 1) % HISTORY_FRAMES;
        if (historyCount < HISTORY_FRAMES) historyCount++;
    }

    composer.passes[1].strength = bloomStr;
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
    composer.render();
}

animate();

window.onresize = () => {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight); composer.setSize(window.innerWidth, window.innerHeight);
};

// Make Spellbook Draggable
const spellbook = document.getElementById('spellbook');
const spellbookHeader = document.getElementById('spellbook-header');
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

spellbookHeader.addEventListener('pointerdown', (e) => {
    isDragging = true;
    spellbookHeader.setPointerCapture(e.pointerId);
    const rect = spellbook.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    spellbookHeader.style.cursor = 'grabbing';
});

spellbookHeader.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    
    // Use requestAnimationFrame for butter smooth DOM updates
    requestAnimationFrame(() => {
        spellbook.style.bottom = 'auto';
        spellbook.style.right = 'auto';
        spellbook.style.left = (e.clientX - dragOffsetX) + 'px';
        spellbook.style.top = (e.clientY - dragOffsetY) + 'px';
    });
});

spellbookHeader.addEventListener('pointerup', (e) => {
    isDragging = false;
    spellbookHeader.releasePointerCapture(e.pointerId);
    spellbookHeader.style.cursor = 'grab';
});