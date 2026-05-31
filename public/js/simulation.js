class Simulation {
  constructor(canvas) {
    this.physics = new PhysicsEngine();
    this.renderer = new Renderer(canvas);
    
    this.params = {
      stoneSize: 50,
      throwPosition: 20,
      throwCount: 5,
      autoThrow: false,
      autoThrowInterval: 1000
    };

    this.lastTime = 0;
    this.running = false;
    this.animationId = null;
    this.lastAutoThrow = 0;

    this.stats = {
      stoneCount: 0,
      totalVolume: 0,
      stabilityScore: 0,
      waveDissipation: 0
    };

    this.statsUpdateInterval = 500;
    this.lastStatsUpdate = 0;

    this.setupCanvasInteraction(canvas);
  }

  setupCanvasInteraction(canvas) {
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;

      const env = this.physics.environment;
      if (x > env.bankStartX - 200 && x < env.bankStartX + 100) {
        const relativeX = x - (env.bankStartX - 100);
        this.params.throwPosition = Math.max(0, Math.min(50, relativeX / 8));
        this.updateControls();
        this.throwStones();
      }
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.animate();
  }

  stop() {
    this.running = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  animate() {
    if (!this.running) return;

    const currentTime = performance.now();
    const dt = Math.min(0.05, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    this.physics.update(dt);

    if (this.params.autoThrow) {
      if (currentTime - this.lastAutoThrow > this.params.autoThrowInterval) {
        this.throwStones();
        this.lastAutoThrow = currentTime;
      }
    }

    if (currentTime - this.lastStatsUpdate > this.statsUpdateInterval) {
      this.updateStats();
      this.lastStatsUpdate = currentTime;
    }

    this.renderer.render(this.physics, this.params.throwPosition, this.params.stoneSize);

    this.animationId = requestAnimationFrame(() => this.animate());
  }

  throwStones() {
    const count = this.params.throwCount;
    const position = this.params.throwPosition;
    const size = this.params.stoneSize;

    this.physics.throwStones(count, position, size);

    const startX = this.physics.environment.bankStartX - 100 + position * 8;
    this.renderer.addSplash(startX, this.physics.environment.waterLevel, 15);
  }

  updateStats() {
    this.stats.stoneCount = this.physics.getStoneCount();
    this.stats.totalVolume = this.physics.getTotalVolume() / 27000;
    this.stats.stabilityScore = this.physics.calculateStability();
    this.stats.waveDissipation = this.physics.calculateWaveDissipation();

    if (this.onStatsUpdate) {
      this.onStatsUpdate(this.stats);
    }
  }

  setStoneSize(size) {
    this.params.stoneSize = size;
  }

  setThrowPosition(position) {
    this.params.throwPosition = position;
  }

  setThrowCount(count) {
    this.params.throwCount = count;
  }

  setAutoThrow(enabled) {
    this.params.autoThrow = enabled;
    this.lastAutoThrow = performance.now();
  }

  setWaterLevel(level) {
    const baseWaterLevel = 250 + level * 50;
    this.physics.setEnvironment({ waterLevel: baseWaterLevel });
  }

  setFlowVelocity(velocity) {
    this.physics.setEnvironment({ flowVelocity: velocity });
  }

  setWaveHeight(height) {
    this.physics.setEnvironment({ waveHeight: height });
  }

  setBankSlope(slope) {
    this.physics.setEnvironment({ bankSlope: slope });
  }

  clear() {
    this.physics.clear();
    this.updateStats();
  }

  getState() {
    return {
      physicsState: this.physics.exportState(),
      params: { ...this.params },
      hydrologicalParams: {
        waterLevel: (this.physics.environment.waterLevel - 250) / 50,
        flowVelocity: this.physics.environment.flowVelocity,
        waveHeight: this.physics.environment.waveHeight,
        bankSlope: this.physics.environment.bankSlope,
        riverWidth: 50
      }
    };
  }

  loadState(state) {
    if (state.physicsState) {
      this.physics.importState(state.physicsState);
    }
    if (state.params) {
      Object.assign(this.params, state.params);
    }
    if (state.hydrologicalParams) {
      const hp = state.hydrologicalParams;
      this.setWaterLevel(hp.waterLevel);
      this.setFlowVelocity(hp.flowVelocity);
      this.setWaveHeight(hp.waveHeight);
      this.setBankSlope(hp.bankSlope);
    }
    this.updateStats();
    this.updateControls();
  }

  updateControls() {
    const elements = {
      stoneSize: document.getElementById('stoneSize'),
      stoneSizeValue: document.getElementById('stoneSizeValue'),
      throwPosition: document.getElementById('throwPosition'),
      throwPositionValue: document.getElementById('throwPositionValue'),
      throwCount: document.getElementById('throwCount'),
      throwCountValue: document.getElementById('throwCountValue'),
      waterLevel: document.getElementById('waterLevel'),
      waterLevelValue: document.getElementById('waterLevelValue'),
      flowVelocity: document.getElementById('flowVelocity'),
      flowVelocityValue: document.getElementById('flowVelocityValue'),
      waveHeight: document.getElementById('waveHeight'),
      waveHeightValue: document.getElementById('waveHeightValue'),
      bankSlope: document.getElementById('bankSlope'),
      bankSlopeValue: document.getElementById('bankSlopeValue')
    };

    if (elements.stoneSize) {
      elements.stoneSize.value = this.params.stoneSize;
      elements.stoneSizeValue.textContent = `${this.params.stoneSize} cm`;
    }
    if (elements.throwPosition) {
      elements.throwPosition.value = this.params.throwPosition;
      elements.throwPositionValue.textContent = `${this.params.throwPosition} m`;
    }
    if (elements.throwCount) {
      elements.throwCount.value = this.params.throwCount;
      elements.throwCountValue.textContent = this.params.throwCount;
    }

    const hp = {
      waterLevel: (this.physics.environment.waterLevel - 250) / 50,
      flowVelocity: this.physics.environment.flowVelocity,
      waveHeight: this.physics.environment.waveHeight,
      bankSlope: this.physics.environment.bankSlope
    };

    if (elements.waterLevel) {
      elements.waterLevel.value = hp.waterLevel;
      elements.waterLevelValue.textContent = `${hp.waterLevel.toFixed(1)} m`;
    }
    if (elements.flowVelocity) {
      elements.flowVelocity.value = hp.flowVelocity;
      elements.flowVelocityValue.textContent = `${hp.flowVelocity.toFixed(1)} m/s`;
    }
    if (elements.waveHeight) {
      elements.waveHeight.value = hp.waveHeight;
      elements.waveHeightValue.textContent = `${hp.waveHeight.toFixed(1)} m`;
    }
    if (elements.bankSlope) {
      elements.bankSlope.value = hp.bankSlope;
      elements.bankSlopeValue.textContent = hp.bankSlope.toFixed(1);
    }
  }
}

window.Simulation = Simulation;
