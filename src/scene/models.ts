import * as THREE from 'three';
import { ChemicalId, ChemicalSpec } from '../data/chemicals';
import { LabMaterialLibrary } from './materials';
import { createChemicalLabelTexture } from './textures';

export interface VaporParticle {
  sprite: THREE.Sprite;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
}

export interface ChemicalAssembly {
  spec: ChemicalSpec;
  root: THREE.Group;
  capGroup: THREE.Group;
  capClosedPos: THREE.Vector3;
  capOpenPos: THREE.Vector3;
  capType: 'screw' | 'stopper';
  highlightRing: THREE.Mesh;
  highlightMat: THREE.MeshBasicMaterial;
  labelMesh: THREE.Mesh;
  labelTex: THREE.CanvasTexture;
  openProgress: number;
  targetOpen: number;
  dimFactor: number;
  targetDim: number;
  // Bromine vapor system
  headspaceSprites?: THREE.Sprite[];
  plumeParticles?: VaporParticle[];
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

function createContactShadow(
  radius: number,
  materials: LabMaterialLibrary,
  x = 0,
  z = 0,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2.4, radius * 2.4);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: materials.contactShadowTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0.002, z);
  mesh.renderOrder = 1;
  return mesh;
}

function createRibbedScrewCap(
  radius: number,
  height: number,
  mat: THREE.Material,
): THREE.Group {
  const cap = new THREE.Group();

  // Main cylindrical cap body
  const bodyGeo = new THREE.CylinderGeometry(radius, radius * 1.01, height, 36);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  cap.add(body);

  // Subtle beveled top disc
  const topGeo = new THREE.CylinderGeometry(radius * 0.9, radius, 0.024, 36);
  const top = new THREE.Mesh(topGeo, mat);
  top.position.y = height + 0.012;
  top.castShadow = true;
  cap.add(top);

  // Anti-slip vertical grip ribs using InstancedMesh
  const ribCount = 28;
  const ribGeo = new THREE.BoxGeometry(0.014, height * 0.8, 0.014);
  const ribs = new THREE.InstancedMesh(ribGeo, mat, ribCount);
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / ribCount) * Math.PI * 2;
    _dummy.position.set(
      Math.sin(angle) * radius * 0.995,
      height * 0.5,
      Math.cos(angle) * radius * 0.995,
    );
    _dummy.rotation.set(0, angle, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    ribs.setMatrixAt(i, _dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  ribs.computeBoundingSphere();
  cap.add(ribs);

  return cap;
}

function createJarNeckShadowLiner(
  innerRadius: number,
  bottomY: number,
  topY: number,
): THREE.Mesh {
  const height = topY - bottomY;
  const geo = new THREE.CylinderGeometry(
    innerRadius - 0.002,
    innerRadius - 0.002,
    height,
    36,
    1,
    true,
  );
  const mat = new THREE.MeshBasicMaterial({
    color: 0x090e1a,
    transparent: true,
    opacity: 0.34,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = bottomY + height / 2;
  mesh.userData.ownMaterial = true;
  return mesh;
}

function createJarPowderFill(
  innerRadius: number,
  baseY: number,
  moundHeight: number,
  mat: THREE.Material,
  crumbCount = 42,
): THREE.Group {
  const group = new THREE.Group();
  const rFill = innerRadius - 0.003;

  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = t * rFill;
    const y = baseY + Math.pow(1 - t * t, 1.15) * moundHeight;
    pts.push(new THREE.Vector2(r, y));
  }
  pts.push(new THREE.Vector2(rFill, baseY - 0.03));
  pts.push(new THREE.Vector2(0, baseY - 0.03));

  const geo = new THREE.LatheGeometry(pts, 36);
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    if (vy >= baseY - 0.002 && Math.hypot(vx, vz) > 0.008) {
      const wobble =
        Math.sin(vx * 42 + vz * 31) * 0.005 +
        Math.cos(vz * 48 - vx * 24) * 0.004;
      posAttr.setY(i, vy + wobble);
    }
  }
  geo.computeVertexNormals();

  const mound = new THREE.Mesh(geo, mat);
  mound.receiveShadow = true;
  mound.castShadow = true;
  group.add(mound);

  // Fine powder granules on top surface for tactile powder texture
  const crumbGeo = new THREE.DodecahedronGeometry(0.0085, 0);
  const crumbs = new THREE.InstancedMesh(crumbGeo, mat, crumbCount);
  for (let i = 0; i < crumbCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const t = Math.sqrt(Math.random()) * 0.9;
    const r = t * rFill;
    const y = baseY + Math.pow(1 - t * t, 1.15) * moundHeight + 0.003;
    _dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    _dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    const s = 0.55 + Math.random() * 0.85;
    _dummy.scale.set(s, s * 0.7, s);
    _dummy.updateMatrix();
    crumbs.setMatrixAt(i, _dummy.matrix);
  }
  crumbs.instanceMatrix.needsUpdate = true;
  crumbs.computeBoundingSphere();
  group.add(crumbs);

  return group;
}

function createGroundGlassStopper(mat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Tapered ground-glass plug (extends downward from y=0 to y=-0.16)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.15),
    new THREE.Vector2(0.112, -0.15),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.155, 0.03),
    new THREE.Vector2(0.095, 0.055),
    new THREE.Vector2(0.095, 0.11),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.19, 0.195),
    new THREE.Vector2(0.165, 0.21),
    new THREE.Vector2(0, 0.21),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 11;
  mesh.castShadow = true;
  group.add(mesh);

  return group;
}

function createMushroomGlassStopper(
  frostedMat: THREE.Material,
  glossyCapMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  // Lower tapered frosted ground-glass plug (roughness 0.55)
  const plugPts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.15),
    new THREE.Vector2(0.128, -0.15),
    new THREE.Vector2(0.16, 0.025),
    new THREE.Vector2(0.11, 0.025),
    new THREE.Vector2(0, 0.025),
  ];
  const plugGeo = new THREE.LatheGeometry(plugPts, 48);
  const plugMesh = new THREE.Mesh(plugGeo, frostedMat);
  plugMesh.renderOrder = 11;
  plugMesh.castShadow = true;
  group.add(plugMesh);

  // Upper glossy flat-dome mushroom head cap
  const capPts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0.02),
    new THREE.Vector2(0.158, 0.02),
    new THREE.Vector2(0.222, 0.055),
    new THREE.Vector2(0.228, 0.088),
    new THREE.Vector2(0.205, 0.118),
    new THREE.Vector2(0.13, 0.138),
    new THREE.Vector2(0, 0.144),
  ];
  const capGeo = new THREE.LatheGeometry(capPts, 48);
  const capMesh = new THREE.Mesh(capGeo, glossyCapMat);
  capMesh.renderOrder = 12;
  capMesh.castShadow = true;
  group.add(capMesh);

  return group;
}

function createCylindricalLabel(
  radius: number,
  height: number,
  centerY: number,
  tex: THREE.CanvasTexture,
  renderOrder = 4,
): THREE.Mesh {
  const thetaLength = Math.min(Math.PI * 1.25, (1.5 * height) / radius);
  const geo = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    64,
    1,
    true,
    -thetaLength / 2,
    thetaLength,
  );
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = centerY;
  mesh.renderOrder = renderOrder;
  return mesh;
}

function createHighlightRing(radius: number, colorHex: string): {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
} {
  const geo = new THREE.RingGeometry(radius, radius + 0.035, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.004;
  mesh.renderOrder = 2;
  return { mesh, mat };
}

function attachHitbox(
  parent: THREE.Object3D,
  radius: number,
  height: number,
  centerY: number,
  chemicalId: ChemicalId,
  part: 'body' | 'cap',
) {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 16);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const box = new THREE.Mesh(geo, mat);
  box.position.y = centerY;
  box.layers.set(1);
  box.userData = { chemicalId, part };
  parent.add(box);
}

export function buildChemicalAssembly(
  spec: ChemicalSpec,
  materials: LabMaterialLibrary,
  maxAnisotropy: number,
): ChemicalAssembly {
  const root = new THREE.Group();
  root.position.set(...spec.position);
  root.name = `chemical-${spec.id}`;

  const labelTex = createChemicalLabelTexture(spec, maxAnisotropy);
  const capGroup = new THREE.Group();
  let capClosedPos = new THREE.Vector3(0, 0.88, 0);
  let capOpenPos = new THREE.Vector3(0.46, 0.0, 0.05);
  let capType: 'screw' | 'stopper' = 'screw';
  let labelMesh!: THREE.Mesh;

  const { mesh: highlightRing, mat: highlightMat } = createHighlightRing(
    0.36,
    spec.state === 'solid' ? '#0EA5E9' : '#0284C7',
  );
  root.add(highlightRing);

  // Main bottle contact shadow
  root.add(createContactShadow(0.32, materials, 0, 0));

  let headspaceSprites: THREE.Sprite[] | undefined;
  let plumeParticles: VaporParticle[] | undefined;

  if (spec.id === 'zn') {
    // 1) Zinc: Translucent white HDPE cylinder + matte black ribbed screw cap
    const r = 0.28;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r - 0.02, 0),
      new THREE.Vector2(r, 0.025),
      new THREE.Vector2(r, 0.68),
      new THREE.Vector2(r - 0.015, 0.76),
      new THREE.Vector2(0.185, 0.85),
      new THREE.Vector2(0.185, 0.96),
      new THREE.Vector2(0.16, 0.96),
      new THREE.Vector2(0.16, 0.78),
      new THREE.Vector2(0, 0.78),
    ];
    const bottleGeo = new THREE.LatheGeometry(pts, 64);
    const bottle = new THREE.Mesh(bottleGeo, materials.hdpeTranslucent);
    bottle.castShadow = true;
    bottle.receiveShadow = true;
    root.add(bottle);

    // Interior neck AO shading + 3D metallic zinc granules visible when cap opens
    root.add(createJarNeckShadowLiner(0.16, 0.78, 0.955));
    const innerFloor = new THREE.Mesh(
      new THREE.CircleGeometry(0.158, 32),
      new THREE.MeshBasicMaterial({ color: 0x334155 }),
    );
    innerFloor.rotation.x = -Math.PI / 2;
    innerFloor.position.y = 0.785;
    innerFloor.userData.ownMaterial = true;
    root.add(innerFloor);

    const innerGranGeo = new THREE.DodecahedronGeometry(0.022, 0);
    const innerGranCount = 64;
    const innerGranules = new THREE.InstancedMesh(
      innerGranGeo,
      materials.zincMetal,
      innerGranCount,
    );
    const innerTint = new THREE.Color();
    for (let i = 0; i < innerGranCount; i++) {
      const layer = i < 24 ? 0 : i < 48 ? 1 : 2;
      const maxR = layer === 0 ? 0.138 : layer === 1 ? 0.132 : 0.105;
      const angle = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * maxR;
      const y = 0.805 + layer * 0.032 + Math.random() * 0.014;

      _dummy.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      _dummy.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      _dummy.scale.set(
        0.78 + Math.random() * 0.6,
        0.48 + Math.random() * 0.45,
        0.78 + Math.random() * 0.6,
      );
      _dummy.updateMatrix();
      innerGranules.setMatrixAt(i, _dummy.matrix);

      const shade = 0.82 + Math.random() * 0.24;
      innerTint.setRGB(shade, shade * 1.01, shade * 1.04);
      innerGranules.setColorAt(i, innerTint);
    }
    innerGranules.instanceMatrix.needsUpdate = true;
    if (innerGranules.instanceColor) innerGranules.instanceColor.needsUpdate = true;
    innerGranules.computeBoundingSphere();
    innerGranules.castShadow = true;
    innerGranules.receiveShadow = true;
    root.add(innerGranules);

    // Subtle neck threads visible when open
    for (let t = 0; t < 2; t++) {
      const thread = new THREE.Mesh(
        new THREE.TorusGeometry(0.187, 0.008, 8, 32),
        materials.hdpeTranslucent,
      );
      thread.rotation.x = Math.PI / 2;
      thread.position.y = 0.89 + t * 0.036;
      root.add(thread);
    }

    labelMesh = createCylindricalLabel(r + 0.003, 0.48, 0.37, labelTex);
    root.add(labelMesh);

    const cap = createRibbedScrewCap(0.205, 0.17, materials.capBlackMatte);
    capGroup.add(cap);
    capClosedPos = new THREE.Vector3(0, 0.85, 0);
    capOpenPos = new THREE.Vector3(0.48, 0.0, 0.08);
    capType = 'screw';
    capGroup.position.copy(capClosedPos);
    root.add(capGroup);

    attachHitbox(root, 0.32, 0.92, 0.46, spec.id, 'body');
    attachHitbox(capGroup, 0.22, 0.22, 0.09, spec.id, 'cap');
  } else if (spec.id === 's') {
    // 2) Sulfur: Opaque white HDPE cylinder + cream-white screw cap
    const r = 0.30;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r - 0.02, 0),
      new THREE.Vector2(r, 0.025),
      new THREE.Vector2(r, 0.74),
      new THREE.Vector2(r - 0.018, 0.82),
      new THREE.Vector2(0.19, 0.91),
      new THREE.Vector2(0.19, 1.02),
      new THREE.Vector2(0.165, 1.02),
      new THREE.Vector2(0.165, 0.82),
      new THREE.Vector2(0, 0.82),
    ];
    const bottleGeo = new THREE.LatheGeometry(pts, 64);
    const bottle = new THREE.Mesh(bottleGeo, materials.hdpeWhite);
    bottle.castShadow = true;
    bottle.receiveShadow = true;
    root.add(bottle);

    // Interior neck AO shading + bright yellow sulfur powder mound visible when opened
    root.add(createJarNeckShadowLiner(0.165, 0.82, 1.015));
    root.add(createJarPowderFill(0.165, 0.87, 0.075, materials.sulfurPowder, 44));

    for (let t = 0; t < 2; t++) {
      const thread = new THREE.Mesh(
        new THREE.TorusGeometry(0.192, 0.008, 8, 32),
        materials.hdpeWhite,
      );
      thread.rotation.x = Math.PI / 2;
      thread.position.y = 0.95 + t * 0.036;
      root.add(thread);
    }

    labelMesh = createCylindricalLabel(r + 0.003, 0.50, 0.40, labelTex);
    root.add(labelMesh);

    const cap = createRibbedScrewCap(0.21, 0.175, materials.capCreamWhite);
    capGroup.add(cap);
    capClosedPos = new THREE.Vector3(0, 0.91, 0);
    capOpenPos = new THREE.Vector3(0.50, 0.0, 0.08);
    capType = 'screw';
    capGroup.position.copy(capClosedPos);
    root.add(capGroup);

    attachHitbox(root, 0.33, 0.96, 0.48, spec.id, 'body');
    attachHitbox(capGroup, 0.22, 0.22, 0.09, spec.id, 'cap');
  } else if (spec.id === 'caco3') {
    // 3) Calcium carbonate: Rounded-square HDPE bottle + dark blue screw cap
    const w = 0.56;
    const d = 0.52;
    const rad = 0.09;
    const hw = w / 2;
    const hd = d / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-hw + rad, -hd);
    shape.lineTo(hw - rad, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    shape.lineTo(hw, hd - rad);
    shape.quadraticCurveTo(hw, hd, hw - rad, hd);
    shape.lineTo(-hw + rad, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    shape.lineTo(-hw, -hd + rad);
    shape.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.74,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 4,
      curveSegments: 10,
    });
    extrudeGeo.rotateX(-Math.PI / 2);
    extrudeGeo.translate(0, 0.035, 0);

    const body = new THREE.Mesh(extrudeGeo, materials.hdpeWhite);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // Tapered shoulder & threaded neck
    const neckPts = [
      new THREE.Vector2(0.24, 0.79),
      new THREE.Vector2(0.195, 0.88),
      new THREE.Vector2(0.195, 1.01),
      new THREE.Vector2(0.165, 1.01),
      new THREE.Vector2(0.165, 0.82),
      new THREE.Vector2(0, 0.82),
    ];
    const neck = new THREE.Mesh(new THREE.LatheGeometry(neckPts, 36), materials.hdpeWhite);
    neck.castShadow = true;
    root.add(neck);

    // Interior neck AO shading + pure white CaCO3 powder mound visible when opened
    root.add(createJarNeckShadowLiner(0.165, 0.82, 1.005));
    root.add(createJarPowderFill(0.165, 0.865, 0.075, materials.caco3Powder, 44));

    for (let t = 0; t < 2; t++) {
      const thread = new THREE.Mesh(
        new THREE.TorusGeometry(0.197, 0.008, 8, 32),
        materials.hdpeWhite,
      );
      thread.rotation.x = Math.PI / 2;
      thread.position.y = 0.935 + t * 0.036;
      root.add(thread);
    }

    // Flat front label (exact 1.5:1 ratio, matte glare-free paper)
    const labelGeo = new THREE.PlaneGeometry(0.495, 0.33);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.set(0, 0.41, hd + 0.026);
    labelMesh.renderOrder = 4;
    root.add(labelMesh);

    const cap = createRibbedScrewCap(0.215, 0.175, materials.capDarkBlue);
    capGroup.add(cap);
    capClosedPos = new THREE.Vector3(0, 0.89, 0);
    capOpenPos = new THREE.Vector3(0.50, 0.0, 0.08);
    capType = 'screw';
    capGroup.position.copy(capClosedPos);
    root.add(capGroup);

    attachHitbox(root, 0.34, 0.95, 0.48, spec.id, 'body');
    attachHitbox(capGroup, 0.22, 0.22, 0.09, spec.id, 'cap');
  } else if (spec.id === 'cuso4' || spec.id === 'br2') {
    // 4 & 5) Wide-mouth clear reagent glass bottles + ground glass stopper
    const r = 0.285;
    const isCu = spec.id === 'cuso4';
    const fillHeight = isCu ? 0.56 : 0.48; // ~65% and ~55% of body height

    // Interior liquid volume (rendered first, renderOrder 2)
    const liqR = r - 0.022;
    const liqPts = [
      new THREE.Vector2(0, 0.03),
      new THREE.Vector2(liqR - 0.02, 0.03),
      new THREE.Vector2(liqR, 0.055),
      new THREE.Vector2(liqR, fillHeight),
    ];
    const liqGeo = new THREE.LatheGeometry(liqPts, 40);
    const liqMesh = new THREE.Mesh(
      liqGeo,
      isCu ? materials.cuso4Liquid : materials.br2Liquid,
    );
    liqMesh.renderOrder = 2;
    root.add(liqMesh);

    // Liquid top meniscus disc (bright specular top surface)
    const meniscusGeo = new THREE.CircleGeometry(liqR, 48);
    meniscusGeo.rotateX(-Math.PI / 2);
    const meniscus = new THREE.Mesh(
      meniscusGeo,
      isCu ? materials.cuso4Meniscus : materials.br2Meniscus,
    );
    meniscus.position.y = fillHeight;
    meniscus.renderOrder = 3;
    root.add(meniscus);

    // Crisp meniscus edge rim
    const meniscusRimGeo = new THREE.TorusGeometry(liqR - 0.002, 0.005, 8, 48);
    meniscusRimGeo.rotateX(Math.PI / 2);
    const meniscusRim = new THREE.Mesh(
      meniscusRimGeo,
      isCu ? materials.cuso4Meniscus : materials.br2Meniscus,
    );
    meniscusRim.position.y = fillHeight + 0.002;
    meniscusRim.renderOrder = 4;
    root.add(meniscusRim);

    // Outer optical glass bottle (LatheGeometry with wide mouth & ground collar)
    const glassPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r - 0.025, 0),
      new THREE.Vector2(r, 0.03),
      new THREE.Vector2(r, 0.78),
      new THREE.Vector2(r - 0.02, 0.86),
      new THREE.Vector2(0.165, 0.95),
      new THREE.Vector2(0.165, 1.09),
      new THREE.Vector2(0.185, 1.11),
      new THREE.Vector2(0.185, 1.14),
      new THREE.Vector2(0.145, 1.14),
      new THREE.Vector2(0.138, 0.94),
    ];
    const glassGeo = new THREE.LatheGeometry(glassPts, 64);
    const glassMesh = new THREE.Mesh(glassGeo, materials.clearGlass);
    glassMesh.renderOrder = 10;
    glassMesh.castShadow = true;
    root.add(glassMesh);

    // Label mounted on outside of glass (renderOrder 12 so never blurred/occluded)
    labelMesh = createCylindricalLabel(r + 0.002, 0.49, 0.41, labelTex, 12);
    root.add(labelMesh);

    // Ground glass stopper
    const stopper = createGroundGlassStopper(materials.groundGlassStopper);
    capGroup.add(stopper);
    capClosedPos = new THREE.Vector3(0, 1.12, 0);
    capOpenPos = new THREE.Vector3(0.46, 0.15, 0.06);
    capType = 'stopper';
    capGroup.position.copy(capClosedPos);
    root.add(capGroup);

    // Bromine headspace vapor + dynamic rising vapor plume when open
    if (!isCu) {
      headspaceSprites = [];
      for (let i = 0; i < 6; i++) {
        const sMat = new THREE.SpriteMaterial({
          map: materials.vaporSpriteTex,
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(sMat);
        const angle = (i / 6) * Math.PI * 2;
        sp.position.set(
          Math.cos(angle) * 0.08,
          fillHeight + 0.1 + (i % 3) * 0.09,
          Math.sin(angle) * 0.08,
        );
        sp.scale.set(0.32, 0.22, 1);
        sp.renderOrder = 4;
        root.add(sp);
        headspaceSprites.push(sp);
      }

      plumeParticles = [];
      for (let i = 0; i < 14; i++) {
        const pMat = new THREE.SpriteMaterial({
          map: materials.vaporSpriteTex,
          color: 0xf59e0b,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(pMat);
        sp.position.set(0, 1.12, 0);
        sp.renderOrder = 14;
        root.add(sp);
        plumeParticles.push({
          sprite: sp,
          age: (i / 14) * 2.4,
          maxAge: 2.2 + Math.random() * 0.8,
          vx: (Math.random() - 0.5) * 0.06,
          vy: 0.24 + Math.random() * 0.12,
          vz: (Math.random() - 0.5) * 0.06,
          baseScale: 0.16 + Math.random() * 0.12,
        });
      }
    }

    attachHitbox(root, 0.31, 1.05, 0.52, spec.id, 'body');
    attachHitbox(capGroup, 0.21, 0.34, 0.05, spec.id, 'cap');
  } else if (spec.id === 'hcl') {
    // 6) Hydrochloric acid (HCl 1 M — 250 mL): ~13.5 cm tall, ~6.5 cm diameter, thick glass bottom, mushroom stopper
    const r = 0.325;
    const fillHeight = 0.675; // ~75% of body volume (~250 mL)
    const liqR = r - 0.026;

    // Colorless crystal-clear liquid column inside (starts above thick glass bottom y=0.068)
    const liqPts = [
      new THREE.Vector2(0, 0.068),
      new THREE.Vector2(liqR - 0.018, 0.068),
      new THREE.Vector2(liqR, 0.092),
      new THREE.Vector2(liqR, fillHeight + 0.014),
    ];
    const liqGeo = new THREE.LatheGeometry(liqPts, 48);
    const liqMesh = new THREE.Mesh(liqGeo, materials.hclLiquid);
    liqMesh.renderOrder = 2;
    root.add(liqMesh);

    // Subtle concave meniscus surface (curves slightly upward near the glass wall)
    const meniscusPts: THREE.Vector2[] = [];
    const mSteps = 16;
    for (let i = 0; i <= mSteps; i++) {
      const t = i / mSteps;
      const mr = t * liqR;
      const my = fillHeight + Math.pow(t, 2.8) * 0.018;
      meniscusPts.push(new THREE.Vector2(mr, my));
    }
    const meniscusGeo = new THREE.LatheGeometry(meniscusPts, 48);
    const meniscus = new THREE.Mesh(meniscusGeo, materials.hclMeniscus);
    meniscus.renderOrder = 3;
    root.add(meniscus);

    // Delicate specular meniscus rim ring for clear liquid-level readability
    const meniscusRimGeo = new THREE.TorusGeometry(liqR - 0.002, 0.0045, 8, 48);
    meniscusRimGeo.rotateX(Math.PI / 2);
    const meniscusRim = new THREE.Mesh(meniscusRimGeo, materials.hclMeniscus);
    meniscusRim.position.y = fillHeight + 0.018;
    meniscusRim.renderOrder = 4;
    root.add(meniscusRim);

    // Thick glass base optical accent disc inside bottom
    const baseDiscGeo = new THREE.CylinderGeometry(r - 0.022, r - 0.032, 0.062, 48);
    const baseDisc = new THREE.Mesh(baseDiscGeo, materials.clearWhiteGlass);
    baseDisc.position.y = 0.031;
    baseDisc.renderOrder = 5;
    root.add(baseDisc);

    // Wide-mouth 250 mL clear white glass bottle with rounded shoulder & thick bottom
    const glassPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r - 0.03, 0),
      new THREE.Vector2(r, 0.032),
      new THREE.Vector2(r, 0.82),
      new THREE.Vector2(r - 0.015, 0.90),
      new THREE.Vector2(r - 0.06, 0.97),
      new THREE.Vector2(0.185, 1.03),
      new THREE.Vector2(0.185, 1.19),
      new THREE.Vector2(0.212, 1.215),
      new THREE.Vector2(0.212, 1.245),
      new THREE.Vector2(0.162, 1.245),
      new THREE.Vector2(0.155, 1.02),
    ];
    const glassGeo = new THREE.LatheGeometry(glassPts, 64);
    const glassMesh = new THREE.Mesh(glassGeo, materials.clearWhiteGlass);
    glassMesh.renderOrder = 10;
    glassMesh.castShadow = true;
    root.add(glassMesh);

    // Crisp front label (matte paper with bold black text & GHS exclamation diamond)
    labelMesh = createCylindricalLabel(r + 0.002, 0.54, 0.45, labelTex, 12);
    root.add(labelMesh);

    // Mushroom-head ground-glass stopper (frosted tapered neck + glossy mushroom top)
    const mushroomStopper = createMushroomGlassStopper(
      materials.frostedGlassNeck,
      materials.mushroomCapGlass,
    );
    capGroup.add(mushroomStopper);
    capClosedPos = new THREE.Vector3(0, 1.23, 0);
    capOpenPos = new THREE.Vector3(0.50, 0.15, 0.06);
    capType = 'stopper';
    capGroup.position.copy(capClosedPos);
    root.add(capGroup);

    attachHitbox(root, 0.35, 1.15, 0.58, spec.id, 'body');
    attachHitbox(capGroup, 0.24, 0.34, 0.03, spec.id, 'cap');
  }

  return {
    spec,
    root,
    capGroup,
    capClosedPos,
    capOpenPos,
    capType,
    highlightRing,
    highlightMat,
    labelMesh,
    labelTex,
    openProgress: 0,
    targetOpen: 0,
    dimFactor: 1,
    targetDim: 1,
    headspaceSprites,
    plumeParticles,
    dispose: () => {
      labelTex.dispose();
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (m === labelMesh || m === highlightRing || m.userData.ownMaterial) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        } else if ((obj as THREE.Sprite).isSprite) {
          (obj as THREE.Sprite).material.dispose();
        }
      });
    },
  };
}

export function updateAssemblyAnimation(
  assembly: ChemicalAssembly,
  delta: number,
  elapsed: number,
) {
  // Smooth spring/exponential damping for open/close cap motion
  assembly.openProgress = THREE.MathUtils.damp(
    assembly.openProgress,
    assembly.targetOpen,
    6.5,
    delta,
  );
  const p = assembly.openProgress;

  // Cap animation kinematics
  if (assembly.capType === 'screw') {
    // Phase 1 (0 -> 0.45): unscrew rotating upward; Phase 2 (0.45 -> 1): arc to table beside bottle
    if (p <= 0.45) {
      const t = p / 0.45;
      assembly.capGroup.position.set(
        0,
        assembly.capClosedPos.y + t * 0.24,
        0,
      );
      assembly.capGroup.rotation.set(0, t * Math.PI * 3.5, 0);
    } else {
      const t = (p - 0.45) / 0.55;
      const smooth = t * t * (3 - 2 * t);
      const liftArc = Math.sin(smooth * Math.PI) * 0.34;
      assembly.capGroup.position.set(
        THREE.MathUtils.lerp(0, assembly.capOpenPos.x, smooth),
        THREE.MathUtils.lerp(assembly.capClosedPos.y + 0.24, assembly.capOpenPos.y, smooth) + liftArc,
        THREE.MathUtils.lerp(0, assembly.capOpenPos.z, smooth),
      );
      assembly.capGroup.rotation.set(0, Math.PI * 3.5, 0);
    }
  } else {
    // Ground glass stopper lifts straight out of neck, then arcs beside bottle
    if (p <= 0.4) {
      const t = p / 0.4;
      assembly.capGroup.position.set(0, assembly.capClosedPos.y + t * 0.28, 0);
      assembly.capGroup.rotation.set(0, 0, 0);
    } else {
      const t = (p - 0.4) / 0.6;
      const smooth = t * t * (3 - 2 * t);
      const liftArc = Math.sin(smooth * Math.PI) * 0.28;
      assembly.capGroup.position.set(
        THREE.MathUtils.lerp(0, assembly.capOpenPos.x, smooth),
        THREE.MathUtils.lerp(assembly.capClosedPos.y + 0.28, assembly.capOpenPos.y, smooth) + liftArc,
        THREE.MathUtils.lerp(0, assembly.capOpenPos.z, smooth),
      );
      assembly.capGroup.rotation.set(0, 0, smooth * 0.14);
    }
  }

  // Bromine vapor animation (headspace drift + plume when open)
  if (assembly.headspaceSprites) {
    assembly.headspaceSprites.forEach((sp, idx) => {
      const angle = (idx / 6) * Math.PI * 2 + elapsed * 0.35;
      sp.position.x = Math.cos(angle) * 0.075;
      sp.position.z = Math.sin(angle) * 0.075;
      sp.position.y = 0.60 + (idx % 3) * 0.085 + Math.sin(elapsed * 1.4 + idx) * 0.02;
    });
  }

  if (assembly.plumeParticles) {
    const isOpenEnough = p > 0.35;
    assembly.plumeParticles.forEach((vp) => {
      if (!isOpenEnough) {
        vp.sprite.material.opacity = THREE.MathUtils.damp(
          vp.sprite.material.opacity,
          0,
          8,
          delta,
        );
        return;
      }
      vp.age += delta;
      if (vp.age >= vp.maxAge) {
        vp.age = 0;
        vp.sprite.position.set(
          (Math.random() - 0.5) * 0.08,
          1.12,
          (Math.random() - 0.5) * 0.08,
        );
      }
      const life = vp.age / vp.maxAge;
      vp.sprite.position.x += vp.vx * delta + Math.sin(elapsed * 2 + vp.age * 3) * 0.03 * delta;
      vp.sprite.position.y += vp.vy * delta;
      vp.sprite.position.z += vp.vz * delta;

      const scale = vp.baseScale * (1 + life * 2.2);
      vp.sprite.scale.set(scale, scale, 1);

      const alpha = life < 0.2 ? life / 0.2 : 1 - (life - 0.2) / 0.8;
      vp.sprite.material.opacity = Math.max(0, alpha * 0.42 * p);
    });
  }
}
