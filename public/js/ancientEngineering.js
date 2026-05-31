const AncientEngineering = {
  stoneClassifications: [
    { 
      name: '碎石', 
      nameAncient: '碎石', 
      sizeRange: [0, 20], 
      unit: 'cm',
      description: '填缝用小石子',
      ancientQuote: '小石填缝，使无间隙',
      stabilityFactor: 0.3,
      erosionResistance: 0.2,
      porosity: 0.15
    },
    { 
      name: '拳石', 
      nameAncient: '拳石', 
      sizeRange: [20, 40], 
      unit: 'cm',
      description: '如拳头大小，约20-40cm',
      ancientQuote: '拳石打底，如人之拳',
      stabilityFactor: 0.6,
      erosionResistance: 0.5,
      porosity: 0.25
    },
    { 
      name: '块石', 
      nameAncient: '块石', 
      sizeRange: [40, 70], 
      unit: 'cm',
      description: '方正大块，约40-70cm',
      ancientQuote: '块石为骨，堤身之主',
      stabilityFactor: 0.85,
      erosionResistance: 0.8,
      porosity: 0.35
    },
    { 
      name: '礓石', 
      nameAncient: '礓石', 
      sizeRange: [70, 120], 
      unit: 'cm',
      description: '巨型石块，70cm以上',
      ancientQuote: '礓石御浪，如城之堞',
      stabilityFactor: 1.0,
      erosionResistance: 1.0,
      porosity: 0.45
    }
  ],

  embankmentMethods: {
    cengdie: {
      name: '层叠法',
      description: '分层抛填，由下至上，每层厚薄均匀',
      steps: ['先抛坡脚', '次抛堤身', '后抛压顶'],
      layerThickness: 0.5,
      gradingRequirement: '下层礓石，中层块石，上层拳石'
    },
    jipei: {
      name: '级配法',
      description: '大小石搭配，大石在外，小石填缝',
      ratio: { large: 0.5, medium: 0.3, small: 0.2 },
      ancientPrinciple: '大石为骨，小石为肤，骨肉相附'
    },
    jiaodi: {
      name: '坡脚法',
      description: '先固坡脚，再筑堤身，脚稳则堤固',
      toeWidth: 3,
      toeDepth: 2,
      ancientAdvice: '堤之不稳，由于脚松，必先重其趾'
    }
  },

  empiricalFormulas: {
    criticalVelocityBySize: (sizeCm) => {
      const sizeM = sizeCm / 100;
      const shieldsParam = 0.06;
      const specificGravity = 2.65;
      const g = 9.8;
      return 1.2 * Math.sqrt(g * sizeM * (specificGravity - 1));
    },

    scourDepthByVelocity: (velocity, sizeCm, waterDepth) => {
      const sizeM = sizeCm / 100;
      const criticalVelocity = AncientEngineering.empiricalFormulas.criticalVelocityBySize(sizeCm);
      const velocityRatio = velocity / criticalVelocity;
      
      if (velocityRatio <= 1) return 0;
      
      const ancientFactor = 0.3;
      const depthFactor = Math.min(1, waterDepth / 5);
      const sizeFactor = Math.max(0.2, 1 - sizeM * 1.5);
      
      return ancientFactor * (velocityRatio - 1) * depthFactor * sizeFactor * 2;
    },

    stabilityByGrading: (grading) => {
      const largeStoneRatio = grading.large || 0;
      const mediumStoneRatio = grading.medium || 0;
      const smallStoneRatio = grading.small || 0;
      const fineRatio = grading.fine || 0;
      
      const optimalLarge = 0.4;
      const optimalMedium = 0.35;
      const optimalSmall = 0.2;
      const optimalFine = 0.05;
      
      const largeScore = Math.max(0, 100 - Math.abs(largeStoneRatio - optimalLarge) * 200);
      const mediumScore = Math.max(0, 100 - Math.abs(mediumStoneRatio - optimalMedium) * 200);
      const smallScore = Math.max(0, 100 - Math.abs(smallStoneRatio - optimalSmall) * 200);
      const fineScore = Math.max(0, 100 - Math.abs(fineRatio - optimalFine) * 300);
      
      return (largeScore * 0.4 + mediumScore * 0.3 + smallScore * 0.2 + fineScore * 0.1);
    },

    angleOfRepose: (sizeCm) => {
      const sizeM = sizeCm / 100;
      const baseAngle = 30;
      const sizeEffect = Math.min(15, sizeM * 20);
      return baseAngle + sizeEffect;
    },

    waveDissipation: (stoneSize, embankmentHeight, waveHeight) => {
      const sizeM = stoneSize / 100;
      const roughness = 0.6 + sizeM * 0.5;
      const heightRatio = Math.min(1, embankmentHeight / (waveHeight * 2));
      const ancientFactor = 0.7;
      
      return Math.min(100, roughness * heightRatio * ancientFactor * 100);
    }
  },

  ancientTexts: {
    'Song Dynasty · River Defense Guide': [
      '凡筑堤，必先相地势，度水势',
      '石之大小，以水之深浅为度',
      '水深一尺，石大一倍，水激石斯固'
    ],
    'Ming Dynasty · River Defense Overview': [
      '堤身之石，须分大小，大者在外，小者在内',
      '坡脚宜深，根柢方固',
      '凡水之性，急则冲，缓则淤'
    ],
    'Qing Dynasty · River Management Records': [
      '石堤之法，层累而上，层层夯实',
      '遇水则投石，遇弯则筑坝',
      '治河之道，宜疏不宜堵，宜导不宜逆'
    ]
  },

  getStoneClassification: (sizeCm) => {
    for (const cls of AncientEngineering.stoneClassifications) {
      if (sizeCm >= cls.sizeRange[0] && sizeCm < cls.sizeRange[1]) {
        return cls;
      }
    }
    return AncientEngineering.stoneClassifications[AncientEngineering.stoneClassifications.length - 1];
  },

  getGradingAnalysis: (stones) => {
    const total = stones.length;
    if (total === 0) {
      return {
        fine: 0, small: 0, medium: 0, large: 0,
        gradingScore: 0,
        dominantClass: null
      };
    }

    let fine = 0, small = 0, medium = 0, large = 0;
    let sizeSum = 0;

    for (const stone of stones) {
      const sizeCm = stone.radius * 2 / 30 * 100;
      sizeSum += sizeCm;
      const cls = AncientEngineering.getStoneClassification(sizeCm);
      
      if (cls.name === '碎石') fine++;
      else if (cls.name === '拳石') small++;
      else if (cls.name === '块石') medium++;
      else if (cls.name === '礓石') large++;
    }

    const grading = {
      fine: fine / total,
      small: small / total,
      medium: medium / total,
      large: large / total,
      avgSize: sizeSum / total,
      gradingScore: 0,
      dominantClass: null
    };

    grading.gradingScore = AncientEngineering.empiricalFormulas.stabilityByGrading(grading);

    const maxCount = Math.max(fine, small, medium, large);
    if (maxCount === large) grading.dominantClass = '礓石';
    else if (maxCount === medium) grading.dominantClass = '块石';
    else if (maxCount === small) grading.dominantClass = '拳石';
    else grading.dominantClass = '碎石';

    return grading;
  },

  getAncientAdvice: (grading, flowVelocity) => {
    const advice = [];
    
    if (grading.large < 0.3) {
      advice.push({
        type: 'warning',
        text: '礓石不足，宜加大石块比例。古云："大石为骨，无骨则瘫"',
        reference: '《河防一览》'
      });
    }
    
    if (grading.fine > 0.1) {
      advice.push({
        type: 'warning',
        text: '碎石过多，易被冲刷。古云："小石宜少，多则被水携去"',
        reference: '《治河方略》'
      });
    }
    
    if (flowVelocity > 2 && grading.large < 0.5) {
      advice.push({
        type: 'danger',
        text: '水流湍急，礓石不足半数，堤身危矣！急须增投大块石固脚。',
        reference: '《河防奏议》'
      });
    }
    
    if (grading.gradingScore >= 80) {
      advice.push({
        type: 'success',
        text: '级配优良，大小得宜，正合"骨肉相附"之古法。',
        reference: '《筑堤要诀》'
      });
    }
    
    if (advice.length === 0) {
      advice.push({
        type: 'info',
        text: '筑堤如筑城，宜层层夯实，步步为营。',
        reference: '《治水筌蹄》'
      });
    }
    
    return advice;
  }
};

window.AncientEngineering = AncientEngineering;
