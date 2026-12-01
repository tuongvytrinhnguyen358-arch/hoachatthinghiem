import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { CHEMICALS, ChemicalId, ChemicalSpec, MatterState } from '../data/chemicals';
import { createLabMaterials } from '../scene/materials';
import {
  buildChemicalAssembly,
  ChemicalAssembly,
  updateAssemblyAnimation,
} from '../scene/models';
import { createLabBenchTextures } from '../scene/textures';

export interface HoverOverlayInfo {
  spec: ChemicalSpec;
  part: 'body' | 'cap';
  screenX: number;
  screenY: number;
}

export interface CameraPresetRequest {
  id: number;
  position: THREE.Vector3;
  target: THREE.Vector3;
}

interface LabViewportProps {
  selectedId: ChemicalId | null;
  filterState: MatterState | 'all';
  openMap: Record<ChemicalId, boolean>;
  cameraResetNonce: number;
  onSelectChemical: (id: ChemicalId | null) => void;
  onToggleCap: (id: ChemicalId) => void;
  onHoverChange: (info: HoverOverlayInfo | null) => void;
}

const OVERVIEW_CAM_POS = new THREE.Vector3(0, 2.85, 4.45);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.52, -0.1);

function getFilterCameraPreset(filter: MatterState | 'all'): {
  pos: THREE.Vector3;
  target: THREE.Vector3;
} {
  if (filter === 'solid') {
    return {
      pos: new THREE.Vector3(0, 2.3, 3.85),
      target: new THREE.Vector3(0, 0.52, 0.9),
    };
  }
  if (filter === 'liquid') {
    return {
      pos: new THREE.Vector3(0, 2.25, 2.8),
      target: new THREE.Vector3(0, 0.6, -1.15),
    };
  }
  return { pos: OVERVIEW_CAM_POS.clone(), target: OVERVIEW_TARGET.clone() };
}

export default function LabViewport({
  selectedId,
  filterState,
  openMap,
  cameraResetNonce,
  onSelectChemical,
  onToggleCap,
  onHoverChange,
}: LabViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Sync React props to mutable refs so WebGL loop never restarts
  const stateRef = useRef({
    selectedId,
    filterState,
    openMap,
    onSelectChemical,
    onToggleCap,
    onHoverChange,
  });
  stateRef.current = {
    selectedId,
    filterState,
    openMap,
    onSelectChemical,
    onToggleCap,
    onHoverChange,
  };

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: OVERVIEW_CAM_POS.clone(),
    target: OVERVIEW_TARGET.clone(),
  });

  // Trigger camera glide when selectedId changes
  useEffect(() => {
    if (selectedId) {
      const spec = CHEMICALS.find((c) => c.id === selectedId);
      if (spec) {
        cameraGoalRef.current.pos.set(
          spec.position[0] + spec.focusCameraOffset[0],
          spec.position[1] + spec.focusCameraOffset[1],
          spec.position[2] + spec.focusCameraOffset[2],
        );
        cameraGoalRef.current.target.set(
          spec.position[0] + spec.focusTargetOffset[0],
          spec.position[1] + spec.focusTargetOffset[1],
          spec.position[2] + spec.focusTargetOffset[2],
        );
        cameraGoalRef.current.active = true;
      }
    }
  }, [selectedId]);

  // Trigger camera glide when filterState changes (unless a matching chemical is already selected)
  useEffect(() => {
    const preset = getFilterCameraPreset(filterState);
    cameraGoalRef.current.pos.copy(preset.pos);
    cameraGoalRef.current.target.copy(preset.target);
    cameraGoalRef.current.active = true;
  }, [filterState]);

  // Trigger overview camera reset
  useEffect(() => {
    if (cameraResetNonce > 0) {
      cameraGoalRef.current.pos.copy(OVERVIEW_CAM_POS);
      cameraGoalRef.current.target.copy(OVERVIEW_TARGET);
      cameraGoalRef.current.active = true;
    }
  }, [cameraResetNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 3. Scene, Camera, Dark Obsidian Fog & Studio Environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b111b);
    scene.fog = new THREE.Fog(0x0b111b, 12, 27);

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60,
    );
    camera.position.copy(OVERVIEW_CAM_POS);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.035);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.92;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 4. Crisp 3-Point Studio Lighting with Rim Definition for Dark Background
    const hemiLight = new THREE.HemisphereLight(0xcbe5ff, 0x0f172a, 0.58);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55);
    keyLight.position.set(4.5, 7.8, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.radius = 2;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.015;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.56);
    fillLight.position.set(-5.2, 4.2, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 1.12);
    rimLight.position.set(0.4, 4.6, -5.8);
    scene.add(rimLight);

    let rectLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      rectLight = new THREE.RectAreaLight(0xf8fafc, 2.1, 7.6, 2.2);
      rectLight.position.set(0, 5.3, 1.9);
      rectLight.lookAt(0, 0.5, 0);
      scene.add(rectLight);
    }

    // 5. Dark Phenolic Laboratory Benchtop
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const benchTextures = createLabBenchTextures(maxAniso);

    const benchGeo = new THREE.BoxGeometry(11.5, 0.35, 7.2);
    const benchMat = new THREE.MeshStandardMaterial({
      map: benchTextures.map,
      roughnessMap: benchTextures.roughnessMap,
      roughness: 0.62,
      metalness: 0.08,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.position.set(0, -0.175, 0.05);
    benchMesh.receiveShadow = true;
    scene.add(benchMesh);

    // Sleek dark anodized laboratory bench front edge molding
    const edgeGeo = new THREE.BoxGeometry(11.52, 0.08, 0.08);
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.35,
    });
    const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
    edgeMesh.position.set(0, -0.04, 3.65);
    scene.add(edgeMesh);

    // 6. Build 6 Chemical Assemblies
    const materials = createLabMaterials();
    const assemblies: ChemicalAssembly[] = CHEMICALS.map((spec) => {
      const asm = buildChemicalAssembly(spec, materials, maxAniso);
      scene.add(asm.root);
      return asm;
    });

    // Pre-warm shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 7. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(OVERVIEW_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.65;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.enablePan = true;
    controls.panSpeed = 0.65;

    const onControlsStart = () => {
      // Never fight user camera drag
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlsStart);

    // 8. Raycasting & Pointer Interaction
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    const projVec = new THREE.Vector3();

    let hoveredId: ChemicalId | null = null;
    let hoveredPart: 'body' | 'cap' = 'body';
    let lastRaycastTime = 0;
    let pointerDownPos = { x: 0, y: 0 };
    let lockControlsTimeout = 0;

    const getHitFromEvent = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const visibleRoots = assemblies
        .filter((a) => a.root.visible)
        .map((a) => a.root);
      const hits = raycaster.intersectObjects(visibleRoots, true);
      if (hits.length > 0) {
        const data = hits[0].object.userData as {
          chemicalId?: ChemicalId;
          part?: 'body' | 'cap';
        };
        if (data.chemicalId) {
          return {
            chemicalId: data.chemicalId,
            part: data.part ?? 'body',
            point: hits[0].point,
          };
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycastTime < 36) return;
      lastRaycastTime = now;

      const hit = getHitFromEvent(e.clientX, e.clientY);
      if (hit) {
        hoveredId = hit.chemicalId;
        hoveredPart = hit.part;
        renderer.domElement.style.cursor = 'pointer';
        const asm = assemblies.find((a) => a.spec.id === hit.chemicalId);
        if (asm) {
          const rect = renderer.domElement.getBoundingClientRect();
          projVec.set(
            asm.spec.position[0],
            asm.spec.position[1] + 1.48,
            asm.spec.position[2],
          );
          projVec.project(camera);
          const sx = ((projVec.x + 1) / 2) * rect.width;
          const sy = ((-projVec.y + 1) / 2) * rect.height;
          stateRef.current.onHoverChange({
            spec: asm.spec,
            part: hit.part,
            screenX: sx,
            screenY: sy,
          });
        }
      } else {
        if (hoveredId !== null) {
          hoveredId = null;
          renderer.domElement.style.cursor = 'grab';
          stateRef.current.onHoverChange(null);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      // If user clicks directly on a cap/stopper, briefly lock OrbitControls during double-click window if needed
      const hit = getHitFromEvent(e.clientX, e.clientY);
      if (hit) {
        renderer.domElement.style.cursor = 'pointer';
      } else {
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
      if (dist > 6) return; // Was an orbit drag

      const hit = getHitFromEvent(e.clientX, e.clientY);
      if (hit) {
        stateRef.current.onSelectChemical(hit.chemicalId);
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      const hit = getHitFromEvent(e.clientX, e.clientY);
      if (hit) {
        // Lock OrbitControls momentarily while toggling cap so camera doesn't jump
        controls.enabled = false;
        window.clearTimeout(lockControlsTimeout);
        lockControlsTimeout = window.setTimeout(() => {
          controls.enabled = true;
        }, 280);
        stateRef.current.onToggleCap(hit.chemicalId);
      }
    };

    const onPointerLeave = () => {
      if (hoveredId !== null) {
        hoveredId = null;
        stateRef.current.onHoverChange(null);
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // 9. Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 10. Animation Loop with software WebGL pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.05);
      const elapsed = clock.getElapsedTime();
      const { selectedId: selId, filterState: fState, openMap: oMap } =
        stateRef.current;

      // Smooth camera transition when focusing or resetting
      if (cameraGoalRef.current.active) {
        const lambda = 5.5;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraGoalRef.current.pos.x,
          lambda,
          delta,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraGoalRef.current.pos.y,
          lambda,
          delta,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraGoalRef.current.pos.z,
          lambda,
          delta,
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraGoalRef.current.target.x,
          lambda,
          delta,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraGoalRef.current.target.y,
          lambda,
          delta,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraGoalRef.current.target.z,
          lambda,
          delta,
        );

        const distPos = camera.position.distanceTo(cameraGoalRef.current.pos);
        const distTgt = controls.target.distanceTo(cameraGoalRef.current.target);
        if (distPos < 0.015 && distTgt < 0.015) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();

      // Update each chemical assembly
      for (const asm of assemblies) {
        const matchesFilter = fState === 'all' || asm.spec.state === fState;
        const targetScale = matchesFilter ? 1.0 : 0.0001;
        const nextScale = THREE.MathUtils.damp(
          asm.root.scale.x,
          targetScale,
          9,
          delta,
        );
        asm.root.scale.setScalar(nextScale);
        asm.root.visible = nextScale > 0.02;

        // Open/close cap target
        asm.targetOpen = oMap[asm.spec.id] ? 1 : 0;

        // Highlight ring opacity
        const isSel = selId === asm.spec.id;
        const isHov = hoveredId === asm.spec.id;
        const targetRingOp = isSel ? 0.85 : isHov ? 0.55 : 0;
        asm.highlightMat.opacity = THREE.MathUtils.damp(
          asm.highlightMat.opacity,
          targetRingOp,
          10,
          delta,
        );
        if (isSel) {
          asm.highlightMat.color.setHex(0x0284c7);
        } else if (isHov) {
          asm.highlightMat.color.setHex(hoveredPart === 'cap' ? 0xf59e0b : 0x38bdf8);
        }

        updateAssemblyAnimation(asm, delta, elapsed);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      clearTimeout(lockControlsTimeout);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );

      assemblies.forEach((a) => a.dispose());
      materials.dispose();
      benchTextures.map.dispose();
      benchTextures.roughnessMap.dispose();
      benchGeo.dispose();
      benchMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/95 text-slate-100 z-30">
          <div className="max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-6 text-center shadow-xl">
            <p className="text-base font-semibold text-slate-50">
              Kết nối đồ họa WebGL tạm gián đoạn
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Hệ thống đang khôi phục ngữ cảnh 3D. Vui lòng tải lại trang nếu khung cảnh chưa hiển thị lại.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
