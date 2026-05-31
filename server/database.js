const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'embankment.db');
const db = new sqlite3.Database(dbPath);

function initDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`
        CREATE TABLE IF NOT EXISTS hydrological_params (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          water_level REAL NOT NULL,
          flow_velocity REAL NOT NULL,
          wave_height REAL NOT NULL,
          river_width REAL NOT NULL,
          bank_slope REAL NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS embankment_snapshots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          hydrological_id INTEGER,
          stones_data TEXT NOT NULL,
          stability_score REAL NOT NULL,
          wave_dissipation REAL NOT NULL,
          stone_count INTEGER NOT NULL,
          total_volume REAL NOT NULL,
          max_scour_depth REAL DEFAULT 0,
          avg_scour_depth REAL DEFAULT 0,
          max_scour_position REAL DEFAULT 0,
          scour_area REAL DEFAULT 0,
          avg_elevation REAL DEFAULT 0,
          cross_section_area REAL DEFAULT 0,
          embankment_height REAL DEFAULT 0,
          top_width REAL DEFAULT 0,
          bottom_width REAL DEFAULT 0,
          terrain_profile TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (hydrological_id) REFERENCES hydrological_params(id)
        )
      `, (err) => {
        if (err) {
          console.log('表已存在，尝试添加新字段...');
        }
      });

      const addColumnIfNotExists = (tableName, columnDef, callback) => {
        db.all(`PRAGMA table_info(${tableName})`, (err, columns) => {
          if (err) {
            callback(err);
            return;
          }
          const columnName = columnDef.split(' ')[0];
          const exists = columns.some(c => c.name === columnName);
          
          if (!exists) {
            db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnDef}`, callback);
          } else {
            callback(null);
          }
        });
      };

      const columnsToAdd = [
        'max_scour_depth REAL DEFAULT 0',
        'avg_scour_depth REAL DEFAULT 0',
        'max_scour_position REAL DEFAULT 0',
        'scour_area REAL DEFAULT 0',
        'avg_elevation REAL DEFAULT 0',
        'cross_section_area REAL DEFAULT 0',
        'embankment_height REAL DEFAULT 0',
        'top_width REAL DEFAULT 0',
        'bottom_width REAL DEFAULT 0',
        'terrain_profile TEXT',
        'grading_score REAL DEFAULT 0',
        'dominant_class TEXT',
        'fine_ratio REAL DEFAULT 0',
        'small_ratio REAL DEFAULT 0',
        'medium_ratio REAL DEFAULT 0',
        'large_ratio REAL DEFAULT 0',
        'avg_stone_size REAL DEFAULT 0',
        'embankment_method TEXT',
        'ancient_advice TEXT',
        'stone_distribution TEXT',
        'critical_velocity REAL DEFAULT 0',
        'estimated_scour REAL DEFAULT 0',
        'side_slope_left REAL DEFAULT 0',
        'side_slope_right REAL DEFAULT 0',
        'centroid_x REAL DEFAULT 0',
        'centroid_y REAL DEFAULT 0'
      ];

      let addIndex = 0;
      const addNextColumn = () => {
        if (addIndex >= columnsToAdd.length) {
          _createAncientTables().then(() => {
            db.get('SELECT COUNT(*) as count FROM hydrological_params', (err, row) => {
              if (err) {
                reject(err);
                return;
              }
              if (row.count === 0) {
                db.run(`
                  INSERT INTO hydrological_params 
                  (name, water_level, flow_velocity, wave_height, river_width, bank_slope)
                  VALUES (?, ?, ?, ?, ?, ?)
                `, ['默认水文参数', 3.5, 1.2, 0.8, 50, 0.6], (err) => {
                  if (err) reject(err);
                  else resolve();
                });
              } else {
                resolve();
              }
            });
          }).catch(reject);
          return;
        }
        
        addColumnIfNotExists('embankment_snapshots', columnsToAdd[addIndex], (err) => {
          addIndex++;
          addNextColumn();
        });
      };
      
      addNextColumn();
    });
  });
}

function _createAncientTables() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`
        CREATE TABLE IF NOT EXISTS ancient_projects (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          dynasty TEXT NOT NULL,
          location TEXT,
          river_name TEXT,
          stone_type TEXT,
          stone_size_min REAL,
          stone_size_max REAL,
          water_level REAL,
          flow_velocity REAL,
          bank_slope REAL,
          construction_method TEXT,
          stability_result TEXT,
          description TEXT,
          historical_reference TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS empirical_params (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          param_name TEXT NOT NULL,
          param_key TEXT NOT NULL UNIQUE,
          param_value REAL NOT NULL,
          unit TEXT,
          source TEXT,
          dynasty TEXT,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS scour_analysis (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          snapshot_id INTEGER,
          flow_velocity REAL NOT NULL,
          water_depth REAL NOT NULL,
          avg_stone_size REAL NOT NULL,
          critical_velocity REAL NOT NULL,
          velocity_ratio REAL NOT NULL,
          max_scour_depth REAL NOT NULL,
          avg_scour_depth REAL NOT NULL,
          scour_volume REAL DEFAULT 0,
          scour_pattern TEXT,
          grading_fine REAL DEFAULT 0,
          grading_small REAL DEFAULT 0,
          grading_medium REAL DEFAULT 0,
          grading_large REAL DEFAULT 0,
          stability_impact REAL DEFAULT 0,
          recommendation TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (snapshot_id) REFERENCES embankment_snapshots(id)
        )
      `, (err) => {
        if (err) {
          console.log('古代水利表已存在');
        }
      });

      db.get('SELECT COUNT(*) as count FROM ancient_projects', [], (err, row) => {
        if (err) { resolve(); return; }
        if (row.count === 0) {
          const ancientData = [
            ['灵渠石堤', '秦', '广西兴安', '漓江', '块石', 30, 70, 3.0, 1.5, 0.8, '级配法', '历经两千年犹存', '秦代史禄主持修建，沟通湘漓二水', '《史记·河渠书》'],
            ['都江堰鱼嘴', '秦', '四川成都', '岷江', '礓石', 60, 120, 5.0, 3.0, 0.5, '坡脚法', '分水稳定至今', '李冰父子主持，竹笼装石', '《华阳国志》'],
            ['黄河石堤', '汉', '河南开封', '黄河', '块石', 40, 80, 6.0, 2.5, 0.7, '层叠法', '堤身稳固三十年', '王景治河，修筑千里石堤', '《后汉书·王景传》'],
            ['钱塘江海塘', '唐', '浙江杭州', '钱塘江', '礓石', 80, 120, 4.0, 4.0, 0.6, '层叠法', '御潮百年', '唐代修筑斜坡石塘', '《新唐书·地理志》'],
            ['大运河石闸', '明', '山东济宁', '运河', '块石', 40, 60, 3.5, 1.0, 0.9, '级配法', '闸基稳定', '明代漕运要冲', '《明史·河渠志》'],
            ['荆江大堤', '清', '湖北荆州', '长江', '礓石', 70, 110, 8.0, 3.5, 0.4, '坡脚法', '固脚后堤稳', '清代加修抛石护脚', '《清史稿·河渠志》']
          ];

          const stmt = db.prepare(`
            INSERT INTO ancient_projects 
            (name, dynasty, location, river_name, stone_type, stone_size_min, stone_size_max,
             water_level, flow_velocity, bank_slope, construction_method, stability_result, description, historical_reference)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);

          for (const d of ancientData) {
            stmt.run(d);
          }
          stmt.finalize();
        }
      });

      db.get('SELECT COUNT(*) as count FROM empirical_params', [], (err, row) => {
        if (err) { resolve(); return; }
        if (row.count === 0) {
          const empiricalData = [
            ['希尔兹临界流速系数', 'shields_coefficient', 1.2, 'm/s', '希尔兹公式', '现代', '适用于泥沙起动计算'],
            ['石料比重', 'specific_gravity', 2.65, '', '经验值', '古代', '花岗岩类平均比重'],
            ['碎石稳定系数', 'stability_fine', 0.3, '', '《河防一览》', '明', '碎石填缝稳定系数'],
            ['拳石稳定系数', 'stability_small', 0.6, '', '《河防一览》', '明', '拳石打底稳定系数'],
            ['块石稳定系数', 'stability_medium', 0.85, '', '《治河方略》', '清', '块石为骨稳定系数'],
            ['礓石稳定系数', 'stability_large', 1.0, '', '《河防奏议》', '清', '礓石御浪稳定系数'],
            ['理想级配礓石比', 'ideal_large_ratio', 0.4, '', '级配法', '古代', '大石占比四成'],
            ['理想级配块石比', 'ideal_medium_ratio', 0.35, '', '级配法', '古代', '中石占比三成半'],
            ['理想级配拳石比', 'ideal_small_ratio', 0.2, '', '级配法', '古代', '小石占比两成'],
            ['理想级配碎石比', 'ideal_fine_ratio', 0.05, '', '级配法', '古代', '碎石占比半成'],
            ['安息角基数', 'repose_angle_base', 30, '度', '经验值', '古代', '抛石安息角基值'],
            ['冲刷经验系数', 'scour_factor', 0.3, '', '《治水筌蹄》', '明', '冲刷深度经验系数'],
            ['水流冲刷幂次', 'scour_exponent', 1.2, '', '经验公式', '现代', '流速冲刷幂次关系'],
            ['消浪粗糙系数', 'wave_roughness', 0.7, '', '《河防一览》', '明', '抛石消浪经验系数']
          ];

          const stmt = db.prepare(`
            INSERT INTO empirical_params 
            (param_name, param_key, param_value, unit, source, dynasty, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `);

          for (const d of empiricalData) {
            stmt.run(d);
          }
          stmt.finalize();
        }

        resolve();
      });
    });
  });
}

function getAllHydrologicalParams() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM hydrological_params ORDER BY created_at DESC', (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getHydrologicalParam(id) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM hydrological_params WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function createHydrologicalParam(data) {
  return new Promise((resolve, reject) => {
    db.run(`
      INSERT INTO hydrological_params 
      (name, water_level, flow_velocity, wave_height, river_width, bank_slope)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      data.name,
      data.water_level,
      data.flow_velocity,
      data.wave_height,
      data.river_width,
      data.bank_slope
    ], function(err) {
      if (err) reject(err);
      else getHydrologicalParam(this.lastID).then(resolve).catch(reject);
    });
  });
}

function updateHydrologicalParam(id, data) {
  return new Promise((resolve, reject) => {
    db.run(`
      UPDATE hydrological_params SET
        name = ?,
        water_level = ?,
        flow_velocity = ?,
        wave_height = ?,
        river_width = ?,
        bank_slope = ?
      WHERE id = ?
    `, [
      data.name,
      data.water_level,
      data.flow_velocity,
      data.wave_height,
      data.river_width,
      data.bank_slope,
      id
    ], (err) => {
      if (err) reject(err);
      else getHydrologicalParam(id).then(resolve).catch(reject);
    });
  });
}

function deleteHydrologicalParam(id) {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM embankment_snapshots WHERE hydrological_id = ?', [id], (err) => {
      if (err) {
        reject(err);
        return;
      }
      db.run('DELETE FROM hydrological_params WHERE id = ?', [id], (err) => {
        if (err) reject(err);
        else resolve({ success: true });
      });
    });
  });
}

function getAllSnapshots() {
  return new Promise((resolve, reject) => {
    db.all(`
      SELECT s.*, h.name as hydrological_name 
      FROM embankment_snapshots s
      LEFT JOIN hydrological_params h ON s.hydrological_id = h.id
      ORDER BY s.created_at DESC
    `, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getSnapshot(id) {
  return new Promise((resolve, reject) => {
    db.get(`
      SELECT s.*, h.name as hydrological_name 
      FROM embankment_snapshots s
      LEFT JOIN hydrological_params h ON s.hydrological_id = h.id
      WHERE s.id = ?
    `, [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function createSnapshot(data) {
  return new Promise((resolve, reject) => {
    const terrainData = data.terrainData || {};
    const scourDepth = terrainData.scourDepth || {};
    const crossSection = terrainData.crossSection || {};
    const ancientData = data.ancientEngineering || {};
    const grading = ancientData.grading || {};
    const ancientFormula = scourDepth.ancientFormulaResult || {};
    
    db.run(`
      INSERT INTO embankment_snapshots
      (name, hydrological_id, stones_data, stability_score, wave_dissipation, stone_count, total_volume,
       max_scour_depth, avg_scour_depth, max_scour_position, scour_area, avg_elevation,
       cross_section_area, embankment_height, top_width, bottom_width, terrain_profile,
       grading_score, dominant_class, fine_ratio, small_ratio, medium_ratio, large_ratio,
       avg_stone_size, embankment_method, ancient_advice, stone_distribution,
       critical_velocity, estimated_scour, side_slope_left, side_slope_right, centroid_x, centroid_y)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      data.name,
      data.hydrological_id || null,
      JSON.stringify(data.stones_data),
      data.stability_score,
      data.wave_dissipation,
      data.stone_count,
      data.total_volume,
      scourDepth.maxScourDepth || 0,
      scourDepth.avgScourDepth || 0,
      scourDepth.maxScourPosition || 0,
      scourDepth.scourArea || 0,
      terrainData.avgElevation || 0,
      crossSection.crossSectionalArea || 0,
      crossSection.height || 0,
      crossSection.topWidth || 0,
      crossSection.bottomWidth || 0,
      JSON.stringify(terrainData.profile || []),
      grading.gradingScore || 0,
      ancientData.dominantClass || null,
      grading.fine || 0,
      grading.small || 0,
      grading.medium || 0,
      grading.large || 0,
      grading.avgSize || 0,
      ancientData.embankmentMethod || 'jipei',
      JSON.stringify(ancientData.ancientAdvice || []),
      JSON.stringify(ancientData.stoneDistribution || {}),
      ancientFormula.criticalVelocity || 0,
      ancientFormula.estimatedScour || 0,
      crossSection.sideSlopeLeft || 0,
      crossSection.sideSlopeRight || 0,
      crossSection.centroid?.x || 0,
      crossSection.centroid?.y || 0
    ], function(err) {
      if (err) reject(err);
      else getSnapshot(this.lastID).then(resolve).catch(reject);
    });
  });
}

function deleteSnapshot(id) {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM embankment_snapshots WHERE id = ?', [id], (err) => {
      if (err) reject(err);
      else resolve({ success: true });
    });
  });
}

function getAncientProjects() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM ancient_projects ORDER BY dynasty, id', (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getEmpiricalParams() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM empirical_params ORDER BY id', (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function createScourAnalysis(data) {
  return new Promise((resolve, reject) => {
    db.run(`
      INSERT INTO scour_analysis
      (snapshot_id, flow_velocity, water_depth, avg_stone_size, critical_velocity, velocity_ratio,
       max_scour_depth, avg_scour_depth, scour_volume, scour_pattern,
       grading_fine, grading_small, grading_medium, grading_large,
       stability_impact, recommendation)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      data.snapshot_id || null,
      data.flow_velocity,
      data.water_depth,
      data.avg_stone_size,
      data.critical_velocity,
      data.velocity_ratio,
      data.max_scour_depth,
      data.avg_scour_depth,
      data.scour_volume || 0,
      data.scour_pattern || null,
      data.grading_fine || 0,
      data.grading_small || 0,
      data.grading_medium || 0,
      data.grading_large || 0,
      data.stability_impact || 0,
      data.recommendation || null
    ], function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, ...data });
    });
  });
}

function getScourAnalyses(snapshotId) {
  return new Promise((resolve, reject) => {
    if (snapshotId) {
      db.all('SELECT * FROM scour_analysis WHERE snapshot_id = ? ORDER BY created_at DESC', [snapshotId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    } else {
      db.all('SELECT * FROM scour_analysis ORDER BY created_at DESC LIMIT 50', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    }
  });
}

module.exports = {
  initDatabase,
  getAllHydrologicalParams,
  getHydrologicalParam,
  createHydrologicalParam,
  updateHydrologicalParam,
  deleteHydrologicalParam,
  getAllSnapshots,
  getSnapshot,
  createSnapshot,
  deleteSnapshot,
  getAncientProjects,
  getEmpiricalParams,
  createScourAnalysis,
  getScourAnalyses
};
