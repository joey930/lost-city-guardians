import { SYNERGIES } from '../data/synergies.js';
import { GAME_WIDTH, MAP_AREA_HEIGHT } from '../config.js';

export class SynergyManager {
  constructor(scene, placementManager) {
    this.scene = scene;
    this.placementManager = placementManager;
    this.activeSynergies = [];
    this.previouslyActive = new Set();
    this.synergyLines = [];
    this.synergyPanel = [];
    this.beamGauge = 0;
    this.beamMaxGauge = 100;
    this.beamReady = false;
    this.beamFiring = false;

    // Track tower attack count for beam gauge
    this.lastAttackCounts = new Map();

    this.createBeamGaugeUI();
    this.createBeamButton();
    this.createSynergyPanel();
  }

  // ── Check which synergies are currently active ──
  checkSynergies() {
    const towers = this.placementManager.towers;
    const newActive = [];

    for (const synergy of SYNERGIES) {
      const [charA, charB] = synergy.characters;
      const towerA = towers.find((t) => t.towerKey === charA);
      const towerB = towers.find((t) => t.towerKey === charB);

      if (!towerA || !towerB) continue;

      if (synergy.condition === 'proximity') {
        const dx = towerA.x - towerB.x;
        const dy = towerA.y - towerB.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= synergy.range) {
          newActive.push({ ...synergy, towerA, towerB });
        }
      } else if (synergy.condition === 'both_placed') {
        newActive.push({ ...synergy, towerA, towerB });
      }
    }

    // Detect newly activated synergies
    const newActiveIds = new Set(newActive.map((s) => s.id));
    for (const s of newActive) {
      if (!this.previouslyActive.has(s.id)) {
        this.showSynergyNotification(s);
      }
    }
    this.previouslyActive = newActiveIds;
    this.activeSynergies = newActive;

    // Update visuals
    this.updateSynergyLines();
    this.updateSynergyPanel();
    this.updateBeamButton();

    return newActive;
  }

  // ── Apply passive synergy effects to tower stats ──
  applyPassiveSynergies() {
    const towers = this.placementManager.towers;

    // Reset synergy-modified stats each frame before reapplying
    for (const tower of towers) {
      if (tower._synergyDamageMultiplier) {
        tower._synergyDamageMultiplier = 1;
      }
      if (tower._synergyAttackSpeedMultiplier) {
        tower._synergyAttackSpeedMultiplier = 1;
      }
      if (tower._synergyCooldownMultiplier) {
        tower._synergyCooldownMultiplier = 1;
      }
      if (tower._synergyRangeMultiplier) {
        tower._synergyRangeMultiplier = 1;
      }
    }

    for (const synergy of this.activeSynergies) {
      if (synergy.type !== 'passive') continue;

      switch (synergy.id) {
        case 'mental_link': {
          // Double damage for sophie and fitz
          synergy.towerA._synergyDamageMultiplier = synergy.effect.damageMultiplier;
          synergy.towerB._synergyDamageMultiplier = synergy.effect.damageMultiplier;
          break;
        }
        case 'twin_bond': {
          // 1.3x attack speed for tam and linh
          synergy.towerA._synergyAttackSpeedMultiplier = synergy.effect.attackSpeedMultiplier;
          synergy.towerB._synergyAttackSpeedMultiplier = synergy.effect.attackSpeedMultiplier;
          break;
        }
        case 'emotion_read': {
          // Sophie cooldown reduction, Keefe range increase
          const sophie = synergy.towerA.towerKey === 'sophie' ? synergy.towerA : synergy.towerB;
          const keefe = synergy.towerA.towerKey === 'keefe' ? synergy.towerA : synergy.towerB;
          sophie._synergyCooldownMultiplier = synergy.effect.sophieCooldown;
          keefe._synergyRangeMultiplier = synergy.effect.keefeRange;
          break;
        }
      }
    }
  }

  // ── Beam gauge ──
  incrementBeamGauge(amount = 1) {
    if (this.beamFiring) return;
    this.beamGauge = Math.min(this.beamMaxGauge, this.beamGauge + amount);
    this.updateBeamGaugeUI();
    this.updateBeamButton();
  }

  createBeamGaugeUI() {
    const x = GAME_WIDTH - 195;
    const y = MAP_AREA_HEIGHT + 40;
    const w = 20;
    const h = 80;

    // Label
    this.beamGaugeLabel = this.scene.add.text(x + w / 2, y - 14, '빔', {
      fontSize: '10px', color: '#cc88ff', fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(55);

    // Background
    this.beamGaugeBg = this.scene.add.graphics().setDepth(55);
    this.beamGaugeBg.fillStyle(0x1a0a2a, 0.9);
    this.beamGaugeBg.fillRoundedRect(x, y, w, h, 4);
    this.beamGaugeBg.lineStyle(1, 0x9a6aee, 0.4);
    this.beamGaugeBg.strokeRoundedRect(x, y, w, h, 4);

    // Fill bar
    this.beamGaugeFill = this.scene.add.graphics().setDepth(56);

    // Percentage text
    this.beamGaugeText = this.scene.add.text(x + w / 2, y + h + 10, '0%', {
      fontSize: '9px', color: '#9a6aee', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(56);

    this.beamGaugeX = x;
    this.beamGaugeY = y;
    this.beamGaugeW = w;
    this.beamGaugeH = h;

    this.updateBeamGaugeUI();
  }

  updateBeamGaugeUI() {
    const { beamGaugeX: x, beamGaugeY: y, beamGaugeW: w, beamGaugeH: h } = this;
    const ratio = this.beamGauge / this.beamMaxGauge;
    const fillH = Math.floor(h * ratio);

    this.beamGaugeFill.clear();
    if (fillH > 0) {
      const color = ratio >= 1 ? 0xcc44ff : 0x9a6aee;
      this.beamGaugeFill.fillStyle(color, 0.8);
      this.beamGaugeFill.fillRoundedRect(x + 2, y + h - fillH, w - 4, fillH, 2);

      // Glow when full
      if (ratio >= 1) {
        this.beamGaugeFill.fillStyle(0xee88ff, 0.3);
        this.beamGaugeFill.fillRoundedRect(x, y, w, h, 4);
      }
    }

    this.beamGaugeText.setText(`${Math.floor(this.beamGauge)}%`);
    this.beamGaugeText.setColor(ratio >= 1 ? '#cc44ff' : '#9a6aee');
  }

  createBeamButton() {
    const x = GAME_WIDTH - 195;
    const y = MAP_AREA_HEIGHT + 100;

    this.beamBtnBg = this.scene.add.graphics().setDepth(55);
    this.beamBtnText = this.scene.add.text(x + 10, y, '보라색 빔', {
      fontSize: '10px', color: '#cc88ff', fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(56).setAlpha(0);

    this.beamBtnHit = this.scene.add.rectangle(x + 10, y, 70, 24, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(57).setVisible(false);

    this.beamBtnHit.on('pointerdown', () => {
      this.firePurpleBeam();
    });

    this.beamBtnHit.on('pointerover', () => {
      if (this.beamReady) {
        this.beamBtnText.setScale(1.1);
      }
    });
    this.beamBtnHit.on('pointerout', () => {
      this.beamBtnText.setScale(1);
    });
  }

  updateBeamButton() {
    const tamWylieActive = this.activeSynergies.some((s) => s.id === 'purple_beam');
    const gaugeReady = this.beamGauge >= this.beamMaxGauge;
    this.beamReady = tamWylieActive && gaugeReady && !this.beamFiring;

    const x = GAME_WIDTH - 195;
    const y = MAP_AREA_HEIGHT + 100;

    this.beamBtnBg.clear();
    if (this.beamReady) {
      this.beamBtnBg.fillStyle(0x6a2aaa, 0.9);
      this.beamBtnBg.fillRoundedRect(x - 25, y - 12, 70, 24, 6);
      this.beamBtnBg.lineStyle(2, 0xcc44ff, 0.8);
      this.beamBtnBg.strokeRoundedRect(x - 25, y - 12, 70, 24, 6);
      this.beamBtnText.setAlpha(1);
      this.beamBtnHit.setVisible(true);
    } else {
      this.beamBtnText.setAlpha(0);
      this.beamBtnHit.setVisible(false);
    }
  }

  // ── Fire the purple beam ──
  firePurpleBeam() {
    if (!this.beamReady) return;
    this.beamFiring = true;

    const synergy = this.activeSynergies.find((s) => s.id === 'purple_beam');
    if (!synergy) { this.beamFiring = false; return; }

    const { towerA: tam, towerB: wylie } = synergy;

    // Camera shake
    this.scene.cameras.main.shake(400, 0.015);

    // Screen flash - purple
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.centerX,
      this.scene.cameras.main.centerY,
      this.scene.cameras.main.width,
      this.scene.cameras.main.height,
      0xaa44ff, 0.3,
    ).setDepth(100).setScrollFactor(0);
    this.scene.tweens.add({
      targets: flash, alpha: 0, duration: 500,
      onComplete: () => flash.destroy(),
    });

    // Draw the beam line
    const beamGraphics = this.scene.add.graphics().setDepth(30);

    // Thick purple beam
    const dx = wylie.x - tam.x;
    const dy = wylie.y - tam.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Draw multiple layers for glow effect
    const layers = [
      { width: 40, color: 0xaa44ff, alpha: 0.15 },
      { width: 24, color: 0xbb55ff, alpha: 0.3 },
      { width: 12, color: 0xcc66ff, alpha: 0.5 },
      { width: 6, color: 0xdd88ff, alpha: 0.8 },
      { width: 2, color: 0xffffff, alpha: 1 },
    ];

    for (const layer of layers) {
      beamGraphics.lineStyle(layer.width, layer.color, layer.alpha);
      beamGraphics.lineBetween(tam.x, tam.y, wylie.x, wylie.y);
    }

    // Particle effects along beam
    const steps = Math.ceil(dist / 20);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = tam.x + dx * t;
      const py = tam.y + dy * t;
      const particle = this.scene.add.circle(
        px + (Math.random() - 0.5) * 20,
        py + (Math.random() - 0.5) * 20,
        3 + Math.random() * 4,
        Math.random() > 0.5 ? 0xcc44ff : 0xffffff,
        0.8,
      ).setDepth(31);

      this.scene.tweens.add({
        targets: particle,
        x: particle.x + (Math.random() - 0.5) * 30,
        y: particle.y - 20 - Math.random() * 20,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 500 + Math.random() * 500,
        onComplete: () => particle.destroy(),
      });
    }

    // Damage all enemies in the beam's path
    const enemies = this.scene.waveManager.enemies;
    const beamWidth = 40; // hit detection width

    // Perpendicular direction for line-point distance
    const nx = -dy / dist;
    const ny = dx / dist;

    enemies.forEach((enemy) => {
      if (!enemy.alive) return;

      // Project enemy position onto beam line
      const ex = enemy.x - tam.x;
      const ey = enemy.y - tam.y;

      // Distance along beam direction
      const along = (ex * dx + ey * dy) / dist;
      // Distance perpendicular to beam
      const perp = Math.abs(ex * nx + ey * ny);

      if (along >= -10 && along <= dist + 10 && perp <= beamWidth) {
        // Deal damage
        enemy.takeDamage(synergy.effect.damage);

        // Show damage number
        if (this.scene.combatManager) {
          this.scene.combatManager.showDamageNumber(enemy.x, enemy.y, synergy.effect.damage);
        }

        // Apply slow for 3 seconds
        if (synergy.effect.slow) {
          enemy.speed = enemy.baseSpeed * 0.3;
          this.scene.time.delayedCall(3000, () => {
            if (enemy.alive) enemy.speed = enemy.baseSpeed;
          });
        }

        // Apply defense reduction
        if (synergy.effect.defDown) {
          enemy._defDown = synergy.effect.defDown;
          this.scene.time.delayedCall(3000, () => {
            if (enemy.alive) delete enemy._defDown;
          });
        }

        // Purple tint on hit
        if (enemy.sprite) {
          enemy.sprite.setTint(0xaa44ff);
          this.scene.time.delayedCall(3000, () => {
            if (enemy.alive && enemy.sprite) enemy.sprite.clearTint();
          });
        }
      }
    });

    // Dramatic effects on the two towers
    [tam, wylie].forEach((tower) => {
      tower.sprite.setTint(0xcc44ff);
      this.scene.tweens.add({
        targets: tower.sprite,
        scaleX: 1.4, scaleY: 1.4,
        duration: 200, yoyo: true,
      });
      this.scene.time.delayedCall(1000, () => {
        if (tower.sprite) tower.sprite.clearTint();
      });
    });

    // Sound effect
    if (this.scene.soundMgr) {
      this.scene.soundMgr.playSfxLaser();
    }

    // Fade beam out
    this.scene.tweens.add({
      targets: beamGraphics,
      alpha: 0,
      duration: 1000,
      delay: 500,
      onComplete: () => beamGraphics.destroy(),
    });

    // Reset gauge
    this.beamGauge = 0;
    this.updateBeamGaugeUI();

    this.scene.time.delayedCall(1500, () => {
      this.beamFiring = false;
      this.updateBeamButton();
    });
  }

  // ── Synergy notification popup ──
  showSynergyNotification(synergy) {
    const text = this.scene.add.text(
      GAME_WIDTH / 2, MAP_AREA_HEIGHT / 2 + 40,
      `시너지 활성: ${synergy.name}!`,
      {
        fontSize: '20px', color: '#cc88ff', fontFamily: 'sans-serif',
        fontStyle: 'bold', stroke: '#000000', strokeThickness: 4,
      },
    ).setOrigin(0.5).setDepth(100).setAlpha(0).setScale(0.5);

    this.scene.tweens.add({
      targets: text,
      alpha: 1, scaleX: 1, scaleY: 1,
      duration: 300, ease: 'Back.easeOut',
    });
    this.scene.tweens.add({
      targets: text,
      alpha: 0, y: text.y - 30,
      duration: 500, delay: 1500,
      onComplete: () => text.destroy(),
    });
  }

  // ── Glowing lines between synergy partners ──
  updateSynergyLines() {
    // Destroy old lines
    this.synergyLines.forEach((l) => l.destroy());
    this.synergyLines = [];

    for (const synergy of this.activeSynergies) {
      if (synergy.type !== 'passive') continue;

      const g = this.scene.add.graphics().setDepth(8);
      const { towerA, towerB } = synergy;

      // Pulsing glow line
      g.lineStyle(4, 0xcc88ff, 0.15);
      g.lineBetween(towerA.x, towerA.y, towerB.x, towerB.y);
      g.lineStyle(2, 0xcc88ff, 0.35);
      g.lineBetween(towerA.x, towerA.y, towerB.x, towerB.y);
      g.lineStyle(1, 0xffffff, 0.4);
      g.lineBetween(towerA.x, towerA.y, towerB.x, towerB.y);

      this.synergyLines.push(g);

      // Pulse animation
      this.scene.tweens.add({
        targets: g,
        alpha: { from: 1, to: 0.3 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  // ── Synergy panel (top-right) ──
  createSynergyPanel() {
    this.panelBg = this.scene.add.graphics().setDepth(100).setAlpha(0);
    this.panelTexts = [];
  }

  updateSynergyPanel() {
    // Clear old panel elements
    this.panelBg.clear();
    this.panelTexts.forEach((t) => t.destroy());
    this.panelTexts = [];

    const activePassive = this.activeSynergies.filter((s) => s.type === 'passive');
    if (activePassive.length === 0) {
      this.panelBg.setAlpha(0);
      return;
    }

    const panelX = GAME_WIDTH - 180;
    const panelY = 2;
    const panelW = 170;
    const lineH = 16;
    const panelH = 8 + activePassive.length * lineH + 4;

    this.panelBg.setAlpha(1);
    this.panelBg.fillStyle(0x0a0a1a, 0.85);
    this.panelBg.fillRoundedRect(panelX, panelY, panelW, panelH, 6);
    this.panelBg.lineStyle(1, 0xcc88ff, 0.4);
    this.panelBg.strokeRoundedRect(panelX, panelY, panelW, panelH, 6);

    activePassive.forEach((synergy, i) => {
      const txt = this.scene.add.text(
        panelX + 8, panelY + 4 + i * lineH,
        `✦ ${synergy.name}`,
        {
          fontSize: '10px', color: '#cc88ff', fontFamily: 'sans-serif',
          stroke: '#000000', strokeThickness: 2,
        },
      ).setDepth(101);
      this.panelTexts.push(txt);
    });
  }

  // Cleanup
  destroy() {
    this.synergyLines.forEach((l) => l.destroy());
    this.panelTexts.forEach((t) => t.destroy());
    this.panelBg.destroy();
    this.beamGaugeBg.destroy();
    this.beamGaugeFill.destroy();
    this.beamGaugeText.destroy();
    this.beamGaugeLabel.destroy();
    this.beamBtnBg.destroy();
    this.beamBtnText.destroy();
    this.beamBtnHit.destroy();
  }
}
