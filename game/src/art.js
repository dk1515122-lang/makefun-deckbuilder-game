// art.js — every picture in LANTERNFALL is drawn by code: the storm-lit
// lighthouse backdrop, the Keeper, thirteen drowned creatures, and a set of
// hand-drawn SVG glyphs for cards, relics, potions and map rooms.
// No image files, no fonts, no network — canvas and inline SVG only.

/** Deterministic speckle source so painted details never flicker. */
function speckle(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h ^= h >>> 13;
    return ((h >>> 0) % 10000) / 10000;
  };
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * The room behind every screen: arched stone windows onto a storm sea,
 * the great lens glowing above, rain, waves, a far ship, hanging lanterns.
 * `act` shifts the palette deeper and stranger as the climb goes on.
 */
export function drawBackdrop(ctx, w, h, act = 0, t = 0) {
  const palettes = [
    { sky: ['#0b2239', '#123a5c', '#1b567f'], sea: '#0a2e47', stone: '#1c2733', stoneHi: '#2c3d4f' },
    { sky: ['#101a33', '#1d2c52', '#2b4470'], sea: '#0d2742', stone: '#1a2233', stoneHi: '#2a3752' },
    { sky: ['#1a1030', '#2c1a4d', '#472a6e'], sea: '#160f33', stone: '#211a33', stoneHi: '#362a52' },
  ];
  const pal = palettes[Math.min(act, 2)];
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, pal.sky[0]);
  sky.addColorStop(0.55, pal.sky[1]);
  sky.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Moon and its halo, top right.
  glowDot(ctx, w * 0.84, h * 0.16, 130, 'rgba(220,235,255,0.35)');
  ellipse(ctx, w * 0.84, h * 0.16, 34, 34, '#e8f1fb');
  ellipse(ctx, w * 0.825, h * 0.145, 7, 7, 'rgba(160,180,205,0.5)');
  ellipse(ctx, w * 0.855, h * 0.185, 5, 5, 'rgba(160,180,205,0.45)');

  // Stars pricking through, and the great lamp's beam sweeping the storm.
  const starRnd = speckle('stars');
  ctx.fillStyle = 'rgba(235,244,255,0.8)';
  for (let i = 0; i < 110; i++) {
    const sx = starRnd() * w;
    const sy = starRnd() * h * 0.5;
    ctx.globalAlpha = 0.25 + starRnd() * 0.75;
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
  ctx.globalAlpha = 1;
  const beamAngle = Math.sin(t * 0.22) * 0.5 + 0.35;
  const beamGrad = ctx.createLinearGradient(w * 0.5, -40, w * 0.5 + Math.sin(beamAngle) * 900, 620);
  beamGrad.addColorStop(0, 'rgba(255,224,150,0.20)');
  beamGrad.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, -40);
  ctx.lineTo(w * 0.5 + Math.sin(beamAngle - 0.16) * 980, 640);
  ctx.lineTo(w * 0.5 + Math.sin(beamAngle + 0.16) * 980, 640);
  ctx.closePath();
  ctx.fill();

  // Storm clouds: layered dark ellipses drifting slowly.
  const rnd = speckle('clouds');
  ctx.fillStyle = 'rgba(8,16,28,0.55)';
  for (let i = 0; i < 26; i++) {
    const cx = ((rnd() * 1.3 - 0.15 + t * 0.004 * (0.5 + rnd())) % 1.3) * w;
    const cy = rnd() * h * 0.34;
    ellipse(ctx, cx, cy, 60 + rnd() * 130, 16 + rnd() * 26, 'rgba(8,16,28,0.5)');
  }

  // The sea: stacked wave bands with foam crests.
  const horizon = h * 0.62;
  ctx.fillStyle = pal.sea;
  ctx.fillRect(0, horizon, w, h - horizon);
  for (let band = 0; band < 7; band++) {
    const y = horizon + band * (h - horizon) / 7;
    ctx.strokeStyle = `rgba(150,210,240,${0.10 + band * 0.035})`;
    ctx.lineWidth = 2 + band * 0.7;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 14) {
      const yy = y + Math.sin(x * 0.012 + t * (0.7 + band * 0.22) + band * 2.1) * (3 + band * 1.6);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Moon glitter on the water.
  const glit = speckle('glitter');
  ctx.fillStyle = 'rgba(230,242,255,0.5)';
  for (let i = 0; i < 90; i++) {
    const gx = w * 0.84 + (glit() - 0.5) * w * 0.22;
    const gy = horizon + glit() * (h - horizon) * 0.8;
    ctx.fillRect(gx, gy, 3 + glit() * 14, 1.6);
  }

  // A far ship riding the swell, lantern lit.
  const shipX = w * 0.16 + Math.sin(t * 0.3) * 6;
  const shipY = horizon - 6 + Math.sin(t * 0.9) * 3;
  ctx.fillStyle = '#08131f';
  ctx.beginPath();
  ctx.moveTo(shipX - 46, shipY);
  ctx.lineTo(shipX + 46, shipY);
  ctx.lineTo(shipX + 30, shipY + 14);
  ctx.lineTo(shipX - 30, shipY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 2, shipY - 52, 4, 52);
  ctx.beginPath();
  ctx.moveTo(shipX + 3, shipY - 50);
  ctx.lineTo(shipX + 34, shipY - 6);
  ctx.lineTo(shipX + 3, shipY - 6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(200,218,235,0.75)';
  ctx.fill();
  glowDot(ctx, shipX - 34, shipY - 10, 26, 'rgba(255,190,90,0.8)');
  ellipse(ctx, shipX - 34, shipY - 10, 3.5, 3.5, '#ffd98a');

  drawStoneRoom(ctx, w, h, pal, t);
  drawRain(ctx, w, h, t);
}

/** Stone arches, pillars, floor and hanging lanterns framing the scene. */
function drawStoneRoom(ctx, w, h, pal, t) {
  const floorY = h * 0.74;
  // Three tall arched windows with stone mullions frame the storm.
  for (const fx of [0.24, 0.5, 0.76]) {
    const cx = w * fx;
    const top = 66;
    const bottom = floorY - 8;
    const halfW = 118;
    ctx.strokeStyle = pal.stoneHi;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, bottom);
    ctx.lineTo(cx - halfW, top + halfW);
    ctx.arc(cx, top + halfW, halfW, Math.PI, 0);
    ctx.lineTo(cx + halfW, bottom);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(16,26,38,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx, top + 6); ctx.lineTo(cx, bottom);
    ctx.moveTo(cx - halfW + 6, top + 190); ctx.lineTo(cx + halfW - 6, top + 190);
    ctx.moveTo(cx - halfW + 6, top + 330); ctx.lineTo(cx + halfW - 6, top + 330);
    ctx.stroke();
    // Rain streaming down the glass.
    ctx.strokeStyle = 'rgba(190,220,245,0.20)';
    ctx.lineWidth = 2;
    const glass = speckle(`glass-${fx}`);
    ctx.beginPath();
    for (let i = 0; i < 22; i++) {
      const gx = cx - halfW + 14 + glass() * (halfW * 2 - 28);
      const gy = top + 30 + ((glass() + t * 0.05) % 1) * (bottom - top - 70);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 2, gy + 26 + glass() * 30);
    }
    ctx.stroke();
  }
  // Floor: wet flagstones with lantern reflections.
  const floor = ctx.createLinearGradient(0, floorY, 0, h);
  floor.addColorStop(0, pal.stoneHi);
  floor.addColorStop(1, '#0a0f16');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, w, h - floorY);
  const stones = speckle('flagstones');
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = floorY + (i / 9) * (h - floorY);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = stones() * w;
    const y = floorY + stones() * (h - floorY);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30 + stones() * 70, y); ctx.stroke();
  }
  glowDot(ctx, w * 0.5, floorY + 30, w * 0.42, 'rgba(255,180,80,0.10)');

  // Side pillars with arched tops.
  for (const side of [0, 1]) {
    const x = side ? w - 86 : 0;
    const grad = ctx.createLinearGradient(x, 0, x + 86, 0);
    grad.addColorStop(0, side ? pal.stoneHi : '#0d141e');
    grad.addColorStop(0.5, pal.stone);
    grad.addColorStop(1, side ? '#0d141e' : pal.stoneHi);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 86, floorY + 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    for (let y = 34; y < floorY; y += 44) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 86, y); ctx.stroke();
    }
    // Arch curve into the room.
    ctx.beginPath();
    ctx.arc(side ? w - 86 : 86, 150, 150, side ? Math.PI : Math.PI * 1.5, side ? Math.PI * 1.5 : Math.PI * 2);
    ctx.strokeStyle = pal.stoneHi;
    ctx.lineWidth = 26;
    ctx.stroke();
  }
  // Top beam.
  ctx.fillStyle = pal.stone;
  ctx.fillRect(0, 0, w, 30);
  ctx.fillStyle = 'rgba(255,190,90,0.16)';
  ctx.fillRect(0, 30, w, 3);

  // Hanging lanterns swaying on chains.
  for (const fx of [0.14, 0.5, 0.86]) {
    const sway = Math.sin(t * 1.1 + fx * 9) * 7;
    const x = w * fx + sway;
    const y = 96 + Math.abs(Math.sin(t * 1.1 + fx * 9)) * 4;
    ctx.strokeStyle = 'rgba(10,14,20,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w * fx, 30); ctx.lineTo(x, y - 18); ctx.stroke();
    glowDot(ctx, x, y, 74, 'rgba(255,176,66,0.42)');
    ctx.fillStyle = '#2a1c0c';
    ctx.fillRect(x - 13, y - 18, 26, 7);
    ctx.fillRect(x - 13, y + 13, 26, 7);
    const glass = ctx.createLinearGradient(x, y - 12, x, y + 14);
    glass.addColorStop(0, '#ffe9b0');
    glass.addColorStop(0.5, '#ffb340');
    glass.addColorStop(1, '#e07b1e');
    ctx.fillStyle = glass;
    ctx.fillRect(x - 10, y - 11, 20, 24);
    ellipse(ctx, x, y + 1, 4.5, 8, '#fff3cf');
  }
}

function drawRain(ctx, w, h, t) {
  ctx.strokeStyle = 'rgba(180,215,245,0.28)';
  ctx.lineWidth = 1.4;
  const rnd = speckle('rain');
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const rx = rnd() * w;
    const speed = 0.55 + rnd() * 0.7;
    const ry = ((rnd() + t * speed) % 1) * h;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 15);
  }
  ctx.stroke();
}

/** The Keeper: oilskin coat, sou'wester hat, harpoon, and the great lantern. */
export function drawKeeper(ctx, x, y, s, t = 0, hurtFlash = 0) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 2 * s);
  ctx.scale(s, s);
  // Lantern glow first, so it lights the coat.
  glowDot(ctx, 52, -58, 95, 'rgba(255,178,66,0.5)');
  // Coat: a long oilskin trapezoid with a wet sheen.
  const coat = ctx.createLinearGradient(-34, -120, 34, 0);
  coat.addColorStop(0, '#c98a2d');
  coat.addColorStop(0.55, '#a86e1f');
  coat.addColorStop(1, '#7c4f14');
  ctx.fillStyle = hurtFlash > 0 ? '#e8e2d4' : coat;
  ctx.beginPath();
  ctx.moveTo(-20, -118);
  ctx.quadraticCurveTo(0, -128, 20, -118);
  ctx.lineTo(34, -6);
  ctx.quadraticCurveTo(0, 4, -34, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,6,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -116); ctx.lineTo(0, -8); ctx.stroke();
  for (const by of [-96, -76, -56, -36]) ellipse(ctx, 7, by, 3, 3, '#3a2708');
  // Belt and pouch.
  ctx.fillStyle = '#4a2f10';
  ctx.fillRect(-26, -52, 52, 9);
  ctx.fillStyle = '#6b4a1e';
  ctx.fillRect(12, -44, 16, 18);
  // Scarf.
  ctx.fillStyle = '#8e2f35';
  ctx.beginPath();
  ctx.moveTo(-16, -122); ctx.lineTo(16, -122); ctx.lineTo(10, -104); ctx.lineTo(-12, -106);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-20, -108, 9, 30);
  // Head, beard, sou'wester.
  ellipse(ctx, 0, -136, 17, 19, '#e0aa7e');
  ctx.fillStyle = '#d8d3c8';
  ctx.beginPath();
  ctx.moveTo(-15, -128);
  ctx.quadraticCurveTo(0, -96, 15, -128);
  ctx.quadraticCurveTo(8, -118, 0, -118);
  ctx.quadraticCurveTo(-8, -118, -15, -128);
  ctx.fill();
  ellipse(ctx, -6, -140, 2.6, 3.2, '#1c1410');
  ellipse(ctx, 7, -140, 2.6, 3.2, '#1c1410');
  ctx.fillStyle = '#b57e24';
  ctx.beginPath();
  ctx.ellipse(0, -152, 30, 8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-17, -152);
  ctx.quadraticCurveTo(0, -178, 17, -152);
  ctx.closePath();
  ctx.fillStyle = '#c98a2d';
  ctx.fill();
  // Left arm holds the harpoon, point up.
  ctx.strokeStyle = '#8a5a18';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-18, -108); ctx.lineTo(-40, -66); ctx.stroke();
  ctx.strokeStyle = '#5a3d1c';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(-46, -150); ctx.lineTo(-34, -28); ctx.stroke();
  ctx.fillStyle = '#cfd8e2';
  ctx.beginPath();
  ctx.moveTo(-47, -172); ctx.lineTo(-40, -148); ctx.lineTo(-52, -146);
  ctx.closePath(); ctx.fill();
  // Right arm raises the lantern.
  ctx.strokeStyle = '#8a5a18';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(18, -108); ctx.lineTo(46, -84); ctx.stroke();
  ctx.strokeStyle = '#2a1c0c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(46, -84); ctx.lineTo(52, -76); ctx.stroke();
  ctx.fillStyle = '#2a1c0c';
  ctx.fillRect(39, -76, 26, 6);
  ctx.fillRect(39, -42, 26, 6);
  const glass = ctx.createLinearGradient(52, -72, 52, -44);
  glass.addColorStop(0, '#fff0bc');
  glass.addColorStop(0.5, '#ffb340');
  glass.addColorStop(1, '#e07b1e');
  ctx.fillStyle = glass;
  ctx.fillRect(42, -70, 20, 28);
  ellipse(ctx, 52, -56 + Math.sin(t * 7) * 1.4, 5, 10, '#fff6d8');
  // Boots in the puddle.
  ctx.fillStyle = '#241a10';
  ctx.fillRect(-24, -8, 17, 9);
  ctx.fillRect(8, -8, 17, 9);
  ctx.restore();
}

const CREATURE_PALETTES = {
  imp: ['#2e7d6b', '#17473d', '#b8ffd9'],
  eel: ['#9fd8e8', '#3d7d99', '#eafcff'],
  chorister: ['#5a6b8c', '#2c3850', '#cfe0ff'],
  hound: ['#4d7a3a', '#27401d', '#e4ffb8'],
  moth: ['#c9a86a', '#7a5c30', '#ffe9b0'],
  widow: ['#4a5a6e', '#232f3e', '#dfeaf5'],
  crab: ['#a85a34', '#5f3018', '#ffd9a8'],
  wraith: ['#7a86a8', '#3a4260', '#e6ecff'],
  golem: ['#8c6a8a', '#4a3550', '#ffd9f2'],
  petrel: ['#dfe6ee', '#7d8ea3', '#20303f'],
  admiral: ['#3a5a7d', '#1c2f45', '#ffe9a8'],
  mothmother: ['#d9b878', '#8a6a34', '#fff3cf'],
  oldkeeper: ['#8a6a3a', '#4a3818', '#ffe9b0'],
  hollowtide: ['#1f6d8c', '#0d3550', '#b8f2ff'],
  leviathan: ['#7db8d9', '#33617f', '#ffffff'],
  firstkeeper: ['#6e4a8c', '#37204d', '#ffd98a'],
};

function creatureBody(ctx, w2, h2, pal, flash) {
  const g = ctx.createRadialGradient(-w2 * 0.3, -h2 * 0.55, 8, 0, -h2 * 0.4, h2 * 0.85);
  g.addColorStop(0, flash > 0 ? '#f4f0e6' : pal[0]);
  g.addColorStop(1, flash > 0 ? '#cfc8b8' : pal[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w2, 0);
  ctx.quadraticCurveTo(-w2 * 1.05, -h2 * 0.75, -w2 * 0.35, -h2 * 0.97);
  ctx.quadraticCurveTo(0, -h2 * 1.08, w2 * 0.35, -h2 * 0.97);
  ctx.quadraticCurveTo(w2 * 1.05, -h2 * 0.75, w2, 0);
  ctx.quadraticCurveTo(0, h2 * 0.07, -w2, 0);
  ctx.fill();
}

function creatureEyes(ctx, positions, r, color) {
  for (const [x, y] of positions) {
    glowDot(ctx, x, y, r * 3.4, 'rgba(255,220,150,0.35)');
    ellipse(ctx, x, y, r, r * 1.15, color);
    ellipse(ctx, x, y, r * 0.42, r * 0.62, '#10161f');
  }
}

function creatureTeeth(ctx, x, y, w2, n, color = '#eef3f6') {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const tx = x - w2 + (2 * w2 * i) / (n - 1);
    ctx.beginPath();
    ctx.moveTo(tx - 4, y);
    ctx.lineTo(tx + 4, y);
    ctx.lineTo(tx, y + 13 + (i % 2) * 5);
    ctx.closePath();
    ctx.fill();
  }
}

function tentacles(ctx, baseY, spread, count, color, t, len = 46) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const fx = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    ctx.lineWidth = 9 - Math.abs(fx) * 3;
    ctx.beginPath();
    ctx.moveTo(fx * spread, baseY);
    ctx.quadraticCurveTo(
      fx * spread * 1.35, baseY + len * 0.55,
      fx * spread * 1.6 + Math.sin(t * 2.2 + i * 1.7) * 9, baseY + len,
    );
    ctx.stroke();
  }
}

/**
 * Draw one drowned creature standing on the point (x, y), `s` ≈ height/170.
 * Each of the thirteen kinds has its own silhouette and props.
 */
export function drawCreature(ctx, art, x, y, s, t = 0, flash = 0) {
  const pal = CREATURE_PALETTES[art] || CREATURE_PALETTES.imp;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.8 + x * 0.01) * 3 * s);
  ctx.scale(s, s);
  // Wet shadow under the thing.
  ellipse(ctx, 0, 4, 62, 11, 'rgba(0,0,0,0.42)');
  const rnd = speckle(art);

  switch (art) {
    case 'imp': {
      tentacles(ctx, -14, 34, 5, pal[1], t, 26);
      creatureBody(ctx, 46, 118, pal, flash);
      // Fin ears and a crest.
      ctx.fillStyle = pal[1];
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 34, -96);
        ctx.lineTo(side * 74, -122);
        ctx.lineTo(side * 44, -66);
        ctx.closePath(); ctx.fill();
      }
      creatureEyes(ctx, [[-16, -88], [16, -88]], 7, pal[2]);
      ctx.fillStyle = '#0d2a24';
      ctx.beginPath(); ctx.ellipse(0, -58, 24, 11, 0, 0, Math.PI); ctx.fill();
      creatureTeeth(ctx, 0, -58, 19, 6);
      break;
    }
    case 'eel': {
      // A glassy S-curve body with visible ribs.
      ctx.strokeStyle = pal[0];
      ctx.lineCap = 'round';
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(-52, -8);
      ctx.bezierCurveTo(-70, -70, 44, -62, 30, -118);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const yy = -24 - i * 14;
        ctx.beginPath();
        ctx.arc(-6 + Math.sin(i * 1.2) * 26, yy, 15, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
      ellipse(ctx, 32, -128, 24, 19, flash > 0 ? '#f4f0e6' : pal[0]);
      creatureEyes(ctx, [[24, -134], [42, -134]], 5.5, '#fff6d8');
      creatureTeeth(ctx, 34, -116, 14, 5);
      // Tail fin.
      ctx.fillStyle = 'rgba(159,216,232,0.6)';
      ctx.beginPath();
      ctx.moveTo(-52, -8); ctx.lineTo(-92, -34); ctx.lineTo(-84, 4);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'chorister': {
      creatureBody(ctx, 44, 148, pal, flash);
      // Choir robe stripes and a hymn book.
      ctx.strokeStyle = 'rgba(220,232,255,0.35)';
      ctx.lineWidth = 5;
      for (const fx of [-22, 0, 22]) {
        ctx.beginPath(); ctx.moveTo(fx, -96); ctx.lineTo(fx * 1.3, -8); ctx.stroke();
      }
      ctx.fillStyle = '#e8e2d0';
      ctx.fillRect(-26, -72, 52, 36);
      ctx.strokeStyle = '#8a7a5a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-26, -72, 52, 36);
      ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(0, -36); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-20, -64 + i * 7); ctx.lineTo(-5, -64 + i * 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(5, -64 + i * 7); ctx.lineTo(20, -64 + i * 7); ctx.stroke();
      }
      // Arms cradling the hymn book, sleeves dripping.
      ctx.strokeStyle = pal[1];
      ctx.lineCap = 'round';
      ctx.lineWidth = 11;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 36, -92);
        ctx.quadraticCurveTo(side * 44, -58, side * 24, -44);
        ctx.stroke();
      }
      ellipse(ctx, 0, -126, 21, 24, flash > 0 ? '#f4f0e6' : '#aebdd4');
      // A wet hood framing the face.
      ctx.strokeStyle = pal[1];
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, -124, 25, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
      creatureEyes(ctx, [[-8, -132], [8, -132]], 4.6, pal[2]);
      ellipse(ctx, 0, -112, 7, 10, '#141c2c'); // singing mouth
      break;
    }
    case 'hound': {
      creatureBody(ctx, 58, 92, pal, flash);
      // Kelp mane strands.
      ctx.strokeStyle = pal[1];
      ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        ctx.lineWidth = 5;
        const mx = -52 + rnd() * 104;
        ctx.beginPath();
        ctx.moveTo(mx, -78 + rnd() * 20);
        ctx.quadraticCurveTo(mx + (rnd() - 0.5) * 26, -40, mx + (rnd() - 0.5) * 34, -6 - rnd() * 22);
        ctx.stroke();
      }
      ellipse(ctx, -34, -86, 27, 23, flash > 0 ? '#f4f0e6' : pal[0]);
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.moveTo(-58, -78); ctx.lineTo(-86, -64); ctx.lineTo(-56, -56); ctx.closePath(); ctx.fill();
      creatureEyes(ctx, [[-44, -92], [-24, -92]], 5, pal[2]);
      creatureTeeth(ctx, -66, -66, 13, 5);
      break;
    }
    case 'moth': case 'mothmother': {
      const big = art === 'mothmother' ? 1.35 : 1;
      ctx.scale(big, big);
      // Wings with eye-spots.
      for (const side of [-1, 1]) {
        const flap = Math.sin(t * 6) * 0.16;
        ctx.save();
        ctx.rotate(side * flap);
        const wing = ctx.createRadialGradient(side * 40, -96, 6, side * 56, -84, 78);
        wing.addColorStop(0, flash > 0 ? '#f4f0e6' : '#e8d9ae');
        wing.addColorStop(1, pal[1]);
        ctx.fillStyle = wing;
        ctx.beginPath();
        ctx.ellipse(side * 58, -92, 56, 34, side * -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(side * 48, -44, 42, 26, side * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ellipse(ctx, side * 66, -98, 13, 13, '#5a3d14');
        ellipse(ctx, side * 66, -98, 6.5, 6.5, pal[2]);
        ctx.restore();
      }
      creatureBody(ctx, 24, 116, pal, flash);
      creatureEyes(ctx, [[-10, -98], [10, -98]], 6, '#fff6d8');
      // Antennae with lantern tips.
      ctx.strokeStyle = pal[1];
      ctx.lineWidth = 3.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 8, -114);
        ctx.quadraticCurveTo(side * 30, -146, side * 44, -140 + Math.sin(t * 3 + side) * 5);
        ctx.stroke();
        glowDot(ctx, side * 44, -140, 20, 'rgba(255,190,90,0.75)');
        ellipse(ctx, side * 44, -140, 4, 4, '#ffe9b0');
      }
      break;
    }
    case 'widow': {
      creatureBody(ctx, 46, 152, pal, flash);
      // Veil of foam and a mourning shawl.
      ctx.fillStyle = 'rgba(223,234,245,0.5)';
      ctx.beginPath();
      ctx.moveTo(-30, -148);
      ctx.quadraticCurveTo(0, -172, 30, -148);
      ctx.quadraticCurveTo(44, -70, 34, -18);
      ctx.quadraticCurveTo(0, -34, -34, -18);
      ctx.quadraticCurveTo(-44, -70, -30, -148);
      ctx.fill();
      ellipse(ctx, 0, -128, 19, 23, flash > 0 ? '#f4f0e6' : '#c3d2e0');
      creatureEyes(ctx, [[-8, -134], [8, -134]], 4.4, '#10161f');
      ctx.strokeStyle = '#3a4a5c';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -106, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      // Counting fingers: long pale arms.
      ctx.strokeStyle = '#aebfd0';
      ctx.lineCap = 'round';
      ctx.lineWidth = 8;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 34, -96);
        ctx.quadraticCurveTo(side * 58, -60, side * 50, -26);
        ctx.stroke();
      }
      break;
    }
    case 'crab': {
      // Hull-plated shell.
      const shell = ctx.createRadialGradient(-20, -96, 10, 0, -70, 96);
      shell.addColorStop(0, flash > 0 ? '#f4f0e6' : pal[0]);
      shell.addColorStop(1, pal[1]);
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.ellipse(0, -62, 72, 52, 0, Math.PI, 0);
      ctx.quadraticCurveTo(0, -6, -72, -62);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,18,6,0.55)';
      ctx.lineWidth = 3;
      for (const fx of [-44, -18, 10, 38]) {
        ctx.beginPath(); ctx.moveTo(fx, -108 + Math.abs(fx) * 0.5); ctx.lineTo(fx * 1.15, -30); ctx.stroke();
      }
      // Barnacles.
      for (let i = 0; i < 12; i++) {
        ellipse(ctx, -58 + rnd() * 116, -104 + rnd() * 56, 4 + rnd() * 5, 3.4 + rnd() * 4, '#e6dcc8');
      }
      // Claws.
      for (const side of [-1, 1]) {
        ctx.fillStyle = pal[0];
        ctx.beginPath();
        ctx.ellipse(side * 84, -44, 26, 19, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal[1];
        ctx.beginPath();
        ctx.moveTo(side * 96, -58);
        ctx.lineTo(side * 122, -76);
        ctx.lineTo(side * 104, -40);
        ctx.closePath(); ctx.fill();
      }
      // Stalk eyes.
      ctx.strokeStyle = pal[1];
      ctx.lineWidth = 4;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 16, -104); ctx.lineTo(side * 22, -132); ctx.stroke();
      }
      creatureEyes(ctx, [[-22, -136], [22, -136]], 6, pal[2]);
      break;
    }
    case 'wraith': {
      // A bell for a head, tattered robe below.
      creatureBody(ctx, 42, 128, pal, flash);
      ctx.fillStyle = 'rgba(230,236,255,0.22)';
      for (let i = 0; i < 6; i++) {
        const tx = -38 + i * 15;
        ctx.beginPath();
        ctx.moveTo(tx, -16);
        ctx.lineTo(tx + 8, 8 + (i % 2) * 10);
        ctx.lineTo(tx + 15, -16);
        ctx.closePath(); ctx.fill();
      }
      const bell = ctx.createLinearGradient(-30, -170, 30, -104);
      bell.addColorStop(0, flash > 0 ? '#f4f0e6' : '#b8a86a');
      bell.addColorStop(1, '#6e5c2c');
      ctx.fillStyle = bell;
      ctx.beginPath();
      ctx.moveTo(-13, -168);
      ctx.quadraticCurveTo(-30, -140, -36, -108);
      ctx.lineTo(36, -108);
      ctx.quadraticCurveTo(30, -140, 13, -168);
      ctx.quadraticCurveTo(0, -176, -13, -168);
      ctx.fill();
      ctx.fillRect(-40, -110, 80, 8);
      ellipse(ctx, 0, -96, 9, 11, '#3a2f14');
      creatureEyes(ctx, [[-13, -132], [13, -132]], 5, '#fff6d8');
      break;
    }
    case 'golem': {
      creatureBody(ctx, 62, 158, pal, flash);
      // Coral branches and shell plates.
      ctx.strokeStyle = '#c97a9a';
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const bx = -52 + rnd() * 104;
        const by = -60 - rnd() * 78;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(bx, by + 22);
        ctx.quadraticCurveTo(bx + (rnd() - 0.5) * 22, by, bx + (rnd() - 0.5) * 36, by - 18 - rnd() * 16);
        ctx.stroke();
      }
      for (let i = 0; i < 10; i++) {
        ellipse(ctx, -50 + rnd() * 100, -130 + rnd() * 110, 7 + rnd() * 8, 5 + rnd() * 6, 'rgba(240,220,235,0.75)');
      }
      creatureEyes(ctx, [[-15, -128], [15, -128]], 6, pal[2]);
      ctx.fillStyle = '#2c1c30';
      ctx.fillRect(-17, -104, 34, 7);
      // Massive arms.
      ctx.fillStyle = pal[1];
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * 68, -64, 19, 46, side * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'petrel': {
      // Wings spread wide, riding the gale.
      for (const side of [-1, 1]) {
        const flap = Math.sin(t * 5.2) * 14;
        ctx.fillStyle = flash > 0 ? '#f4f0e6' : pal[0];
        ctx.beginPath();
        ctx.moveTo(side * 12, -92);
        ctx.quadraticCurveTo(side * 74, -132 - flap, side * 118, -104 - flap);
        ctx.quadraticCurveTo(side * 70, -84 - flap * 0.5, side * 16, -64);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = pal[1];
        ctx.beginPath();
        ctx.moveTo(side * 88, -118 - flap);
        ctx.lineTo(side * 118, -104 - flap);
        ctx.lineTo(side * 82, -92 - flap * 0.6);
        ctx.closePath(); ctx.fill();
      }
      creatureBody(ctx, 27, 104, pal, flash);
      ellipse(ctx, 0, -112, 19, 17, flash > 0 ? '#f4f0e6' : '#f2f6fa');
      ctx.fillStyle = '#e07b1e';
      ctx.beginPath();
      ctx.moveTo(-5, -104); ctx.lineTo(5, -104); ctx.lineTo(0, -86);
      ctx.closePath(); ctx.fill();
      creatureEyes(ctx, [[-9, -116], [9, -116]], 4.6, '#20303f');
      break;
    }
    default: {
      // admiral / oldkeeper / hollowtide / leviathan / firstkeeper share a
      // towering robed silhouette, told apart by crown, props and palette.
      tentacles(ctx, -10, 52, 7, pal[1], t, 34);
      creatureBody(ctx, 58, 178, pal, flash);
      // Robe folds, a torn mantle, and barnacle trim at the hem.
      ctx.strokeStyle = 'rgba(0,0,0,0.34)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (const fx of [-38, -19, 19, 38]) {
        ctx.beginPath();
        ctx.moveTo(fx * 0.55, -128);
        ctx.quadraticCurveTo(fx, -70, fx * 1.18, -10);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,233,168,0.16)';
      ctx.beginPath();
      ctx.moveTo(-52, -118);
      ctx.quadraticCurveTo(0, -146, 52, -118);
      ctx.quadraticCurveTo(30, -92, 0, -98);
      ctx.quadraticCurveTo(-30, -92, -52, -118);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        ellipse(ctx, -50 + rnd() * 100, -26 + rnd() * 20, 4 + rnd() * 4, 3 + rnd() * 3, 'rgba(235,228,210,0.8)');
      }
      // Robe trim and a chest emblem of light.
      ctx.strokeStyle = 'rgba(255,233,168,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -140); ctx.lineTo(0, -16); ctx.stroke();
      glowDot(ctx, 0, -104, 42, 'rgba(255,196,92,0.55)');
      ellipse(ctx, 0, -104, 10, 14, '#ffe9b0');
      ellipse(ctx, 0, -156, 24, 27, flash > 0 ? '#f4f0e6' : pal[0]);
      creatureEyes(ctx, [[-10, -162], [10, -162]], 5.6, pal[2]);
      ctx.fillStyle = 'rgba(10,16,24,0.8)';
      ctx.beginPath(); ctx.ellipse(0, -138, 13, 7, 0, 0, Math.PI); ctx.fill();
      creatureTeeth(ctx, 0, -138, 10, 5);
      if (art === 'admiral' || art === 'firstkeeper') {
        // A crown of wreck-wood / lamp-glass spikes.
        ctx.fillStyle = art === 'admiral' ? '#8a6a3a' : '#ffd98a';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 13 - 6, -178);
          ctx.lineTo(i * 13, -206 - (2 - Math.abs(i)) * 9);
          ctx.lineTo(i * 13 + 6, -178);
          ctx.closePath(); ctx.fill();
        }
      }
      if (art === 'oldkeeper' || art === 'firstkeeper') {
        // Their own lantern, burning cold blue.
        glowDot(ctx, 66, -96, 62, 'rgba(140,200,255,0.5)');
        ctx.fillStyle = '#1c2733';
        ctx.fillRect(54, -116, 24, 6);
        ctx.fillRect(54, -80, 24, 6);
        ctx.fillStyle = '#9fd8ff';
        ctx.fillRect(57, -110, 18, 30);
        ellipse(ctx, 66, -95, 4.5, 9, '#eaf7ff');
      }
      if (art === 'hollowtide' || art === 'leviathan') {
        // Wave crest hair and foam shoulders.
        ctx.strokeStyle = 'rgba(200,240,255,0.8)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const hx = -34 + i * 14;
          ctx.beginPath();
          ctx.moveTo(hx, -172);
          ctx.quadraticCurveTo(hx + 8, -198 - (i % 2) * 12, hx + 20, -186);
          ctx.stroke();
        }
        for (let i = 0; i < 16; i++) {
          ellipse(ctx, -54 + rnd() * 108, -138 + rnd() * 116, 4 + rnd() * 6, 3 + rnd() * 4, 'rgba(230,248,255,0.65)');
        }
      }
      // Long arms ending in claws.
      ctx.strokeStyle = pal[1];
      ctx.lineCap = 'round';
      ctx.lineWidth = 13;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 44, -128);
        ctx.quadraticCurveTo(side * 78, -88, side * 70, -40);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

/** Inline SVG glyphs (24×24, stroke style) for cards, relics and rooms. */
export const ICON_PATHS = {
  flame: '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.4C13.6 7.6 13 5 12 3z" fill="currentColor" stroke="none"/>',
  heart: '<path d="M12 20s-7-4.3-9-9c-1.2-3 .8-6.5 4-6.5C9.4 4.5 11 6 12 7c1-1 2.6-2.5 5-2.5 3.2 0 5.2 3.5 4 6.5-2 4.7-9 9-9 9z"/>',
  shield: '<path d="M12 3l7 2.5V11c0 5-3 8.5-7 10-4-1.5-7-5-7-10V5.5L12 3z"/>',
  swords: '<path d="M4 4l11 11M20 4L9 15M4 20l2.5-2.5M20 20l-2.5-2.5M14 4h6v6M10 4H4v6"/>',
  skull: '<path d="M7 18v-3a7 7 0 1 1 10 0v3H7z"/><circle cx="9.5" cy="11" r="1.6" fill="currentColor"/><circle cx="14.5" cy="11" r="1.6" fill="currentColor"/><path d="M10 18v2.5M14 18v2.5"/>',
  question: '<path d="M9 9a3 3 0 1 1 4.6 2.3c-.9.4-1.6 1-1.6 2.2"/><circle cx="12" cy="17.5" r="1.3" fill="currentColor"/>',
  campfire: '<path d="M5 20l14-4M19 20L5 16"/><path d="M12 4c.8 3-3 4.5-3 7.5a3.4 3.4 0 0 0 6.8 0C15.8 9 14.5 8 13.8 6.6c-.2.9-.8 1.5-1.5 1.8C12.7 6.4 12.4 5 12 4z" fill="currentColor" stroke="none"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M15 9.2c-.7-.8-1.8-1.2-3-1.2-1.7 0-3 .9-3 2.1 0 2.9 6 1.6 6 4 0 1.2-1.3 2.1-3 2.1-1.2 0-2.3-.5-3-1.3"/>',
  chest: '<path d="M4 10h16v9H4zM4 10c0-3 3.6-5 8-5s8 2 8 5M10 10h4v4h-4z"/>',
  crown: '<path d="M4 18h16M4 18l-1-9 5.5 4L12 5l3.5 8L21 9l-1 9z"/>',
  harpoon: '<path d="M5 19L16 8M16 8l-1-4 5 1-2 3M16 8l4-1-1 5-3-2M5 19l-1.5 1.5"/>',
  coat: '<path d="M9 4L5 7l2 3v10h10V10l2-3-4-3a3 3 0 0 1-6 0zM12 8v12"/>',
  flare: '<path d="M12 21v-8M12 13l-4 4M12 13l4 4"/><circle cx="12" cy="8" r="3.2"/><path d="M12 2v2M5.5 4.5l1.4 1.4M18.5 4.5L17.1 5.9"/>',
  wick: '<path d="M7 21h10M9 21v-6h6v6M12 15c-2-2.5 2-3.5 0-7-1.5 2 .5 3-1 4.5"/>',
  hook: '<path d="M15 3v9a5 5 0 1 1-10 0M15 3l3 3M15 3L12 6"/>',
  lantern: '<path d="M9 3h6M10 3v3h4V3M8 6h8l1 13H7L8 6zM7 19h10"/><path d="M12 9c.7 2-2 2.8-2 4.6a2.2 2.2 0 0 0 4.4 0C14.4 12 13.4 11.4 13 10.6c-.2.6-.6 1-1.1 1.1.3-1 .2-1.9.1-2.7z" fill="currentColor" stroke="none"/>',
  shutter: '<path d="M4 5h16M4 10h16M4 15h16M4 20h16M7 5v15M17 5v15"/>',
  salt: '<path d="M9 4h6l1 5H8L9 4zM8 9h8v11H8zM10.5 14h.01M13.5 16.5h.01M11 17.5h.01"/>',
  rope: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/><path d="M17 17l4 4"/>',
  kindling: '<path d="M6 20l9-9M4 16l9-9M10 20l9-9M15 5l4-1-1 4"/>',
  twin: '<path d="M6 20L15 6M15 6l-1-3 4 1-1.5 3M18 20L9 6M9 6l1-3-4 1 1.5 3"/>',
  jar: '<path d="M8 4h8M9 4v3H7v13h10V7h-2V4"/><path d="M12 10c.7 2-2 2.8-2 4.6a2.2 2.2 0 0 0 4.4 0c0-1.6-1-2.2-1.4-3-.2.6-.6 1-1.1 1.1.3-1 .2-1.9.1-2.7z" fill="currentColor" stroke="none"/>',
  hand: '<path d="M8 12V6a1.6 1.6 0 0 1 3.2 0V5a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v6a7 7 0 0 1-7 7h-.6a7 7 0 0 1-5.6-3L3 13.6c-.5-1 .2-2.2 1.3-2.3.6 0 1.1.3 1.5.8L8 14"/>',
  lens: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/>',
  bell: '<path d="M6 17h12M7 17c0-6 1-10 5-10s5 4 5 10M12 7V4M10 20a2 2 0 0 0 4 0"/>',
  flask: '<path d="M10 3h4M11 3v5l-4.5 9A2.4 2.4 0 0 0 8.6 20h6.8a2.4 2.4 0 0 0 2.1-3L13 8V3M8 15h8"/>',
  wall: '<path d="M4 20V9l3-2 2 3 3-4 3 4 2-3 3 2v11H4zM4 14h16"/>',
  wave: '<path d="M3 15c3-4 6-4 9 0s6 4 9 0M3 20c3-4 6-4 9 0s6 4 9 0M6 10c2-3.5 5-5 9-4-1 1.6-1 3 .4 4.4C12.6 9.6 9 9.8 6 10z"/>',
  lure: '<path d="M12 3v6"/><ellipse cx="12" cy="14" rx="4.5" ry="6"/><path d="M12 20l-2.5 2M12 20l2.5 2"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  storm: '<path d="M7 18a4.5 4.5 0 1 1 .8-8.9A5.5 5.5 0 0 1 18.5 11 3.8 3.8 0 0 1 17.5 18H7z"/><path d="M12.5 14L10 19h3l-1.8 3.5"/>',
  chart: '<path d="M5 4h14v16H5zM5 9c3-2 5 1 7 0s4-2 7 0M5 15c3-2 5 1 7 0s4-2 7 0"/><circle cx="15" cy="12" r="1.4" fill="currentColor"/>',
  blood: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  spark: '<path d="M13 2L5 13h5l-1.5 9L17 10h-5l1-8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
  whale: '<path d="M3 15c4 4 11 5 16 1l2-4c-2 .5-3.5.3-5-.8C13 8 7 8.5 4.5 12 4 13 3.4 14 3 15z"/><circle cx="8" cy="13.5" r="1.1" fill="currentColor"/><path d="M7 8c0-2 1.5-3 3-3M10 8.5c.5-1.8 2-2.6 3.5-2.4"/>',
  iron: '<path d="M6 7h12l-1.5 12h-9L6 7zM9 7a3 3 0 0 1 6 0"/>',
  watch: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9.5 3.5h5M12 3.5V6"/>',
  pyre: '<path d="M5 21l14-5M19 21L5 16M12 4c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.4C13.6 7.6 13 5 12 4z" fill="currentColor" stroke="none"/>',
  dawn: '<path d="M5 19a7 7 0 0 1 14 0M3 19h18M12 5V3M5.6 7.6L4.2 6.2M18.4 7.6l1.4-1.4M8 22h8"/>',
  gale: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
  key: '<circle cx="8" cy="14" r="4.5"/><path d="M11.2 10.8L20 2M16.5 5.5l3 3M13.8 8.2l2.4 2.4"/>',
  cask: '<path d="M7 4h10M7 20h10M8 4c-1.5 5-1.5 11 0 16M16 4c1.5 5 1.5 11 0 16M5.8 9h12.4M5.8 15h12.4"/>',
  feather: '<path d="M19 4C12 4 6 9 5 17l-1 3 3-1C15 18 19 12 19 4zM5 17C8 12 12 8 17 6"/>',
  ironheart: '<path d="M12 20s-7-4.3-9-9c-1.2-3 .8-6.5 4-6.5C9.4 4.5 11 6 12 7c1-1 2.6-2.5 5-2.5 3.2 0 5.2 3.5 4 6.5-2 4.7-9 9-9 9z"/><path d="M12 7v13"/>',
  horn: '<path d="M4 10v4h3l9 5V5L7 10H4zM19 9a4 4 0 0 1 0 6"/>',
  net: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
  ring: '<circle cx="12" cy="15" r="6"/><path d="M9 5l3-2.5L15 5l-3 4L9 5z"/>',
  salve: '<path d="M7 8h10v12H7zM9 8V5h6v3M12 11v6M9 14h6"/>',
  deck: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4v16"/>',
  discard: '<rect x="6" y="4" width="12" height="16" rx="2" transform="rotate(8 12 12)"/>',
  exhaust: '<path d="M6 4h12v16H6zM6 4l12 16"/>',
  sear: '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.4C13.6 7.6 13 5 12 3z" fill="currentColor" stroke="none"/>',
  dim: '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
  exposed: '<circle cx="12" cy="12" r="3"/><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/>',
  kindled: '<path d="M12 21V11M12 11c0-4 3-5 6-6 0 4-2 7-6 6zM12 14c0-3.4-2.6-4.4-5.4-5.2C6.6 12.4 8.6 14.6 12 14z"/>',
  frail: '<path d="M12 3l7 2.5V11c0 5-3 8.5-7 10-4-1.5-7-5-7-10V5.5L12 3zM8 8l8 8"/>',
  barbs: '<path d="M12 21V6M12 6L8 3M12 6l4-3M12 12l-5-2M12 12l5-2M12 17l-5-1.5M12 17l5-1.5"/>',
  anchor: '<circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V21M5 13H2.5a9.5 9.5 0 0 0 19 0H19M5 13l-1-3M5 13l3-1M19 13l1-3M19 13l-3-1"/>',
  stairs: '<path d="M4 20h5v-4h5v-4h6M4 20v-3M20 12V8"/>',
};

/** Render one glyph as an inline SVG string at the given pixel size. */
export function icon(name, size = 18) {
  const body = ICON_PATHS[name] || ICON_PATHS.question;
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
