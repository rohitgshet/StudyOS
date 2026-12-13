import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';

interface ReactorMeshProps {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  paused: boolean;
}

const ReactorCore: React.FC<ReactorMeshProps> = ({ pointer, paused }) => {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (paused) return;
    if (groupRef.current) {
      groupRef.current.rotation.y += (pointer.current.x * 0.45 - groupRef.current.rotation.y) * 0.05;
      groupRef.current.rotation.x += (pointer.current.y * 0.35 - groupRef.current.rotation.x) * 0.05;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.55;
      ring1Ref.current.rotation.x += delta * 0.25;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.4;
      ring2Ref.current.rotation.y += delta * 0.35;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={2} rotationIntensity={0.3} floatIntensity={0.5}>
        {/* Inner glowing icosahedron core */}
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={1.6}
            wireframe
          />
        </mesh>

        {/* Solid inner energy sphere */}
        <mesh>
          <sphereGeometry args={[0.45, 24, 24]} />
          <meshStandardMaterial
            color="#F5B942"
            emissive="#F5B942"
            emissiveIntensity={2.0}
            roughness={0.2}
          />
        </mesh>

        {/* Orbiting HUD ring 1 */}
        <mesh ref={ring1Ref}>
          <torusGeometry args={[1.38, 0.024, 16, 80]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={1.4}
          />
        </mesh>

        {/* Orbiting HUD ring 2 */}
        <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[1.65, 0.018, 16, 80]} />
          <meshStandardMaterial
            color="#F5B942"
            emissive="#F5B942"
            emissiveIntensity={1.2}
          />
        </mesh>
      </Float>

      <Sparkles count={45} scale={4.2} size={2.2} speed={0.4} color="#38BDF8" />
    </group>
  );
};

export const AuthReactorScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      entries => {
        setPaused(!entries[0]?.isIntersecting || document.hidden);
      },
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

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="w-full h-64 md:h-80 rounded-2xl overflow-hidden bg-[#05060A] border border-hud-cyan/25 relative"
    >
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4.4], fov: 45 }}>
        <color attach="background" args={['#05060A']} />
        <ambientLight intensity={0.4} />
        <pointLight position={[3, 3, 3]} intensity={1.5} color="#38BDF8" />
        <pointLight position={[-3, -2, 2]} intensity={1.1} color="#F5B942" />
        <ReactorCore pointer={pointer} paused={paused} />
        <EffectComposer>
          <Bloom mipmapBlur luminanceThreshold={0.8} intensity={0.85} />
          <Vignette eskil={false} offset={0.2} darkness={0.75} />
        </EffectComposer>
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-hud-cyan/80">
        <span>CORE // ONLINE</span>
        <span>MOVE POINTER TO ORBIT</span>
      </div>
    </div>
  );
};

export default AuthReactorScene;
