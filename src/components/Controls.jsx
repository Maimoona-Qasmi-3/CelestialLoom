import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Crosshair, 
  Sparkles,
  Zap,
  Globe,
  Anchor,
  Settings
} from 'lucide-react';
import { synth } from '../audio/Synth';

export default function Controls({
  sim,
  isPaused,
  setIsPaused,
  selectedBody,
  setSelectedBody,
  spawnMass,
  setSpawnMass,
  spawnRadius,
  setSpawnRadius,
  spawnColor,
  setSpawnColor,
  spawnFixed,
  setSpawnFixed,
  spawnName,
  setSpawnName,
  setCameraZoom,
  setCameraOffset,
  lockedBodyId,
  setLockedBodyId,
}) {
  const [speedFactor, setSpeedFactor] = useState(sim.speedFactor);
  const [gravityG, setGravityG] = useState(sim.G);
  const [collisionMode, setCollisionMode] = useState(sim.collisionMode);
  const [isMuted, setIsMuted] = useState(synth.muted);
  const [activeTab, setActiveTab] = useState('creator'); // 'creator', 'presets', 'physics'
  const [bodiesList, setBodiesList] = useState([...sim.bodies]);

  // Periodically refresh the list of bodies for details
  useEffect(() => {
    const interval = setInterval(() => {
      setBodiesList([...sim.bodies]);
    }, 150);
    return () => clearInterval(interval);
  }, [sim]);

  // Creator Quick Presets
  const creatorPresets = [
    { name: 'Asteroid', mass: 4, radius: 3.5, color: '#64748b', fixed: false },
    { name: 'Planet', mass: 150, radius: 8, color: '#38bdf8', fixed: false },
    { name: 'Gas Giant', mass: 1000, radius: 15, color: '#f97316', fixed: false },
    { name: 'Star', mass: 4000, radius: 24, color: '#fbbf24', fixed: false },
    { name: 'Black Hole', mass: 15000, radius: 8, color: '#ec4899', fixed: true },
  ];

  const handleApplyCreatorPreset = (p) => {
    setSpawnName(p.name);
    setSpawnMass(p.mass);
    setSpawnRadius(p.radius);
    setSpawnColor(p.color);
    setSpawnFixed(p.fixed);
  };

  const handleLoadPreset = (presetName) => {
    // Reset camera zoom/offset
    setCameraZoom(1);
    setCameraOffset({ x: 0, y: 0 });
    setSelectedBody(null);
    setLockedBodyId(null);
    
    // Canvas sizing (default fallback, App.jsx handles dynamic size)
    const w = window.innerWidth;
    const h = window.innerHeight;
    sim.loadPreset(presetName, w, h);
    
    // Sync React slider states with preset settings
    setGravityG(sim.G);
    setSpeedFactor(sim.speedFactor);
    setCollisionMode(sim.collisionMode);
    
    // Resume audio context
    synth.resume();
  };

  const handleClear = () => {
    sim.clear();
    setSelectedBody(null);
    setLockedBodyId(null);
  };

  const handleToggleMute = () => {
    const muted = synth.toggleMute();
    setIsMuted(muted);
  };

  const handleSpeedChange = (val) => {
    const factor = parseFloat(val);
    setSpeedFactor(factor);
    sim.speedFactor = factor;
  };

  const handleGravityChange = (val) => {
    const g = parseFloat(val);
    setGravityG(g);
    sim.G = g;
  };

  const handleCollisionChange = (val) => {
    setCollisionMode(val);
    sim.collisionMode = val;
  };

  const handleFocusBody = (body) => {
    setLockedBodyId(body.id);
    setSelectedBody(body);
  };

  const handleDeleteBody = (bodyId) => {
    sim.bodies = sim.bodies.filter(b => b.id !== bodyId);
    if (selectedBody && selectedBody.id === bodyId) {
      setSelectedBody(null);
    }
    if (lockedBodyId === bodyId) {
      setLockedBodyId(null);
    }
  };

  // Color Swatches
  const colorSwatches = [
    '#f43f5e', // Rose Red
    '#fb923c', // Orange
    '#fbbf24', // Gold
    '#34d399', // Emerald Green
    '#22d3ee', // Cyan Blue
    '#6366f1', // Indigo Purple
    '#d946ef', // Neon Magenta
    '#64748b', // Slate Gray
  ];

  return (
    <div className="w-80 h-full glass-panel border-l border-slate-800 text-slate-200 flex flex-col z-10 select-none shadow-2xl">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/20">
        <div>
          <h1 className="text-xl font-bold tracking-wider bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-500 bg-clip-text text-transparent glow-text-indigo">
            CelestialLoom
          </h1>
          <p className="text-[10px] text-slate-400 tracking-widest uppercase">Gravity Simulation</p>
        </div>
        
        {/* Audio / Mute controls */}
        <button
          onClick={handleToggleMute}
          className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
          title={isMuted ? "Unmute soundscapes" : "Mute soundscapes"}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-500 animate-pulse" /> : <Volume2 className="w-4 h-4 text-indigo-400" />}
        </button>
      </div>

      {/* Main Simulation Controls */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/40 grid grid-cols-3 gap-2">
        <button
          onClick={() => setIsPaused(!isPaused)}
          className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 font-semibold text-xs border transition-all ${
            isPaused 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
              : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20'
          }`}
        >
          {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          {isPaused ? 'Resume' : 'Pause'}
        </button>

        <button
          onClick={() => sim.update(false)} // Force 1 frame step
          disabled={!isPaused}
          className="py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 font-semibold text-xs bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title="Advance single frame"
        >
          <RotateCcw className="w-3.5 h-3.5 rotate-180" />
          Step
        </button>

        <button
          onClick={handleClear}
          className="py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 font-semibold text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 text-xs bg-slate-950/20">
        <button
          onClick={() => setActiveTab('creator')}
          className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${
            activeTab === 'creator'
              ? 'border-indigo-500 text-white bg-slate-900/40'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Creator
        </button>
        <button
          onClick={() => setActiveTab('presets')}
          className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${
            activeTab === 'presets'
              ? 'border-indigo-500 text-white bg-slate-900/40'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Orbits
        </button>
        <button
          onClick={() => setActiveTab('physics')}
          className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${
            activeTab === 'physics'
              ? 'border-indigo-500 text-white bg-slate-900/40'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Physics
        </button>
        <button
          onClick={() => setActiveTab('learn')}
          className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${
            activeTab === 'learn'
              ? 'border-indigo-500 text-white bg-slate-900/40'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Learn
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        
        {/* TAB 1: CREATOR */}
        {activeTab === 'creator' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Quick Presets */}
            <div>
              <label className="text-[10px] tracking-wider text-slate-400 uppercase font-semibold block mb-2">Spawner Preset</label>
              <div className="flex flex-wrap gap-1">
                {creatorPresets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => handleApplyCreatorPreset(preset)}
                    className="px-2 py-1 text-[10px] bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 rounded transition-colors text-slate-300"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Settings */}
            <div className="space-y-3 bg-slate-950/30 p-3 rounded-lg border border-slate-900">
              {/* Name */}
              <div>
                <label className="text-[10px] tracking-wider text-slate-400 uppercase block mb-1">Body Name</label>
                <input
                  type="text"
                  value={spawnName}
                  onChange={(e) => setSpawnName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Mass */}
              <div>
                <div className="flex justify-between text-[10px] tracking-wider text-slate-400 uppercase mb-1">
                  <span>Mass</span>
                  <span className="text-indigo-400 font-mono">{spawnMass.toLocaleString()} kg</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="16000"
                  step="1"
                  value={spawnMass}
                  onChange={(e) => {
                    const m = parseInt(e.target.value);
                    setSpawnMass(m);
                    // Dynamically approximate clean radius for standard planets
                    if (m <= 300) setSpawnRadius(Math.max(3, Math.round(Math.pow(m, 1/3) * 1.5)));
                    else if (m <= 3000) setSpawnRadius(Math.round(Math.pow(m, 1/3) * 1.2));
                    else setSpawnRadius(Math.round(Math.pow(m, 1/3) * 0.9));
                  }}
                  className="w-full accent-indigo-500 bg-slate-900 cursor-pointer h-1.5 rounded-lg appearance-none"
                />
              </div>

              {/* Radius */}
              <div>
                <div className="flex justify-between text-[10px] tracking-wider text-slate-400 uppercase mb-1">
                  <span>Radius / Size</span>
                  <span className="text-indigo-400 font-mono">{spawnRadius} px</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="50"
                  step="1"
                  value={spawnRadius}
                  onChange={(e) => setSpawnRadius(parseInt(e.target.value))}
                  className="w-full accent-indigo-500 bg-slate-900 cursor-pointer h-1.5 rounded-lg appearance-none"
                />
              </div>

              {/* Fixed Position Toggle */}
              <div className="flex items-center justify-between py-1 border-t border-slate-800/40">
                <span className="text-[10px] tracking-wider text-slate-400 uppercase">Fixed (Anchor Star)</span>
                <input
                  type="checkbox"
                  checked={spawnFixed}
                  onChange={(e) => setSpawnFixed(e.target.checked)}
                  className="w-4 h-4 bg-slate-900 accent-indigo-500 rounded border-slate-800 text-indigo-500 cursor-pointer focus:ring-0"
                />
              </div>

              {/* Color Swatches */}
              <div>
                <label className="text-[10px] tracking-wider text-slate-400 uppercase block mb-2">Appearance Color</label>
                <div className="grid grid-cols-8 gap-1.5">
                  {colorSwatches.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSpawnColor(color)}
                      style={{ backgroundColor: color }}
                      className={`h-6 rounded-full border transition-all ${
                        spawnColor === color 
                          ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.4)]' 
                          : 'border-transparent hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORBIT PRESETS */}
        {activeTab === 'presets' && (
          <div className="space-y-3.5 animate-fadeIn">
            <div>
              <h3 className="text-xs font-semibold text-indigo-400 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Simulation Choreographies
              </h3>
              <p className="text-[10px] text-slate-400 mb-3 leading-relaxed">
                Load preset configurations demonstrating beautiful stable orbits, chaotic dynamics, and galactic physics.
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => handleLoadPreset('solar-system')}
                className="w-full p-3 text-left glass-panel glass-panel-hover rounded-lg border border-slate-800 hover:border-indigo-500/40 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">Stable Solar System</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Central star with 3 orbiting planets.</div>
                </div>
                <Globe className="w-4 h-4 text-cyan-400" />
              </button>

              <button
                onClick={() => handleLoadPreset('binary-star')}
                className="w-full p-3 text-left glass-panel glass-panel-hover rounded-lg border border-slate-800 hover:border-indigo-500/40 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">Kepler Binary System</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Two equal-mass stars in orbital balance.</div>
                </div>
                <Zap className="w-4 h-4 text-purple-400" />
              </button>

              <button
                onClick={() => handleLoadPreset('figure-eight')}
                className="w-full p-3 text-left glass-panel glass-panel-hover rounded-lg border border-slate-800 hover:border-indigo-500/40 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">Figure-Eight 3-Body</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Perfect periodic solution of three masses.</div>
                </div>
                <RotateCcw className="w-4 h-4 text-emerald-400" />
              </button>

              <button
                onClick={() => handleLoadPreset('galaxy-collision')}
                className="w-full p-3 text-left glass-panel glass-panel-hover rounded-lg border border-slate-800 hover:border-indigo-500/40 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">Galaxy Merger</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Two massive cores with swirling dust debris.</div>
                </div>
                <Sparkles className="w-4 h-4 text-rose-400" />
              </button>

              <button
                onClick={() => handleLoadPreset('black-hole')}
                className="w-full p-3 text-left glass-panel glass-panel-hover rounded-lg border border-slate-800 hover:border-indigo-500/40 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">Black Hole Accretion Vortex</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Singularity warping grid with high-speed orbit rings.</div>
                </div>
                <Anchor className="w-4 h-4 text-fuchsia-400" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: PHYSICS PARAMETERS */}
        {activeTab === 'physics' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Gravity constant */}
            <div>
              <div className="flex justify-between text-[10px] tracking-wider text-slate-400 uppercase mb-1">
                <span>Gravitational Strength (G)</span>
                <span className="text-indigo-400 font-mono">{gravityG.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="2.5"
                step="0.05"
                value={gravityG}
                onChange={(e) => handleGravityChange(e.target.value)}
                className="w-full accent-indigo-500 bg-slate-900 cursor-pointer h-1.5 rounded-lg appearance-none"
              />
            </div>

            {/* Simulation speed multiplier */}
            <div>
              <div className="flex justify-between text-[10px] tracking-wider text-slate-400 uppercase mb-1">
                <span>Simulation Warp Speed</span>
                <span className="text-indigo-400 font-mono">{speedFactor.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="4.0"
                step="0.1"
                value={speedFactor}
                onChange={(e) => handleSpeedChange(e.target.value)}
                className="w-full accent-indigo-500 bg-slate-900 cursor-pointer h-1.5 rounded-lg appearance-none"
              />
            </div>

            {/* Collision Rules */}
            <div>
              <label className="text-[10px] tracking-wider text-slate-400 uppercase block mb-1">Collision Boundary Rules</label>
              <select
                value={collisionMode}
                onChange={(e) => handleCollisionChange(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 px-2 py-1.5 rounded text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="merge">Merge & Accumulate Mass</option>
                <option value="bounce">Elastic Kinetic Bounce</option>
                <option value="explode">Total Nebula Explosion</option>
                <option value="none">Ghost Paths (No Collisions)</option>
              </select>
            </div>

            <div className="pt-2 border-t border-slate-800/40 text-[10px] text-slate-500 leading-relaxed space-y-1">
              <div>• G dictates orbital curvature curves.</div>
              <div>• Warp speed applies sub-stepping updates to keep physics stable.</div>
            </div>
          </div>
        )}

        {/* TAB 4: LEARN PHYSICS */}
        {activeTab === 'learn' && (
          <div className="space-y-4 animate-fadeIn">
            <div>
              <h3 className="text-xs font-semibold text-indigo-400 mb-1">Interactive Physics Lab</h3>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Click any card to load an interactive simulation illustrating fundamental concepts of astrophysics and celestial mechanics.
              </p>
            </div>

            <div className="space-y-2">
              {/* Newton Card */}
              <div className="p-3 bg-slate-950/45 border border-slate-900 rounded-lg hover:border-slate-800 transition-all space-y-2 text-xs">
                <div className="flex justify-between items-center font-bold text-slate-200">
                  <span>1. Newton's Gravity Law</span>
                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 px-1 rounded">F = GMm/r²</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Gravitational pull drops off with the square of the distance. Heavy stars attract planets to fall in curved orbits.
                </p>
                <button
                  onClick={() => handleLoadPreset('solar-system')}
                  className="w-full py-1.5 px-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hover:bg-indigo-500/25 text-[10px] font-semibold rounded transition-colors"
                >
                  Load Orbit Demo
                </button>
              </div>

              {/* Kepler Card */}
              <div className="p-3 bg-slate-950/45 border border-slate-900 rounded-lg hover:border-slate-800 transition-all space-y-2 text-xs">
                <div className="flex justify-between items-center font-bold text-slate-200">
                  <span>2. Kepler's Second Law</span>
                  <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1 rounded">Equal Areas</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Planets sweep equal areas in equal times. Orbits are elliptical: they accelerate near the star and decelerate when far away.
                </p>
                <button
                  onClick={() => handleLoadPreset('elliptical-orbit')}
                  className="w-full py-1.5 px-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/25 text-[10px] font-semibold rounded transition-colors"
                >
                  Load Elliptical Demo
                </button>
              </div>

              {/* Lagrange Card */}
              <div className="p-3 bg-slate-950/45 border border-slate-900 rounded-lg hover:border-slate-800 transition-all space-y-2 text-xs">
                <div className="flex justify-between items-center font-bold text-slate-200">
                  <span>3. Lagrange Points</span>
                  <span className="text-[9px] font-mono text-amber-400 bg-amber-500/10 px-1 rounded">L4 & L5 Trojans</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Stable sweet spots where small asteroids (Trojans) lock at 60° angles relative to a planet and sun, orbiting in perfect sync.
                </p>
                <button
                  onClick={() => handleLoadPreset('lagrange-points')}
                  className="w-full py-1.5 px-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-300 hover:bg-amber-500/25 text-[10px] font-semibold rounded transition-colors"
                >
                  Load Trojan Demo
                </button>
              </div>

              {/* General Relativity Card */}
              <div className="p-3 bg-slate-950/45 border border-slate-900 rounded-lg hover:border-slate-800 transition-all space-y-2 text-xs">
                <div className="flex justify-between items-center font-bold text-slate-200">
                  <span>4. Spacetime Curvature</span>
                  <span className="text-[9px] font-mono text-rose-400 bg-rose-500/10 px-1 rounded">Einstein wells</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Matter tells spacetime how to curve; curved spacetime tells matter how to move. Heavy cores severely warp the background grid.
                </p>
                <button
                  onClick={() => handleLoadPreset('black-hole')}
                  className="w-full py-1.5 px-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 hover:bg-rose-500/25 text-[10px] font-semibold rounded transition-colors"
                >
                  Load Curvature Demo
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* INSPECTOR / SELECTED BODY DETAIL PANEL */}
      {selectedBody && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 space-y-3 animate-slideUp">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 truncate pr-2 max-w-[150px]">
              🔍 {selectedBody.name}
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => handleFocusBody(selectedBody)}
                className={`p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-xs border ${
                  lockedBodyId === selectedBody.id 
                    ? 'border-indigo-500 text-indigo-400' 
                    : 'border-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Lock camera to body"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
              
              <button
                onClick={() => {
                  selectedBody.fixed = !selectedBody.fixed;
                  setSelectedBody({ ...selectedBody }); // Force UI refresh
                }}
                className={`p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-xs border ${
                  selectedBody.fixed 
                    ? 'border-amber-500 text-amber-400' 
                    : 'border-slate-800 text-slate-400 hover:text-white'
                }`}
                title={selectedBody.fixed ? "Unanchor body" : "Anchor body"}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => handleDeleteBody(selectedBody.id)}
                className="p-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20"
                title="Destroy body"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10px] bg-slate-950/50 p-2 rounded.5 border border-slate-900 font-mono">
            <div>
              <span className="text-slate-500">Mass:</span>{' '}
              <span className="text-indigo-400">{Math.round(selectedBody.mass)}</span>
            </div>
            <div>
              <span className="text-slate-500">Size:</span>{' '}
              <span className="text-indigo-400">{selectedBody.radius}px</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500">Velocity:</span>{' '}
              <span className="text-indigo-400">
                {selectedBody.fixed ? '0.00' : selectedBody.vel.mag().toFixed(2)} km/s
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bodies List HUD */}
      {!selectedBody && bodiesList.length > 0 && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/20 max-h-[160px] flex flex-col">
          <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase mb-2">
            Active Bodies ({bodiesList.length})
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1 text-[11px]">
            {bodiesList.map((body) => (
              <div 
                key={body.id}
                onClick={() => handleFocusBody(body)}
                className="flex items-center justify-between p-1.5 bg-slate-900/40 hover:bg-slate-900 border border-slate-950 rounded cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-1.5 truncate max-w-[120px]">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: body.color }} />
                  <span className="truncate text-slate-300 font-medium">{body.name}</span>
                </span>
                
                <span className="text-slate-500 text-[10px] font-mono">
                  {body.fixed ? 'fixed' : `M:${Math.round(body.mass)}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
