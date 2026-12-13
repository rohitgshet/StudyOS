import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { sound } from '../../lib/sound';

interface FocusOrbSceneProps {
  isActive: boolean;
  ambientSound: 'off' | 'rain' | 'whitenoise' | 'binaural';
}

const SOUND_COLORS: Record<FocusOrbSceneProps['ambientSound'], string> = {
  off: '#38BDF8',
  rain: '#38BDF8',
  binaural: '#F5B942',
  whitenoise: '#94A3B8',
};

const FocusOrbMesh: React.FC<{
  isActive: boolean;
  color: string;
  paused: boolean;
}> = ({ isActive, color, paused }) => {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((_, delta) => {
    if (paused) return;
    const audioLevel = sound.getAmbientLevel();
    const speed = isActive ? 0.9 + audioLevel * 0.8 : 0.3;

    if (groupRef.current) {
      groupRef.current.rotation.y += delta * speed * 0.5;
      const targetScale = 1 + audioLevel * 0.22 + (isActive ? 0.06 : 0);
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * speed * 0.7;
      ringRef.current.rotation.x += delta * 0.2;
    }
    if (matRef.current) {
      matRef.current.emissiveIntensity = (isActive ? 1.7 : 1.0) + audioLevel * 1.4;
    }
  });

  return (
    <>
      <group ref={groupRef}>
        <Float speed={isActive ? 2.4 : 1.4} rotationIntensity={0.2} floatIntensity={0.4}>
          <mesh>
            <icosahedronGeometry args={[0.9, 1]} />
            <meshStandardMaterial
              ref={matRef}
              color={color}
              emissive={color}
              emissiveIntensity={1.4}
              wireframe
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.42, 24, 24]} />
            <meshStandardMaterial
              color="#F5B942"
              emissive="#F5B942"
              emissiveIntensity={isActive ? 1.8 : 1.1}
              roughness={0.2}
            />
          </mesh>
          <mesh ref={ringRef}>
            <torusGeometry args={[1.38, 0.02, 16, 80]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.3} />
          </mesh>
        </Float>
      </group>
      <Sparkles
        count={isActive ? 55 : 28}
        scale={4.2}
        size={2.4}
        speed={isActive ? 0.8 : 0.3}
        color={color}
      />
    </>
  );
};

export const FocusOrbScene: React.FC<FocusOrbSceneProps> = ({ isActive, ambientSound }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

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

  const color = SOUND_COLORS[ambientSound];

  return (
    <div ref={containerRef} className="w-60 h-60 rounded-full overflow-hidden pointer-events-none">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4.2], fov: 45 }}>
        <ambientLight intensity={0.4} />
        <pointLight position={[3, 3, 3]} intensity={1.5} color={color} />
        <FocusOrbMesh isActive={isActive} color={color} paused={paused} />
        <EffectComposer>
          <Bloom mipmapBlur luminanceThreshold={0.75} intensity={0.85} />
          <Vignette eskil={false} offset={0.25} darkness={0.6} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};

export default FocusOrbScene;
