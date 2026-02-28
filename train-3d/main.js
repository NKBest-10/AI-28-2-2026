import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Data Preparation ---
const gpsData = [
    { lat: 18.464717, lon: 99.05675, place: "Mueang Lamphun District", time: "2026-02-27 08:04:17" },
    { lat: 18.456181, lon: 99.057669, place: "Mueang Lamphun District", time: "2026-02-27 08:09:47" },
    { lat: 18.456107, lon: 99.087873, place: "Mae Tha District", time: "2026-02-27 08:14:32" },
    { lat: 18.392756, lon: 99.265662, place: "Hang Chat District", time: "2026-02-27 09:01:45" },
    { lat: 18.312283, lon: 99.413179, place: "Mueang Lampang District", time: "2026-02-27 09:22:15" },
    { lat: 18.275846, lon: 99.47753, place: "Mueang Lampang District", time: "2026-02-27 09:32:24" },
    { lat: 18.256232, lon: 99.655373, place: "Mae Mo District", time: "2026-02-27 09:53:39" },
    { lat: 18.297822, lon: 99.86354, place: "Mae Mo District", time: "2026-02-27 10:14:25" },
    { lat: 18.211666, lon: 99.871989, place: "Long District", time: "2026-02-27 10:29:32" },
    { lat: 18.080372, lon: 99.879712, place: "Long District", time: "2026-02-27 10:59:32" },
    { lat: 18.032004, lon: 99.922519, place: "Long District", time: "2026-02-27 11:11:34" },
    { lat: 17.97274, lon: 100.052057, place: "Den Chai District", time: "2026-02-27 11:31:00" },
    { lat: 17.839016, lon: 100.046134, place: "Mueang Uttaradit District", time: "2026-02-27 11:47:01" },
    { lat: 17.723428, lon: 100.126752, place: "Mueang Uttaradit District", time: "2026-02-27 12:02:22" },
    { lat: 17.594402, lon: 100.093817, place: "Mueang Uttaradit District", time: "2026-02-27 12:23:17" },
    { lat: 16.817458, lon: 100.25806, place: "Mueang Phitsanulok District", time: "2026-02-27 16:23:02" },
    { lat: 16.817754, lon: 100.258196, place: "Mueang Phitsanulok District", time: "2026-02-27 21:47:23" },
    { lat: 16.834723, lon: 100.213696, place: "Mueang Phitsanulok District", time: "2026-02-28 12:11:38" }
];

// Helper to convert lat/lon to 3D (Normalized)
function getCoords(lat, lon) {
    const scale = 100;
    // Base ref: Chiang Mai area
    const refLat = 18.46;
    const refLon = 99.05;
    return new THREE.Vector3(
        (lon - refLon) * scale,
        0,
        -(lat - refLat) * scale
    );
}

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020617);
scene.fog = new THREE.FogExp2(0x020617, 0.005);

const container = document.getElementById('canvas-container');
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(20, 50, 80);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// Lights
const ambientLight = new THREE.AmbientLight(0x404040, 2);
scene.add(ambientLight);

const pointLight = new THREE.PointLight(0x6366f1, 500, 100);
scene.add(pointLight);

// --- Path Generation ---
const points = gpsData.map(d => getCoords(d.lat, d.lon));
const curve = new THREE.CatmullRomCurve3(points);

// Track Mesh
const trackGeometry = new THREE.TubeGeometry(curve, 200, 0.2, 8, false);
const trackMaterial = new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.3 });
const track = new THREE.Mesh(trackGeometry, trackMaterial);
scene.add(track);

const glowTrackMaterial = new THREE.MeshBasicMaterial({ color: 0x6366f1, wireframe: true, transparent: true, opacity: 0.1 });
const glowTrack = new THREE.Mesh(trackGeometry, glowTrackMaterial);
glowTrack.scale.set(1.5, 1.5, 1.5);
scene.add(glowTrack);

// --- Train Modeling ---
const trainGroup = new THREE.Group();

function createCarriage(color, offsetZ) {
    const geo = new THREE.BoxGeometry(1.2, 0.8, 2.5);
    const mat = new THREE.MeshPhongMaterial({ color: color, emissive: color, emissiveIntensity: 0.2 });
    const carriage = new THREE.Mesh(geo, mat);
    carriage.position.z = offsetZ;

    // Windows
    const winGeo = new THREE.PlaneGeometry(0.4, 0.3);
    const winMat = new THREE.MeshBasicMaterial({ color: 0x818cf8 });
    for (let i = 0; i < 2; i++) {
        const w = new THREE.Mesh(winGeo, winMat);
        w.position.set(0.61, 0.1, (i === 0 ? 0.6 : -0.6));
        w.rotation.y = Math.PI / 2;
        carriage.add(w);
        const w2 = w.clone();
        w2.position.x = -0.61;
        w2.rotation.y = -Math.PI / 2;
        carriage.add(w2);
    }

    return carriage;
}

const engine = createCarriage(0x6366f1, 0);
const c1 = createCarriage(0x4f46e5, -2.8);
const c2 = createCarriage(0x4338ca, -5.6);

trainGroup.add(engine, c1, c2);
scene.add(trainGroup);

// --- Animation Logic ---
let progress = 0;
const speed = 0.0002;

const placeEl = document.getElementById('current-place');
const statusEl = document.getElementById('train-status');

function animate() {
    requestAnimationFrame(animate);

    progress += speed;
    if (progress > 1) progress = 0;

    // Update Position
    const pos = curve.getPointAt(progress);
    const tangent = curve.getTangentAt(progress);

    trainGroup.position.copy(pos);
    trainGroup.lookAt(pos.clone().add(tangent));

    // Light follows train
    pointLight.position.copy(pos).add(new THREE.Vector3(0, 5, 0));

    // Dynamic Camera
    const camOffset = new THREE.Vector3(20, 20, 20);
    // camera.position.copy(pos).add(camOffset); // Auto-follow mode
    // camera.lookAt(pos);

    // Update UI
    const index = Math.floor(progress * (gpsData.length - 1));
    if (gpsData[index]) {
        placeEl.innerText = gpsData[index].place;
        statusEl.innerText = `Traveling at index #${index + 1}`;
    }

    controls.update();
    renderer.render(scene, camera);
}

// Grid Helper for context
const gridHelper = new THREE.GridHelper(500, 50, 0x1e293b, 0x0f172a);
gridHelper.position.y = -2;
scene.add(gridHelper);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
console.log("3D Scene Awakened.");
