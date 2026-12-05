import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Rheinmetall section: Lynx with Skyranger 35 turret in "container-img".
// The EOD (sensor tower on the turret) follows the mouse pointer; the
// turret and gun follow the EOD's path 0.9s later, like a sensor that
// acquires a target before the weapon slews onto it.
// Pivots come from the glb: Empty.turret, Empty.gun, Empty.eod
// (the gun and the EOD sit on the turret, so they turn with it).

// new URL(...) lets Vite include the file in the production build.
const MODEL_URL = new URL('../media/06_3D/02_SR/LynxSR35_V1.glb', import.meta.url).href;

// ---- Settings ----
const CAMERA_DIRECTION = new THREE.Vector3(1, 0.42, 0.42).normalize(); // view from front-left, above
const FOV = 30;
const FILL = 0.95;            // share of the container the vehicle fills
const EOD_EASING = 4;         // higher = EOD catches up with the pointer faster
const TURRET_DELAY = 0.9;     // seconds the turret and gun run behind the EOD
const TURRET_EASING = 4;      // higher = turret and gun catch up faster
const GUN_ELEVATION_MIN = THREE.MathUtils.degToRad(-5);
const GUN_ELEVATION_MAX = THREE.MathUtils.degToRad(70);
// Light: soft studio environment plus one key light from the upper left
const ENVIRONMENT_INTENSITY = 0.6;
const KEY_LIGHT_INTENSITY = 2.5;
const KEY_LIGHT_POSITION = new THREE.Vector3(6, 12, 8);
// The pointer is turned into a 3D target on a plane between camera and
// vehicle, this far (model units) in front of the turret.
const AIM_DEPTH = 4;

const container = document.querySelector('.container-three-lynx');
if (container) init();

function init() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

    // Soft studio light, generated (no image file needed)
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = ENVIRONMENT_INTENSITY;
    const keyLight = new THREE.DirectionalLight(0xffffff, KEY_LIGHT_INTENSITY);
    keyLight.position.copy(KEY_LIGHT_POSITION);
    scene.add(keyLight);

    let model = null;
    let turret = null;
    let gun = null;
    let eod = null;
    const bounds = new THREE.Box3();
    const center = new THREE.Vector3();

    new GLTFLoader().load(MODEL_URL, (gltf) => {
        model = gltf.scene;
        turret = model.getObjectByName('Emptyturret') || model.getObjectByName('Empty.turret');
        gun = model.getObjectByName('Emptygun') || model.getObjectByName('Empty.gun');
        eod = model.getObjectByName('Emptyeod') || model.getObjectByName('Empty.eod');
        scene.add(model);
        bounds.setFromObject(model);
        bounds.getCenter(center);
        resize();
    });

    // ---- Framing: move the camera until the whole vehicle fits ----
    const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
    const projected = new THREE.Vector3();

    function fits(distance) {
        camera.position.copy(center).addScaledVector(CAMERA_DIRECTION, distance);
        camera.lookAt(center);
        camera.updateMatrixWorld();
        return corners.every((corner) => {
            projected.copy(corner).project(camera);
            return Math.abs(projected.x) <= FILL && Math.abs(projected.y) <= FILL;
        });
    }

    function frame() {
        if (!model) return;
        const { min, max } = bounds;
        corners.forEach((corner, i) => corner.set(
            i & 1 ? max.x : min.x,
            i & 2 ? max.y : min.y,
            i & 4 ? max.z : min.z,
        ));
        let near = 0.1;
        let far = 200;
        for (let i = 0; i < 30; i++) {
            const mid = (near + far) / 2;
            if (fits(mid)) far = mid; else near = mid;
        }
        fits(far);
    }

    function resize() {
        const { clientWidth: w, clientHeight: h } = container;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        frame();
    }
    new ResizeObserver(resize).observe(container);
    resize();

    // ---- Pointer: followed anywhere on the page ----
    let pointerClient = null;
    window.addEventListener('pointermove', (event) => {
        pointerClient = { x: event.clientX, y: event.clientY };
    }, { passive: true });

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane();
    const viewDir = new THREE.Vector3();
    const pivot = new THREE.Vector3();
    const gunPivot = new THREE.Vector3();
    const target = new THREE.Vector3();

    // Target angles in the vehicle's frame (yaw around Y, elevation)
    const aim = { yaw: 0, elevation: 0 };

    function updateAim() {
        if (!pointerClient) return;
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.set(
            ((pointerClient.x - rect.left) / rect.width) * 2 - 1,
            -((pointerClient.y - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);

        turret.getWorldPosition(pivot);
        camera.getWorldDirection(viewDir);
        plane.setFromNormalAndCoplanarPoint(viewDir, pivot.clone().addScaledVector(viewDir, -AIM_DEPTH));
        if (!raycaster.ray.intersectPlane(plane, target)) return;

        // Into the turret's parent space (the vehicle), where yaw is rotation.y
        const parent = turret.parent;
        parent.worldToLocal(target);
        parent.worldToLocal(gun.getWorldPosition(gunPivot));
        const dx = target.x - turret.position.x;
        const dz = target.z - turret.position.z;
        aim.yaw = Math.atan2(dx, dz); // the gun points along +Z
        aim.elevation = THREE.MathUtils.clamp(
            Math.atan2(target.y - gunPivot.y, Math.hypot(dx, dz)),
            GUN_ELEVATION_MIN,
            GUN_ELEVATION_MAX,
        );
    }

    // ---- Turret delay: replay the pointer path TURRET_DELAY seconds late ----
    const history = []; // { time, yaw, elevation }
    let eodYaw = 0; // EOD direction in the vehicle's frame

    function delayedAim(now) {
        history.push({ time: now, yaw: aim.yaw, elevation: aim.elevation });
        while (history.length > 1 && history[1].time <= now - TURRET_DELAY) history.shift();
        return history[0];
    }

    // ---- Motion helpers ----
    const ease = (lambda, dt) => 1 - Math.exp(-lambda * dt);
    const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)); // -PI..PI

    function turnTowards(current, goal, lambda, dt) {
        return current + wrap(goal - current) * ease(lambda, dt);
    }

    const clock = new THREE.Clock();

    function animate() {
        const dt = Math.min(clock.getDelta(), 0.1);
        if (turret && gun && eod) {
            updateAim();
            const late = delayedAim(clock.elapsedTime);
            turret.rotation.y = turnTowards(turret.rotation.y, late.yaw, TURRET_EASING, dt);
            // Rotating around X turns +Z downwards, so elevation is negative
            gun.rotation.x = THREE.MathUtils.lerp(gun.rotation.x, -late.elevation, ease(TURRET_EASING, dt));
            // The EOD eases towards the pointer in the vehicle's frame; it
            // sits on the turret, so the turret's turn is taken off again
            // (otherwise the turret would drag it along).
            eodYaw = turnTowards(eodYaw, aim.yaw, EOD_EASING, dt);
            eod.rotation.y = wrap(eodYaw - turret.rotation.y);
        }
        renderer.render(scene, camera);
    }

    // Only render while the section is on screen.
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
            clock.getDelta(); // skip the time spent off screen
            renderer.setAnimationLoop(animate);
        } else {
            renderer.setAnimationLoop(null);
        }
    }).observe(container);
}
