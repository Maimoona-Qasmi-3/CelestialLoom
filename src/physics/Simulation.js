import { Vector } from './Vector';

export class Simulation {
  constructor() {
    this.bodies = [];
    this.particles = [];
    this.G = 0.5; // Gravitational constant
    this.speedFactor = 1; // Speed multiplier for physics updates
    this.collisionMode = 'merge'; // 'merge', 'bounce', 'explode', 'none'
    this.onEvent = null; // Callback for audio/UI events: (type, data)
    this.trailLength = 120; // Number of points in orbits
    this.particleLimit = 400; // Cap particle counts for performance
  }

  // Set event callback (e.g., sound triggers)
  setEventCallback(cb) {
    this.onEvent = cb;
  }

  // Add a new celestial body
  addBody(bodyData) {
    const id = bodyData.id || Math.random().toString(36).substring(2, 9);
    const body = {
      id,
      name: bodyData.name || `Body ${this.bodies.length + 1}`,
      pos: new Vector(bodyData.pos.x, bodyData.pos.y),
      vel: new Vector(bodyData.vel?.x || 0, bodyData.vel?.y || 0),
      acc: new Vector(0, 0),
      mass: bodyData.mass || 100,
      radius: bodyData.radius || 10,
      color: bodyData.color || '#3b82f6',
      fixed: bodyData.fixed || false,
      trail: [],
    };
    this.bodies.push(body);

    if (this.onEvent) {
      this.onEvent('spawn', { body });
    }
    return body;
  }

  // Clear simulation
  clear() {
    this.bodies = [];
    this.particles = [];
  }

  // Load a preset configuration
  loadPreset(presetName, width, height) {
    this.clear();
    const centerX = width / 2;
    const centerY = height / 2;

    switch (presetName) {
      case 'solar-system':
        this.G = 1.0;
        // The Sun (heavy anchor)
        this.addBody({
          name: 'Sun',
          pos: new Vector(centerX, centerY),
          vel: new Vector(0, 0),
          mass: 4000,
          radius: 26,
          color: '#eab308', // Gold / Yellow
          fixed: true,
        });
        // Mercury
        this.addBody({
          name: 'Mercury',
          pos: new Vector(centerX, centerY - 65),
          vel: new Vector(7.84, 0), // v = sqrt(1 * 4000 / 65) ≈ 7.84
          mass: 0.8,
          radius: 2.2,
          color: '#94a3b8',
        });
        // Venus
        this.addBody({
          name: 'Venus',
          pos: new Vector(centerX, centerY - 105),
          vel: new Vector(6.17, 0), // v = sqrt(1 * 4000 / 105) ≈ 6.17
          mass: 6.0,
          radius: 4.5,
          color: '#d97706',
        });
        // Earth
        const earth = this.addBody({
          name: 'Earth',
          pos: new Vector(centerX, centerY - 155),
          vel: new Vector(5.08, 0), // v = sqrt(1 * 4000 / 155) ≈ 5.08
          mass: 10,
          radius: 5.5,
          color: '#2563eb', // Vivid Blue
        });
        // Earth's Moon
        this.addBody({
          name: 'Moon',
          pos: new Vector(centerX, centerY - 155 + 14), // 14px below Earth
          vel: new Vector(5.08 + 0.84, 0), // v_rel = sqrt(1 * 10 / 14) ≈ 0.84, orbit CCW
          mass: 0.08,
          radius: 1.5,
          color: '#cbd5e1',
        });
        // Mars
        this.addBody({
          name: 'Mars',
          pos: new Vector(centerX, centerY - 210),
          vel: new Vector(4.36, 0), // v = sqrt(1 * 4000 / 210) ≈ 4.36
          mass: 1.2,
          radius: 3.5,
          color: '#ef4444',
        });
        // Jupiter
        const jupiter = this.addBody({
          name: 'Jupiter',
          pos: new Vector(centerX, centerY + 285),
          vel: new Vector(-3.74, 0), // v = sqrt(1 * 4000 / 285) ≈ 3.74, orbit opposite side
          mass: 350,
          radius: 14,
          color: '#fb923c',
        });
        // Jupiter's Moon (Io)
        this.addBody({
          name: 'Io',
          pos: new Vector(centerX, centerY + 285 - 24), // 24px above Jupiter
          vel: new Vector(-3.74 - 3.82, 0), // v_rel = sqrt(1 * 350 / 24) ≈ 3.82
          mass: 0.6,
          radius: 1.8,
          color: '#facc15',
        });
        // Saturn
        this.addBody({
          name: 'Saturn',
          pos: new Vector(centerX, centerY - 380),
          vel: new Vector(3.25, 0), // v = sqrt(1 * 4000 / 380) ≈ 3.25
          mass: 100,
          radius: 11,
          color: '#fef08a',
        });
        // Uranus
        this.addBody({
          name: 'Uranus',
          pos: new Vector(centerX, centerY + 460),
          vel: new Vector(-2.95, 0), // v = sqrt(1 * 4000 / 460) ≈ 2.95
          mass: 30,
          radius: 8,
          color: '#a5f3fc',
        });
        // Neptune
        this.addBody({
          name: 'Neptune',
          pos: new Vector(centerX, centerY - 540),
          vel: new Vector(2.72, 0), // v = sqrt(1 * 4000 / 540) ≈ 2.72
          mass: 25,
          radius: 7.5,
          color: '#60a5fa',
        });
        break;

      case 'binary-star':
        this.G = 1.2;
        // Star A
        this.addBody({
          name: 'Kepler-A',
          pos: new Vector(centerX - 100, centerY),
          vel: new Vector(0, -1.8),
          mass: 1000,
          radius: 18,
          color: '#a855f7',
        });
        // Star B
        this.addBody({
          name: 'Kepler-B',
          pos: new Vector(centerX + 100, centerY),
          vel: new Vector(0, 1.8),
          mass: 1000,
          radius: 18,
          color: '#ec4899',
        });
        break;

      case 'figure-eight':
        this.G = 1.5;
        // Classic 3-body figure-eight choreography parameters (normalized)
        // Set coordinates around center
        const m = 1000;
        // Positions
        const x1 = -0.97000436 * 120 + centerX;
        const y1 = 0.24308753 * 120 + centerY;
        const x2 = 0.97000436 * 120 + centerX;
        const y2 = -0.24308753 * 120 + centerY;
        const x3 = centerX;
        const y3 = centerY;

        // Velocities
        const vx3 = -2 * -0.46620531 * 2.8;
        const vy3 = -2 * -0.43236573 * 2.8;
        const vx1 = -0.46620531 * 2.8;
        const vy1 = -0.43236573 * 2.8;
        const vx2 = -0.46620531 * 2.8;
        const vy2 = -0.43236573 * 2.8;

        this.addBody({ name: 'Choreographer 1', pos: new Vector(x1, y1), vel: new Vector(vx1, vy1), mass: m, radius: 10, color: '#34d399' });
        this.addBody({ name: 'Choreographer 2', pos: new Vector(x2, y2), vel: new Vector(vx2, vy2), mass: m, radius: 10, color: '#f43f5e' });
        this.addBody({ name: 'Choreographer 3', pos: new Vector(x3, y3), vel: new Vector(vx3, vy3), mass: m, radius: 10, color: '#60a5fa' });
        break;

      case 'galaxy-collision':
        this.G = 0.2;
        // Core A
        const coreA = this.addBody({
          name: 'Andromeda Core',
          pos: new Vector(centerX - 250, centerY - 80),
          vel: new Vector(1.2, 0.4),
          mass: 1500,
          radius: 16,
          color: '#818cf8',
        });
        // Core B
        const coreB = this.addBody({
          name: 'Milky Way Core',
          pos: new Vector(centerX + 250, centerY + 80),
          vel: new Vector(-1.2, -0.4),
          mass: 1200,
          radius: 14,
          color: '#fb7185',
        });

        // Add small stars orbiting Core A
        this.spawnOrbitingDebris(coreA, 45, 60, 160, '#a5b4fc', 0.8);
        // Add small stars orbiting Core B
        this.spawnOrbitingDebris(coreB, 35, 50, 130, '#fecdd3', -0.8);
        break;

      case 'black-hole':
        this.G = 0.8;
        // Supermassive Black Hole
        const bh = this.addBody({
          name: 'Sagittarius A*',
          pos: new Vector(centerX, centerY),
          vel: new Vector(0, 0),
          mass: 5000,
          radius: 12, // Small radius, huge mass
          color: '#000000',
          fixed: true,
        });
        
        // Spawn ring of debris
        this.spawnOrbitingDebris(bh, 80, 70, 320, '#d946ef', 1.0);
        break;

      case 'elliptical-orbit':
        this.G = 1.0;
        // Sun (central heavy star)
        this.addBody({
          name: 'Sun',
          pos: new Vector(centerX, centerY),
          vel: new Vector(0, 0),
          mass: 3000,
          radius: 24,
          color: '#fbbf24',
          fixed: true,
        });
        // Comet-like body in highly elliptical orbit
        this.addBody({
          name: 'Halley',
          pos: new Vector(centerX, centerY - 80),
          vel: new Vector(2.6, 0), // Circular speed would be ~6.12. Launching slow creates eccentric orbit
          mass: 8,
          radius: 4,
          color: '#38bdf8',
        });
        break;

      case 'lagrange-points':
        this.G = 1.0;
        // Sun
        this.addBody({
          name: 'Sun',
          pos: new Vector(centerX, centerY),
          vel: new Vector(0, 0),
          mass: 4000,
          radius: 26,
          color: '#eab308',
          fixed: true,
        });
        // Earth (heavy secondary planet)
        const d_earth = 200;
        const v_earth = Math.sqrt(1.0 * (4000 + 150) / d_earth); // Circular speed ≈ 4.55
        this.addBody({
          name: 'Earth',
          pos: new Vector(centerX, centerY - d_earth),
          vel: new Vector(v_earth, 0),
          mass: 150,
          radius: 9,
          color: '#2563eb',
        });

        // Lagrange L4 (60 degrees ahead: -90 - 60 = -150 degrees)
        const angleL4 = -Math.PI / 2 - Math.PI / 3;
        const xL4 = centerX + d_earth * Math.cos(angleL4);
        const yL4 = centerY + d_earth * Math.sin(angleL4);
        const vxL4 = -v_earth * Math.sin(angleL4);
        const vyL4 = v_earth * Math.cos(angleL4);
        
        this.addBody({
          name: 'Trojan L4',
          pos: new Vector(xL4, yL4),
          vel: new Vector(vxL4, vyL4),
          mass: 0.1,
          radius: 2,
          color: '#34d399',
        });

        // Lagrange L5 (60 degrees behind: -90 + 60 = -30 degrees)
        const angleL5 = -Math.PI / 2 + Math.PI / 3;
        const xL5 = centerX + d_earth * Math.cos(angleL5);
        const yL5 = centerY + d_earth * Math.sin(angleL5);
        const vxL5 = -v_earth * Math.sin(angleL5);
        const vyL5 = v_earth * Math.cos(angleL5);

        this.addBody({
          name: 'Trojan L5',
          pos: new Vector(xL5, yL5),
          vel: new Vector(vxL5, vyL5),
          mass: 0.1,
          radius: 2,
          color: '#f43f5e',
        });
        break;

      default:
        break;
    }
  }

  // Helper to spawn debris in circular orbits around a massive central body
  spawnOrbitingDebris(centerBody, count, minRadius, maxRadius, color, direction = 1) {
    for (let i = 0; i < count; i++) {
      const radius = minRadius + Math.random() * (maxRadius - minRadius);
      const angle = Math.random() * Math.PI * 2;
      
      // Position offset from central body
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      const pos = centerBody.pos.add(new Vector(dx, dy));

      // Circular orbit velocity: v = sqrt(G * M / r)
      const speed = Math.sqrt((this.G * centerBody.mass) / radius);
      
      // Velocity vector perpendicular to radius vector
      // For clock-wise or counter-clockwise orbits
      const vx = -Math.sin(angle) * speed * direction + centerBody.vel.x;
      const vy = Math.cos(angle) * speed * direction + centerBody.vel.y;

      this.addBody({
        name: `Starlet`,
        pos,
        vel: new Vector(vx, vy),
        mass: 0.1 + Math.random() * 0.9,
        radius: 1.5 + Math.random() * 2,
        color,
      });
    }
  }

  // Update physics step
  update(isPaused = false) {
    if (isPaused) {
      this.updateParticlesOnly();
      return;
    }

    // Run physics updates speedFactor times per frame for sub-stepping precision
    const steps = this.speedFactor >= 1 ? Math.floor(this.speedFactor) : 1;
    const dt = this.speedFactor < 1 ? this.speedFactor : 1;

    for (let step = 0; step < steps; step++) {
      this.calculateGravity(dt);
      this.resolveCollisions(dt);
      this.integratePositions(dt);
    }
    
    this.updateParticlesOnly();
  }

  // Calculate gravitational acceleration on all bodies
  calculateGravity(dt) {
    const n = this.bodies.length;
    
    // Reset accelerations
    for (let i = 0; i < n; i++) {
      this.bodies[i].acc.set(0, 0);
    }

    // Calculate forces pairwise
    for (let i = 0; i < n; i++) {
      const b1 = this.bodies[i];
      for (let j = i + 1; j < n; j++) {
        const b2 = this.bodies[j];

        const r = b2.pos.sub(b1.pos);
        const distSq = r.magSq();
        
        // Softening factor to prevent infinite division at close distances
        const softening = 40; 
        const dist = Math.sqrt(distSq + softening);

        // F = G * m1 * m2 / distSq
        // a_1 = G * m2 / (distSq * dist) * r
        // a_2 = -G * m1 / (distSq * dist) * r
        const forceMagnitude = this.G / (distSq * dist + softening);

        if (!b1.fixed) {
          b1.acc.addEq(r.mult(forceMagnitude * b2.mass));
        }
        if (!b2.fixed) {
          b2.acc.subEq(r.mult(forceMagnitude * b1.mass));
        }
      }
    }
  }

  // Resolve overlaps and trigger collisions based on collisionMode
  resolveCollisions(dt) {
    if (this.collisionMode === 'none') return;

    const n = this.bodies.length;
    const bodiesToRemove = new Set();
    const bodiesToUpdate = [];

    for (let i = 0; i < n; i++) {
      const b1 = this.bodies[i];
      if (bodiesToRemove.has(b1.id)) continue;

      for (let j = i + 1; j < n; j++) {
        const b2 = this.bodies[j];
        if (bodiesToRemove.has(b2.id) || bodiesToRemove.has(b1.id)) continue;

        const distSq = b1.pos.distSq(b2.pos);
        const minDist = b1.radius + b2.radius;

        // Collision detected
        if (distSq < minDist * minDist) {
          if (this.collisionMode === 'merge') {
            // Determine larger and smaller body
            const [larger, smaller] = b1.mass >= b2.mass ? [b1, b2] : [b2, b1];
            bodiesToRemove.add(smaller.id);

            const mTotal = larger.mass + smaller.mass;
            
            // Inelastic collision conservation of momentum: v = (m1*v1 + m2*v2)/(m1+m2)
            const newVel = larger.vel.mult(larger.mass)
              .add(smaller.vel.mult(smaller.mass))
              .div(mTotal);
            
            // Mass-weighted center of position
            const newPos = larger.pos.mult(larger.mass)
              .add(smaller.pos.mult(smaller.mass))
              .div(mTotal);

            // Radius grows: radius is proportional to cube root of mass (constant density)
            const newRadius = Math.max(
              larger.radius + 0.3 * smaller.radius,
              Math.pow(Math.pow(larger.radius, 3) + Math.pow(smaller.radius, 3), 1 / 3)
            );

            larger.pos = newPos;
            larger.vel = newVel;
            larger.mass = mTotal;
            larger.radius = newRadius;

            // Spawn sparks
            this.spawnExplosionParticles(smaller.pos, smaller.color, smaller.radius * 2, smaller.mass);
            
            if (this.onEvent) {
              this.onEvent('collision', { 
                mode: 'merge', 
                pos: smaller.pos.clone(), 
                intensity: smaller.mass 
              });
            }
          } 
          else if (this.collisionMode === 'bounce') {
            // 2D Circle Elastic Collision
            const normal = b2.pos.sub(b1.pos).normalize();
            const tangent = new Vector(-normal.y, normal.x);

            // Project velocities onto normal and tangent vectors
            const v1n = b1.vel.x * normal.x + b1.vel.y * normal.y;
            const v1t = b1.vel.x * tangent.x + b1.vel.y * tangent.y;
            const v2n = b2.vel.x * normal.x + b2.vel.y * normal.y;
            const v2t = b2.vel.x * tangent.x + b2.vel.y * tangent.y;

            // Simple check: are they moving towards each other?
            if (v2n - v1n < 0) {
              // Calculate new normal velocities (elastic collision formula)
              const m1 = b1.mass;
              const m2 = b2.mass;
              
              let newV1n, newV2n;
              if (b1.fixed) {
                newV1n = v1n;
                newV2n = -v2n; // Reverse velocity of bouncing body
              } else if (b2.fixed) {
                newV1n = -v1n;
                newV2n = v2n;
              } else {
                newV1n = (v1n * (m1 - m2) + 2 * m2 * v2n) / (m1 + m2);
                newV2n = (v2n * (m2 - m1) + 2 * m1 * v1n) / (m1 + m2);
              }

              // Reconstruct velocities
              if (!b1.fixed) {
                b1.vel = normal.mult(newV1n).add(tangent.mult(v1t));
              }
              if (!b2.fixed) {
                b2.vel = normal.mult(newV2n).add(tangent.mult(v2t));
              }

              // Separate bodies to prevent stuck frames
              const overlap = minDist - Math.sqrt(distSq);
              const separationVec = normal.mult(overlap * 0.51); // 51% separation to break boundary
              
              if (!b1.fixed) b1.pos.subEq(separationVec);
              if (!b2.fixed) b2.pos.addEq(separationVec);

              // Spawn small bounce sparks
              const sparkPos = b1.pos.add(b2.pos).div(2);
              this.spawnExplosionParticles(sparkPos, '#ffffff', 4, Math.min(b1.mass, b2.mass));

              if (this.onEvent) {
                this.onEvent('collision', { 
                  mode: 'bounce', 
                  pos: sparkPos, 
                  intensity: Math.min(b1.mass, b2.mass)
                });
              }
            }
          } 
          else if (this.collisionMode === 'explode') {
            // Explode both bodies
            bodiesToRemove.add(b1.id);
            bodiesToRemove.add(b2.id);

            // Massive explosion particles
            const center = b1.pos.add(b2.pos).div(2);
            this.spawnExplosionParticles(center, b1.color, b1.radius * 3, b1.mass);
            this.spawnExplosionParticles(center, b2.color, b2.radius * 3, b2.mass);

            if (this.onEvent) {
              this.onEvent('collision', { 
                mode: 'explode', 
                pos: center, 
                intensity: b1.mass + b2.mass 
              });
            }
          }
        }
      }
    }

    if (bodiesToRemove.size > 0) {
      this.bodies = this.bodies.filter(b => !bodiesToRemove.has(b.id));
    }
  }

  // Integrate acceleration and velocity to find new positions
  integratePositions(dt) {
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (b.fixed) continue;

      // Verlet-like integration: v = v + a*dt, p = p + v*dt
      b.vel.addEq(b.acc.mult(dt));
      b.pos.addEq(b.vel.mult(dt));

      // Append trail point
      b.trail.push({ x: b.pos.x, y: b.pos.y });
      if (b.trail.length > this.trailLength) {
        b.trail.shift();
      }
    }
  }

  // Spawns dust particles radiating from collision point
  spawnExplosionParticles(pos, color, countFactor, intensity) {
    const count = Math.min(Math.max(10, Math.floor(countFactor * 1.5)), 50);
    
    for (let i = 0; i < count; i++) {
      if (this.particles.length > this.particleLimit) {
        this.particles.shift(); // Evict oldest
      }

      const angle = Math.random() * Math.PI * 2;
      const speed = (0.5 + Math.random() * 2.5) * Math.sqrt(Math.min(10, intensity || 1));
      const vel = new Vector(Math.cos(angle) * speed, Math.sin(angle) * speed);
      
      this.particles.push({
        pos: new Vector(pos.x, pos.y),
        vel,
        color,
        size: 1 + Math.random() * 3,
        alpha: 1.0,
        life: 0,
        maxLife: 30 + Math.floor(Math.random() * 40),
      });
    }
  }

  // Update particles positions and fade
  updateParticlesOnly() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.pos.addEq(p.vel);
      p.vel.multEq(0.96); // Drag friction
      p.life++;
      p.alpha = 1.0 - (p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }
}
