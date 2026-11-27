import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Generates crisp 2D graphic texture for 3D candidate evaluation cards.
 */
function createCandidateCardTexture({
  rank,
  label,
  score,
  barPct,
  accentColor,
  bgColor,
  textColor,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 400, 240);

  // Top accent strip
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 400, 10);

  // Rank badge
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(28, 34, 72, 36, 10);
  ctx.fill();

  ctx.fillStyle = bgColor === '#182E40' ? '#182E40' : '#FFFFFF';
  ctx.font = 'bold 21px "DM Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(rank, 46, 53);

  // Score value
  ctx.fillStyle = textColor;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(score, 372, 53);

  // Label
  ctx.textAlign = 'left';
  ctx.fillStyle = textColor;
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText(label, 28, 118);

  // Progress track
  ctx.fillStyle =
    bgColor === '#182E40' ? 'rgba(255,255,255,0.16)' : 'rgba(35,56,74,0.1)';
  ctx.beginPath();
  ctx.roundRect(28, 162, 344, 20, 10);
  ctx.fill();

  // Progress fill
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(28, 162, Math.round(344 * barPct), 20, 10);
  ctx.fill();

  if (rank === '#1') {
    ctx.fillStyle = '#DFBC73';
    ctx.beginPath();
    ctx.arc(352, 114, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#182E40';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(344, 114);
    ctx.lineTo(350, 120);
    ctx.lineTo(361, 108);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates high-DPI DM Sans texture for the integrated 3D "KELOMPOK 1" nameplate.
 */
function createGroupPlaqueTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  // Deep Slate Background (#182E40) with subtle vertical studio sheen
  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#1F3B52');
  grad.addColorStop(1, '#152838');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle emerald geometric side accent (#256C5E)
  ctx.fillStyle = '#256C5E';
  ctx.fillRect(0, 0, 22, 192);

  // Subtle gold bottom hairline (#DFBC73)
  ctx.fillStyle = '#DFBC73';
  ctx.fillRect(22, 182, 1002, 10);

  // Draw crisp spaced "KELOMPOK" + gold "1"
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = '10px';
  }
  ctx.font = '800 72px "DM Sans", system-ui, sans-serif';

  const prefix = 'KELOMPOK ';
  const num = '1';
  const totalWidth = ctx.measureText(prefix + num).width;
  const prefixWidth = ctx.measureText(prefix).width;
  const startX = 522 - totalWidth / 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#EDF2F5';
  ctx.fillText(prefix, startX, 94);

  ctx.fillStyle = '#DFBC73';
  ctx.fillText(num, startX + prefixWidth, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function OpeningScene3D() {
  const containerRef = useRef(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 680;
    const height = container.clientHeight || 560;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(-0.25, 2.35, 9.0);
    camera.lookAt(0, 0.4, 0);

    // Bright studio lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcad6de, 1.5);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7e6, 2.25);
    sunLight.position.set(5.5, 8.2, 5.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 22;
    sunLight.shadow.camera.left = -5;
    sunLight.shadow.camera.right = 5;
    sunLight.shadow.camera.top = 5;
    sunLight.shadow.camera.bottom = -5;
    sunLight.shadow.bias = -0.0006;
    sunLight.shadow.radius = 4;
    scene.add(sunLight);

    const softFill = new THREE.DirectionalLight(0xedf2f5, 0.9);
    softFill.position.set(-5, 3, 4);
    scene.add(softFill);

    const emeraldRim = new THREE.PointLight(0x256c5e, 5.5, 14);
    emeraldRim.position.set(-3.8, 2.4, 2.2);
    scene.add(emeraldRim);

    const goldRim = new THREE.PointLight(0xdfbc73, 5.5, 14);
    goldRim.position.set(3.8, 3.2, -2.0);
    scene.add(goldRim);

    const geometries = [];
    const materials = [];
    const textures = [];

    // Seamless Shadow-Receiving Floor
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    geometries.push(floorGeo);
    const floorMat = new THREE.ShadowMaterial({
      color: 0x182e40,
      opacity: 0.12,
    });
    materials.push(floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    floor.receiveShadow = true;
    scene.add(floor);

    // Interactive Selection Stage
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Architectural platform disc
    const baseGeo = new THREE.CylinderGeometry(2.65, 2.75, 0.1, 64);
    geometries.push(baseGeo);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
    });
    materials.push(baseMat);
    const baseDisc = new THREE.Mesh(baseGeo, baseMat);
    baseDisc.position.y = -1.19;
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    stageGroup.add(baseDisc);

    // Gold hairline trim ring on platform
    const trimGeo = new THREE.TorusGeometry(2.68, 0.02, 16, 100);
    geometries.push(trimGeo);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xdfbc73,
      metalness: 0.75,
      roughness: 0.22,
    });
    materials.push(trimMat);
    const trimRing = new THREE.Mesh(trimGeo, trimMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = -1.14;
    stageGroup.add(trimRing);

    // 1. Sleek Podium Pillars
    const pillarConfigs = [
      { x: -1.42, z: -0.25, h: 1.38, color: 0x2c4a63, phase: 0.0 },
      { x: 0.0, z: 0.12, h: 2.02, color: 0x256c5e, phase: 1.2 },
      { x: 1.42, z: -0.35, h: 1.02, color: 0xf4f7f9, phase: 2.4 },
    ];

    const pillars = [];
    pillarConfigs.forEach((cfg) => {
      const geo = new RoundedBoxGeometry(0.86, cfg.h, 0.86, 5, 0.09);
      geometries.push(geo);
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        roughness: 0.28,
        metalness: 0.12,
      });
      materials.push(mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.x, -1.14 + cfg.h / 2, cfg.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { baseH: cfg.h, baseY: -1.14, phase: cfg.phase };
      stageGroup.add(mesh);
      pillars.push(mesh);
    });

    // 2. Integrated 3D "KELOMPOK 1" Nameplate Plinth in front of the podiums
    const plaqueGroup = new THREE.Group();
    const plaqueRimGeo = new RoundedBoxGeometry(3.08, 0.62, 0.14, 5, 0.045);
    const plaqueBodyGeo = new RoundedBoxGeometry(2.96, 0.52, 0.17, 5, 0.035);
    const plaqueFaceGeo = new THREE.PlaneGeometry(2.88, 0.46);
    geometries.push(plaqueRimGeo, plaqueBodyGeo, plaqueFaceGeo);

    const plaqueRimMat = new THREE.MeshStandardMaterial({
      color: 0xdfbc73,
      metalness: 0.78,
      roughness: 0.22,
    });
    const plaqueBodyMat = new THREE.MeshStandardMaterial({
      color: 0x182e40,
      roughness: 0.32,
      metalness: 0.12,
    });

    let plaqueTex = createGroupPlaqueTexture();
    textures.push(plaqueTex);
    const plaqueFaceMat = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.28,
      metalness: 0.06,
    });
    materials.push(plaqueRimMat, plaqueBodyMat, plaqueFaceMat);

    const plaqueRimMesh = new THREE.Mesh(plaqueRimGeo, plaqueRimMat);
    plaqueRimMesh.castShadow = true;
    plaqueRimMesh.receiveShadow = true;
    plaqueGroup.add(plaqueRimMesh);

    const plaqueBodyMesh = new THREE.Mesh(plaqueBodyGeo, plaqueBodyMat);
    plaqueBodyMesh.castShadow = true;
    plaqueBodyMesh.receiveShadow = true;
    plaqueGroup.add(plaqueBodyMesh);

    const plaqueFaceMesh = new THREE.Mesh(plaqueFaceGeo, plaqueFaceMat);
    plaqueFaceMesh.position.z = 0.088;
    plaqueGroup.add(plaqueFaceMesh);

    plaqueGroup.position.set(0, -0.78, 1.56);
    plaqueGroup.rotation.x = -0.14;
    stageGroup.add(plaqueGroup);

    // Re-render DM Sans texture once webfont finishes loading so typography is exact
    let disposed = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        const freshTex = createGroupPlaqueTexture();
        textures.push(freshTex);
        plaqueFaceMat.map = freshTex;
        plaqueFaceMat.needsUpdate = true;
      });
    }

    // 3. Three Floating Candidate Evaluation Cards
    const cardConfigs = [
      {
        x: -1.42,
        y: 0.85,
        z: 0.32,
        rotY: 0.2,
        phase: 0.4,
        tex: createCandidateCardTexture({
          rank: '#2',
          label: 'Kandidat B',
          score: '0.8410',
          barPct: 0.84,
          accentColor: '#256C5E',
          bgColor: '#FFFFFF',
          textColor: '#23384A',
        }),
        bodyColor: 0xffffff,
      },
      {
        x: 0.0,
        y: 1.62,
        z: 0.58,
        rotY: 0,
        phase: 1.4,
        tex: createCandidateCardTexture({
          rank: '#1',
          label: 'Terpilih SAW',
          score: '0.9350',
          barPct: 0.935,
          accentColor: '#DFBC73',
          bgColor: '#182E40',
          textColor: '#FFFFFF',
        }),
        bodyColor: 0x182e40,
      },
      {
        x: 1.42,
        y: 0.55,
        z: 0.2,
        rotY: -0.22,
        phase: 2.3,
        tex: createCandidateCardTexture({
          rank: '#3',
          label: 'Kandidat C',
          score: '0.7680',
          barPct: 0.768,
          accentColor: '#24594F',
          bgColor: '#FFFFFF',
          textColor: '#23384A',
        }),
        bodyColor: 0xffffff,
      },
    ];

    const cards = [];
    cardConfigs.forEach((cfg) => {
      textures.push(cfg.tex);
      const cardGeo = new RoundedBoxGeometry(1.34, 0.82, 0.06, 4, 0.03);
      geometries.push(cardGeo);

      const sideMat = new THREE.MeshStandardMaterial({
        color: cfg.bodyColor,
        roughness: 0.3,
        metalness: 0.08,
      });
      const frontMat = new THREE.MeshStandardMaterial({
        map: cfg.tex,
        roughness: 0.26,
        metalness: 0.04,
      });
      materials.push(sideMat, frontMat);

      const cardGroup = new THREE.Group();
      const bodyMesh = new THREE.Mesh(cardGeo, sideMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      cardGroup.add(bodyMesh);

      const faceGeo = new THREE.PlaneGeometry(1.28, 0.76);
      geometries.push(faceGeo);
      const faceMesh = new THREE.Mesh(faceGeo, frontMat);
      faceMesh.position.z = 0.033;
      cardGroup.add(faceMesh);

      cardGroup.position.set(cfg.x, cfg.y, cfg.z);
      cardGroup.rotation.y = cfg.rotY;
      cardGroup.userData = { baseY: cfg.y, baseRotY: cfg.rotY, phase: cfg.phase };
      stageGroup.add(cardGroup);
      cards.push(cardGroup);
    });

    // 4. Golden Selection Halo above #1 Candidate
    const haloGeo = new THREE.TorusGeometry(0.36, 0.048, 24, 64);
    geometries.push(haloGeo);
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xdfbc73,
      metalness: 0.85,
      roughness: 0.16,
    });
    materials.push(haloMat);
    const selectionHalo = new THREE.Mesh(haloGeo, haloMat);
    selectionHalo.position.set(0, 2.35, 0.58);
    selectionHalo.castShadow = true;
    stageGroup.add(selectionHalo);

    // 5. Orbiting Criterion Nodes (C1..C6)
    const orbs = [];
    const orbColors = [0xdfbc73, 0x256c5e, 0x2c4a63, 0xdfbc73, 0x256c5e, 0x24594f];
    for (let i = 0; i < 6; i++) {
      const orbGeo = new THREE.SphereGeometry(0.095, 24, 24);
      geometries.push(orbGeo);
      const orbMat = new THREE.MeshStandardMaterial({
        color: orbColors[i],
        metalness: 0.4,
        roughness: 0.22,
      });
      materials.push(orbMat);
      const orb = new THREE.Mesh(orbGeo, orbMat);
      const ang = (i / 6) * Math.PI * 2;
      orb.position.set(
        Math.cos(ang) * 2.15,
        0.25 + (i % 2) * 0.35,
        Math.sin(ang) * 1.35
      );
      orb.castShadow = true;
      orb.userData = {
        angle: ang,
        radiusX: 2.15,
        radiusZ: 1.35,
        baseY: 0.25 + (i % 2) * 0.38,
        idx: i,
      };
      stageGroup.add(orb);
      orbs.push(orb);
    }

    // Interactive cursor parallax + drag-to-rotate
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0.14;
    let targetRotX = 0.04;
    let hoverX = 0;
    let hoverY = 0;

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      domEl.style.cursor = 'grabbing';
    };

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      hoverY = nx * 0.32;
      hoverX = ny * 0.12;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        targetRotY += dx * 0.0075;
        targetRotX = Math.max(-0.25, Math.min(0.35, targetRotX + dy * 0.005));
        prevX = e.clientX;
        prevY = e.clientY;
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      domEl.style.cursor = 'grab';
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        pillars.forEach((p) => {
          const { baseH, baseY, phase } = p.userData;
          const pulse = 1 + Math.sin(t * 1.3 + phase) * 0.05;
          p.scale.y = pulse;
          p.position.y = baseY + (baseH * pulse) / 2;
        });

        cards.forEach((c) => {
          const { baseY, baseRotY, phase } = c.userData;
          c.position.y = baseY + Math.sin(t * 1.5 + phase) * 0.08;
          c.rotation.y = baseRotY + Math.sin(t * 0.9 + phase) * 0.055;
        });

        plaqueGroup.position.y = -0.76 + Math.sin(t * 1.45 + 0.5) * 0.04;
        plaqueGroup.rotation.y = Math.sin(t * 0.8) * 0.035;

        selectionHalo.position.y = 2.35 + Math.sin(t * 1.7) * 0.07;
        selectionHalo.rotation.y = t * 0.95;
        selectionHalo.rotation.x = Math.PI / 5 + Math.sin(t * 0.8) * 0.1;

        orbs.forEach((orb) => {
          const { angle, radiusX, radiusZ, baseY, idx } = orb.userData;
          const a = angle + t * 0.25;
          orb.position.x = Math.cos(a) * radiusX;
          orb.position.z = Math.sin(a) * radiusZ;
          orb.position.y = baseY + Math.sin(t * 1.6 + idx) * 0.12;
        });
      }

      stageGroup.rotation.y += (targetRotY + hoverY - stageGroup.rotation.y) * 0.06;
      stageGroup.rotation.x += (targetRotX + hoverX - stageGroup.rotation.x) * 0.06;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tx) => tx.dispose());
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center text-[var(--text-primary)]/60 text-sm">
        Visual 3D tidak tersedia pada browser ini.
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full touch-none" />;
}
