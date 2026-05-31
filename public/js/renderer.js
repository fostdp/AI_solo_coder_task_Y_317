class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.time = 0;
    this.waterParticles = [];
    this.splashParticles = [];
    this.ripples = [];
    
    this.initWaterParticles();
  }

  initWaterParticles() {
    for (let i = 0; i < 100; i++) {
      this.waterParticles.push({
        x: Math.random() * this.width,
        y: Math.random() * 100,
        size: Math.random() * 3 + 1,
        speed: Math.random() * 2 + 1,
        opacity: Math.random() * 0.3 + 0.1
      });
    }
  }

  render(physicsEngine, throwPosition, stoneSize) {
    this.time += 0.016;
    const env = physicsEngine.environment;

    this.ctx.clearRect(0, 0, this.width, this.height);

    this.drawSky();
    this.drawDistantBank();
    this.drawWater(env);
    this.drawBank(env);
    this.drawEmbankmentZone(env);
    this.drawTerrainProfile(physicsEngine);
    this.drawScourDepth(physicsEngine);
    this.drawStones(physicsEngine.stones);
    this.drawStoneClassLabels(physicsEngine.stones);
    this.drawWaterSurface(env);
    this.drawWaterParticles(env);
    this.drawSplashParticles();
    this.drawRipples();
    this.drawThrowIndicator(env, throwPosition, stoneSize);
    this.drawMeasurements(env);
    this.drawAncientInfoOverlay(physicsEngine);
  }

  drawSky() {
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height * 0.6);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.5, '#B0E0E6');
    gradient.addColorStop(1, '#E0F4FF');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height * 0.6);

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    this.drawCloud(100 + Math.sin(this.time * 0.1) * 20, 60, 0.8);
    this.drawCloud(400 + Math.sin(this.time * 0.08 + 1) * 15, 40, 1);
    this.drawCloud(700 + Math.sin(this.time * 0.12 + 2) * 25, 80, 0.7);
  }

  drawCloud(x, y, scale) {
    this.ctx.beginPath();
    this.ctx.arc(x, y, 25 * scale, 0, Math.PI * 2);
    this.ctx.arc(x + 30 * scale, y - 10 * scale, 30 * scale, 0, Math.PI * 2);
    this.ctx.arc(x + 60 * scale, y, 25 * scale, 0, Math.PI * 2);
    this.ctx.arc(x + 30 * scale, y + 10 * scale, 20 * scale, 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawDistantBank() {
    this.ctx.fillStyle = '#7CB342';
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.height * 0.45);
    for (let x = 0; x <= this.width; x += 50) {
      const y = this.height * 0.45 + Math.sin(x * 0.01 + this.time * 0.2) * 5;
      this.ctx.lineTo(x, y);
    }
    this.ctx.lineTo(this.width, this.height * 0.6);
    this.ctx.lineTo(0, this.height * 0.6);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.fillStyle = '#8BC34A';
    for (let i = 0; i < 15; i++) {
      const treeX = 50 + i * 60 + Math.sin(i * 2) * 20;
      const treeY = this.height * 0.42 + Math.sin(i * 1.5) * 10;
      this.drawTree(treeX, treeY, 0.5 + Math.random() * 0.3);
    }
  }

  drawTree(x, y, scale) {
    this.ctx.fillStyle = '#5D4037';
    this.ctx.fillRect(x - 3 * scale, y, 6 * scale, 20 * scale);

    this.ctx.fillStyle = '#2E7D32';
    this.ctx.beginPath();
    this.ctx.moveTo(x, y - 30 * scale);
    this.ctx.lineTo(x - 15 * scale, y);
    this.ctx.lineTo(x + 15 * scale, y);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.fillStyle = '#388E3C';
    this.ctx.beginPath();
    this.ctx.moveTo(x, y - 45 * scale);
    this.ctx.lineTo(x - 12 * scale, y - 15 * scale);
    this.ctx.lineTo(x + 12 * scale, y - 15 * scale);
    this.ctx.closePath();
    this.ctx.fill();
  }

  drawWater(env) {
    const waterGradient = this.ctx.createLinearGradient(0, env.waterLevel - 20, 0, this.height);
    waterGradient.addColorStop(0, 'rgba(66, 165, 245, 0.9)');
    waterGradient.addColorStop(0.3, 'rgba(41, 121, 255, 0.85)');
    waterGradient.addColorStop(0.7, 'rgba(25, 118, 210, 0.9)');
    waterGradient.addColorStop(1, 'rgba(13, 71, 161, 0.95)');

    this.ctx.fillStyle = waterGradient;
    this.ctx.beginPath();
    this.ctx.moveTo(0, env.waterLevel);
    
    for (let x = 0; x <= this.width; x += 5) {
      const waveY = env.waterLevel + Math.sin(x * 0.02 + this.time * 2) * env.waveHeight * 8 
                                  + Math.sin(x * 0.05 + this.time * 3) * env.waveHeight * 3;
      this.ctx.lineTo(x, waveY);
    }
    
    this.ctx.lineTo(this.width, this.height);
    this.ctx.lineTo(0, this.height);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = env.waterLevel + 30 + i * 40;
      this.ctx.beginPath();
      for (let x = 0; x <= this.width; x += 3) {
        const waveOffset = Math.sin(x * 0.03 + this.time * (1.5 + i * 0.2) + i) * 5;
        if (x === 0) {
          this.ctx.moveTo(x + this.time * 50 * env.flowVelocity % 100 - 100, y + waveOffset);
        } else {
          this.ctx.lineTo(x, y + waveOffset);
        }
      }
      this.ctx.stroke();
    }
  }

  drawWaterSurface(env) {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    
    for (let x = 0; x <= this.width; x += 3) {
      const waveY = env.waterLevel + Math.sin(x * 0.02 + this.time * 2) * env.waveHeight * 8 
                                  + Math.sin(x * 0.05 + this.time * 3) * env.waveHeight * 3;
      if (x === 0) {
        this.ctx.moveTo(x, waveY);
      } else {
        this.ctx.lineTo(x, waveY);
      }
    }
    this.ctx.stroke();

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let x = 0; x < this.width; x += 80) {
      const sparkleX = x + Math.sin(this.time * 2 + x * 0.1) * 20;
      const sparkleY = env.waterLevel - 5 + Math.sin(this.time * 3 + x * 0.05) * 5;
      const size = 2 + Math.sin(this.time * 4 + x) * 1;
      
      this.ctx.beginPath();
      this.ctx.arc(sparkleX, sparkleY, size, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawBank(env) {
    const bankGradient = this.ctx.createLinearGradient(env.bankStartX, 0, this.width, 0);
    bankGradient.addColorStop(0, '#D7CCC8');
    bankGradient.addColorStop(0.3, '#BCAAA4');
    bankGradient.addColorStop(1, '#A1887F');

    this.ctx.fillStyle = bankGradient;
    this.ctx.beginPath();
    this.ctx.moveTo(env.bankStartX, env.bankHeight);
    this.ctx.lineTo(this.width, env.bankHeight + (this.width - env.bankStartX) * env.bankSlope);
    this.ctx.lineTo(this.width, this.height);
    this.ctx.lineTo(env.bankStartX, this.height);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.fillStyle = '#8D6E63';
    for (let i = 0; i < 50; i++) {
      const t = i / 50;
      const baseX = env.bankStartX + t * (this.width - env.bankStartX);
      const baseY = env.bankHeight + t * (this.width - env.bankStartX) * env.bankSlope;
      
      for (let j = 0; j < 3; j++) {
        const offsetX = (Math.random() - 0.5) * 60;
        const offsetY = Math.random() * 50;
        const stoneX = baseX + offsetX;
        const stoneY = baseY + offsetY;
        const stoneSize = Math.random() * 8 + 3;
        
        this.ctx.beginPath();
        this.ctx.ellipse(stoneX, stoneY, stoneSize, stoneSize * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    this.ctx.strokeStyle = '#6D4C41';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      const x = env.bankStartX + 30 + t * (this.width - env.bankStartX - 60);
      const y = env.bankHeight + t * (this.width - env.bankStartX) * env.bankSlope + 10;
      
      this.ctx.beginPath();
      this.ctx.moveTo(x, y);
      this.ctx.lineTo(x + (Math.random() - 0.5) * 30, y + Math.random() * 40 + 20);
      this.ctx.stroke();
    }

    this.ctx.fillStyle = '#81C784';
    for (let i = 0; i < 30; i++) {
      const t = i / 30;
      const x = env.bankStartX + 50 + t * (this.width - env.bankStartX - 100);
      const y = env.bankHeight + t * (this.width - env.bankStartX) * env.bankSlope - 20;
      
      this.drawGrass(x, y);
    }

    this.ctx.strokeStyle = '#5D4037';
    this.ctx.lineWidth = 3;
    this.ctx.setLineDash([10, 5]);
    this.ctx.beginPath();
    this.ctx.moveTo(env.bankStartX, env.bankHeight);
    this.ctx.lineTo(this.width, env.bankHeight + (this.width - env.bankStartX) * env.bankSlope);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  drawGrass(x, y) {
    this.ctx.strokeStyle = '#66BB6A';
    this.ctx.lineWidth = 2;
    
    for (let i = 0; i < 5; i++) {
      const offsetX = (i - 2) * 4;
      const height = 10 + Math.random() * 10;
      const sway = Math.sin(this.time * 2 + i) * 3;
      
      this.ctx.beginPath();
      this.ctx.moveTo(x + offsetX, y);
      this.ctx.quadraticCurveTo(x + offsetX + sway, y - height / 2, x + offsetX + sway * 1.5, y - height);
      this.ctx.stroke();
    }
  }

  drawEmbankmentZone(env) {
    const zoneStart = env.bankStartX - 150;
    const zoneEnd = env.bankStartX + 50;

    this.ctx.fillStyle = 'rgba(76, 175, 80, 0.15)';
    this.ctx.fillRect(zoneStart, env.waterLevel - 50, zoneEnd - zoneStart, this.height - env.waterLevel + 50);

    this.ctx.strokeStyle = 'rgba(76, 175, 80, 0.6)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.strokeRect(zoneStart, env.waterLevel - 50, zoneEnd - zoneStart, this.height - env.waterLevel + 50);
    this.ctx.setLineDash([]);
  }

  drawStones(stones) {
    for (const stone of stones) {
      if (stone.removed) continue;
      this.drawStone(stone);
    }
  }

  drawStone(stone) {
    this.ctx.save();
    this.ctx.translate(stone.x, stone.y);
    this.ctx.rotate(stone.angle);

    if (stone.inWater && !stone.isSettled) {
      this.ctx.globalAlpha = 0.85;
    }

    if (!stone.isSettled && stone.inWater) {
      this.addRipple(stone.x, stone.y, stone.radius);
    }

    this.ctx.fillStyle = stone.color;
    this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    this.ctx.lineWidth = 2;

    this.ctx.beginPath();
    const points = 8;
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const radiusVar = stone.radius * (0.85 + Math.sin(angle * 3 + stone.id) * 0.15);
      const px = Math.cos(angle) * radiusVar;
      const py = Math.sin(angle) * radiusVar;
      
      if (i === 0) {
        this.ctx.moveTo(px, py);
      } else {
        this.ctx.lineTo(px, py);
      }
    }
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();

    const highlightGradient = this.ctx.createRadialGradient(
      -stone.radius * 0.3, -stone.radius * 0.3, 0,
      0, 0, stone.radius
    );
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    this.ctx.fillStyle = highlightGradient;
    this.ctx.fill();

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    this.ctx.beginPath();
    this.ctx.ellipse(stone.radius * 0.2, stone.radius * 0.2, stone.radius * 0.3, stone.radius * 0.2, 0, 0, Math.PI * 2);
    this.ctx.fill();

    if (!stone.isSettled) {
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, stone.radius + 3, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  drawWaterParticles(env) {
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    
    for (const particle of this.waterParticles) {
      particle.x += particle.speed * env.flowVelocity * 2;
      particle.y += Math.sin(this.time * 2 + particle.x * 0.05) * 0.5;
      
      if (particle.x > this.width) {
        particle.x = -10;
        particle.y = env.waterLevel + Math.random() * 100;
      }
      
      if (particle.y > env.waterLevel && particle.y < env.waterLevel + 150) {
        this.ctx.globalAlpha = particle.opacity;
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.globalAlpha = 1;
      }
    }
  }

  addSplash(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      this.splashParticles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 8,
        vy: -Math.random() * 6 - 2,
        size: Math.random() * 4 + 2,
        life: 1,
        decay: 0.02 + Math.random() * 0.02
      });
    }
  }

  drawSplashParticles() {
    for (let i = this.splashParticles.length - 1; i >= 0; i--) {
      const p = this.splashParticles[i];
      
      p.vy += 0.3;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      
      if (p.life <= 0) {
        this.splashParticles.splice(i, 1);
        continue;
      }
      
      this.ctx.globalAlpha = p.life;
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalAlpha = 1;
    }
  }

  addRipple(x, y, radius) {
    if (Math.random() > 0.1) return;
    
    this.ripples.push({
      x: x,
      y: y,
      radius: radius * 0.5,
      maxRadius: radius * 3,
      life: 1
    });
  }

  drawRipples() {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      
      r.radius += 1.5;
      r.life -= 0.02;
      
      if (r.life <= 0 || r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
        continue;
      }
      
      this.ctx.globalAlpha = r.life * 0.5;
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.3, 0, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.globalAlpha = 1;
    }
  }

  drawThrowIndicator(env, throwPosition, stoneSize) {
    const x = env.bankStartX - 100 + throwPosition * 8;
    const indicatorRadius = stoneSize / 100 * 30;

    this.ctx.strokeStyle = 'rgba(243, 156, 18, 0.8)';
    this.ctx.lineWidth = 3;
    this.ctx.setLineDash([5, 5]);
    
    this.ctx.beginPath();
    this.ctx.moveTo(x, 0);
    this.ctx.lineTo(x, env.waterLevel + 20);
    this.ctx.stroke();
    
    this.ctx.beginPath();
    this.ctx.arc(x, 30, indicatorRadius, 0, Math.PI * 2);
    this.ctx.stroke();
    
    this.ctx.setLineDash([]);

    this.ctx.fillStyle = 'rgba(243, 156, 18, 0.3)';
    this.ctx.beginPath();
    this.ctx.arc(x, 30, indicatorRadius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#f39c12';
    this.ctx.font = 'bold 12px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`抛投位置`, x, 15);
  }

  drawMeasurements(env) {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(this.width - 130, env.waterLevel - 10, 125, 20);
    
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '11px Microsoft YaHei';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`水位: ${((env.waterLevel - 250) / 50).toFixed(1)}m`, this.width - 125, env.waterLevel + 5);

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(this.width - 5, env.waterLevel);
    this.ctx.lineTo(this.width - 5, env.groundY);
    this.ctx.stroke();

    for (let y = env.waterLevel; y <= env.groundY; y += 50) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.width - 10, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
      
      const depth = ((y - env.waterLevel) / 50).toFixed(1);
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.fillText(`${depth}m`, this.width - 35, y + 3);
    }
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  drawTerrainProfile(physicsEngine) {
    const env = physicsEngine.environment;
    const settledStones = physicsEngine.stones.filter(s => s.isSettled && !s.removed);
    if (settledStones.length === 0) return;

    const profile = physicsEngine.calculateTerrainProfile();
    if (!profile || profile.length < 2) return;

    this.ctx.strokeStyle = 'rgba(76, 175, 80, 0.8)';
    this.ctx.lineWidth = 2.5;
    this.ctx.setLineDash([]);
    this.ctx.beginPath();
    
    for (let i = 0; i < profile.length; i++) {
      const p = profile[i];
      if (i === 0) {
        this.ctx.moveTo(p.x, p.embankmentY);
      } else {
        this.ctx.lineTo(p.x, p.embankmentY);
      }
    }
    this.ctx.stroke();

    this.ctx.fillStyle = 'rgba(139, 119, 101, 0.2)';
    this.ctx.beginPath();
    this.ctx.moveTo(profile[0].x, profile[0].groundY);
    for (let i = 0; i < profile.length; i++) {
      this.ctx.lineTo(profile[i].x, profile[i].embankmentY);
    }
    for (let i = profile.length - 1; i >= 0; i--) {
      this.ctx.lineTo(profile[i].x, profile[i].groundY);
    }
    this.ctx.closePath();
    this.ctx.fill();
  }

  drawScourDepth(physicsEngine) {
    const scourData = physicsEngine.calculateScourDepth();
    if (!scourData || !scourData.sizeDependentScour || scourData.sizeDependentScour.length === 0) return;

    const env = physicsEngine.environment;
    const maxScourPx = Math.max(...scourData.sizeDependentScour.map(s => s.scour), 1);

    for (const point of scourData.sizeDependentScour) {
      if (point.scour <= 0) continue;
      
      const intensity = Math.min(1, point.scour / maxScourPx);
      const r = Math.floor(255 * intensity);
      const g = Math.floor(100 * (1 - intensity));
      const b = 0;

      this.ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.15 + intensity * 0.3})`;
      this.ctx.fillRect(point.x - 5, env.waterLevel, 10, env.groundY - env.waterLevel);
    }

    const deepestPoint = scourData.sizeDependentScour.reduce(
      (max, p) => p.scour > (max?.scour || 0) ? p : max, null
    );
    
    if (deepestPoint && deepestPoint.scour > 0) {
      this.ctx.fillStyle = '#e74c3c';
      this.ctx.font = 'bold 11px Microsoft YaHei';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        `冲刷 ${scourData.maxScourDepth.toFixed(2)}m`,
        deepestPoint.x,
        env.waterLevel - 25
      );
      
      this.ctx.strokeStyle = '#e74c3c';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([3, 3]);
      this.ctx.beginPath();
      this.ctx.moveTo(deepestPoint.x, env.waterLevel - 20);
      this.ctx.lineTo(deepestPoint.x, env.groundY);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }
  }

  drawStoneClassLabels(stones) {
    const classColors = {
      '碎石': '#9b59b6',
      '拳石': '#3498db',
      '块石': '#f39c12',
      '礓石': '#e74c3c'
    };

    const classLabels = {
      '碎石': '碎',
      '拳石': '拳',
      '块石': '块',
      '礓石': '礓'
    };

    const settledStones = stones.filter(s => s.isSettled && !s.removed);
    
    const drawn = new Set();
    for (const stone of settledStones) {
      const key = `${Math.round(stone.x / 40)}_${Math.round(stone.y / 40)}`;
      if (drawn.has(key)) continue;
      drawn.add(key);

      if (stone.radius < 6) continue;

      const labelColor = classColors[stone.stoneClass] || '#fff';
      const label = classLabels[stone.stoneClass] || '?';

      this.ctx.fillStyle = labelColor;
      this.ctx.font = `bold ${Math.max(8, Math.min(14, stone.radius * 0.8))}px Microsoft YaHei`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, stone.x, stone.y);
    }
    this.ctx.textBaseline = 'alphabetic';
  }

  drawAncientInfoOverlay(physicsEngine) {
    const grading = physicsEngine.getGradingAnalysis();
    if (!grading || physicsEngine.getStoneCount() === 0) return;

    const env = physicsEngine.environment;
    const padding = 10;
    const boxX = 10;
    const boxY = env.waterLevel - 90;
    const boxW = 160;
    const boxH = 80;

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    this.ctx.beginPath();
    this.ctx.roundRect(boxX, boxY, boxW, boxH, 8);
    this.ctx.fill();

    this.ctx.fillStyle = '#f39c12';
    this.ctx.font = 'bold 12px Microsoft YaHei';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('🏛️ 古代工程概览', boxX + padding, boxY + 18);

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '11px Microsoft YaHei';
    this.ctx.fillText(`石型: ${grading.dominantClass || '-'}`, boxX + padding, boxY + 36);
    this.ctx.fillText(`级配: ${grading.gradingScore.toFixed(0)}分`, boxX + padding, boxY + 52);
    this.ctx.fillText(`礓${(grading.large * 100).toFixed(0)}% 块${(grading.medium * 100).toFixed(0)}% 拳${(grading.small * 100).toFixed(0)}%`, boxX + padding, boxY + 68);
  }
}

window.Renderer = Renderer;
