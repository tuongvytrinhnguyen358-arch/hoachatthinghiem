import * as THREE from 'three';
import {
  createContactShadowTexture,
  createPowderBumpTexture,
  createVaporSpriteTexture,
} from './textures';

export interface LabMaterialLibrary {
  hdpeWhite: THREE.MeshPhysicalMaterial;
  hdpeTranslucent: THREE.MeshPhysicalMaterial;
  capBlackMatte: THREE.MeshStandardMaterial;
  capCreamWhite: THREE.MeshStandardMaterial;
  capDarkBlue: THREE.MeshStandardMaterial;
  clearGlass: THREE.MeshPhysicalMaterial;
  clearWhiteGlass: THREE.MeshPhysicalMaterial;
  groundGlassStopper: THREE.MeshPhysicalMaterial;
  frostedGlassNeck: THREE.MeshPhysicalMaterial;
  mushroomCapGlass: THREE.MeshPhysicalMaterial;
  zincMetal: THREE.MeshStandardMaterial;
  sulfurPowder: THREE.MeshStandardMaterial;
  caco3Powder: THREE.MeshStandardMaterial;
  cuso4Liquid: THREE.MeshPhysicalMaterial;
  cuso4Meniscus: THREE.MeshPhysicalMaterial;
  br2Liquid: THREE.MeshPhysicalMaterial;
  br2Meniscus: THREE.MeshPhysicalMaterial;
  br2HeadspaceVapor: THREE.MeshBasicMaterial;
  hclLiquid: THREE.MeshPhysicalMaterial;
  hclMeniscus: THREE.MeshPhysicalMaterial;
  contactShadowTex: THREE.CanvasTexture;
  vaporSpriteTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createLabMaterials(): LabMaterialLibrary {
  const powderBump = createPowderBumpTexture();
  const contactShadowTex = createContactShadowTexture();
  const vaporSpriteTex = createVaporSpriteTexture();

  // Deeper cool slate-tinted matte HDPE for Zn bottle
  const hdpeTranslucent = new THREE.MeshPhysicalMaterial({
    color: 0xd3dde8,
    roughness: 0.44,
    metalness: 0.0,
    clearcoat: 0.1,
    clearcoatRoughness: 0.5,
    sheen: 0.1,
    sheenColor: new THREE.Color(0xe2e8f0),
  });

  // Rich ceramic off-white HDPE for S and CaCO3 bottles (prevents specular blow-out)
  const hdpeWhite = new THREE.MeshPhysicalMaterial({
    color: 0xdde4ec,
    roughness: 0.4,
    metalness: 0.0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.4,
  });

  // Deep saturated screw caps
  const capBlackMatte = new THREE.MeshStandardMaterial({
    color: 0x0f141c,
    roughness: 0.6,
    metalness: 0.08,
  });

  const capCreamWhite = new THREE.MeshStandardMaterial({
    color: 0xe3dac5,
    roughness: 0.46,
    metalness: 0.02,
  });

  const capDarkBlue = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.34,
    metalness: 0.08,
  });

  // Crisp optical glass WITHOUT transmission (keeps labels & deep liquid colors vivid)
  const clearGlass = new THREE.MeshPhysicalMaterial({
    color: 0xcbe0f5,
    transparent: true,
    opacity: 0.22,
    roughness: 0.025,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 1.8,
    ior: 1.52,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const clearWhiteGlass = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fc,
    transparent: true,
    opacity: 0.25,
    roughness: 0.06,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.85,
    ior: 1.52,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const groundGlassStopper = new THREE.MeshPhysicalMaterial({
    color: 0xc5d3e3,
    transparent: true,
    opacity: 0.78,
    roughness: 0.32,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.4,
    depthWrite: false,
  });

  // Frosted ground-glass contact section (roughness 0.55) for HCl mushroom stopper
  const frostedGlassNeck = new THREE.MeshPhysicalMaterial({
    color: 0xdce5f0,
    transparent: true,
    opacity: 0.86,
    roughness: 0.55,
    metalness: 0.0,
    clearcoat: 0.12,
    envMapIntensity: 1.25,
    depthWrite: false,
  });

  // Glossy polished mushroom top of HCl glass stopper
  const mushroomCapGlass = new THREE.MeshPhysicalMaterial({
    color: 0xeef5fc,
    transparent: true,
    opacity: 0.45,
    roughness: 0.05,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 1.85,
    depthWrite: false,
  });

  const zincMetal = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const sulfurPowder = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.9,
    metalness: 0.0,
    bumpMap: powderBump,
    bumpScale: 0.024,
  });

  const caco3Powder = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.95,
    metalness: 0.0,
    bumpMap: powderBump,
    bumpScale: 0.016,
  });

  // Deep saturated sapphire Copper(II) sulfate solution
  const cuso4Liquid = new THREE.MeshPhysicalMaterial({
    color: 0x0369a1,
    emissive: 0x075985,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.94,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 0.95,
    envMapIntensity: 1.35,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const cuso4Meniscus = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.96,
    roughness: 0.02,
    metalness: 0.06,
    clearcoat: 1.0,
    envMapIntensity: 1.55,
    depthWrite: true,
  });

  // Deep concentrated amber-orange Bromine water
  const br2Liquid = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.94,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 0.95,
    envMapIntensity: 1.35,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const br2Meniscus = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.96,
    roughness: 0.02,
    metalness: 0.06,
    clearcoat: 1.0,
    envMapIntensity: 1.55,
    depthWrite: true,
  });

  const br2HeadspaceVapor = new THREE.MeshBasicMaterial({
    color: 0xd97706,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Colorless crystal-clear aqueous HCl solution + reflective concave meniscus
  const hclLiquid = new THREE.MeshPhysicalMaterial({
    color: 0xe8f4fc,
    transparent: true,
    opacity: 0.22,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 0.95,
    envMapIntensity: 1.55,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const hclMeniscus = new THREE.MeshPhysicalMaterial({
    color: 0xf1f8ff,
    transparent: true,
    opacity: 0.5,
    roughness: 0.02,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const allDisposables: Array<{ dispose: () => void }> = [
    powderBump,
    contactShadowTex,
    vaporSpriteTex,
    hdpeWhite,
    hdpeTranslucent,
    capBlackMatte,
    capCreamWhite,
    capDarkBlue,
    clearGlass,
    clearWhiteGlass,
    groundGlassStopper,
    frostedGlassNeck,
    mushroomCapGlass,
    zincMetal,
    sulfurPowder,
    caco3Powder,
    cuso4Liquid,
    cuso4Meniscus,
    br2Liquid,
    br2Meniscus,
    br2HeadspaceVapor,
    hclLiquid,
    hclMeniscus,
  ];

  return {
    hdpeWhite,
    hdpeTranslucent,
    capBlackMatte,
    capCreamWhite,
    capDarkBlue,
    clearGlass,
    clearWhiteGlass,
    groundGlassStopper,
    frostedGlassNeck,
    mushroomCapGlass,
    zincMetal,
    sulfurPowder,
    caco3Powder,
    cuso4Liquid,
    cuso4Meniscus,
    br2Liquid,
    br2Meniscus,
    br2HeadspaceVapor,
    hclLiquid,
    hclMeniscus,
    contactShadowTex,
    vaporSpriteTex,
    dispose: () => {
      allDisposables.forEach((item) => item.dispose());
    },
  };
}
