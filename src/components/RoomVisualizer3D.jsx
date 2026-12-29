import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

function addBox(parent, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? false;
  mesh.receiveShadow = options.receiveShadow ?? false;
  parent.add(mesh);
  return mesh;
}

function addBar(parent, width, height, depth, position, material) {
  return addBox(parent, [width, height, depth], position, material);
}

const DEFAULT_CAMERA_POS = [9.0, 6.8, 10.6];
const DEFAULT_CAMERA_TARGET = [0, 1.45, 0];

const CAMERA_PRESETS = {
  corner: { pos: [9.0, 6.8, 10.6], target: [0, 1.45, 0] },
  top: { pos: [0.01, 13.4, 0.01], target: [0, 1.2, 0] },
  eye: { pos: [4.0, 1.75, 4.9], target: [-0.4, 2.05, -1.2] },
  reset: { pos: DEFAULT_CAMERA_POS, target: DEFAULT_CAMERA_TARGET },
};

const COB_POSITIONS = [
  [-2.6, -1.75], [0, -1.75], [2.6, -1.75],
  [-2.6, 1.75], [0, 1.75], [2.6, 1.75],
  [-2.6, 0], [2.6, 0],
  [-1.3, -1.75], [1.3, -1.75],
  [-1.3, 1.75], [1.3, 1.75],
];

const RoomVisualizer3D = forwardRef(function RoomVisualizer3D(
  {
    ceilingType,
    colorMode,
    lightingType,
    finish,
    wattage,
    fixtureCount,
    showCeiling,
    showLed,
    showCob,
    showFan = false,
    wallColor = "#9c9888",
    roomLength = 15,
    roomWidth = 12,
    roomHeight = 10,
  },
  ref,
) {
  const canvasRef = useRef(null);
  const layersRef = useRef(null);
  const sceneApiRef = useRef(null);
  const fanEnabledRef = useRef(showFan);
  const [error, setError] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    fanEnabledRef.current = Boolean(showFan);
  }, [showFan]);

  useImperativeHandle(ref, () => ({
    setCameraView(preset = "corner") {
      const api = sceneApiRef.current;
      if (!api) return;
      const config = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.corner;
      api.camera.position.set(...config.pos);
      api.controls.target.set(...config.target);
      api.controls.update();
      api.renderer.render(api.scene, api.camera);
    },
    captureScreenshot() {
      const api = sceneApiRef.current;
      if (!api) return null;
      api.renderer.render(api.scene, api.camera);
      try {
        return api.renderer.domElement.toDataURL("image/png");
      } catch {
        return null;
      }
    },
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#141c18");
    scene.fog = new THREE.Fog("#141c18", 19, 44);

    const camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 80);
    camera.position.set(...DEFAULT_CAMERA_POS);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    } catch (rendererError) {
      if (import.meta.env.DEV) {
        console.error("[BuildCraft 3D] Failed to create the WebGL renderer", rendererError);
      }
      setError("3D rendering is unavailable on this browser. The room controls remain usable.");
      setUnavailable(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = false;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(...DEFAULT_CAMERA_TARGET);

    const resetCamera = () => {
      camera.position.set(...DEFAULT_CAMERA_POS);
      controls.target.set(...DEFAULT_CAMERA_TARGET);
      controls.update();
    };
    canvas.addEventListener("dblclick", resetCamera);

    sceneApiRef.current = { scene, camera, controls, renderer };

    // Lighting rig
    scene.add(new THREE.HemisphereLight(0xe4f1e4, 0x2c3630, 1.9));
    const keyLight = new THREE.DirectionalLight(0xffebc8, 2.5);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x9dc7bd, 1.1);
    fillLight.position.set(-7, 4.5, -2);
    scene.add(fillLight);

    // Architectural room shell
    const floorMaterial = new THREE.MeshStandardMaterial({ color: "#4e5249", roughness: 0.8 });
    const rugMaterial = new THREE.MeshStandardMaterial({ color: "#3b4640", roughness: 0.96 });
    const wallMaterial = new THREE.MeshStandardMaterial({ color: "#9c9888", roughness: 0.88 });
    const sideWallMaterial = new THREE.MeshStandardMaterial({ color: "#8e8a7c", roughness: 0.9 });
    const trimMaterial = new THREE.MeshStandardMaterial({ color: "#c9c0aa", roughness: 0.65 });
    const skirtMaterial = new THREE.MeshStandardMaterial({ color: "#3a403a", roughness: 0.72 });

    const room = new THREE.Group();
    const roomFloor = addBox(room, [9.2, 0.18, 7.2], [0, -0.09, 0], floorMaterial);
    const wallGroup = new THREE.Group();
    addBox(wallGroup, [9.2, 3.25, 0.16], [0, 1.62, -3.6], wallMaterial);
    addBox(wallGroup, [0.16, 3.25, 7.2], [-4.6, 1.62, 0], sideWallMaterial);
    addBox(wallGroup, [9.2, 0.14, 0.05], [0, 0.07, -3.5], skirtMaterial);
    addBox(wallGroup, [0.05, 0.14, 7.2], [-4.5, 0.07, 0], skirtMaterial);
    addBox(wallGroup, [9.2, 0.12, 0.22], [0, 3.16, -3.54], trimMaterial);
    addBox(wallGroup, [0.22, 0.12, 7.2], [-4.54, 3.16, 0], trimMaterial);

    const windowFrameMaterial = new THREE.MeshStandardMaterial({ color: "#3e4c46", roughness: 0.45, metalness: 0.22 });
    const windowGlassMaterial = new THREE.MeshStandardMaterial({ color: "#9bc7b8", emissive: "#5b8e7f", emissiveIntensity: 0.32, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.58 });
    addBox(wallGroup, [3.2, 1.6, 0.04], [0.2, 1.82, -3.505], windowGlassMaterial);
    addBox(wallGroup, [3.38, 0.09, 0.12], [0.2, 2.66, -3.48], windowFrameMaterial);
    addBox(wallGroup, [3.38, 0.09, 0.12], [0.2, 0.98, -3.48], windowFrameMaterial);
    addBox(wallGroup, [0.09, 1.76, 0.12], [-1.45, 1.82, -3.48], windowFrameMaterial);
    addBox(wallGroup, [0.09, 1.76, 0.12], [1.85, 1.82, -3.48], windowFrameMaterial);
    addBox(wallGroup, [0.07, 1.6, 0.1], [0.2, 1.82, -3.47], windowFrameMaterial);
    room.add(wallGroup);

    const floorGrid = new THREE.GridHelper(9, 18, 0xb5a981, 0x7c796c);
    floorGrid.position.y = 0.004;
    floorGrid.scale.z = 0.78;
    const gridMaterials = Array.isArray(floorGrid.material) ? floorGrid.material : [floorGrid.material];
    gridMaterials.forEach((material) => { material.transparent = true; material.opacity = 0.16; });
    room.add(floorGrid);

    const furnitureGroup = new THREE.Group();
    const sofaBaseMaterial = new THREE.MeshStandardMaterial({ color: "#434f47", roughness: 0.9 });
    const cushionMaterial = new THREE.MeshStandardMaterial({ color: "#8d7d64", roughness: 0.94 });
    const woodFurnitureMaterial = new THREE.MeshStandardMaterial({ color: "#6c533b", roughness: 0.68 });
    addBox(furnitureGroup, [5.2, 0.03, 3.3], [-0.2, 0.015, 0.65], rugMaterial);
    addBox(furnitureGroup, [3.0, 0.34, 0.95], [-0.65, 0.19, 1.55], sofaBaseMaterial);
    addBox(furnitureGroup, [3.0, 0.55, 0.22], [-0.65, 0.62, 1.92], sofaBaseMaterial);
    addBox(furnitureGroup, [0.22, 0.45, 0.95], [-2.04, 0.5, 1.55], sofaBaseMaterial);
    addBox(furnitureGroup, [0.22, 0.45, 0.95], [0.74, 0.5, 1.55], sofaBaseMaterial);
    addBox(furnitureGroup, [1.28, 0.18, 0.72], [-1.29, 0.45, 1.48], cushionMaterial);
    addBox(furnitureGroup, [1.28, 0.18, 0.72], [-0.01, 0.45, 1.48], cushionMaterial);
    addBox(furnitureGroup, [1.8, 0.08, 0.85], [-0.55, 0.44, 0.15], woodFurnitureMaterial);
    addBox(furnitureGroup, [0.08, 0.4, 0.08], [-1.32, 0.2, -0.18], skirtMaterial);
    addBox(furnitureGroup, [0.08, 0.4, 0.08], [0.22, 0.2, -0.18], skirtMaterial);
    addBox(furnitureGroup, [0.08, 0.4, 0.08], [-1.32, 0.2, 0.48], skirtMaterial);
    addBox(furnitureGroup, [0.08, 0.4, 0.08], [0.22, 0.2, 0.48], skirtMaterial);
    addBox(furnitureGroup, [2.1, 0.58, 0.46], [2.45, 0.29, -3.12], woodFurnitureMaterial);
    addBox(furnitureGroup, [0.72, 1.75, 0.44], [-3.98, 0.88, -2.55], sofaBaseMaterial);
    room.add(furnitureGroup);
    scene.add(room);

    // Ceiling & lighting layers
    const ceilingLayer = new THREE.Group();

    const ceilingMaterial = new THREE.MeshStandardMaterial({
      color: "#d8d4c6",
      roughness: 0.78,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const roofBacking = addBox(ceilingLayer, [8.4, 0.08, 6.4], [0, 3.08, 0], ceilingMaterial);

    const trayGroup = new THREE.Group();
    const trayMaterial = new THREE.MeshStandardMaterial({ color: "#dfdace", roughness: 0.72, transparent: true, opacity: 0.88 });
    addBar(trayGroup, 8.4, 0.14, 0.48, [0, 2.98, -2.96], trayMaterial);
    addBar(trayGroup, 8.4, 0.14, 0.48, [0, 2.98, 2.96], trayMaterial);
    addBar(trayGroup, 0.48, 0.14, 5.44, [-3.96, 2.98, 0], trayMaterial);
    addBar(trayGroup, 0.48, 0.14, 5.44, [3.96, 2.98, 0], trayMaterial);
    ceilingLayer.add(trayGroup);

    const innerTrayGroup = new THREE.Group();
    const innerTrayMaterial = new THREE.MeshStandardMaterial({ color: "#cbc6b7", roughness: 0.7, transparent: true, opacity: 0.85 });
    addBar(innerTrayGroup, 6.9, 0.09, 0.18, [0, 2.88, -2.26], innerTrayMaterial);
    addBar(innerTrayGroup, 6.9, 0.09, 0.18, [0, 2.88, 2.26], innerTrayMaterial);
    addBar(innerTrayGroup, 0.18, 0.09, 4.34, [-3.36, 2.88, 0], innerTrayMaterial);
    addBar(innerTrayGroup, 0.18, 0.09, 4.34, [3.36, 2.88, 0], innerTrayMaterial);
    ceilingLayer.add(innerTrayGroup);

    const gypsumGridGroup = new THREE.Group();
    const seamMaterial = new THREE.MeshStandardMaterial({ color: "#7f8278", roughness: 0.82, transparent: true, opacity: 0.7 });
    [-2.1, 0, 2.1].forEach((x) => addBar(gypsumGridGroup, 0.03, 0.02, 6.2, [x, 3.03, 0], seamMaterial));
    [-1.05, 1.05].forEach((z) => addBar(gypsumGridGroup, 8.2, 0.02, 0.03, [0, 3.03, z], seamMaterial));
    ceilingLayer.add(gypsumGridGroup);

    const woodenGridGroup = new THREE.Group();
    const woodSlatMaterial = new THREE.MeshStandardMaterial({ color: "#9e7346", roughness: 0.62 });
    const woodBorderMaterial = new THREE.MeshStandardMaterial({ color: "#79542f", roughness: 0.68 });
    addBar(woodenGridGroup, 8.2, 0.12, 0.14, [0, 2.95, -2.85], woodBorderMaterial);
    addBar(woodenGridGroup, 8.2, 0.12, 0.14, [0, 2.95, 2.85], woodBorderMaterial);
    addBar(woodenGridGroup, 0.14, 0.12, 5.7, [-4.03, 2.95, 0], woodBorderMaterial);
    addBar(woodenGridGroup, 0.14, 0.12, 5.7, [4.03, 2.95, 0], woodBorderMaterial);
    for (let x = -3.4; x <= 3.45; x += 0.68) {
      addBar(woodenGridGroup, 0.09, 0.14, 5.56, [x, 2.92, 0], woodSlatMaterial);
    }
    [-1.85, 0, 1.85].forEach((z) => {
      addBar(woodenGridGroup, 7.92, 0.07, 0.08, [0, 2.96, z], woodBorderMaterial);
    });
    ceilingLayer.add(woodenGridGroup);

    const coveGroup = new THREE.Group();
    const coveMaterial = new THREE.MeshStandardMaterial({ color: "#fff0c4", emissive: "#ffca68", emissiveIntensity: 3.1, roughness: 0.35 });
    addBar(coveGroup, 7.36, 0.055, 0.055, [0, 2.9, -2.62], coveMaterial);
    addBar(coveGroup, 7.36, 0.055, 0.055, [0, 2.9, 2.62], coveMaterial);
    addBar(coveGroup, 0.055, 0.055, 5.2, [-3.66, 2.9, 0], coveMaterial);
    addBar(coveGroup, 0.055, 0.055, 5.2, [3.66, 2.9, 0], coveMaterial);
    const covePointLight = new THREE.PointLight(0xffc86b, 22, 10, 1.8);
    covePointLight.position.set(0, 2.55, 0);
    coveGroup.add(covePointLight);
    ceilingLayer.add(coveGroup);

    const ledGroup = new THREE.Group();
    const ledMaterial = new THREE.MeshStandardMaterial({ color: "#ffe4a3", emissive: "#ffbd55", emissiveIntensity: 4.2, roughness: 0.22 });
    addBar(ledGroup, 6.72, 0.035, 0.035, [0, 2.83, -2.18], ledMaterial);
    addBar(ledGroup, 6.72, 0.035, 0.035, [0, 2.83, 2.18], ledMaterial);
    addBar(ledGroup, 0.035, 0.035, 4.36, [-3.28, 2.83, 0], ledMaterial);
    addBar(ledGroup, 0.035, 0.035, 4.36, [3.28, 2.83, 0], ledMaterial);
    ceilingLayer.add(ledGroup);

    const profileGroup = new THREE.Group();
    const profileHousingMaterial = new THREE.MeshStandardMaterial({ color: "#262d28", metalness: 0.35, roughness: 0.42 });
    const profileLightMaterial = new THREE.MeshStandardMaterial({ color: "#fff1ca", emissive: "#ffca68", emissiveIntensity: 4.2, roughness: 0.2 });
    [-1.4, 1.4].forEach((z) => {
      addBar(profileGroup, 5.6, 0.05, 0.12, [0, 2.92, z], profileHousingMaterial);
      addBar(profileGroup, 5.45, 0.03, 0.055, [0, 2.89, z], profileLightMaterial);
    });
    addBar(profileGroup, 0.12, 0.05, 4.2, [0, 2.92, 0], profileHousingMaterial);
    addBar(profileGroup, 0.055, 0.03, 4.05, [0, 2.89, 0], profileLightMaterial);
    ceilingLayer.add(profileGroup);

    const cobGroup = new THREE.Group();
    const cobTrim = new THREE.MeshStandardMaterial({ color: "#222923", metalness: 0.28, roughness: 0.36 });
    const cobLens = new THREE.MeshStandardMaterial({ color: "#fff2cf", emissive: "#ffd277", emissiveIntensity: 3.3 });
    const cobPointLights = [];
    const cobFixtures = [];
    COB_POSITIONS.forEach(([x, z]) => {
      const fixture = new THREE.Group();
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 24), cobTrim);
      fixture.add(housing);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.115, 24), cobLens);
      lens.rotation.x = Math.PI / 2;
      lens.position.y = -0.044;
      fixture.add(lens);
      fixture.position.set(x, 2.88, z);
      cobGroup.add(fixture);
      const pointLight = new THREE.PointLight(0xffd78a, 7, 4.5, 2);
      pointLight.position.set(x, 2.6, z);
      cobGroup.add(pointLight);
      cobPointLights.push(pointLight);
      cobFixtures.push(fixture);
    });
    ceilingLayer.add(cobGroup);

    const panelGroup = new THREE.Group();
    const panelFrameMaterial = new THREE.MeshStandardMaterial({ color: "#2a312c", roughness: 0.48, metalness: 0.25 });
    const panelLensMaterial = new THREE.MeshStandardMaterial({ color: "#fff5d8", emissive: "#ffd98c", emissiveIntensity: 3.0, roughness: 0.25 });
    const panelFixtures = [];
    [[-1.85, -1.15], [1.85, -1.15], [-1.85, 1.15], [1.85, 1.15], [0, -1.15], [0, 1.15]].forEach(([x, z]) => {
      const panel = new THREE.Group();
      addBox(panel, [1.05, 0.05, 0.52], [0, 0, 0], panelFrameMaterial);
      addBox(panel, [0.95, 0.025, 0.42], [0, -0.025, 0], panelLensMaterial);
      panel.position.set(x, 2.91, z);
      panelGroup.add(panel);
      panelFixtures.push(panel);
    });
    ceilingLayer.add(panelGroup);

    const pendantGroup = new THREE.Group();
    const pendantMetal = new THREE.MeshStandardMaterial({ color: "#c2ab77", metalness: 0.65, roughness: 0.28 });
    const pendantGlow = new THREE.MeshStandardMaterial({ color: "#fff2cc", emissive: "#ffcb70", emissiveIntensity: 3.8, roughness: 0.22 });
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 28), pendantMetal);
    canopy.position.set(0, 2.98, 0);
    pendantGroup.add(canopy);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 12), pendantMetal);
    stem.position.set(0, 2.55, 0);
    pendantGroup.add(stem);
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.038, 16, 48), pendantGlow);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.set(0, 2.12, 0);
    pendantGroup.add(ringOuter);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.032, 16, 40), pendantMetal);
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.set(0, 1.92, 0);
    pendantGroup.add(ringInner);
    const pendantLight = new THREE.PointLight(0xffcf77, 18, 9, 1.8);
    pendantLight.position.set(0, 1.95, 0);
    pendantGroup.add(pendantLight);
    ceilingLayer.add(pendantGroup);

    // Modern 3-blade ceiling fan prop
    const fanGroup = new THREE.Group();
    const fanMetal = new THREE.MeshStandardMaterial({ color: "#2d3530", metalness: 0.55, roughness: 0.34 });
    const fanBladeMaterial = new THREE.MeshStandardMaterial({ color: "#6e563e", roughness: 0.52, metalness: 0.1 });
    const fanCanopy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.07, 20), fanMetal);
    fanCanopy.position.set(0, 3.0, 0);
    fanGroup.add(fanCanopy);
    const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), fanMetal);
    fanRod.position.set(0, 2.78, 0);
    fanGroup.add(fanRod);
    const fanSpinner = new THREE.Group();
    fanSpinner.position.set(0, 2.58, 0);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 24), fanMetal);
    fanSpinner.add(fanHub);
    for (let i = 0; i < 3; i += 1) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.y = (i * Math.PI * 2) / 3;
      addBox(bladeWrap, [1.1, 0.025, 0.19], [0.68, 0, 0], fanBladeMaterial);
      fanSpinner.add(bladeWrap);
    }
    fanGroup.add(fanSpinner);
    ceilingLayer.add(fanGroup);

    scene.add(ceilingLayer);

    layersRef.current = {
      roomFloor,
      wallGroup,
      floorGrid,
      furnitureGroup,
      wallMaterial,
      sideWallMaterial,
      ceilingLayer,
      roofBacking,
      trayGroup,
      innerTrayGroup,
      gypsumGridGroup,
      woodenGridGroup,
      coveGroup,
      ledGroup,
      profileGroup,
      cobGroup,
      panelGroup,
      pendantGroup,
      fanGroup,
      fanSpinner,
      trayMaterial,
      innerTrayMaterial,
      coveMaterial,
      covePointLight,
      ledMaterial,
      profileLightMaterial,
      cobLens,
      cobPointLights,
      cobFixtures,
      panelLensMaterial,
      panelFixtures,
      pendantGlow,
      pendantLight,
    };

    let resizeFrame = 0;
    let lastSize = { width: 0, height: 0 };
    const resizeTarget = canvas.parentElement;
    let resizeObserver = null;
    let removeResizeFallback = null;

    const applySize = () => {
      const bounds = resizeTarget?.getBoundingClientRect();
      const width = Math.max(1, Math.floor(bounds?.width || canvas.clientWidth || 640));
      const height = Math.max(1, Math.min(720, Math.floor(bounds?.height || canvas.clientHeight || 420)));
      if (width === lastSize.width && height === lastSize.height) return;
      lastSize = { width, height };
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    const scheduleResize = () => {
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(applySize);
    };

    applySize();

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(scheduleResize);
      resizeObserver.observe(resizeTarget ?? canvas);
    } else {
      window.addEventListener("resize", scheduleResize);
      removeResizeFallback = () => window.removeEventListener("resize", scheduleResize);
    }

    controls.update();

    const prefersReducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let animationFrame = 0;
    const animate = () => {
      animationFrame = window.requestAnimationFrame(animate);
      if (fanEnabledRef.current && !prefersReducedMotion) {
        fanSpinner.rotation.y += 0.055;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleContextLost = (event) => {
      event.preventDefault();
      if (import.meta.env.DEV) {
        console.warn("[BuildCraft 3D] WebGL context lost; showing the 2D fallback", event);
      }
      setUnavailable(true);
    };

    const handleContextRestored = () => {
      if (import.meta.env.DEV) {
        console.info("[BuildCraft 3D] WebGL context restored");
      }
      setUnavailable(false);
      setError(null);
    };

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      if (resizeObserver) resizeObserver.disconnect();
      if (removeResizeFallback) removeResizeFallback();
      canvas.removeEventListener("dblclick", resetCamera);
      controls.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      layersRef.current = null;
      sceneApiRef.current = null;
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored, false);
    };
  }, []);

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    // Room dimensions (default 15ft x 12ft x 10ft)
    const sx = Math.max(0.65, Math.min(1.6, (Number(roomLength) || 15) / 15));
    const sz = Math.max(0.65, Math.min(1.6, (Number(roomWidth) || 12) / 12));
    const sy = Math.max(0.8, Math.min(1.35, (Number(roomHeight) || 10) / 10));
    layers.roomFloor.scale.set(sx, 1, sz);
    layers.floorGrid.scale.set(sx, 1, 0.78 * sz);
    layers.wallGroup.scale.set(sx, sy, sz);
    layers.furnitureGroup.scale.set(Math.min(1.15, sx), 1, Math.min(1.15, sz));
    layers.ceilingLayer.scale.set(sx, 1, sz);
    layers.ceilingLayer.position.y = (sy - 1) * 3.08;

    // Wall paint color
    const primaryWall = new THREE.Color(wallColor || "#9c9888");
    const shadedWall = primaryWall.clone().multiplyScalar(0.9);
    layers.wallMaterial.color.copy(primaryWall);
    layers.sideWallMaterial.color.copy(shadedWall);

    const ceilingName = String(ceilingType ?? "POP False Ceiling").toLowerCase();
    const hasTray = ceilingName.includes("tray");
    const hasCove = ceilingName.includes("cove");
    const hasGypsum = ceilingName.includes("gypsum");
    const hasWoodGrid = ceilingName.includes("wood");
    const hasFalse = ceilingName.includes("false") || ceilingName.includes("pop");

    const lightingName = String(lightingType ?? "").toLowerCase();
    const isPanel = lightingName.includes("panel");
    const isPendant = lightingName.includes("chandelier") || lightingName.includes("pendant");
    const isProfile = lightingName.includes("profile");
    const isIndirect = lightingName.includes("indirect");

    const ledColor = colorMode === "RGB"
      ? "#63e6cb"
      : colorMode === "Cool white"
        ? "#c7e4ff"
        : "#ffca68";
    const accentColor = colorMode === "RGB" ? "#b695ff" : ledColor;

    const finishName = String(finish ?? "Smooth matte").toLowerCase();
    const finishColor = finishName.includes("wood")
      ? "#9c7850"
      : finishName.includes("concrete")
        ? "#969890"
        : finishName.includes("satin")
          ? "#efefe8"
          : "#d8d4c6";
    const finishRoughness = finishName.includes("satin") ? 0.42 : finishName.includes("concrete") ? 0.92 : finishName.includes("wood") ? 0.62 : 0.78;

    const watt = Math.max(1, Number(wattage) || 1);
    const fixtures = Math.max(1, Number(fixtureCount) || 1);

    layers.ceilingLayer.visible = true;
    layers.roofBacking.visible = showCeiling;
    layers.roofBacking.material.color.set(finishColor);
    layers.roofBacking.material.roughness = finishRoughness;

    layers.trayGroup.visible = showCeiling && (hasTray || hasFalse || hasCove);
    layers.trayMaterial.color.set(finishColor);
    layers.trayMaterial.roughness = finishRoughness;

    layers.innerTrayGroup.visible = showCeiling && hasTray;
    layers.innerTrayMaterial.color.set(finishColor);

    layers.gypsumGridGroup.visible = showCeiling && hasGypsum;
    layers.woodenGridGroup.visible = showCeiling && hasWoodGrid;

    layers.coveGroup.visible = showLed && (hasCove || isIndirect || hasTray || hasFalse);
    layers.ledGroup.visible = showLed && !isPendant && !isPanel;
    layers.profileGroup.visible = showLed && isProfile;

    layers.cobGroup.visible = showCob && !isPendant && !isPanel;
    layers.panelGroup.visible = showCob && isPanel;
    layers.pendantGroup.visible = showCob && isPendant;
    layers.fanGroup.visible = Boolean(showFan);
    layers.fanGroup.position.set(isPendant && showCob ? 1.85 : 0, 0, 0);

    layers.coveMaterial.color.set(ledColor);
    layers.coveMaterial.emissive.set(ledColor);
    layers.coveMaterial.emissiveIntensity = Math.min(5, 2.2 + watt / 16);

    layers.ledMaterial.color.set(accentColor);
    layers.ledMaterial.emissive.set(accentColor);
    layers.ledMaterial.emissiveIntensity = Math.min(5.5, 2.8 + watt / 14);

    layers.profileLightMaterial.color.set(ledColor);
    layers.profileLightMaterial.emissive.set(accentColor);
    layers.profileLightMaterial.emissiveIntensity = Math.min(5.5, 2.8 + watt / 12);

    layers.cobLens.color.set(colorMode === "Cool white" ? "#d9eeff" : colorMode === "RGB" ? "#9ef0e0" : "#fff2cf");
    layers.cobLens.emissive.set(ledColor);
    layers.cobLens.emissiveIntensity = Math.min(5, 2.4 + watt / 16);

    layers.panelLensMaterial.color.set(colorMode === "Cool white" ? "#e1f1ff" : colorMode === "RGB" ? "#b7f0e4" : "#fff5d8");
    layers.panelLensMaterial.emissive.set(ledColor);
    layers.panelLensMaterial.emissiveIntensity = Math.min(4.2, 2.0 + watt / 18);

    layers.pendantGlow.color.set(accentColor);
    layers.pendantGlow.emissive.set(ledColor);
    layers.pendantGlow.emissiveIntensity = Math.min(5.5, 2.6 + watt / 12);

    layers.covePointLight.color.set(ledColor);
    layers.covePointLight.intensity = Math.min(32, 10 + watt * 0.9);
    layers.pendantLight.color.set(ledColor);
    layers.pendantLight.intensity = Math.min(28, 12 + watt * 0.5);

    layers.cobFixtures.forEach((fixture, index) => {
      fixture.visible = index < fixtures;
    });
    layers.cobPointLights.forEach((light, index) => {
      light.visible = index < fixtures;
      light.color.set(ledColor);
      light.intensity = Math.min(12, 2.8 + watt / 3.5);
    });
    layers.panelFixtures.forEach((panel, index) => {
      panel.visible = index < fixtures;
    });
  }, [ceilingType, colorMode, lightingType, finish, wattage, fixtureCount, showCeiling, showLed, showCob, showFan, wallColor, roomLength, roomWidth, roomHeight]);

  if (error) {
    return <div className="webgl-error">{error}</div>;
  }

  if (unavailable) {
    const modeClass = colorMode === "Cool white" ? "cool" : colorMode === "RGB" ? "rgb" : "warm";
    return (
      <div className="room-visualizer-fallback" aria-label="Room design preview">
        <div className="fallback-room-wall" style={{ background: `linear-gradient(180deg, ${wallColor}, #1d2621)` }}>
          <span className="fallback-window" />
          {showCeiling && <span className={`fallback-ceiling ${String(ceilingType ?? "").toLowerCase().replaceAll(" ", "-")}`} />}
          {showLed && <span className={`fallback-led ${modeClass}`} />}
          {showCob && <span className="fallback-cob"><i /><i /><i /><i /></span>}
        </div>
        <div className="fallback-floor" />
        <strong>{ceilingType}</strong>
        <small>{colorMode} · {lightingType} · {roomLength}×{roomWidth}×{roomHeight} ft</small>
      </div>
    );
  }

  return <canvas className="room-visualizer-canvas" ref={canvasRef} aria-label="Interactive 3D room visualizer. Drag to orbit and scroll to zoom." />;
});

export default RoomVisualizer3D;
