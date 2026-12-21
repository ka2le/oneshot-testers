import {
  AnimationMixer, Box3, DirectionalLight, HemisphereLight, PerspectiveCamera,
  Scene, Vector3, WebGLRenderer, ACESFilmicToneMapping,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

function release(model) {
  const materials = new Set();
  model.traverse((object) => {
    object.geometry?.dispose();
    object.skeleton?.dispose();
    if (object.material) materials.add(object.material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value?.isTexture) {
        value.dispose();
        value.image?.close?.();
      }
    }
    material.dispose();
  }
}

export async function createViewer(canvas, src, signal) {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  const { scene: model, animations } = await new GLTFLoader().parseAsync(bytes, "");
  if (signal.aborted) {
    release(model);
    return;
  }
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.02, 150);
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (error) {
    release(model);
    throw error;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const key = new DirectionalLight(0xffeddb, 3.2);
  key.position.set(-4, 6, 3);
  const rim = new DirectionalLight(0xbde6ff, 4);
  rim.position.set(1, 3, -4);
  scene.add(model, new HemisphereLight(0xe4efff, 0xedb196, 1.5), key, rim);

  // The first clip in each export is the complete idle and defense cycle.
  const mixer = new AnimationMixer(model);
  mixer.clipAction(animations[0]).play();
  const bounds = new Box3().setFromObject(model, true);
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(center);
  controls.enablePan = false;
  controls.minDistance = size.length() * 0.08;
  controls.maxDistance = size.length() * 7;
  const reset = () => {
    camera.position.set(-0.66, 0.26, 1).setLength(distance).add(center);
    controls.update();
  };
  let distance;
  let dirty = true;
  function fit() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    dirty = true;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Keep the user's orbit and relative zoom as the viewport changes.
    const previous = distance;
    const span = Math.max(size.y * 1.74, Math.max(size.x, size.z) / camera.aspect);
    distance = 0.59 * span / Math.tan(camera.fov * Math.PI / 360);
    if (previous) {
      camera.position.sub(center).multiplyScalar(distance / previous).add(center);
      controls.update();
    } else reset();
  }
  fit();
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  let lastTime;
  let paused = false;
  controls.addEventListener("change", () => { dirty = true; });
  renderer.setAnimationLoop((now) => {
    if (!paused && lastTime != null) mixer.update((now - lastTime) / 1000);
    lastTime = now;
    if (!paused || dirty) renderer.render(scene, camera);
    dirty = false;
  });
  signal.addEventListener("abort", () => {
    renderer.setAnimationLoop(null);
    resize.disconnect();
    controls.dispose();
    release(model);
    renderer.dispose();
  }, { once: true });
  return {
    reset,
    pause(value) { paused = value; },
    navigate(key) {
      switch (key) {
        case "ArrowLeft": controls.rotateLeft(0.15); break;
        case "ArrowRight": controls.rotateLeft(-0.15); break;
        case "ArrowUp": controls.rotateUp(0.15); break;
        case "ArrowDown": controls.rotateUp(-0.15); break;
        case "+": case "=": controls.dollyIn(0.85); break;
        case "-": controls.dollyOut(0.85); break;
        default: return false;
      }
      return true;
    },
  };
}
