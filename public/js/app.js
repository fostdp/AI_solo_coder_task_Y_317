class App {
  constructor() {
    this.simulation = null;
    this.snapshots = [];
    this.hydrologicalParams = [];
    this.charts = null;
    this.init();
  }

  async init() {
    const canvas = document.getElementById('simulationCanvas');
    this.simulation = new Simulation(canvas);

    this.charts = {
      stability: new ChartRenderer('stabilityChart'),
      scour: new ChartRenderer('scourChart'),
      grading: new ChartRenderer('gradingChart')
    };
    
    this.simulation.onStatsUpdate = (stats) => {
      this.updateStatsDisplay(stats);
      this.updateCharts();
    };

    this.setupEventListeners();
    this.simulation.start();
    this.initCharts();
    await this.loadData();
    this.simulation.updateStats();
  }

  setupEventListeners() {
    document.getElementById('stoneSize').addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.simulation.setStoneSize(value);
      document.getElementById('stoneSizeValue').textContent = `${value} cm`;
      this.updateCharts();
    });

    document.getElementById('throwPosition').addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.simulation.setThrowPosition(value);
      document.getElementById('throwPositionValue').textContent = `${value} m`;
    });

    document.getElementById('throwCount').addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.simulation.setThrowCount(value);
      document.getElementById('throwCountValue').textContent = value;
    });

    document.getElementById('waterLevel').addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      this.simulation.setWaterLevel(value);
      document.getElementById('waterLevelValue').textContent = `${value.toFixed(1)} m`;
    });

    document.getElementById('flowVelocity').addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      this.simulation.setFlowVelocity(value);
      document.getElementById('flowVelocityValue').textContent = `${value.toFixed(1)} m/s`;
      this.updateCharts();
    });

    document.getElementById('waveHeight').addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      this.simulation.setWaveHeight(value);
      document.getElementById('waveHeightValue').textContent = `${value.toFixed(1)} m`;
    });

    document.getElementById('bankSlope').addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      this.simulation.setBankSlope(value);
      document.getElementById('bankSlopeValue').textContent = value.toFixed(1);
    });

    document.getElementById('throwBtn').addEventListener('click', () => {
      this.simulation.throwStones();
    });

    document.getElementById('autoThrowBtn').addEventListener('click', (e) => {
      const btn = e.target;
      const currentState = this.simulation.params.autoThrow;
      const newState = !currentState;
      this.simulation.setAutoThrow(newState);
      btn.textContent = newState ? '⏸ 停止自动' : '▶ 自动抛石';
      btn.classList.toggle('btn-success', newState);
      btn.classList.toggle('btn-secondary', !newState);
    });

    document.getElementById('clearBtn').addEventListener('click', () => {
      if (confirm('确定要清空所有石块吗？')) {
        this.simulation.clear();
      }
    });

    document.getElementById('saveSnapshotBtn').addEventListener('click', () => {
      this.saveSnapshot();
    });

    document.getElementById('loadSnapshotBtn').addEventListener('click', () => {
      this.showSnapshotModal();
    });

    document.getElementById('saveHydrologicalBtn').addEventListener('click', () => {
      this.saveHydrologicalParams();
    });
  }

  updateStatsDisplay(stats) {
    document.getElementById('stoneCount').textContent = stats.stoneCount;
    document.getElementById('totalVolume').textContent = stats.totalVolume.toFixed(2);
    document.getElementById('stabilityScore').textContent = stats.stabilityScore.toFixed(1);
    document.getElementById('waveDissipation').textContent = stats.waveDissipation.toFixed(1);

    const grading = this.simulation.physics.getGradingAnalysis();
    const advice = this.simulation.physics.getAncientAdvice();
    
    if (grading && stats.stoneCount > 0) {
      document.getElementById('dominantClass').textContent = grading.dominantClass || '-';
      document.getElementById('gradingScore').textContent = grading.gradingScore.toFixed(1);
      
      document.getElementById('barLarge').style.width = `${grading.large * 100}%`;
      document.getElementById('barMedium').style.width = `${grading.medium * 100}%`;
      document.getElementById('barSmall').style.width = `${grading.small * 100}%`;
      document.getElementById('barFine').style.width = `${grading.fine * 100}%`;
      
      document.getElementById('barLargeValue').textContent = `${(grading.large * 100).toFixed(0)}%`;
      document.getElementById('barMediumValue').textContent = `${(grading.medium * 100).toFixed(0)}%`;
      document.getElementById('barSmallValue').textContent = `${(grading.small * 100).toFixed(0)}%`;
      document.getElementById('barFineValue').textContent = `${(grading.fine * 100).toFixed(0)}%`;

      const adviceContainer = document.getElementById('ancientAdvice');
      if (advice && advice.length > 0) {
        adviceContainer.innerHTML = advice.map(item => `
          <div class="advice-item advice-${item.type}">
            ${item.text}
            <span class="advice-reference">—— ${item.reference}</span>
          </div>
        `).join('');
      }

      const scourData = this.simulation.physics.calculateScourDepth();
      if (scourData && scourData.ancientFormulaResult) {
        document.getElementById('terrainStats').style.display = 'block';
        document.getElementById('maxScourDisplay').textContent = `${scourData.maxScourDepth.toFixed(2)} m`;
        document.getElementById('criticalVelocityDisplay').textContent = `${scourData.ancientFormulaResult.criticalVelocity.toFixed(2)} m/s`;
      }
    } else {
      document.getElementById('dominantClass').textContent = '-';
      document.getElementById('gradingScore').textContent = '0';
      document.getElementById('barLarge').style.width = '0%';
      document.getElementById('barMedium').style.width = '0%';
      document.getElementById('barSmall').style.width = '0%';
      document.getElementById('barFine').style.width = '0%';
      document.getElementById('barLargeValue').textContent = '0%';
      document.getElementById('barMediumValue').textContent = '0%';
      document.getElementById('barSmallValue').textContent = '0%';
      document.getElementById('barFineValue').textContent = '0%';
      document.getElementById('terrainStats').style.display = 'none';
      document.getElementById('ancientAdvice').innerHTML = '<p style="color: rgba(255,255,255,0.6); text-align: center; font-size: 0.85rem;">抛石后显示古代治水建议</p>';
    }
  }

  async loadData() {
    try {
      this.snapshots = await api.getSnapshots();
      this.hydrologicalParams = await api.getHydrologicalParams();
      this.updateSnapshotList();
    } catch (error) {
      console.warn('无法连接到后端服务器，将使用离线模式:', error);
    }
  }

  async saveSnapshot() {
    const nameInput = document.getElementById('snapshotName');
    const name = nameInput.value.trim() || `快照 ${new Date().toLocaleString()}`;
    
    const state = this.simulation.getState();
    const stats = this.simulation.stats;

    try {
      const snapshot = await api.createSnapshot({
        name: name,
        hydrological_id: null,
        stones_data: state,
        stability_score: stats.stabilityScore,
        wave_dissipation: stats.waveDissipation,
        stone_count: stats.stoneCount,
        total_volume: stats.totalVolume,
        terrainData: state.terrainData || {},
        ancientEngineering: state.ancientEngineering || {}
      });

      this.snapshots.unshift(snapshot);
      this.updateSnapshotList();
      nameInput.value = '';
      this.showMessage('快照保存成功！包含地形数据', 'success');
    } catch (error) {
      this.showMessage('保存失败：' + error.message, 'error');
    }
  }

  async loadSnapshot(id) {
    try {
      const snapshot = await api.getSnapshot(id);
      const state = snapshot.stones_data;
      this.simulation.loadState(state);
      closeModal();
      this.showMessage(`已加载快照: ${snapshot.name}`, 'success');
    } catch (error) {
      this.showMessage('加载失败：' + error.message, 'error');
    }
  }

  async deleteSnapshot(id, event) {
    event.stopPropagation();
    if (!confirm('确定要删除这个快照吗？')) return;
    
    try {
      await api.deleteSnapshot(id);
      this.snapshots = this.snapshots.filter(s => s.id !== id);
      this.updateSnapshotList();
      this.showMessage('快照已删除', 'success');
    } catch (error) {
      this.showMessage('删除失败：' + error.message, 'error');
    }
  }

  async saveHydrologicalParams() {
    const state = this.simulation.getState();
    const hp = state.hydrologicalParams;
    
    const name = prompt('请输入水文参数名称:', `水文参数 ${new Date().toLocaleString()}`);
    if (!name) return;

    try {
      const param = await api.createHydrologicalParam({
        name: name,
        water_level: hp.waterLevel,
        flow_velocity: hp.flowVelocity,
        wave_height: hp.waveHeight,
        river_width: hp.riverWidth,
        bank_slope: hp.bankSlope
      });

      this.hydrologicalParams.unshift(param);
      this.showMessage('水文参数保存成功！', 'success');
    } catch (error) {
      this.showMessage('保存失败：' + error.message, 'error');
    }
  }

  updateSnapshotList() {
    const listContainer = document.getElementById('snapshotList');
    if (!this.snapshots || this.snapshots.length === 0) {
      listContainer.innerHTML = '<p style="color: rgba(255,255,255,0.5); font-size: 0.85rem; text-align: center;">暂无保存的快照</p>';
      return;
    }

    const recentSnapshots = this.snapshots.slice(0, 5);
    listContainer.innerHTML = recentSnapshots.map(snapshot => `
      <div class="snapshot-item" onclick="app.loadSnapshot(${snapshot.id})">
        <div class="snapshot-item-info">
          <div class="snapshot-item-name">${this.escapeHtml(snapshot.name)}</div>
          <div class="snapshot-item-stats">
            石块: ${snapshot.stone_count} | 稳定: ${snapshot.stability_score.toFixed(1)}
            ${snapshot.max_scour_depth ? `| 冲刷: ${snapshot.max_scour_depth.toFixed(2)}m` : ''}
          </div>
        </div>
        <div class="snapshot-item-actions">
          <button class="btn btn-danger" onclick="app.deleteSnapshot(${snapshot.id}, event)">删除</button>
        </div>
      </div>
    `).join('');
  }

  showSnapshotModal() {
    const modal = document.getElementById('snapshotModal');
    const modalList = document.getElementById('modalSnapshotList');
    
    if (!this.snapshots || this.snapshots.length === 0) {
      modalList.innerHTML = '<p style="color: rgba(255,255,255,0.5); text-align: center; padding: 20px;">暂无保存的快照</p>';
    } else {
      modalList.innerHTML = this.snapshots.map(snapshot => `
        <div class="snapshot-item" onclick="app.loadSnapshot(${snapshot.id})">
          <div class="snapshot-item-info">
            <div class="snapshot-item-name">${this.escapeHtml(snapshot.name)}</div>
            <div class="snapshot-item-stats">
              石块: ${snapshot.stone_count} | 稳定性: ${snapshot.stability_score.toFixed(1)} | 消浪: ${snapshot.wave_dissipation.toFixed(1)}%
              ${snapshot.max_scour_depth ? `<br>最大冲刷深度: ${snapshot.max_scour_depth.toFixed(2)}m | 平均冲刷: ${snapshot.avg_scour_depth?.toFixed(2) || 0}m` : ''}
              ${snapshot.embankment_height ? `| 堤高: ${snapshot.embankment_height.toFixed(2)}m` : ''}
              <br>创建时间: ${new Date(snapshot.created_at).toLocaleString()}
            </div>
          </div>
          <div class="snapshot-item-actions">
            <button class="btn btn-danger" onclick="app.deleteSnapshot(${snapshot.id}, event)">删除</button>
          </div>
        </div>
      `).join('');
    }
    
    modal.style.display = 'flex';
  }

  showMessage(text, type = 'info') {
    const colors = {
      success: '#2ecc71',
      error: '#e74c3c',
      info: '#3498db',
      warning: '#f39c12'
    };

    const msg = document.createElement('div');
    msg.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 15px 25px;
      background: ${colors[type] || colors.info};
      color: white;
      border-radius: 10px;
      font-weight: bold;
      z-index: 2000;
      animation: slideIn 0.3s ease;
      box-shadow: 0 5px 20px rgba(0,0,0,0.3);
    `;
    msg.textContent = text;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(msg);

    setTimeout(() => {
      msg.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => msg.remove(), 300);
    }, 3000);
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  initCharts() {
    this.charts.stability.drawStabilityCurve(50, 1.2);
    this.charts.scour.drawScourCurve(50, 1.2);
    this.charts.grading.drawGradingPie({
      fine: 0.05, small: 0.2, medium: 0.35, large: 0.4, gradingScore: 100
    });
  }

  updateCharts() {
    const size = this.simulation.params.stoneSize;
    const velocity = this.simulation.physics.environment.flowVelocity;
    const grading = this.simulation.physics.getGradingAnalysis();

    this.charts.stability.drawStabilityCurve(size, velocity);
    this.charts.scour.drawScourCurve(size, velocity);

    if (grading) {
      this.charts.grading.drawGradingPie(grading);
    }
  }
}

function closeModal() {
  document.getElementById('snapshotModal').style.display = 'none';
}

document.getElementById('snapshotModal').addEventListener('click', (e) => {
  if (e.target.id === 'snapshotModal') {
    closeModal();
  }
});

window.closeModal = closeModal;

document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
