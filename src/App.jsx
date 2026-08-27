import React, { useState, useEffect, useMemo } from 'react';
import { Simulation } from './physics/Simulation';
import { synth } from './audio/Synth';
import SandboxCanvas from './components/SandboxCanvas';
import Controls from './components/Controls';

export default function App() {
  // Instantiate physics engine once per application lifecycle
  const sim = useMemo(() => new Simulation(), []);

  // Sync React states with simulation parameters
  const [isPaused, setIsPaused] = useState(false);
  const [selectedBody, setSelectedBody] = useState(null);
  const [lockedBodyId, setLockedBodyId] = useState(null);
  const [cameraZoom, setCameraZoom] = useState(1);
  const [cameraOffset, setCameraOffset] = useState({ x: 0, y: 0 });

  // Creator Brush State (Next Spawn properties)
  const [spawnMass, setSpawnMass] = useState(150);
  const [spawnRadius, setSpawnRadius] = useState(8);
  const [spawnColor, setSpawnColor] = useState('#38bdf8'); // Cyan Blue
  const [spawnFixed, setSpawnFixed] = useState(false);
  const [spawnName, setSpawnName] = useState('Planet');

  // Connect Simulation callback hooks to the Synthesizer
  useEffect(() => {
    sim.setEventCallback((type, data) => {
      if (type === 'spawn') {
        synth.playSpawnChime(data.body.mass);
      } else if (type === 'collision') {
        synth.playCollisionChime(data.mode, data.intensity);
      }
    });

    // Populate canvas with solar system preset on initial mount
    const w = window.innerWidth;
    const h = window.innerHeight;
    sim.loadPreset('solar-system', w, h);

    return () => {
      sim.setEventCallback(null);
    };
  }, [sim]);

  return (
    <main className="w-screen h-screen flex bg-slate-950 overflow-hidden relative font-sans text-slate-100">
      {/* 1. Left Viewport - Interactive Gravity Canvas */}
      <section className="flex-1 h-full relative overflow-hidden bg-slate-950">
        <SandboxCanvas
          sim={sim}
          isPaused={isPaused}
          selectedBody={selectedBody}
          setSelectedBody={setSelectedBody}
          spawnMass={spawnMass}
          spawnRadius={spawnRadius}
          spawnColor={spawnColor}
          spawnFixed={spawnFixed}
          spawnName={spawnName}
          cameraZoom={cameraZoom}
          setCameraZoom={setCameraZoom}
          lockedBodyId={lockedBodyId}
          setLockedBodyId={setLockedBodyId}
          cameraOffset={cameraOffset}
          setCameraOffset={setCameraOffset}
        />
        
        {/* Decorative branding elements inside canvas viewport */}
        <div className="absolute top-4 right-4 pointer-events-none select-none text-right">
          <div className="text-[10px] tracking-widest text-slate-500 uppercase font-mono">
            Epoch Orbit Code v2.4
          </div>
          <div className="text-[9px] text-indigo-500 font-mono mt-0.5">
            Physics G-Field Active
          </div>
        </div>
      </section>

      {/* 2. Right Sidebar - Glassmorphism Controls Dashboard */}
      <aside className="h-full bg-slate-950/20 shrink-0">
        <Controls
          sim={sim}
          isPaused={isPaused}
          setIsPaused={setIsPaused}
          selectedBody={selectedBody}
          setSelectedBody={setSelectedBody}
          spawnMass={spawnMass}
          setSpawnMass={setSpawnMass}
          spawnRadius={spawnRadius}
          setSpawnRadius={setSpawnRadius}
          spawnColor={spawnColor}
          setSpawnColor={setSpawnColor}
          spawnFixed={spawnFixed}
          setSpawnFixed={setSpawnFixed}
          spawnName={spawnName}
          setSpawnName={setSpawnName}
          setCameraZoom={setCameraZoom}
          setCameraOffset={setCameraOffset}
          lockedBodyId={lockedBodyId}
          setLockedBodyId={setLockedBodyId}
        />
      </aside>
    </main>
  );
}
