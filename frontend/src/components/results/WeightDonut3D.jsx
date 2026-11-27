import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight } from 'lucide-react';
import { CRITERIA_THEME_COLORS } from '../criteria/WeightDonutChart';

export default function WeightDonut3D({ criteria = [], showEditLink = true }) {
  const containerRef = useRef(null);
  const hoveredCodeRef = useRef(null);
  const [hoveredCode, setHoveredCode] = useState(null);
  const [webglError, setWebglError] = useState(false);

  const normalized = criteria.map((c, idx) => ({
    id: c.id || c.code || idx,
    code: c.code || `C${idx + 1}`,
    name: c.name || '-',
    weight: Math.max(0, Number(c.weight_percent ?? c.weight ?? 0) || 0),
    color: CRITERIA_THEME_COLORS[idx % CRITERIA_THEME_COLORS.length],
  }));

  const totalWeight = normalized.reduce((sum, item) => sum + item.weight, 0);

  const setActiveCode = (code) => {
    hoveredCodeRef.current = code;
    setHoveredCode(code);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !normalized.length) return;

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

    const width = container.clientWidth || 220;
    const height = container.clientHeight || 220;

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

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.8, 4.6);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd9e0, 1.4);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff8ea, 1.85);
    sun.position.set(4, 6, 5);
    sun.castShadow = true;
    scene.add(sun);

    const geometries = [];
    const materials = [];

    const ringGroup = new THREE.Group();
    ringGroup.rotation.x = -0.32;
    scene.add(ringGroup);

    const safeTotal = totalWeight > 0 ? totalWeight : 100;
    const outerR = 1.32;
    const innerR = 0.78;
    const nonZeroCount = normalized.filter((item) => item.weight > 0).length;
    const gapRad = nonZeroCount > 1 ? 0.055 : 0;

    let cursorAngle = Math.PI / 2;
    const sliceMeshes = [];

    normalized.forEach((item) => {
      if (item.weight <= 0) return;

      const fullSweep = (item.weight / safeTotal) * Math.PI * 2;
      const sweep = Math.max(fullSweep - gapRad, 0.04);
      const startA = cursorAngle - gapRad / 2;
      const endA = startA - sweep;
      cursorAngle -= fullSweep;

      const shape = new THREE.Shape();
      shape.absarc(0, 0, outerR, startA, endA, true);
      shape.lineTo(Math.cos(endA) * innerR, Math.sin(endA) * innerR);
      shape.absarc(0, 0, innerR, endA, startA, false);
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.03,
        bevelSegments: 3,
        curveSegments: 32,
      });
      extrudeGeo.translate(0, 0, -0.17);
      geometries.push(extrudeGeo);

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(item.color),
        metalness: item.color === '#DFBC73' ? 0.55 : 0.28,
        roughness: 0.28,
      });
      materials.push(mat);

      const mesh = new THREE.Mesh(extrudeGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const midA = (startA + endA) / 2;
      mesh.userData = {
        code: item.code,
        dirX: Math.cos(midA),
        dirY: Math.sin(midA),
      };
      ringGroup.add(mesh);
      sliceMeshes.push(mesh);
    });

    const coreGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.14, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf7fafc,
      roughness: 0.5,
      metalness: 0.05,
    });
    geometries.push(coreGeo);
    materials.push(coreMat);
    const coreDisc = new THREE.Mesh(coreGeo, coreMat);
    coreDisc.rotation.x = Math.PI / 2;
    ringGroup.add(coreDisc);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let isDragging = false;
    let prevX = 0;
    let targetRotY = 0;

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      domEl.style.cursor = 'grabbing';
    };

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevX;
        targetRotY += dx * 0.01;
        prevX = e.clientX;
      }
    };

    const onPointerLeave = () => {
      pointer.set(-99, -99);
      setActiveCode(null);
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

      if (!prefersReducedMotion && !isDragging) {
        targetRotY += 0.003;
      }
      ringGroup.rotation.y += (targetRotY - ringGroup.rotation.y) * 0.08;
      ringGroup.rotation.x = -0.38 + Math.sin(t * 0.9) * 0.05;

      if (!isDragging && pointer.x >= -1 && pointer.x <= 1) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(sliceMeshes, false);
        const hitCode = hits[0]?.object?.userData?.code || null;
        if (hitCode !== hoveredCodeRef.current) {
          setActiveCode(hitCode);
        }
      }

      sliceMeshes.forEach((mesh) => {
        const isHit = mesh.userData.code === hoveredCodeRef.current;
        const targetOffset = isHit ? 0.14 : 0;
        const targetZ = isHit ? 0.12 : 0;
        mesh.position.x += (mesh.userData.dirX * targetOffset - mesh.position.x) * 0.14;
        mesh.position.y += (mesh.userData.dirY * targetOffset - mesh.position.y) * 0.14;
        mesh.position.z += (targetZ - mesh.position.z) * 0.14;
      });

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
  }, [criteria]);

  if (!normalized.length) return null;

  const activeItem = normalized.find((i) => i.code === hoveredCode);

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 shadow-2xs flex flex-col justify-between animate-enter">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Distribusi Bobot (W<sub>j</sub>)
        </h2>

        {showEditLink && (
          <Link
            to="/kriteria"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-white hover:bg-gray-50 text-xs font-semibold text-[var(--text-primary)] transition-colors flex-shrink-0"
          >
            <span>Atur Bobot</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 my-auto">
        {/* 3D Donut Stage */}
        <div className="relative w-52 h-52 flex-shrink-0 rounded-xl bg-[#F6F9FB] border border-[var(--border)]/70 overflow-hidden">
          {webglError ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
              3D tidak tersedia
            </div>
          ) : (
            <div ref={containerRef} className="w-full h-full touch-none" />
          )}

          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-semibold pointer-events-none">
            <span className="text-gray-500">
              {activeItem ? activeItem.code : 'TOTAL'}
            </span>
            <span className="font-mono text-[var(--sidebar-bg)] bg-white/90 px-2 py-0.5 rounded-md border border-[var(--border)]">
              {activeItem
                ? `${activeItem.weight.toFixed(1)}%`
                : `Bobot ${(totalWeight / 100).toFixed(2)}`}
            </span>
          </div>
        </div>

        {/* Criteria Pill List */}
        <div className="flex-1 w-full space-y-1.5">
          {normalized.map((item) => {
            const isActive = hoveredCode === item.code;
            return (
              <div
                key={item.code}
                onMouseEnter={() => setActiveCode(item.code)}
                onMouseLeave={() => setActiveCode(null)}
                className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-default ${
                  isActive
                    ? 'bg-white border-[var(--primary)] shadow-2xs'
                    : 'bg-[#F7FAFC] border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-bold text-[var(--text-primary)] flex-shrink-0">
                    {item.code}
                  </span>
                  <span className="text-gray-600 truncate">{item.name}</span>
                </div>
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums flex-shrink-0">
                  {item.weight.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
