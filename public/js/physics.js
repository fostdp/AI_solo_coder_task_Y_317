class Stone {
  constructor(x, y, radius, id) {
    this.id = id || Date.now() + Math.random();
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.random() * Math.PI * 2;
    this.angularVelocity = 0;
    this.isSettled = false;
    this.isFalling = true;
    this.inWater = false;
    this.mass = Math.PI * radius * radius * 2600;
    this.settledTime = 0;

    const sizeCm = radius * 2 / 30 * 100;
    const ancientClass = AncientEngineering.getStoneClassification(sizeCm);
    
    this.stoneClass = ancientClass.name;
    this.stoneClassAncient = ancientClass.nameAncient;
    this.stabilityFactor = ancientClass.stabilityFactor;
    this.erosionResistance = ancientClass.erosionResistance;
    this.porosity = ancientClass.porosity;
    this.ancientQuote = ancientClass.ancientQuote;
    
    this.roughness = 0.5 + this.porosity * 0.5;
    this.color = this.getStoneColorByClass();
    
    this.layerPosition = null;
  }

  get stoneSizeCm() {
    return this.radius * 2 / 30 * 100;
  }

  getStoneColorByClass() {
    const classColors = {
      '碎石': { base: { r: 139, g: 119, b: 101 }, variation: 10 },
      '拳石': { base: { r: 153, g: 132, b: 110 }, variation: 12 },
      '块石': { base: { r: 165, g: 145, b: 120 }, variation: 15 },
      '礓石': { base: { r: 180, g: 155, b: 125 }, variation: 18 }
    };
    
    const colorConfig = classColors[this.stoneClass] || classColors['拳石'];
    const base = colorConfig.base;
    const variationRange = colorConfig.variation;
    const variation = Math.floor(Math.random() * variationRange * 2) - variationRange;
    
    return `rgb(${Math.min(255, Math.max(0, base.r + variation))}, 
                ${Math.min(255, Math.max(0, base.g + variation))}, 
                ${Math.min(255, Math.max(0, base.b + variation))})`;
  }

  get volume() {
    return (4 / 3) * Math.PI * Math.pow(this.radius, 3);
  }

  update(dt, environment, allStones) {
    if (this.isSettled) {
      this.settledTime += dt;
      return;
    }

    const gravity = 9.8;
    const waterDensity = 1000;
    const airDrag = 0.01;
    const waterDrag = 0.5;

    let buoyancy = 0;
    let drag = airDrag;

    if (this.y > environment.waterLevel) {
      this.inWater = true;
      const submergedRatio = Math.min(1, (this.y - environment.waterLevel + this.radius) / (this.radius * 2));
      buoyancy = (waterDensity * gravity * this.volume * submergedRatio) / this.mass;
      drag = waterDrag;
    } else {
      this.inWater = false;
    }

    this.vy += (gravity - buoyancy) * dt;

    this.vx *= (1 - drag * dt);
    this.vy *= (1 - drag * dt);

    if (this.inWater && environment.flowVelocity > 0) {
      const flowForce = environment.flowVelocity * 0.3 * dt;
      this.vx += flowForce * (1 - Math.min(1, this.radius / 0.8));
    }

    this.x += this.vx * dt * 50;
    this.y += this.vy * dt * 50;

    this.angle += this.angularVelocity * dt;
    this.angularVelocity *= (1 - 0.1 * dt);

    this.checkBankCollision(environment);
    this.checkGroundCollision(environment);
    this.checkStoneCollisions(allStones, dt, environment);

    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (speed < 2 && this.isNearSupport(allStones, environment)) {
      this.isSettled = true;
      this.isFalling = false;
      this.vx = 0;
      this.vy = 0;
      this.angularVelocity = 0;
    }

    if (this.x < -100 || this.x > environment.canvasWidth + 100 || this.y > environment.canvasHeight + 100) {
      this.isSettled = true;
      this.removed = true;
    }
  }

  checkBankCollision(environment) {
    const bankStartX = environment.bankStartX;
    const bankHeight = environment.bankHeight;
    const slope = environment.bankSlope;

    const bankYAtX = (this.x - bankStartX) * slope + bankHeight;

    if (this.x >= bankStartX && this.y + this.radius > bankYAtX) {
      this.y = bankYAtX - this.radius;
      
      const normalAngle = Math.atan(-slope);
      const nx = Math.sin(normalAngle);
      const ny = Math.cos(normalAngle);
      
      const dotProduct = this.vx * nx + this.vy * ny;
      
      if (dotProduct > 0) {
        this.vx -= 1.5 * dotProduct * nx;
        this.vy -= 1.5 * dotProduct * ny;
        this.vx *= 0.7;
        this.vy *= 0.7;
      }

      const friction = 0.3;
      this.vx -= this.vy * slope * friction;
      
      this.angularVelocity += this.vx * 0.01;
    }
  }

  checkGroundCollision(environment) {
    const groundY = environment.groundY;
    
    if (this.y + this.radius > groundY) {
      this.y = groundY - this.radius;
      this.vy *= -0.3;
      this.vx *= 0.8;
      
      if (Math.abs(this.vy) < 1) {
        this.vy = 0;
      }
      
      this.angularVelocity += this.vx * 0.005;
    }
  }

  checkStoneCollisions(allStones, dt, environment) {
    for (const other of allStones) {
      if (other === this || other.removed) continue;

      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = this.radius + other.radius;

      if (dist < minDist && dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;

        const totalMass = this.mass + other.mass;
        const thisRatio = other.mass / totalMass;
        const otherRatio = this.mass / totalMass;

        if (!this.isSettled) {
          this.x -= nx * overlap * thisRatio;
          this.y -= ny * overlap * thisRatio;
        }
        if (!other.isSettled) {
          other.x += nx * overlap * otherRatio;
          other.y += ny * overlap * otherRatio;
        }

        const dvx = this.vx - other.vx;
        const dvy = this.vy - other.vy;
        const dvn = dvx * nx + dvy * ny;

        if (dvn > 0) {
          const restitution = 0.3;
          const impulse = (-(1 + restitution) * dvn) / (1 / this.mass + 1 / other.mass);

          if (!this.isSettled) {
            this.vx += impulse * nx / this.mass;
            this.vy += impulse * ny / this.mass;
          }
          if (!other.isSettled) {
            other.vx -= impulse * nx / other.mass;
            other.vy -= impulse * ny / other.mass;
          }

          const friction = 0.5;
          const tx = -ny;
          const ty = nx;
          const dvt = dvx * tx + dvy * ty;
          const frictionImpulse = -friction * Math.abs(dvt);

          if (!this.isSettled) {
            this.vx += frictionImpulse * tx / this.mass;
            this.vy += frictionImpulse * ty / this.mass;
          }
          if (!other.isSettled) {
            other.vx -= frictionImpulse * tx / other.mass;
            other.vy -= frictionImpulse * ty / other.mass;
          }

          this.angularVelocity += dvt * 0.001;
          other.angularVelocity -= dvt * 0.001;
        }
      }
    }
  }

  isNearSupport(allStones, environment) {
    if (this.y + this.radius >= environment.groundY - 1) return true;

    const bankStartX = environment.bankStartX;
    const bankHeight = environment.bankHeight;
    const slope = environment.bankSlope;
    const bankYAtX = (this.x - bankStartX) * slope + bankHeight;

    if (this.x >= bankStartX && Math.abs((this.y + this.radius) - bankYAtX) < 2) {
      return true;
    }

    for (const other of allStones) {
      if (other === this || other.removed) continue;
      if (!other.isSettled && other !== this) continue;

      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = this.radius + other.radius;

      if (dist <= minDist + 2 && dy < 0) {
        return true;
      }
    }

    return false;
  }
}

class PhysicsEngine {
  constructor() {
    this.stones = [];
    this.stoneIdCounter = 0;
    this.environment = {
      waterLevel: 400,
      flowVelocity: 1.2,
      waveHeight: 0.8,
      groundY: 550,
      bankStartX: 600,
      bankHeight: 250,
      bankSlope: 0.6,
      canvasWidth: 1000,
      canvasHeight: 600
    };
  }

  setEnvironment(params) {
    Object.assign(this.environment, params);
  }

  createStone(x, y, radiusCm) {
    const radius = radiusCm / 100 * 30;
    const stone = new Stone(x, y, radius, this.stoneIdCounter++);
    this.stones.push(stone);
    return stone;
  }

  throwStones(count, throwPosition, sizeCm) {
    const baseX = this.environment.bankStartX - 100 + throwPosition * 8;
    const throwDistance = throwPosition;
    
    const spreadX = 40 + throwDistance * 3;
    const spreadY = 20 + throwDistance * 1.5;
    
    const baseVx = throwPosition > 25 ? -1 : (throwPosition < 15 ? 1 : 0);
    const baseVy = 1 + throwDistance * 0.08;
    
    for (let i = 0; i < count; i++) {
      const gaussianRandom = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
      
      const offsetX = gaussianRandom() * spreadX;
      const offsetY = gaussianRandom() * spreadY;
      
      const sizeVariation = sizeCm * (0.7 + Math.random() * 0.5 + (1 - throwDistance / 50) * 0.2);
      
      const stone = this.createStone(
        baseX + offsetX,
        50 + offsetY,
        sizeVariation
      );
      
      stone.vx = baseVx + gaussianRandom() * 4;
      stone.vy = baseVy + Math.random() * 2;
      stone.angularVelocity = (Math.random() - 0.5) * 8;
    }
  }

  update(dt) {
    const activeStones = this.stones.filter(s => !s.removed);
    
    for (const stone of activeStones) {
      stone.update(dt, this.environment, activeStones);
    }

    this.applyErosion(dt);

    this.stones = this.stones.filter(s => !s.removed);
  }

  applyErosion(dt) {
    if (this.environment.flowVelocity < 0.3) return;

    const settledStones = this.stones.filter(s => s.isSettled && !s.removed && s.inWater);
    
    for (const stone of settledStones) {
      const isExposed = this.isExposed(stone);
      if (!isExposed) continue;

      const sizeCm = stone.stoneSizeCm;
      const criticalVelocity = AncientEngineering.empiricalFormulas.criticalVelocityBySize(sizeCm);

      if (this.environment.flowVelocity > criticalVelocity) {
        const velocityRatio = this.environment.flowVelocity / criticalVelocity;
        const erosionResistance = stone.erosionResistance;
        const ancientFactor = 0.8;
        
        const erosionProbability = (velocityRatio - 1) * dt * ancientFactor * (1 - erosionResistance) * 0.6;
        
        if (Math.random() < erosionProbability) {
          stone.isSettled = false;
          stone.vx += this.environment.flowVelocity * (1.2 + Math.random() * 0.8) * (1 - erosionResistance * 0.5);
          stone.vy -= 0.3 + Math.random() * 0.4;
        }
      }
    }
  }

  isExposed(stone) {
    const neighbors = this.stones.filter(s => 
      s !== stone && !s.removed && 
      Math.abs(s.x - stone.x) < stone.radius * 3
    );

    let upstreamCount = 0;
    let downstreamCount = 0;
    let aboveCount = 0;

    for (const neighbor of neighbors) {
      const dx = neighbor.x - stone.x;
      const dy = neighbor.y - stone.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < stone.radius + neighbor.radius + 5) {
        if (dx < 0) upstreamCount++;
        else downstreamCount++;
        if (dy < 0) aboveCount++;
      }
    }

    return upstreamCount === 0 || aboveCount === 0;
  }

  calculateStability() {
    const settledStones = this.stones.filter(s => s.isSettled && !s.removed);
    
    if (settledStones.length === 0) return 0;

    const grading = AncientEngineering.getGradingAnalysis(settledStones);
    
    let contactPoints = 0;
    for (const stone of settledStones) {
      for (const other of settledStones) {
        if (stone === other) continue;
        const dist = Math.sqrt(Math.pow(stone.x - other.x, 2) + Math.pow(stone.y - other.y, 2));
        if (dist < stone.radius + other.radius + 3) {
          contactPoints++;
        }
      }
    }
    const avgContacts = contactPoints / settledStones.length;
    const densityScore = Math.min(100, avgContacts * 18);

    const avgStabilityFactor = settledStones.reduce((sum, s) => sum + s.stabilityFactor, 0) / settledStones.length;
    const materialScore = avgStabilityFactor * 100;

    const embankmentStones = settledStones.filter(s => s.x > this.environment.bankStartX - 100);
    let structureScore = 40;
    
    if (embankmentStones.length > 0) {
      let angleSum = 0;
      let angleCount = 0;

      for (let i = 0; i < embankmentStones.length - 1; i++) {
        for (let j = i + 1; j < embankmentStones.length; j++) {
          const s1 = embankmentStones[i];
          const s2 = embankmentStones[j];
          if (Math.abs(s1.x - s2.x) > 10) {
            const angle = Math.atan2(s2.y - s1.y, s2.x - s1.x);
            const angleDeg = Math.abs(angle * 180 / Math.PI);
            if (angleDeg > 0 && angleDeg < 60) {
              angleSum += angleDeg;
              angleCount++;
            }
          }
        }
      }

      if (angleCount > 0) {
        const avgAngle = angleSum / angleCount;
        const avgSizeCm = grading.avgSize;
        const optimalAngle = AncientEngineering.empiricalFormulas.angleOfRepose(avgSizeCm);
        structureScore = Math.max(0, 100 - Math.abs(avgAngle - optimalAngle) * 1.8);
      }
    }

    const toeStones = settledStones.filter(s => 
      s.x > this.environment.bankStartX - 150 && 
      s.x < this.environment.bankStartX + 50 &&
      s.y > this.environment.waterLevel + 50
    );
    
    let toeScore = 50;
    if (toeStones.length > 0) {
      const toeGrading = AncientEngineering.getGradingAnalysis(toeStones);
      toeScore = Math.min(100, 30 + toeGrading.large * 150);
    }

    const stabilityScore = 
      grading.gradingScore * 0.35 +
      densityScore * 0.25 +
      materialScore * 0.2 +
      structureScore * 0.15 +
      toeScore * 0.05;

    this.lastGrading = grading;
    return Math.min(100, Math.max(0, stabilityScore));
  }

  getGradingAnalysis() {
    const settledStones = this.stones.filter(s => s.isSettled && !s.removed);
    return AncientEngineering.getGradingAnalysis(settledStones);
  }

  getAncientAdvice() {
    const grading = this.getGradingAnalysis();
    return AncientEngineering.getAncientAdvice(grading, this.environment.flowVelocity);
  }

  calculateWaveDissipation() {
    const settledStones = this.stones.filter(s => s.isSettled && !s.removed);
    
    if (settledStones.length === 0) return 0;

    const embankmentWidth = 150;
    const embankmentStart = this.environment.bankStartX - 50;
    const embankmentStones = settledStones.filter(s => 
      s.x > embankmentStart && s.x < embankmentStart + embankmentWidth
    );

    if (embankmentStones.length === 0) return 0;

    const grading = AncientEngineering.getGradingAnalysis(embankmentStones);

    const minY = Math.min(...embankmentStones.map(s => s.y - s.radius));
    const embankmentHeight = (this.environment.groundY - minY) / 50;
    const waveHeight = this.environment.waveHeight;

    return AncientEngineering.empiricalFormulas.waveDissipation(grading.avgSize, embankmentHeight, waveHeight);
  }

  getTotalVolume() {
    return this.stones
      .filter(s => !s.removed)
      .reduce((sum, s) => sum + s.volume, 0);
  }

  getStoneCount() {
    return this.stones.filter(s => !s.removed).length;
  }

  calculateTerrainProfile() {
    const env = this.environment;
    const startX = Math.max(0, env.bankStartX - 300);
    const endX = env.canvasWidth;
    const step = 10;
    
    const profile = [];
    const baselineY = env.groundY;
    
    for (let x = startX; x <= endX; x += step) {
      const bankHeight = x >= env.bankStartX 
        ? env.bankHeight + (x - env.bankStartX) * env.bankSlope 
        : env.groundY;
      
      let embankmentTop = bankHeight;
      const stonesAtX = this.stones.filter(s => 
        !s.removed && s.isSettled &&
        Math.abs(s.x - x) < s.radius + step / 2
      );
      
      if (stonesAtX.length > 0) {
        const minStoneY = Math.min(...stonesAtX.map(s => s.y - s.radius));
        embankmentTop = Math.min(bankHeight, minStoneY);
      }
      
      const depthBelowWater = Math.max(0, baselineY - embankmentTop);
      const underwater = embankmentTop > env.waterLevel;
      
      profile.push({
        x: x,
        groundY: bankHeight,
        embankmentY: embankmentTop,
        waterY: env.waterLevel,
        elevation: baselineY - embankmentTop,
        underwater: underwater,
        stoneCount: stonesAtX.length
      });
    }
    
    return profile;
  }

  calculateScourDepth() {
    const env = this.environment;
    const profile = this.calculateTerrainProfile();
    const grading = this.getGradingAnalysis();
    const waterDepthM = (env.groundY - env.waterLevel) / 50;
    
    let maxScour = 0;
    let avgScour = 0;
    let scourPoints = 0;
    let maxScourX = 0;
    let sizeDependentScour = [];
    
    const upstreamZoneStart = env.bankStartX - 200;
    const upstreamZoneEnd = env.bankStartX + 50;
    
    for (const point of profile) {
      if (point.x >= upstreamZoneStart && point.x <= upstreamZoneEnd && point.underwater) {
        const naturalBed = env.groundY;
        const currentBed = point.embankmentY;
        const geometryScour = Math.max(0, currentBed - naturalBed);
        
        const stonesAtPoint = this.stones.filter(s => 
          !s.removed && s.isSettled &&
          Math.abs(s.x - point.x) < 20 &&
          s.y > env.waterLevel
        );
        
        let formulaScour = 0;
        if (stonesAtPoint.length > 0) {
          const localGrading = AncientEngineering.getGradingAnalysis(stonesAtPoint);
          formulaScour = AncientEngineering.empiricalFormulas.scourDepthByVelocity(
            env.flowVelocity,
            localGrading.avgSize,
            waterDepthM
          ) * 50;
        }
        
        const totalScour = Math.max(geometryScour, formulaScour);
        
        if (totalScour > 0) {
          scourPoints++;
          avgScour += totalScour;
          if (totalScour > maxScour) {
            maxScour = totalScour;
            maxScourX = point.x;
          }
          
          sizeDependentScour.push({
            x: point.x,
            scour: totalScour,
            avgSize: stonesAtPoint.length > 0 
              ? AncientEngineering.getGradingAnalysis(stonesAtPoint).avgSize 
              : 0
          });
        }
      }
    }
    
    avgScour = scourPoints > 0 ? avgScour / scourPoints : 0;
    
    const embankmentProfile = profile.filter(p => 
      p.x >= env.bankStartX - 100 && p.x <= env.bankStartX + 100
    );
    
    let avgElevation = 0;
    if (embankmentProfile.length > 0) {
      avgElevation = embankmentProfile.reduce((sum, p) => sum + p.elevation, 0) / embankmentProfile.length;
    }
    
    const estimatedMaxScour = AncientEngineering.empiricalFormulas.scourDepthByVelocity(
      env.flowVelocity,
      grading.avgSize,
      waterDepthM
    );
    
    return {
      maxScourDepth: Math.max(maxScour / 50, estimatedMaxScour),
      avgScourDepth: avgScour / 50,
      maxScourPosition: maxScourX,
      scourArea: scourPoints * 10,
      avgEmbankmentElevation: avgElevation / 50,
      profile: profile,
      sizeDependentScour: sizeDependentScour,
      grading: grading,
      ancientFormulaResult: {
        avgSizeCm: grading.avgSize,
        criticalVelocity: AncientEngineering.empiricalFormulas.criticalVelocityBySize(grading.avgSize),
        estimatedScour: estimatedMaxScour,
        waterDepth: waterDepthM,
        flowVelocity: env.flowVelocity
      }
    };
  }

  calculateEmbankmentCrossSection() {
    const env = this.environment;
    const settledStones = this.stones.filter(s => s.isSettled && !s.removed);
    
    if (settledStones.length === 0) {
      return {
        crossSectionalArea: 0,
        topWidth: 0,
        bottomWidth: 0,
        height: 0,
        sideSlopeLeft: 0,
        sideSlopeRight: 0,
        centroid: { x: 0, y: 0 }
      };
    }
    
    const embankmentStones = settledStones.filter(s => 
      s.x >= env.bankStartX - 150 && s.x <= env.bankStartX + 150
    );
    
    if (embankmentStones.length === 0) {
      return {
        crossSectionalArea: 0,
        topWidth: 0,
        bottomWidth: 0,
        height: 0,
        sideSlopeLeft: 0,
        sideSlopeRight: 0,
        centroid: { x: 0, y: 0 }
      };
    }
    
    const minX = Math.min(...embankmentStones.map(s => s.x - s.radius));
    const maxX = Math.max(...embankmentStones.map(s => s.x + s.radius));
    const minY = Math.min(...embankmentStones.map(s => s.y - s.radius));
    const maxY = env.groundY;
    
    const height = maxY - minY;
    const bottomWidth = maxX - minX;
    
    const topStones = embankmentStones.filter(s => s.y < minY + 20);
    const topWidth = topStones.length > 0 
      ? Math.max(...topStones.map(s => s.x + s.radius)) - Math.min(...topStones.map(s => s.x - s.radius))
      : 0;
    
    let crossSectionalArea = 0;
    for (const stone of embankmentStones) {
      crossSectionalArea += Math.PI * stone.radius * stone.radius;
    }
    
    const centroidX = embankmentStones.reduce((sum, s) => sum + s.x * s.mass, 0) / 
                      embankmentStones.reduce((sum, s) => sum + s.mass, 0);
    const centroidY = embankmentStones.reduce((sum, s) => sum + s.y * s.mass, 0) / 
                      embankmentStones.reduce((sum, s) => sum + s.mass, 0);
    
    const leftTopStone = embankmentStones
      .filter(s => s.x < centroidX - 30 && s.y < minY + 50)
      .sort((a, b) => a.y - b.y)[0];
    const leftBottomStone = embankmentStones
      .filter(s => s.x < centroidX - 30 && s.y > maxY - 50)
      .sort((a, b) => b.y - a.y)[0];
    
    const rightTopStone = embankmentStones
      .filter(s => s.x > centroidX + 30 && s.y < minY + 50)
      .sort((a, b) => a.y - b.y)[0];
    const rightBottomStone = embankmentStones
      .filter(s => s.x > centroidX + 30 && s.y > maxY - 50)
      .sort((a, b) => b.y - a.y)[0];
    
    let sideSlopeLeft = 0;
    let sideSlopeRight = 0;
    
    if (leftTopStone && leftBottomStone) {
      const dx = leftBottomStone.x - leftTopStone.x;
      const dy = leftBottomStone.y - leftTopStone.y;
      sideSlopeLeft = dx !== 0 ? Math.abs(dy / dx) : 0;
    }
    
    if (rightTopStone && rightBottomStone) {
      const dx = rightBottomStone.x - rightTopStone.x;
      const dy = rightBottomStone.y - rightTopStone.y;
      sideSlopeRight = dx !== 0 ? Math.abs(dy / dx) : 0;
    }
    
    return {
      crossSectionalArea: crossSectionalArea / 2500,
      topWidth: topWidth / 50,
      bottomWidth: bottomWidth / 50,
      height: height / 50,
      sideSlopeLeft: sideSlopeLeft,
      sideSlopeRight: sideSlopeRight,
      centroid: { 
        x: (centroidX - env.bankStartX) / 50, 
        y: (env.groundY - centroidY) / 50 
      }
    };
  }

  clear() {
    this.stones = [];
    this.stoneIdCounter = 0;
  }

  exportState() {
    const crossSection = this.calculateEmbankmentCrossSection();
    const scourData = this.calculateScourDepth();
    const grading = this.getGradingAnalysis();
    const stability = this.calculateStability();
    const waveDissipation = this.calculateWaveDissipation();
    const ancientAdvice = this.getAncientAdvice();
    
    const stoneDistribution = this.stones.filter(s => !s.removed).reduce((acc, s) => {
      acc[s.stoneClass] = (acc[s.stoneClass] || 0) + 1;
      return acc;
    }, {});
    
    return {
      stones: this.stones.filter(s => !s.removed).map(s => ({
        id: s.id,
        x: s.x,
        y: s.y,
        radius: s.radius,
        angle: s.angle,
        color: s.color,
        roughness: s.roughness,
        mass: s.mass,
        isSettled: s.isSettled,
        inWater: s.inWater,
        stoneClass: s.stoneClass,
        stoneClassAncient: s.stoneClassAncient,
        stabilityFactor: s.stabilityFactor,
        erosionResistance: s.erosionResistance,
        porosity: s.porosity,
        stoneSizeCm: s.stoneSizeCm
      })),
      environment: { ...this.environment },
      stoneIdCounter: this.stoneIdCounter,
      ancientEngineering: {
        grading: grading,
        stoneDistribution: stoneDistribution,
        stabilityScore: stability,
        waveDissipation: waveDissipation,
        ancientAdvice: ancientAdvice,
        dominantClass: grading.dominantClass,
        embankmentMethod: this.currentMethod || 'jipei'
      },
      terrainData: {
        crossSection: crossSection,
        scourDepth: {
          maxScourDepth: scourData.maxScourDepth,
          avgScourDepth: scourData.avgScourDepth,
          maxScourPosition: scourData.maxScourPosition,
          scourArea: scourData.scourArea,
          ancientFormulaResult: scourData.ancientFormulaResult,
          sizeDependentScour: scourData.sizeDependentScour
        },
        avgElevation: scourData.avgEmbankmentElevation,
        profile: scourData.profile
      }
    };
  }

  importState(state) {
    this.clear();
    this.environment = { ...state.environment };
    this.stoneIdCounter = state.stoneIdCounter || 0;
    
    for (const stoneData of state.stones) {
      const stone = new Stone(stoneData.x, stoneData.y, stoneData.radius, stoneData.id);
      stone.angle = stoneData.angle;
      stone.color = stoneData.color;
      stone.roughness = stoneData.roughness;
      stone.mass = stoneData.mass;
      stone.isSettled = stoneData.isSettled;
      stone.inWater = stoneData.inWater;
      stone.isFalling = false;
      stone.vx = 0;
      stone.vy = 0;
      stone.angularVelocity = 0;
      this.stones.push(stone);
    }
  }
}

window.PhysicsEngine = PhysicsEngine;
window.Stone = Stone;
