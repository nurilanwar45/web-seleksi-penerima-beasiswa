import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RotateCcw } from 'lucide-react';

export default function ScoreBar3D({ results = [], quota = 1 }) {
  const containerRef = useRef(null);
  const resetViewRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !results.length) return;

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

    const width = container.clientWidth || 540;
    const height = container.clientHeight || 290;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    const count = results.length;
    const camDistance = Math.max(6.2, count * 1.15);
    camera.position.set(0, 2.35, camDistance);
    camera.lookAt(0, 0.45, 0);

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd9e0, 1.35);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff8ea, 1.9);
    sun.position.set(4.5, 7.5, 5.0);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = -6;
    sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 5;
    sun.shadow.camera.bottom = -5;
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 3;
    scene.add(sun);

    const geometries = [];
    const materials = [];

    // Shadow Floor
    const floorGeo = new THREE.PlaneGeometry(20, 14);
    const floorMat = new THREE.ShadowMaterial({ color: 0x182e40, opacity: 0.12 });
    geometries.push(floorGeo);
    materials.push(floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.9;
    floor.receiveShadow = true;
    scene.add(floor);

    const chartGroup = new THREE.Group();
    scene.add(chartGroup);

    // Architectural base stage slab
    const spanWidth = Math.max(4.4, count * 0.88 + 0.8);
    const slabGeo = new RoundedBoxGeometry(spanWidth, 0.12, 1.8, 3, 0.04);
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0xe6edf2,
      roughness: 0.65,
      metalness: 0.05,
    });
    geometries.push(slabGeo);
    materials.push(slabMat);
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = -0.84;
    slab.receiveShadow = true;
    slab.castShadow = true;
    chartGroup.add(slab);

    // Materials matching app palette (#DFBC73 gold, #256C5E emerald, #8FA6B5 slate)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xdfbc73,
      metalness: 0.55,
      roughness: 0.24,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x256c5e,
      metalness: 0.25,
      roughness: 0.32,
    });
    const reviewMat = new THREE.MeshStandardMaterial({
      color: 0xc9a356,
      metalness: 0.35,
      roughness: 0.3,
    });
    const outsideMat = new THREE.MeshStandardMaterial({
      color: 0x8fa6b5,
      metalness: 0.2,
      roughness: 0.4,
    });
    materials.push(goldMat, emeraldMat, reviewMat, outsideMat);

    const maxScore = Math.max(...results.map((r) => Number(r.score) || 0), 1);
    const maxHeight = 2.45;
    const spacing = Math.min(0.95, 4.6 / Math.max(count, 1));
    const barWidth = Math.min(0.56, spacing * 0.66);
    const startX = -((count - 1) * spacing) / 2;

    const barMeshes = [];
    const baseY = -0.78;

    results.forEach((item, idx) => {
      const score = Number(item.score) || 0;
      const targetH = Math.max((score / maxScore) * maxHeight, 0.25);

      let mat = outsideMat;
      if (item.rank === 1) {
        mat = goldMat;
      } else if (item.recommendation_status === 'Perlu tinjauan') {
        mat = reviewMat;
      } else if (item.recommendation_status === 'Direkomendasikan') {
        mat = emeraldMat;
      }

      const geo = new RoundedBoxGeometry(barWidth, targetH, barWidth, 4, 0.05);
      geometries.push(geo);

      // Clone material per bar so individual hover highlight works cleanly
      const barMat = mat.clone();
      materials.push(barMat);

      const bar = new THREE.Mesh(geo, barMat);
      bar.position.set(startX + idx * spacing, baseY + targetH / 2, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      bar.scale.y = prefersReducedMotion ? 1 : 0.01;
      bar.userData = {
        targetH,
        idx,
        item,
        baseEmissive: 0x000000,
      };
      chartGroup.add(bar);
      barMeshes.push(bar);
    });

    // Subtle Rank #1 Gold Halo Indicator above #1 Bar
    let topHalo = null;
    if (barMeshes[0]) {
      const haloGeo = new THREE.TorusGeometry(barWidth * 0.45, 0.035, 16, 48);
      geometries.push(haloGeo);
      topHalo = new THREE.Mesh(haloGeo, goldMat);
      const topH = barMeshes[0].userData.targetH;
      topHalo.position.set(startX, baseY + topH + 0.32, 0);
      topHalo.rotation.x = Math.PI / 2.6;
      topHalo.castShadow = true;
      chartGroup.add(topHalo);
    }

    // Raycaster & Interactive Orbit
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = -0.16;
    let targetRotX = 0.08;
    let activeBar = null;

    resetViewRef.current = () => {
      targetRotY = -0.16;
      targetRotX = 0.08;
    };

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
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        targetRotY += dx * 0.008;
        targetRotX = Math.max(-0.22, Math.min(0.45, targetRotX + dy * 0.006));
        prevX = e.clientX;
        prevY = e.clientY;
        setHovered(null);
      }
    };

    const onPointerLeave = () => {
      pointer.set(-99, -99);
      setHovered(null);
    };

    const onPointerUp = () => {
      isDragging = false;
      domEl.style.cursor = 'grab';
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);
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

      // Smooth staggered grow-in + gentle breathing
      barMeshes.forEach((bar) => {
        const { targetH, idx } = bar.userData;
        if (!prefersReducedMotion) {
          const delay = idx * 0.08;
          const progress = Math.min(Math.max((t - delay) / 0.55, 0), 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const breath = progress >= 1 ? 1 + Math.sin(t * 1.4 + idx * 0.7) * 0.025 : 1;
          const sy = Math.max(0.01, eased * breath);
          bar.scale.y = sy;
          bar.position.y = baseY + (targetH * sy) / 2;
        }
      });

      if (topHalo && !prefersReducedMotion) {
        const topH = barMeshes[0]?.userData.targetH || 2;
        topHalo.position.y = baseY + topH + 0.34 + Math.sin(t * 1.8) * 0.05;
        topHalo.rotation.z = t * 0.9;
      }

      chartGroup.rotation.y += (targetRotY - chartGroup.rotation.y) * 0.08;
      chartGroup.rotation.x += (targetRotX - chartGroup.rotation.x) * 0.08;

      // Hover raycasting
      if (!isDragging && pointer.x >= -1 && pointer.x <= 1) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(barMeshes, false);
        const hitBar = hits[0]?.object || null;

        if (hitBar !== activeBar) {
          if (activeBar) {
            activeBar.material.emissive.setHex(0x000000);
          }
          activeBar = hitBar;
          if (activeBar) {
            activeBar.material.emissive.setHex(0x223344);
            const identity = activeBar.userData.item.student_identity_snapshot || {};
            setHovered({
              rank: activeBar.userData.item.rank,
              name: identity.name || '-',
              nim: identity.nim || '-',
              score: Number(activeBar.userData.item.score).toFixed(4),
              status: activeBar.userData.item.recommendation_status,
            });
            domEl.style.cursor = 'pointer';
          } else {
            setHovered(null);
            domEl.style.cursor = 'grab';
          }
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [results, quota]);

  if (!results.length) return null;

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 shadow-2xs flex flex-col justify-between animate-enter">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Peringkat Skor Akhir (V<sub>i</sub>)
        </h2>

        <button
          type="button"
          onClick={() => resetViewRef.current?.()}
          className="p-1.5 rounded-lg border border-[var(--border)] text-gray-500 hover:text-[var(--primary)] hover:bg-gray-50 transition-colors"
          title="Reset sudut kamera 3D"
          aria-label="Reset sudut kamera 3D"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D Canvas Stage */}
      <div className="relative h-[265px] w-full rounded-xl bg-[#F6F9FB] border border-[var(--border)]/70 overflow-hidden">
        {webglError ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
            Visual 3D tidak tersedia pada browser ini.
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full touch-none" />
        )}

        {/* Hover Info Readout */}
        {hovered && (
          <div className="absolute top-3 left-3 z-10 px-3 py-2 rounded-lg bg-[var(--sidebar-bg)] text-white text-xs shadow-md pointer-events-none">
            <p className="font-bold text-[var(--accent)]">
              #{hovered.rank} &middot; {hovered.name}
            </p>
            <p className="text-white/80 font-mono">
              Skor: {hovered.score} ({hovered.nim})
            </p>
          </div>
        )}
      </div>

      {/* Candidate Quick Strip + Legend */}
      <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent)]" />
            Peringkat 1
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--primary)]" />
            Direkomendasikan (Kuota {quota})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#8FA6B5]" />
            Di luar kuota
          </span>
        </div>
        <span className="font-mono text-[var(--text-primary)] font-semibold">
          {results.length} kandidat
        </span>
      </div>
    </div>
  );
}
