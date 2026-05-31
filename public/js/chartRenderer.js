class ChartRenderer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;
  }

  drawStabilityCurve(currentSize, flowVelocity) {
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    const padding = { top: 35, right: 20, bottom: 40, left: 50 };
    const chartW = this.width - padding.left - padding.right;
    const chartH = this.height - padding.top - padding.bottom;

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = '#f39c12';
    this.ctx.font = 'bold 13px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('粒径-稳定性曲线', this.width / 2, 20);

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, y);
      this.ctx.lineTo(padding.left + chartW, y);
      this.ctx.stroke();

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${100 - i * 25}`, padding.left - 8, y + 4);
    }

    for (let i = 0; i <= 4; i++) {
      const x = padding.left + (chartW / 4) * i;
      this.ctx.beginPath();
      this.ctx.moveTo(x, padding.top);
      this.ctx.lineTo(x, padding.top + chartH);
      this.ctx.stroke();

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${20 + i * 25}`, x, padding.top + chartH + 15);
    }

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.font = '10px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('粒径 (cm)', this.width / 2, this.height - 5);

    this.ctx.save();
    this.ctx.translate(12, this.height / 2);
    this.ctx.rotate(-Math.PI / 2);
    this.ctx.fillText('稳定性', 0, 0);
    this.ctx.restore();

    const velocities = [0.5, 1.2, 2.0, 3.0, 4.0];
    const velocityColors = [
      'rgba(46, 204, 113, 0.9)',
      'rgba(52, 152, 219, 0.9)',
      'rgba(243, 156, 18, 0.9)',
      'rgba(231, 76, 60, 0.9)',
      'rgba(192, 57, 43, 0.9)'
    ];

    for (let vi = 0; vi < velocities.length; vi++) {
      const v = velocities[vi];
      this.ctx.strokeStyle = velocityColors[vi];
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();

      for (let size = 20; size <= 120; size += 2) {
        const Vc = AncientEngineering.empiricalFormulas.criticalVelocityBySize(size);
        const velocityRatio = v / Vc;
        
        let gradingBase = 50 + (size / 120) * 30;
        if (velocityRatio > 1) {
          gradingBase -= Math.min(40, (velocityRatio - 1) * 20);
        }
        
        const stability = Math.min(100, Math.max(0, gradingBase));
        const x = padding.left + ((size - 20) / 100) * chartW;
        const y = padding.top + (1 - stability / 100) * chartH;

        if (size === 20) {
          this.ctx.moveTo(x, y);
        } else {
          this.ctx.lineTo(x, y);
        }
      }
      this.ctx.stroke();

      const labelX = padding.left + chartW - 5;
      const lastVc = AncientEngineering.empiricalFormulas.criticalVelocityBySize(120);
      const lastStability = Math.min(100, Math.max(0, 80 - Math.max(0, (v / lastVc - 1)) * 20));
      const labelY = padding.top + (1 - lastStability / 100) * chartH;
      this.ctx.fillStyle = velocityColors[vi];
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`${v}m/s`, labelX, labelY - 4);
    }

    if (currentSize) {
      const currentX = padding.left + ((currentSize - 20) / 100) * chartW;
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 4]);
      this.ctx.beginPath();
      this.ctx.moveTo(currentX, padding.top);
      this.ctx.lineTo(currentX, padding.top + chartH);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 10px Microsoft YaHei';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${currentSize}cm`, currentX, padding.top - 5);
    }
  }

  drawScourCurve(currentSize, flowVelocity) {
    this.ctx.clearRect(0, 0, this.width, this.height);

    const padding = { top: 35, right: 20, bottom: 40, left: 55 };
    const chartW = this.width - padding.left - padding.right;
    const chartH = this.height - padding.top - padding.bottom;

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = '#e74c3c';
    this.ctx.font = 'bold 13px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('粒径-冲刷深度曲线', this.width / 2, 20);

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, y);
      this.ctx.lineTo(padding.left + chartW, y);
      this.ctx.stroke();

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.textAlign = 'right';
      const depth = (2 - i * 0.5).toFixed(1);
      this.ctx.fillText(`${depth}m`, padding.left - 8, y + 4);
    }

    for (let i = 0; i <= 4; i++) {
      const x = padding.left + (chartW / 4) * i;
      this.ctx.beginPath();
      this.ctx.moveTo(x, padding.top);
      this.ctx.lineTo(x, padding.top + chartH);
      this.ctx.stroke();

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${20 + i * 25}`, x, padding.top + chartH + 15);
    }

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.font = '10px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('粒径 (cm)', this.width / 2, this.height - 5);

    this.ctx.save();
    this.ctx.translate(12, this.height / 2);
    this.ctx.rotate(-Math.PI / 2);
    this.ctx.fillText('冲刷深度', 0, 0);
    this.ctx.restore();

    const velocities = [1.0, 2.0, 3.0, 4.0, 5.0];
    const velocityColors = [
      'rgba(46, 204, 113, 0.9)',
      'rgba(243, 156, 18, 0.9)',
      'rgba(231, 76, 60, 0.9)',
      'rgba(192, 57, 43, 0.9)',
      'rgba(142, 68, 15, 0.9)'
    ];

    const waterDepth = 3.0;
    const maxDisplayScour = 2.0;

    for (let vi = 0; vi < velocities.length; vi++) {
      const v = velocities[vi];
      this.ctx.strokeStyle = velocityColors[vi];
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();

      let hasData = false;
      for (let size = 20; size <= 120; size += 2) {
        const scour = AncientEngineering.empiricalFormulas.scourDepthByVelocity(v, size, waterDepth);
        
        const x = padding.left + ((size - 20) / 100) * chartW;
        const y = padding.top + (1 - scour / maxDisplayScour) * chartH;

        if (!hasData) {
          this.ctx.moveTo(x, Math.min(y, padding.top + chartH));
          hasData = true;
        } else {
          this.ctx.lineTo(x, Math.min(y, padding.top + chartH));
        }
      }
      this.ctx.stroke();

      const labelX = padding.left + 10;
      this.ctx.fillStyle = velocityColors[vi];
      this.ctx.font = '10px Microsoft YaHei';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(`${v}m/s`, labelX, padding.top + 12 + vi * 13);
    }

    if (currentSize && flowVelocity) {
      const currentScour = AncientEngineering.empiricalFormulas.scourDepthByVelocity(flowVelocity, currentSize, waterDepth);
      const currentX = padding.left + ((currentSize - 20) / 100) * chartW;
      const currentY = padding.top + (1 - currentScour / maxDisplayScour) * chartH;

      this.ctx.fillStyle = '#fff';
      this.ctx.beginPath();
      this.ctx.arc(currentX, Math.min(currentY, padding.top + chartH), 5, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 10px Microsoft YaHei';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`${currentScour.toFixed(2)}m`, currentX, Math.min(currentY, padding.top + chartH) - 10);
    }
  }

  drawGradingPie(grading) {
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = '#2ecc71';
    this.ctx.font = 'bold 13px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('级配分布', this.width / 2, 20);

    const cx = this.width / 2;
    const cy = this.height / 2 + 10;
    const outerR = Math.min(this.width, this.height) / 2 - 40;
    const innerR = outerR * 0.5;

    const segments = [
      { label: '礓石', value: grading.large, color: '#e74c3c' },
      { label: '块石', value: grading.medium, color: '#f39c12' },
      { label: '拳石', value: grading.small, color: '#3498db' },
      { label: '碎石', value: grading.fine, color: '#9b59b6' }
    ].filter(s => s.value > 0);

    let startAngle = -Math.PI / 2;
    for (const seg of segments) {
      const sweepAngle = seg.value * Math.PI * 2;
      
      this.ctx.fillStyle = seg.color;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, outerR, startAngle, startAngle + sweepAngle);
      this.ctx.arc(cx, cy, innerR, startAngle + sweepAngle, startAngle, true);
      this.ctx.closePath();
      this.ctx.fill();

      this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();

      if (seg.value > 0.05) {
        const midAngle = startAngle + sweepAngle / 2;
        const labelR = (outerR + innerR) / 2;
        const lx = cx + Math.cos(midAngle) * labelR;
        const ly = cy + Math.sin(midAngle) * labelR;
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 11px Microsoft YaHei';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(`${(seg.value * 100).toFixed(0)}%`, lx, ly);
      }

      startAngle += sweepAngle;
    }

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 12px Microsoft YaHei';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`${grading.gradingScore.toFixed(0)}分`, cx, cy - 6);
    this.ctx.font = '10px Microsoft YaHei';
    this.ctx.fillText('级配评分', cx, cy + 10);
    this.ctx.textBaseline = 'alphabetic';
  }
}

window.ChartRenderer = ChartRenderer;
