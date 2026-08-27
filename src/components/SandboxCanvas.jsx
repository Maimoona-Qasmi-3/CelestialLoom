import React, { useRef, useEffect, useState } from 'react';
import { Vector } from '../physics/Vector';
import { synth } from '../audio/Synth';

export default function SandboxCanvas({
  sim,
  isPaused,
  selectedBody,
  setSelectedBody,
  spawnMass,
  spawnRadius,
  spawnColor,
  spawnFixed,
  spawnName,
  cameraZoom,
  setCameraZoom,
  lockedBodyId,
  setLockedBodyId,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Interaction States
  const [cameraOffset, setCameraOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [launchStart, setLaunchStart] = useState(null); // {x, y} in simulation space
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 }); // {x, y} in screen space
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [stars, setStars] = useState([]); // Parallax stars background

  const stateRef = useRef({
    cameraOffset,
    zoom: cameraZoom,
    lockedBodyId,
  });

  // Keep stateRef in sync for rendering loop closure
  useEffect(() => {
    stateRef.current = {
      cameraOffset,
      zoom: cameraZoom,
      lockedBodyId,
    };
  }, [cameraOffset, cameraZoom, lockedBodyId]);

  // Generate random static background stars
  useEffect(() => {
    const starList = [];
    const count = 150;
    for (let i = 0; i < count; i++) {
      starList.push({
        x: Math.random() * 3000 - 1500, // Large field for camera panning
        y: Math.random() * 3000 - 1500,
        size: 0.5 + Math.random() * 1.8,
        brightness: 0.3 + Math.random() * 0.7,
        speed: 0.1 + Math.random() * 0.4, // Parallax depth factor
      });
    }
    setStars(starList);
  }, []);

  // Handle canvas resizing
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current || !canvasRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      setDimensions({ width: clientWidth, height: clientHeight });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Physics and Animation Loop
  useEffect(() => {
    let animationId;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const renderLoop = () => {
      // 1. Update Physics
      sim.update(isPaused);

      const { width, height } = dimensions;
      const { cameraOffset: offset, zoom, lockedBodyId: lockedId } = stateRef.current;

      // 2. Camera Lock-on Logic
      let currentOffset = { ...offset };
      if (lockedId) {
        const lockedBody = sim.bodies.find((b) => b.id === lockedId);
        if (lockedBody) {
          // Calculate offset needed to keep lockedBody centered
          // ScreenCenter = (BodyPos + Offset) * Zoom + ScreenCenterOffset
          // BodyPos + Offset = 0 (relative to center) => Offset = -BodyPos
          currentOffset = {
            x: -lockedBody.pos.x,
            y: -lockedBody.pos.y,
          };
          // Quietly update state so it doesn't stutter
          setCameraOffset(currentOffset);
        } else {
          // Body got destroyed, break camera lock
          setLockedBodyId(null);
        }
      }

      // Coordinates conversion helper inside render context
      const toScreen = (x, y) => {
        return {
          x: (x + currentOffset.x) * zoom + width / 2,
          y: (y + currentOffset.y) * zoom + height / 2,
        };
      };

      // 3. Clear Screen
      ctx.fillStyle = '#020617'; // Tailwind slate-950
      ctx.fillRect(0, 0, width, height);

      // 4. Draw Parallax Stars Background
      ctx.fillStyle = '#ffffff';
      stars.forEach((star) => {
        // Apply parallax: scroll stars slower than panning offset
        const sx = ((star.x + currentOffset.x * star.speed) * zoom + width / 2) % width;
        const sy = ((star.y + currentOffset.y * star.speed) * zoom + height / 2) % height;
        
        // Wrap coordinates to keep stars on screen
        const finalX = sx < 0 ? sx + width : sx;
        const finalY = sy < 0 ? sy + height : sy;

        ctx.globalAlpha = star.brightness * (0.7 + 0.3 * Math.sin(Date.now() * 0.001 * star.size));
        ctx.fillRect(finalX, finalY, star.size, star.size);
      });
      ctx.globalAlpha = 1.0;

      // 5. Draw Space-Time Grid Warping
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.08)'; // Indigo lines
      ctx.lineWidth = 1;
      
      const gridSpacing = 60;
      // Convert screen viewport borders back to simulation coordinates
      const simLeft = (-width / 2) / zoom - currentOffset.x;
      const simRight = (width / 2) / zoom - currentOffset.x;
      const simTop = (-height / 2) / zoom - currentOffset.y;
      const simBottom = (height / 2) / zoom - currentOffset.y;

      const startGridX = Math.floor(simLeft / gridSpacing) * gridSpacing - gridSpacing;
      const endGridX = Math.ceil(simRight / gridSpacing) * gridSpacing + gridSpacing;
      const startGridY = Math.floor(simTop / gridSpacing) * gridSpacing - gridSpacing;
      const endGridY = Math.ceil(simBottom / gridSpacing) * gridSpacing + gridSpacing;

      // Warps a standard coordinate using General Relativity potential representation
      const warpPoint = (x, y) => {
        let wx = x;
        let wy = y;
        sim.bodies.forEach((b) => {
          const dx = b.pos.x - x;
          const dy = b.pos.y - y;
          const distSq = dx * dx + dy * dy;
          const maxInfluence = 500 * 500; // Only warp grid near masses
          
          if (distSq < maxInfluence) {
            const dist = Math.sqrt(distSq) + 25; // Softening to prevent extreme warping
            // Warp pulling strength proportional to mass, drops with distance
            const pull = Math.min(dist * 0.48, (b.mass * 2.2) / (dist * 0.05 + 1.2));
            wx += (dx / dist) * pull;
            wy += (dy / dist) * pull;
          }
        });
        return { x: wx, y: wy };
      };

      // Draw vertical lines
      for (let x = startGridX; x <= endGridX; x += gridSpacing) {
        ctx.beginPath();
        let first = true;
        // Step through grid points to make them curves
        const stepSize = 20;
        for (let y = startGridY; y <= endGridY + stepSize; y += stepSize) {
          const warped = warpPoint(x, y);
          const screenPt = toScreen(warped.x, warped.y);
          if (first) {
            ctx.moveTo(screenPt.x, screenPt.y);
            first = false;
          } else {
            ctx.lineTo(screenPt.x, screenPt.y);
          }
        }
        ctx.stroke();
      }

      // Draw horizontal lines
      for (let y = startGridY; y <= endGridY; y += gridSpacing) {
        ctx.beginPath();
        let first = true;
        const stepSize = 20;
        for (let x = startGridX; x <= endGridX + stepSize; x += stepSize) {
          const warped = warpPoint(x, y);
          const screenPt = toScreen(warped.x, warped.y);
          if (first) {
            ctx.moveTo(screenPt.x, screenPt.y);
            first = false;
          } else {
            ctx.lineTo(screenPt.x, screenPt.y);
          }
        }
        ctx.stroke();
      }

      // 6. Draw Orbit Trails
      ctx.lineWidth = 1.5;
      sim.bodies.forEach((body) => {
        if (body.trail.length < 2) return;
        ctx.beginPath();
        
        const firstPt = toScreen(body.trail[0].x, body.trail[0].y);
        ctx.moveTo(firstPt.x, firstPt.y);

        // Gradient color for fading trails
        for (let idx = 1; idx < body.trail.length; idx++) {
          const pt = toScreen(body.trail[idx].x, body.trail[idx].y);
          ctx.lineTo(pt.x, pt.y);
        }

        ctx.strokeStyle = body.color;
        // Add subtle neon glow
        ctx.shadowBlur = 6;
        ctx.shadowColor = body.color;
        ctx.globalAlpha = 0.45;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0; // Reset glow
      });

      // 7. Draw Collision Particles (Sparks)
      sim.particles.forEach((p) => {
        const screenPt = toScreen(p.pos.x, p.pos.y);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(screenPt.x, screenPt.y, p.size * zoom, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      // 8. Draw Celestial Bodies (Planets/Stars)
      sim.bodies.forEach((body) => {
        const screenPt = toScreen(body.pos.x, body.pos.y);
        const radius = Math.max(1.5, body.radius * zoom);

        // Highlight selection
        if (selectedBody && selectedBody.id === body.id) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 12;
          ctx.shadowColor = '#ffffff';
        }

        // Draw radial gradient sphere
        const grad = ctx.createRadialGradient(
          screenPt.x - radius * 0.25,
          screenPt.y - radius * 0.25,
          radius * 0.05,
          screenPt.x,
          screenPt.y,
          radius
        );

        if (body.name === 'Sun') {
          // Sun: Pulsing Corona & Dynamic Solar Flares
          const time = Date.now();
          const coronaRamp = 1.0 + 0.06 * Math.sin(time * 0.0035);
          
          // Draw Corona Glow behind Sun
          const coronaGrad = ctx.createRadialGradient(
            screenPt.x, screenPt.y, radius * 0.7,
            screenPt.x, screenPt.y, radius * 2.8 * coronaRamp
          );
          coronaGrad.addColorStop(0, 'rgba(253, 224, 71, 0.45)'); // Yellow
          coronaGrad.addColorStop(0.3, 'rgba(249, 115, 22, 0.2)'); // Orange
          coronaGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');      // Fade out
          
          ctx.fillStyle = coronaGrad;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius * 2.8 * coronaRamp, 0, Math.PI * 2);
          ctx.fill();

          // Draw Rotating Solar Flares
          ctx.save();
          ctx.translate(screenPt.x, screenPt.y);
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.3)';
          ctx.lineWidth = 1.5 * zoom;
          const flareRotation = time * 0.0004;
          for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI / 4) + flareRotation;
            const flareLen = radius * (1.15 + 0.22 * Math.sin(time * 0.003 + i * 2.5));
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * radius * 0.8, Math.sin(angle) * radius * 0.8);
            ctx.lineTo(Math.cos(angle) * flareLen, Math.sin(angle) * flareLen);
            ctx.stroke();
          }
          ctx.restore();

          // Main Sun core (brilliant white-yellow gradient)
          const sunGrad = ctx.createRadialGradient(
            screenPt.x - radius * 0.15, screenPt.y - radius * 0.15, radius * 0.1,
            screenPt.x, screenPt.y, radius
          );
          sunGrad.addColorStop(0, '#ffffff');
          sunGrad.addColorStop(0.3, '#fef08a');
          sunGrad.addColorStop(1, '#eab308');

          ctx.fillStyle = sunGrad;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } 
        else if (body.mass >= 3000) {
          // Black Hole rendering: black center, swirling accretion disk
          // Accretion disk
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#d946ef'; // Magenta neon
          ctx.strokeStyle = 'rgba(217, 70, 239, 0.8)';
          ctx.lineWidth = radius * 0.5;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius * 2.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Black core
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.fill();

          // Core border glow
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        } 
        else if (body.name === 'Earth') {
          // Earth: Atmosphere glow + Landmasses + Clouds
          // Atmosphere Glow
          const atmosphere = ctx.createRadialGradient(
            screenPt.x, screenPt.y, radius * 0.95,
            screenPt.x, screenPt.y, radius * 1.5
          );
          atmosphere.addColorStop(0, 'rgba(59, 130, 246, 0.55)');
          atmosphere.addColorStop(1, 'rgba(59, 130, 246, 0)');
          ctx.fillStyle = atmosphere;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius * 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Earth Sphere Clipping Mask for land/clouds
          ctx.save();
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.clip();

          // Blue ocean base
          ctx.fillStyle = '#1d4ed8';
          ctx.fill();

          // Land continents (Green circles/paths)
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(screenPt.x - radius * 0.3, screenPt.y + radius * 0.25, radius * 0.55, 0, Math.PI * 2);
          ctx.arc(screenPt.x + radius * 0.45, screenPt.y - radius * 0.35, radius * 0.45, 0, Math.PI * 2);
          ctx.arc(screenPt.x + radius * 0.2, screenPt.y + radius * 0.5, radius * 0.3, 0, Math.PI * 2);
          ctx.fill();

          // White swirling clouds
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.beginPath();
          ctx.ellipse(screenPt.x - radius * 0.1, screenPt.y - radius * 0.2, radius * 0.9, radius * 0.14, Math.PI / 10, 0, Math.PI * 2);
          ctx.ellipse(screenPt.x + radius * 0.2, screenPt.y + radius * 0.3, radius * 0.7, radius * 0.1, -Math.PI / 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        } 
        else if (body.name === 'Jupiter') {
          // Jupiter: Striped Gas Bands + Great Red Spot
          ctx.save();
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.clip();

          // Orange Base
          ctx.fillStyle = '#ea580c';
          ctx.fill();

          // Dark brown stripes
          ctx.fillStyle = '#78350f';
          ctx.fillRect(screenPt.x - radius, screenPt.y - radius * 0.42, radius * 2, radius * 0.2);
          ctx.fillRect(screenPt.x - radius, screenPt.y + radius * 0.18, radius * 2, radius * 0.2);

          // Cream stripes
          ctx.fillStyle = '#ffedd5';
          ctx.fillRect(screenPt.x - radius, screenPt.y - radius * 0.1, radius * 2, radius * 0.12);

          // Great Red Spot
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.ellipse(screenPt.x + radius * 0.3, screenPt.y + radius * 0.3, radius * 0.28, radius * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        } 
        else if (body.name === 'Saturn') {
          // Saturn: Planet + Slanted Rings with Cassini gap
          // 1. Draw Saturn sphere
          const saturnGrad = ctx.createRadialGradient(
            screenPt.x - radius * 0.2, screenPt.y - radius * 0.2, radius * 0.05,
            screenPt.x, screenPt.y, radius
          );
          saturnGrad.addColorStop(0, '#fef08a');
          saturnGrad.addColorStop(0.3, '#fde047');
          saturnGrad.addColorStop(1, '#ca8a04');

          ctx.fillStyle = saturnGrad;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.fill();

          // 2. Draw slanted concentric rings overlay
          ctx.save();
          ctx.translate(screenPt.x, screenPt.y);
          ctx.rotate(-Math.PI / 8); // Slant by 22.5 degrees

          // Outer A-Ring
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.45)'; // Amber gold dust
          ctx.lineWidth = radius * 0.28;
          ctx.beginPath();
          ctx.ellipse(0, 0, radius * 2.1, radius * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Cassini Division (draw a thin empty gap matching the background black)
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
          ctx.lineWidth = radius * 0.06;
          ctx.beginPath();
          ctx.ellipse(0, 0, radius * 1.86, radius * 0.37, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Inner B-Ring
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)'; // Silver cream dust
          ctx.lineWidth = radius * 0.22;
          ctx.beginPath();
          ctx.ellipse(0, 0, radius * 1.68, radius * 0.33, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
        } 
        else if (body.name === 'Moon' || body.name === 'Io') {
          // Moon & Io: Crater details
          ctx.save();
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.clip();

          // Base gradient
          const moonGrad = ctx.createRadialGradient(
            screenPt.x - radius * 0.2, screenPt.y - radius * 0.2, radius * 0.05,
            screenPt.x, screenPt.y, radius
          );
          moonGrad.addColorStop(0, '#ffffff');
          moonGrad.addColorStop(0.3, body.color);
          moonGrad.addColorStop(1, '#0f172a');
          
          ctx.fillStyle = moonGrad;
          ctx.fill();

          // Craters overlay
          ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
          ctx.beginPath();
          ctx.arc(screenPt.x - radius * 0.3, screenPt.y - radius * 0.2, radius * 0.22, 0, Math.PI * 2);
          ctx.arc(screenPt.x + radius * 0.2, screenPt.y + radius * 0.4, radius * 0.18, 0, Math.PI * 2);
          ctx.arc(screenPt.x + radius * 0.4, screenPt.y - radius * 0.35, radius * 0.14, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        } 
        else {
          // Standard star or planet
          grad.addColorStop(0, '#ffffff'); // Glare center
          grad.addColorStop(0.25, body.color);
          grad.addColorStop(1, '#020617'); // Dark shadowed rim

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(screenPt.x, screenPt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Reset highlight shadows
        ctx.shadowBlur = 0;
      });

      // 9. Draw Creator Launch Line Vector
      if (launchStart) {
        // Convert screen coordinates of mouse to sim space
        const mouseSim = toSim(mousePos.x, mousePos.y);

        // Vector values
        const launchVec = {
          x: (launchStart.x - mouseSim.x) * 0.08,
          y: (launchStart.y - mouseSim.y) * 0.08,
        };

        const startScreen = toScreen(launchStart.x, launchStart.y);
        
        // Draw launch preview indicator
        const previewRadius = Math.max(2, spawnRadius * zoom);
        ctx.fillStyle = spawnColor;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(startScreen.x, startScreen.y, previewRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Draw elastic band line
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(startScreen.x, startScreen.y);
        ctx.lineTo(mousePos.x, mousePos.y);
        ctx.stroke();
        ctx.setLineDash([]); // Reset dash

        // Draw velocity arrowhead
        const angle = Math.atan2(mousePos.y - startScreen.y, mousePos.x - startScreen.x);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(mousePos.x, mousePos.y);
        ctx.lineTo(
          mousePos.x - 12 * Math.cos(angle - Math.PI / 6),
          mousePos.y - 12 * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          mousePos.x - 12 * Math.cos(angle + Math.PI / 6),
          mousePos.y - 12 * Math.sin(angle + Math.PI / 6)
        );
        ctx.fill();

        // Print velocity details on screen
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px monospace';
        const speed = Math.sqrt(launchVec.x * launchVec.x + launchVec.y * launchVec.y).toFixed(2);
        ctx.fillText(
          `v: ${speed} km/s (vx: ${launchVec.x.toFixed(2)}, vy: ${launchVec.y.toFixed(2)})`,
          mousePos.x + 15,
          mousePos.y + 5
        );
      }

      animationId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => cancelAnimationFrame(animationId);
  }, [dimensions, sim, isPaused, stars, spawnRadius, spawnColor, selectedBody]);

  // Coordinate screen to simulation translator
  const toSim = (screenX, screenY) => {
    const { width, height } = dimensions;
    const { cameraOffset: offset, zoom } = stateRef.current;
    return {
      x: (screenX - width / 2) / zoom - offset.x,
      y: (screenY - height / 2) / zoom - offset.y,
    };
  };

  // Mouse Handlers
  const handleMouseDown = (e) => {
    // Enable audio context on click
    synth.resume();

    const rect = canvasRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    
    // Right click (button 2) or middle click (button 1) triggers Panning
    if (e.button === 2 || e.button === 1 || e.shiftKey) {
      setIsPanning(true);
      setPanStart({ x: screenX - cameraOffset.x * cameraZoom, y: screenY - cameraOffset.y * cameraZoom });
      e.preventDefault();
      return;
    }

    // Left click
    if (e.button === 0) {
      const clickSim = toSim(screenX, screenY);
      
      // Check if clicking on an existing body to select it
      let clickedBody = null;
      for (let i = 0; i < sim.bodies.length; i++) {
        const body = sim.bodies[i];
        const dist = body.pos.dist(new Vector(clickSim.x, clickSim.y));
        if (dist <= body.radius + 12 / cameraZoom) {
          clickedBody = body;
          break;
        }
      }

      if (clickedBody) {
        setSelectedBody(clickedBody);
        // Do not trigger launch drag if we clicked a body
        return;
      }

      // If clicked empty space, clear selection and begin launch drag
      setSelectedBody(null);
      setLockedBodyId(null);
      setLaunchStart(clickSim);
      setMousePos({ x: screenX, y: screenY });
    }
  };

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    setMousePos({ x: screenX, y: screenY });

    if (isPanning) {
      setLockedBodyId(null); // Break camera lock on manual pan
      setCameraOffset({
        x: (screenX - panStart.x) / cameraZoom,
        y: (screenY - panStart.y) / cameraZoom,
      });
    }
  };

  const handleMouseUp = (e) => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (launchStart) {
      const rect = canvasRef.current.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const endSim = toSim(screenX, screenY);

      // Launch vector: force goes in reverse direction of drag (like slingshot!)
      const vx = (launchStart.x - endSim.x) * 0.08;
      const vy = (launchStart.y - endSim.y) * 0.08;

      // Spawn the new planet
      const newBody = sim.addBody({
        name: spawnName || `Planet ${sim.bodies.length + 1}`,
        pos: new Vector(launchStart.x, launchStart.y),
        vel: new Vector(vx, vy),
        mass: spawnMass,
        radius: spawnRadius,
        color: spawnColor,
        fixed: spawnFixed,
      });

      // Select newly spawned body
      setSelectedBody(newBody);

      setLaunchStart(null);
      
      // Play spawn audio chime
      synth.playSpawnChime(spawnMass);
    }
  };

  // Zoom control
  const handleWheel = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Zoom factor scaling
    const zoomIntensity = 0.08;
    const scrollDelta = e.deltaY < 0 ? 1 : -1;
    const zoomFactor = Math.exp(scrollDelta * zoomIntensity);
    
    const newZoom = Math.min(15, Math.max(0.08, cameraZoom * zoomFactor));

    // Calculate zoom focal point offset adjustments
    // Keeps the zoom centered on the mouse pointer location
    const simMouse = toSim(mouseX, mouseY);
    
    setCameraZoom(newZoom);
    
    if (!lockedBodyId) {
      setCameraOffset({
        x: mouseX / newZoom - (simMouse.x + dimensions.width / (2 * newZoom)) - cameraOffset.x + cameraOffset.x,
        y: mouseY / newZoom - (simMouse.y + dimensions.height / (2 * newZoom)) - cameraOffset.y + cameraOffset.y,
      });
      // Simplified:
      setCameraOffset({
        x: mouseX / newZoom - simMouse.x - dimensions.width / 2 / newZoom,
        y: mouseY / newZoom - simMouse.y - dimensions.height / 2 / newZoom,
      });
    }
  };

  const handleContextMenu = (e) => {
    e.preventDefault(); // Disable browser right-click menu
  };

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full relative cursor-crosshair overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={handleContextMenu}
        className="block"
      />

      {/* Floating Canvas UI hints */}
      <div className="absolute top-4 left-4 pointer-events-none select-none glass-panel p-3 rounded-lg text-xs text-slate-400 space-y-1">
        <div className="text-indigo-400 font-semibold mb-1">Navigation controls:</div>
        <div>🛰️ <span className="font-medium text-slate-300">Click & Drag:</span> Slingshot launch bodies</div>
        <div>🌌 <span className="font-medium text-slate-300">Scroll:</span> Zoom in / out</div>
        <div>🖐️ <span className="font-medium text-slate-300">Shift + Drag / Right-click:</span> Pan camera</div>
      </div>
    </div>
  );
}
