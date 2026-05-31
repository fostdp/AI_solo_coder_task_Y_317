const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

(async () => {
  try {
    await db.initDatabase();
    console.log('数据库初始化完成');
  } catch (err) {
    console.error('数据库初始化失败:', err);
  }
})();

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/hydrological', async (req, res) => {
  try {
    const params = await db.getAllHydrologicalParams();
    res.json(params);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/hydrological/:id', async (req, res) => {
  try {
    const param = await db.getHydrologicalParam(req.params.id);
    if (!param) {
      return res.status(404).json({ error: '水文参数不存在' });
    }
    res.json(param);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/hydrological', async (req, res) => {
  try {
    const param = await db.createHydrologicalParam(req.body);
    res.status(201).json(param);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/hydrological/:id', async (req, res) => {
  try {
    const param = await db.updateHydrologicalParam(req.params.id, req.body);
    if (!param) {
      return res.status(404).json({ error: '水文参数不存在' });
    }
    res.json(param);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/hydrological/:id', async (req, res) => {
  try {
    const result = await db.deleteHydrologicalParam(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/snapshots', async (req, res) => {
  try {
    const snapshots = await db.getAllSnapshots();
    res.json(snapshots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/snapshots/:id', async (req, res) => {
  try {
    const snapshot = await db.getSnapshot(req.params.id);
    if (!snapshot) {
      return res.status(404).json({ error: '快照不存在' });
    }
    snapshot.stones_data = JSON.parse(snapshot.stones_data);
    res.json(snapshot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/snapshots', async (req, res) => {
  try {
    const snapshot = await db.createSnapshot(req.body);
    snapshot.stones_data = JSON.parse(snapshot.stones_data);
    res.status(201).json(snapshot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/snapshots/:id', async (req, res) => {
  try {
    const result = await db.deleteSnapshot(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ancient-projects', async (req, res) => {
  try {
    const projects = await db.getAncientProjects();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/empirical-params', async (req, res) => {
  try {
    const params = await db.getEmpiricalParams();
    res.json(params);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/scour-analysis', async (req, res) => {
  try {
    const analysis = await db.createScourAnalysis(req.body);
    res.status(201).json(analysis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/scour-analysis', async (req, res) => {
  try {
    const snapshotId = req.query.snapshot_id;
    const analyses = await db.getScourAnalyses(snapshotId);
    res.json(analyses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/scour-analysis/compute', async (req, res) => {
  try {
    const { flow_velocity, water_depth, avg_stone_size, fine_ratio, small_ratio, medium_ratio, large_ratio } = req.query;
    
    const v = parseFloat(flow_velocity) || 1.2;
    const h = parseFloat(water_depth) || 3.0;
    const d = parseFloat(avg_stone_size) || 50;
    const fine = parseFloat(fine_ratio) || 0;
    const small = parseFloat(small_ratio) || 0.2;
    const medium = parseFloat(medium_ratio) || 0.35;
    const large = parseFloat(large_ratio) || 0.45;

    const specificGravity = 2.65;
    const g = 9.8;
    const dM = d / 100;
    const Vc = 1.2 * Math.sqrt(g * dM * (specificGravity - 1));
    const velocityRatio = v / Vc;
    
    let maxScour = 0;
    let scourPattern = '无冲刷';
    let recommendation = '';
    
    if (velocityRatio > 1) {
      const scourFactor = 0.3;
      const depthFactor = Math.min(1, h / 5);
      const sizeFactor = Math.max(0.2, 1 - dM * 1.5);
      maxScour = scourFactor * (velocityRatio - 1) * depthFactor * sizeFactor * 2;
      
      if (velocityRatio > 2) {
        scourPattern = '严重冲刷';
        recommendation = '急需增投礓石固脚，加大块石比例';
      } else if (velocityRatio > 1.5) {
        scourPattern = '中度冲刷';
        recommendation = '宜增投块石加固坡面';
      } else {
        scourPattern = '轻度冲刷';
        recommendation = '可适当补充拳石填缝';
      }
    }

    const grading = { fine, small, medium, large };
    const optimalLarge = 0.4, optimalMedium = 0.35, optimalSmall = 0.2, optimalFine = 0.05;
    const stabilityImpact = 
      Math.max(0, 100 - Math.abs(large - optimalLarge) * 200) * 0.4 +
      Math.max(0, 100 - Math.abs(medium - optimalMedium) * 200) * 0.3 +
      Math.max(0, 100 - Math.abs(small - optimalSmall) * 200) * 0.2 +
      Math.max(0, 100 - Math.abs(fine - optimalFine) * 300) * 0.1;
    
    const stabilityReduction = velocityRatio > 1 ? Math.min(30, (velocityRatio - 1) * 15) : 0;

    res.json({
      flow_velocity: v,
      water_depth: h,
      avg_stone_size: d,
      critical_velocity: Vc,
      velocity_ratio: velocityRatio,
      max_scour_depth: maxScour,
      scour_pattern: scourPattern,
      grading: grading,
      stability_impact: stabilityImpact - stabilityReduction,
      recommendation: recommendation
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`  古代防洪堤抛石模拟系统`);
  console.log(`  服务器运行在: http://localhost:${PORT}`);
  console.log(`========================================\n`);
});
