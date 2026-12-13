import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';

interface MasteryCoreSceneProps {
  masteryPercent: number;
  onActivate?: () => void;
}

const CRYSTAL_POSITIONS: [number, number, number][] = [
  [1.7, 0.55, 0.2],
  [-1.65, -0.45, 0.3],
  [0.2, 1.55, -0.5],
  [-0.35, -1.5, -0.3],
];

const CRYSTAL_COLORS = ['#38BDF8', '#F5B942', '#34D399', '#E23B4E'];

const CoreMesh: React.FC<{
  masteryPercent: number;
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  paused: boolean;
  shockwave: boolean;
}> = ({ masteryPercent, pointer, paused, shockwave }) => {
  const groupRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const crystalsRef = useRef<THREE.Group>(null);

  const speedMultiplier = 0.65 + (masteryPercent / 100) * 1.1;
  const emissiveBoost = 1.0 + (masteryPercent / 100) * 1.4;

  useFrame((_, delta) => {
    if (paused) return;
    if (groupRef.current) {
      groupRef.current.rotation.y += (pointer.current.x * 0.55 - groupRef.current.rotation.y) * 0.06;
      groupRef.current.rotation.x += (pointer.current.y * 0.4 - groupRef.current.rotation.x) * 0.06;
      const targetScale = shockwave ? 1.16 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
    }
    if (sphereRef.current) {
      sphereRef.current.rotation.y += delta * 0.35 * speedMultiplier;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.5 * speedMultiplier;
      ring1Ref.current.rotation.x += delta * 0.2;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.38 * speedMultiplier;
      ring2Ref.current.rotation.y += delta * 0.3;
    }
    if (crystalsRef.current) {
      crystalsRef.current.rotation.y += delta * 0.28 * speedMultiplier;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={2.2} rotationIntensity={0.25} floatIntensity={0.45}>
        {/* Outer wireframe energy shell */}
        <mesh ref={sphereRef}>
          <icosahedronGeometry args={[0.92, 1]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={emissiveBoost}
            wireframe
          />
        </mesh>

        {/* Glowing core */}
        <mesh>
          <sphereGeometry args={[0.48, 24, 24]} />
          <meshStandardMaterial
            color="#F5B942"
            emissive="#F5B942"
            emissiveIntensity={emissiveBoost * 1.1}
            roughness={0.18}
          />
        </mesh>

        {/* Orbiting HUD Rings */}
        <mesh ref={ring1Ref}>
          <torusGeometry args={[1.38, 0.024, 16, 80]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.4} />
        </mesh>

        <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0.4, 0]}>
          <torusGeometry args={[1.66, 0.018, 16, 80]} />
          <meshStandardMaterial color="#F5B942" emissive="#F5B942" emissiveIntensity={1.2} />
        </mesh>

        {/* Floating Infinity-Gem Style Mastery Crystals */}
        <group ref={crystalsRef}>
          {CRYSTAL_POSITIONS.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <octahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial
                color={CRYSTAL_COLORS[idx]}
                emissive={CRYSTAL_COLORS[idx]}
                emissiveIntensity={1.8}
                roughness={0.15}
              />
            </mesh>
          ))}
        </group>
      </Float>

      <Sparkles count={48} scale={4.4} size={2.2} speed={0.45} color="#38BDF8" />
    </group>
  );
};

export const MasteryCoreScene: React.FC<MasteryCoreSceneProps> = ({
  masteryPercent,
  onActivate,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [paused, setPaused] = useState(false);
  const [shockwave, setShockwave] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      entries => setPaused(!entries[0]?.isIntersecting || document.hidden),
      { threshold: 0.05 }
    );
    observer.observe(el);
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
    };
  };

  const handleClick = () => {
    setShockwave(true);
    setTimeout(() => {
      setShockwave(false);
      onActivate?.();
    }, 260);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') handleClick();
      }}
      aria-label={`Mastery Core at ${masteryPercent} percent. Click to enter Focus Mode.`}
      className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-2xl overflow-hidden cursor-pointer border border-hud-cyan/25 bg-[#05060A]/90 group"
    >
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4.5], fov: 45 }}>
        <color attach="background" args={['#05060A']} />
        <ambientLight intensity={0.4} />
        <pointLight position={[3, 3, 3]} intensity={1.5} color="#38BDF8" />
        <pointLight position={[-3, -2, 2]} intensity={1.2} color="#F5B942" />
        <CoreMesh
          masteryPercent={masteryPercent}
          pointer={pointer}
          paused={paused}
          shockwave={shockwave}
        />
        <EffectComposer>
          <Bloom mipmapBlur luminanceThreshold={0.75} intensity={0.9} />
          <Vignette eskil={false} offset={0.2} darkness={0.7} />
        </EffectComposer>
      </Canvas>

      {/* Energy shockwave ring on click */}
      {shockwave && (
        <span className="pointer-events-none absolute inset-4 rounded-full border-2 border-hud-cyan animate-ping" />
      )}

      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-hud-cyan/90">
        <span>MASTERY // {masteryPercent}%</span>
        <span className="text-hud-gold">CLICK → FOCUS</span>
      </div>
    </div>
  );
};

export default MasteryCoreScene;
