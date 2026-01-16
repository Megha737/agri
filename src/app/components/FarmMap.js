'use client';

import React, { useState, useRef } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Html, Sky, Environment } from '@react-three/drei';
import * as THREE from 'three';

// --- 1. DRONE HUD COMPONENT (The "Frame" Overlay) ---
// This makes the screen look like a real DJI drone feed
function DroneHUD() {
  return (
    <div className="absolute inset-0 pointer-events-none z-50 flex flex-col justify-between p-6">
      {/* TOP BAR */}
      <div className="flex justify-between items-start">
        <div className="flex gap-4 text-white font-mono text-sm bg-black/40 px-4 py-2 rounded-lg backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></div>
            <span>REC 00:14:23</span>
          </div>
          <span className="text-gray-300">ISO 400</span>
          <span className="text-gray-300">4K 60FPS</span>
        </div>
        
        <div className="flex gap-4 text-white font-mono text-sm bg-black/40 px-4 py-2 rounded-lg backdrop-blur-sm">
          <span className="text-green-400">GPS: 14 Satellites</span>
          <span>BATTERY: 84%</span>
        </div>
      </div>

      {/* CENTER CROSSHAIR */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="w-12 h-12 border border-white/50 rounded-full flex items-center justify-center">
          <div className="w-1 h-1 bg-green-500 rounded-full"></div>
        </div>
        <div className="w-20 h-[1px] bg-white/30 absolute top-1/2 left-1/2 -translate-x-1/2"></div>
        <div className="h-20 w-[1px] bg-white/30 absolute top-1/2 left-1/2 -translate-y-1/2"></div>
      </div>

      {/* BOTTOM BAR (Telemetry) */}
      <div className="flex justify-between items-end">
         <div className="text-white font-mono text-xs leading-loose bg-black/40 p-4 rounded-lg backdrop-blur-sm">
            <p>H: 120m (Altitude)</p>
            <p>D: 450m (Distance)</p>
            <p>H.S: 12.4 m/s</p>
            <p>V.S: 0.0 m/s</p>
         </div>
         
         {/* MAP MINIMAP PLACEHOLDER */}
         <div className="w-32 h-24 bg-black/60 border border-white/20 rounded-lg flex items-center justify-center text-white/50 text-xs">
            Minimap
         </div>
      </div>
    </div>
  );
}

// --- 2. PULSING MARKER (The Red Dots) ---
function PulsingMarker({ position, name, onClick }) {
  const meshRef = useRef();
  const [hovered, setHover] = useState(false);
  
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const scale = 1 + Math.sin(time * 4) * 0.2; 
    if (meshRef.current) {
      meshRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <group position={position}>
      <mesh 
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); onClick(name); }}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial 
          color={hovered ? "orange" : "#ff0000"} 
          emissive="#ff0000" 
          emissiveIntensity={2} 
        />
      </mesh>
      {/* Floating Label */}
      <Html position={[0, 1.5, 0]} center distanceFactor={15}>
        <div className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-md whitespace-nowrap">
          ⚠ {name}
        </div>
      </Html>
    </group>
  );
}

// --- 3. THE FARM TERRAIN (The Drone View Image) ---
function Terrain({ mode, onPestClick }) {
  // Use a REAL aerial drone shot here
  const texture = useLoader(THREE.TextureLoader, 'https://images.unsplash.com/photo-1560493676-04071c5f467b?q=80&w=1974&auto=format&fit=crop');

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
        <planeGeometry args={[20, 20, 128, 128]} />
        <meshStandardMaterial 
          map={texture}
          color={mode === 'health' ? '#ff4444' : 'white'} 
          displacementMap={texture}
          displacementScale={2.5}
          roughness={0.9}
        />
      </mesh>
      
      {/* Markers placed specifically on this image's fields */}
      <PulsingMarker position={[3, 0.5, 3]} name="Armyworm" onClick={onPestClick} />
      <PulsingMarker position={[-4, 1, -2]} name="Stem Borer" onClick={onPestClick} />
      <PulsingMarker position={[0, 0, -5]} name="Locust" onClick={onPestClick} />
    </group>
  );
}

// --- 4. MAIN EXPORT ---
export default function FarmMap() {
  const [viewMode, setViewMode] = useState('standard');
  const [selectedPest, setSelectedPest] = useState(null);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      
      {/* THE DRONE HUD OVERLAY */}
      <DroneHUD />

      {/* VIEW MODE TOGGLE (Floating Top Center) */}
      <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-50 flex gap-2">
          <button 
            onClick={() => setViewMode('standard')}
            className={`px-4 py-1 rounded-full text-xs font-bold border ${viewMode === 'standard' ? 'bg-white text-black border-white' : 'bg-black/50 text-white border-white/50'}`}
          >
            RGB
          </button>
          <button 
            onClick={() => setViewMode('health')}
            className={`px-4 py-1 rounded-full text-xs font-bold border ${viewMode === 'health' ? 'bg-red-600 text-white border-red-600' : 'bg-black/50 text-white border-white/50'}`}
          >
            NDVI
          </button>
      </div>

      {/* PEST ALERT POPUP */}
      {selectedPest && (
        <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 z-50 bg-black/90 text-white p-5 rounded-lg border border-red-500 flex flex-col items-center w-64 backdrop-blur-md">
          <h2 className="text-red-500 font-bold uppercase tracking-widest text-sm mb-1">Alert Triggered</h2>
          <div className="text-2xl font-bold mb-2">{selectedPest}</div>
          <button 
            onClick={() => setSelectedPest(null)}
            className="text-xs bg-white text-black px-4 py-2 rounded hover:bg-gray-200"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* 3D SCENE */}
      <Canvas shadows camera={{ position: [0, 8, 8], fov: 45 }}>
        <Sky sunPosition={[100, 20, 100]} />
        <Environment preset="city" />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 20, 5]} intensity={1.5} castShadow />
        
        {/* Controls - Restricted slightly to keep the "Drone" feel */}
        <OrbitControls 
          maxPolarAngle={Math.PI / 2.2} 
          minDistance={5} 
          maxDistance={30}
          enablePan={true}
        />
        
        <Terrain mode={viewMode} onPestClick={setSelectedPest} />
        <fog attach="fog" args={['#000000', 5, 50]} />
      </Canvas>
    </div>
  );
}