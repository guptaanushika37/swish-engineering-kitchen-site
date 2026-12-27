// Six small station games. Click a counter in the kitchen and its game opens
// over that table. Every game draws on a 480 x 360 canvas and is played with
// click / tap, or the space bar.

const W = 480, H = 360;
const INK = '#14301f', GREEN = '#3fbf6e', MINT = '#f0fff5', CREAM = '#fbf3da', STEEL = '#aeb9b2', STEEL_DARK = '#6f7d76', WOOD = '#d29a5b', WOOD_DARK = '#9d6b38';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- Pixel art and the shared retro look -------------------------------------
const ART_NAMES = ('backdrop potato knife board carton fry-raw fry-gold fry-brown fry-burnt bread bhurji cheese tomato lettuce claw '
  + 'wrapper filling momo-raw momo-cooked momo-burst steamer steam spoon onion cabbage tomato-whole cucumber onion-bit cabbage-bit tomato-bit cucumber-bit '
  + 'box-fries box-momo box-sandwich drink sauce brownie bag ticket container lid conveyor fryer').split(' ');
const art = {};
function loadArt() {
  for (const name of ART_NAMES) {
    art[name] = new Image();
    art[name].src = `./assets/games/${name}.png`;
  }
}
const ready = () => Promise.all(Object.values(art).map(image => image.decode().catch(() => {})));

// Draws a sprite centred on x, y. Height follows the artwork unless it is given.
function sprite(ctx, name, x, y, width, height, turn = 0, alpha = 1) {
  const image = art[name];
  if (!image?.naturalWidth || width <= 0) return;
  const h = height ?? width * image.naturalHeight / image.naturalWidth;
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(turn);
  ctx.globalAlpha *= alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, -width / 2, -h / 2, width, h);
  ctx.restore();
}

// A rectangle with stepped pixel corners.
function block(ctx, x, y, w, h, fill, step = 4) {
  ctx.fillStyle = fill;
  ctx.fillRect(x + step, y, w - step * 2, h);
  ctx.fillRect(x, y + step, w, h - step * 2);
}
// A wooden sign: dark edge, plank frame, parchment face.
function sign(ctx, x, y, w, h, face = CREAM) {
  block(ctx, x - 2, y + 3, w + 4, h + 2, '#00000040');
  block(ctx, x, y, w, h, '#3a2213');
  block(ctx, x + 3, y + 3, w - 6, h - 6, '#b97a3f', 3);
  block(ctx, x + 7, y + 7, w - 14, h - 14, face, 2);
}
function meter(ctx, x, y, w, h, ratio, colour) {
  sign(ctx, x, y, w, h, '#2a1a10');
  const cells = Math.floor((w - 18) / 14);
  for (let i = 0; i < cells; i++) {
    ctx.fillStyle = i < Math.ceil(cells * ratio) ? colour : '#57402c';
    ctx.fillRect(x + 9 + i * 14, y + 7, 11, h - 14);
  }
}
function heart(ctx, x, y, full) {
  const rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  rows.forEach((row, j) => [...row].forEach((bit, i) => {
    if (bit !== '1') return;
    ctx.fillStyle = full ? (j === 1 && i === 1 ? '#ffd0cc' : '#ef5248') : '#6b5443';
    ctx.fillRect(x + i * 3, y + j * 3, 3, 3);
  }));
}

function box(ctx, x, y, w, h, fill, line = 3) {
  ctx.fillStyle = INK;
  ctx.fillRect(Math.round(x - line), Math.round(y - line), Math.round(w + line * 2), Math.round(h + line * 2));
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function dot(ctx, x, y, r, fill, line = 3) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); }
}
function text(ctx, value, x, y, size = 24, colour = INK, align = 'center') {
  ctx.font = `${size}px Jersey, Impact, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = colour; ctx.fillText(value, x, y);
}
function counter(ctx) {
  ctx.fillStyle = '#7f9a6c'; ctx.fillRect(0, 0, W, H);
  sprite(ctx, 'backdrop', W / 2, H / 2, W, H);
}
function hud(ctx, left, right = '') {
  block(ctx, 4, 4, W - 8, 36, '#3a2213');
  block(ctx, 7, 7, W - 14, 30, '#8a5530', 3);
  ctx.fillStyle = '#a96d3d'; ctx.fillRect(12, 9, W - 24, 3);
  text(ctx, left, 18, 24, 24, '#3a2213', 'left'); text(ctx, left, 17, 22, 24, '#fff3d2', 'left');
  text(ctx, right, W - 16, 24, 24, '#3a2213', 'right'); text(ctx, right, W - 17, 22, 24, '#ffd35c', 'right');
}
// A short message that floats up and fades ("Perfect!").
function popups() {
  const list = [];
  return {
    add(value, x = W / 2, y = 120, colour = INK) { list.push({ value, x, y, colour, age: 0 }); },
    update(dt) { for (const p of list) { p.age += dt; p.y -= 30 * dt; } while (list.length && list[0].age > 1) list.shift(); },
    draw(ctx) {
      for (const p of list) {
        ctx.globalAlpha = clamp(1.4 - p.age * 1.4, 0, 1);
        const wide = p.value.length * 13 + 36;
        sign(ctx, p.x - wide / 2, p.y - 22, wide, 44);
        text(ctx, p.value, p.x, p.y, 28, p.colour === INK ? '#3a2213' : p.colour);
        ctx.globalAlpha = 1;
      }
    },
  };
}
const stars = ratio => ratio >= .85 ? 3 : ratio >= .55 ? 2 : ratio > .2 ? 1 : 0;

// ---------------------------------------------------------------- Loaded fries
function fries(api) {
  const say = popups();
  const CUTS = 10, SCOOPS = 6;
  let stage = 'chop', cuts = 0, knife = 0, cook = 0, scooped = 0, wait = 0, quality = 0, clock = 0;
  const colourAt = t => {
    const stops = [[0, [250, 236, 180]], [.45, [248, 214, 110]], [.65, [235, 166, 40]], [.82, [160, 92, 30]], [1, [45, 28, 18]]];
    const i = Math.max(1, stops.findIndex(s => s[0] >= t));
    const [a, ca] = stops[i - 1], [b, cb] = stops[i] ?? stops.at(-1);
    const k = clamp((t - a) / (b - a || 1), 0, 1);
    return `rgb(${ca.map((v, n) => Math.round(v + (cb[n] - v) * k)).join(',')})`;
  };
  const fry = (ctx, x, y, colour, tilt = 0) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); box(ctx, -5, -26, 10, 52, colour, 2); ctx.restore();
  };
  const lay = Array.from({ length: 18 }, (_, i) => ({ x: (i % 9) * 22 - 88 + rnd(-4, 4), y: (i < 9 ? -8 : 10), tilt: rnd(-.5, .5) }));

  return {
    hint: () => ({ chop: 'Click to chop the potato', fry: 'Click to lift the basket when the fries are golden', pack: 'Click to scoop the fries into the packet' })[stage] ?? '',
    update(dt) {
      clock += dt; knife = Math.max(0, knife - dt * 5); say.update(dt);
      if (stage === 'fry') {
        cook = Math.min(1, cook + dt / 7);
        if (cook >= 1) { stage = 'done'; wait = 1.4; say.add('Burnt!', W / 2, 90, '#b3261e'); quality = 0; }
      }
      if (wait > 0 && (wait -= dt) <= 0) {
        if (stage === 'done') api.end(0, 'Burnt to a crisp', 'Lift the basket when the colour turns golden.');
        else if (stage === 'served') api.end(Math.round(quality * 100), quality === 1 ? 'Perfect golden fries!' : 'Fries packed', quality === 1 ? 'Lifted at exactly the right colour.' : 'Try lifting when they look golden.');
        else if (stage === 'chopped') stage = 'fry';
      }
    },
    down() {
      if (stage === 'chop') {
        cuts++; knife = 1;
        if (cuts >= CUTS) { stage = 'chopped'; wait = .7; say.add('Chopped!'); }
      } else if (stage === 'fry') {
        const good = cook >= .56 && cook <= .72;
        quality = good ? 1 : cook < .56 ? clamp(cook / .56 - .3, .1, .6) : clamp(1 - (cook - .72) * 4, .1, .7);
        say.add(good ? 'Golden!' : cook < .56 ? 'Still pale' : 'Too brown', W / 2, 90);
        stage = 'pack';
      } else if (stage === 'pack') {
        if (++scooped >= SCOOPS) { stage = 'served'; wait = 1.1; say.add('Packed!'); }
      }
    },
    draw(ctx) {
      counter(ctx);
      // Blends the four fry pictures so the colour changes smoothly while frying.
      const fryShade = (x, y, length, turn, t = cook) => {
        const stops = [[0, 'fry-raw'], [.3, 'fry-raw'], [.6, 'fry-gold'], [.72, 'fry-gold'], [.85, 'fry-brown'], [1, 'fry-burnt']];
        const i = Math.max(1, stops.findIndex(stop => stop[0] >= t));
        const [a, from] = stops[i - 1], [b, to] = stops[i];
        sprite(ctx, from, x, y, length * .24, length, turn);
        sprite(ctx, to, x, y, length * .24, length, turn, clamp((t - a) / (b - a || 1), 0, 1));
      };
      if (stage === 'chop' || stage === 'chopped') {
        sprite(ctx, 'board', 240, 250, 400, 120);
        const left = 170, width = 140 * (1 - cuts / CUTS);
        if (width > 4) {
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, left + width, H); ctx.clip();
          sprite(ctx, 'potato', 240, 210, 152);
          ctx.restore();
        }
        for (let i = 0; i < cuts; i++) fryShade(326 + (i % 5) * 15, 214 + Math.floor(i / 5) * 34, 44, (i % 3 - 1) * .08, 0);
        const ky = 90 + knife * 70;
        sprite(ctx, 'knife', left + width + 10, ky + 20, 30, 130);
        hud(ctx, 'LOADED FRIES', `Cuts ${cuts}/${CUTS}`);
      } else if (stage === 'fry' || stage === 'done') {
        sprite(ctx, 'fryer', 240, 224, 420, 236);
        for (let i = 0; i < 26; i++) dot(ctx, 100 + (i * 61) % 280, 148 + ((i * 37 + clock * 45) % 40), 2 + (i % 3), '#fff0a8', 0);
        for (const f of lay) fryShade(240 + f.x * 1.25, 168 + f.y * .9 + Math.sin(clock * 9 + f.x) * 2, 46, f.tilt + 1.45);
        // colour guide
        sign(ctx, 108, 52, 264, 34, '#2a1a10');
        ['#f6e4ae', '#f6cf5a', '#e9a426', '#a0591c', '#2d1c12'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(120 + i * 48, 61, 48, 16); });
        ctx.lineWidth = 3; ctx.strokeStyle = '#3fe07a'; ctx.strokeRect(120 + 240 * .56, 59, 240 * .16, 20);
        box(ctx, 117 + 240 * cook, 50, 6, 36, '#ffffff', 3);
        hud(ctx, 'LOADED FRIES', 'Frying...');
      } else {
        sprite(ctx, 'board', 130, 268, 210, 70);
        for (let i = 0; i < 18 - scooped * 3; i++) fryShade(70 + (i % 9) * 15, 262 - Math.floor(i / 9) * 14, 56, 1.3 + (i % 3) * .2);
        for (let i = 0; i < scooped * 3; i++) fryShade(314 + (i % 6) * 16, 178 - Math.floor(i / 6) * 9, 62, ((i % 6) - 2.5) * .13);
        sprite(ctx, 'carton', 354, 238, 122);
        hud(ctx, 'LOADED FRIES', `Scoops ${scooped}/${SCOOPS}`);
      }
      say.draw(ctx);
    },
  };
}

// ---------------------------------------------------------- Sandwich tower
function sandwich(api) {
  const say = popups();
  const layers = ['bread', 'bhurji', 'cheese', 'tomato', 'lettuce', 'bhurji', 'cheese', 'bread'];
  const look = { bread: ['#e8b25e', 26], bhurji: ['#f5cf3c', 18], cheese: ['#ffd95a', 12], tomato: ['#e8533f', 14], lettuce: ['#77c24a', 16] };
  const stack = [{ x: 240, y: 300, kind: 'bread' }];
  let swing = 0, falling = null, lives = 3, points = 0, camera = 0, wait = 0, over = false;
  const top = () => stack.reduce((y, l) => y - look[l.kind][1], 326);
  const craneX = () => 240 + Math.sin(swing) * 160;
  // The art is a little taller than the landing height, so layers nestle into each other.
  const slab = (ctx, x, y, kind) => {
    const image = art[kind], h = look[kind][1];
    if (!image?.naturalWidth) return;
    const tall = 154 * image.naturalHeight / image.naturalWidth;
    sprite(ctx, kind, x, y + h + 4 - tall / 2, 154, tall);
  };

  return {
    hint: () => 'Click to drop the layer from the crane. Land it right on top',
    update(dt) {
      say.update(dt);
      if (wait > 0 && (wait -= dt) <= 0) {
        const built = stack.length - 1;
        api.end(Math.round(points / layers.length), built === layers.length ? 'Sandwich tower built!' : 'The tower fell', `${built} of ${layers.length} layers landed.`);
      }
      if (over) return;
      swing += dt * (1.7 + stack.length * .13);
      if (falling) {
        falling.v += 1500 * dt; falling.y += falling.v * dt;
        const rest = top() - look[falling.kind][1];
        if (!falling.missed && falling.y >= rest) {
          const off = Math.abs(falling.x - stack.at(-1).x);
          if (off > 80) falling.missed = true;
          else {
            points += off < 10 ? 100 : clamp(100 - off, 30, 90);
            stack.push({ x: falling.x, y: rest, kind: falling.kind });
            say.add(off < 10 ? 'Perfect!' : off < 35 ? 'Nice' : 'Wobbly', 240, 90);
            falling = null;
          }
        }
        if (falling?.missed && falling.y > 420) { falling = null; lives--; say.add('Missed!', 240, 120, '#b3261e'); }
        if (lives === 0 || stack.length > layers.length) { over = true; wait = 1.2; }
      }
      const target = Math.max(0, 200 - top());
      camera += (target - camera) * Math.min(1, dt * 6);
    },
    down() {
      if (falling || over) return;
      falling = { x: craneX(), y: 90 - camera, v: 0, kind: layers[stack.length - 1] };
    },
    draw(ctx) {
      counter(ctx);
      ctx.save(); ctx.translate(0, camera);
      block(ctx, 140, 325, 200, 16, '#3a2213'); block(ctx, 144, 327, 192, 9, '#fff8e8', 3);
      for (const l of stack) slab(ctx, l.x, l.y, l.kind);
      if (falling) slab(ctx, falling.x, falling.y, falling.kind);
      ctx.restore();
      box(ctx, 0, 46, W, 8, '#8d98a0', 3);
      for (let x = 12; x < W; x += 36) dot(ctx, x, 50, 2.5, '#3b444b', 0);
      if (!falling && !over) {
        const x = craneX();
        box(ctx, x - 18, 44, 36, 14, '#f2b134', 3);
        slab(ctx, x, 90, layers[stack.length - 1]);
        sprite(ctx, 'claw', x, 83, 82);
      }
      hud(ctx, `SANDWICH  ${stack.length - 1}/${layers.length}`);
      for (let i = 0; i < 3; i++) heart(ctx, W - 92 + i * 26, 14, i < lives);
      say.draw(ctx);
    },
  };
}

// --------------------------------------------------------------- Momo folding
function momos(api) {
  const say = popups();
  const TOTAL = 4, PLEATS = 4;
  let number = 1, stage = 'fill', fill = 0, holding = false, angle = 0, pleats = [], wait = 0, total = 0, result = '', score = 0;

  function next() {
    if (++number > TOTAL) {
      const average = Math.round(total / TOTAL);
      return api.end(average, average >= 85 ? 'A perfect basket of momos!' : average >= 55 ? 'Good momos' : 'Messy momos', 'Fill to the green band, then pinch each pleat on the mark.');
    }
    stage = 'fill'; fill = 0; angle = 0; pleats = [];
  }
  function steam() {
    const filled = fill >= .55 && fill <= .75 ? 1 : fill < .55 ? fill / .55 * .6 : clamp(1 - (fill - .75) * 4, 0, .6);
    const sealed = pleats.filter(Boolean).length / PLEATS;
    result = fill > .88 || sealed < .5 ? 'burst' : filled === 1 && sealed === 1 ? 'perfect' : 'ok';
    score = result === 'burst' ? 10 : Math.round((filled * .5 + sealed * .5) * 100);
    total += score; stage = 'steam'; wait = 1.7;
  }

  return {
    hint: () => ({ fill: 'Hold to add filling, let go inside the green band', fold: 'Click when the dot is inside the ring to pinch a pleat', steam: 'Steaming...' })[stage],
    update(dt) {
      say.update(dt);
      if (stage === 'fill' && holding) {
        fill = Math.min(1, fill + dt * .5);
        if (fill >= 1) this.up();
      }
      if (stage === 'fold') angle += dt * (3.1 + number * .35);
      if (stage === 'steam' && (wait -= dt) <= 0) next();
    },
    down() {
      if (stage === 'fill') holding = true;
      else if (stage === 'fold') {
        const off = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
        const good = off < .42;
        pleats.push(good);
        say.add(good ? 'Pinched!' : 'Slipped', 240, 80, good ? INK : '#b3261e');
        if (pleats.length === PLEATS) steam();
      }
    },
    up() {
      if (stage !== 'fill' || !holding) return;
      holding = false;
      if (fill < .15) return;
      stage = 'fold'; angle = Math.PI;
    },
    draw(ctx) {
      counter(ctx);
      const cx = 240, cy = 190;
      if (stage === 'fill') {
        block(ctx, 110, 272, 260, 22, '#3a2213'); block(ctx, 114, 274, 252, 14, '#c58a4c', 3);
        sprite(ctx, 'wrapper', cx, cy, 216);
        sprite(ctx, 'filling', cx, cy, (12 + fill * 70) * 2);
        sprite(ctx, 'spoon', 92, holding ? 128 + Math.sin(fill * 60) * 7 : 150, 104);
        sign(ctx, 410, 58, 46, 246, '#2a1a10');
        ctx.fillStyle = '#57402c'; ctx.fillRect(420, 70, 26, 220);
        ctx.fillStyle = '#3fbf6e'; ctx.fillRect(420, 290 - 220 * .75, 26, 220 * .2);
        ctx.fillStyle = '#ffd35c'; ctx.fillRect(427, 290 - 220 * fill, 12, 220 * fill);
        box(ctx, 420, 290 - 220 * fill - 3, 26, 5, '#ffffff', 2);
      } else if (stage === 'fold') {
        const good = pleats.filter(Boolean).length;
        sprite(ctx, 'wrapper', cx, cy, 188);
        sprite(ctx, 'filling', cx, cy, (34 - good * 6) * 2.4);
        sprite(ctx, 'momo-raw', cx, cy - 6, 150, undefined, 0, good / PLEATS);
        for (let i = 0; i < pleats.length; i++) box(ctx, cx - 52 + i * 28, cy + 92, 20, 12, pleats[i] ? '#3fbf6e' : '#ef5248', 3);
        dot(ctx, cx, cy - 118, 22, '#ffffff90');
        ctx.lineWidth = 5; ctx.strokeStyle = '#2fd06a'; ctx.beginPath(); ctx.arc(cx, cy - 118, 22, 0, Math.PI * 2); ctx.stroke();
        dot(ctx, cx + Math.sin(angle) * 118, cy - Math.cos(angle) * 118, 12, '#ffd35c');
      } else {
        sprite(ctx, 'steamer', 240, 232, 214);
        sprite(ctx, result === 'burst' ? 'momo-burst' : 'momo-cooked', 240, 196, 118);
        for (let i = 0; i < 3; i++) sprite(ctx, 'steam', 185 + i * 55, 122 + Math.sin(wait * 8 + i) * 9, 34, undefined, 0, .85);
        sign(ctx, 130, 300, 220, 46);
        text(ctx, result === 'burst' ? 'It burst open!' : result === 'perfect' ? 'Perfect momo!' : 'Cooked', 240, 323, 32, result === 'burst' ? '#b3261e' : '#3a2213');
      }
      hud(ctx, `MOMOS  ${Math.min(number, TOTAL)}/${TOTAL}`, stage === 'fill' ? 'Fill' : stage === 'fold' ? `Pleats ${pleats.length}/${PLEATS}` : 'Steam');
      say.draw(ctx);
    },
  };
}

// ------------------------------------------------------------- Speed chopping
function prep(api) {
  const say = popups();
  const veg = [
    { name: 'Onion', art: 'onion', bit: 'onion-bit', cuts: 6, outer: '#b0579c', inner: '#f0d8ec', rx: 62, ry: 54 },
    { name: 'Cabbage', art: 'cabbage', bit: 'cabbage-bit', cuts: 8, outer: '#77b84e', inner: '#dcefb8', rx: 78, ry: 66 },
    { name: 'Tomato', art: 'tomato-whole', bit: 'tomato-bit', cuts: 4, outer: '#e2493a', inner: '#ff9c86', rx: 56, ry: 50 },
    { name: 'Cucumber', art: 'cucumber', bit: 'cucumber-bit', cuts: 7, outer: '#3f8f4a', inner: '#d7f0c4', rx: 112, ry: 26 },
  ];
  let time = 25, index = 0, cut = 0, total = 0, done = 0, knife = 0, wait = 0;
  const pieces = [];

  return {
    hint: () => 'Click as fast as you can. Every click is one cut',
    update(dt) {
      say.update(dt); knife = Math.max(0, knife - dt * 9);
      for (const p of pieces) { p.vy += 900 * dt; p.x += p.vx * dt; p.y = Math.min(p.floor, p.y + p.vy * dt); if (p.y === p.floor) p.vx = 0; }
      if (wait > 0) { if ((wait -= dt) <= 0) api.end(Math.min(100, total), `${total} cuts, ${done} vegetables`, 'Cut faster to clear more vegetables in 25 seconds.'); return; }
      if ((time -= dt) <= 0) { time = 0; wait = .8; say.add('Time!'); }
    },
    down() {
      if (wait > 0) return;
      const v = veg[index % veg.length];
      cut++; total++; knife = 1;
      pieces.push({ x: 240 + v.rx - (cut / v.cuts) * v.rx * 2, y: 215, vx: rnd(80, 160), vy: rnd(-220, -120), floor: rnd(268, 320), colour: v.inner, edge: v.outer, art: v.bit });
      if (pieces.length > 40) pieces.shift();
      if (cut >= v.cuts) { done++; index++; cut = 0; say.add(v.name + ' done!'); }
    },
    draw(ctx) {
      counter(ctx);
      sprite(ctx, 'board', 240, 262, 440, 150);
      const v = veg[index % veg.length], keep = 1 - cut / v.cuts, edge = 240 - v.rx + v.rx * 2 * keep;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, edge, H); ctx.clip();
      sprite(ctx, v.art, 240, 220, v.rx * 2.05);
      ctx.restore();
      pieces.forEach((p, i) => sprite(ctx, p.art, p.x + 7, p.y + 10, 30, undefined, p.y === p.floor ? (i % 5 - 2) * .3 : p.x / 25));
      const ky = 75 + knife * 90;
      sprite(ctx, 'knife', edge + 1, ky + 27, 34, 140);
      sign(ctx, 100, 44, 280, 40);
      text(ctx, `${v.name}: ${v.cuts - cut} cuts left`, 240, 64, 28, '#3a2213');
      meter(ctx, 70, 88, 340, 22, time / 25, time < 6 ? '#ef5248' : '#57d97f');
      hud(ctx, `PREP  Cuts ${total}`, `${Math.ceil(time)}s`);
      say.draw(ctx);
    },
  };
}

// ------------------------------------------------------------- Grab and pack
const foodArt = { fries: ['box-fries', 50], momo: ['box-momo', 58], sandwich: ['box-sandwich', 58], drink: ['drink', 36], sauce: ['sauce', 26], brownie: ['brownie', 52] };
const foods = Object.fromEntries(Object.entries(foodArt).map(([kind, [name, width]]) => [kind, ctx => sprite(ctx, name, 0, 0, width)]));
const foodNames = { fries: 'Fries', momo: 'Momos', sandwich: 'Sandwich', drink: 'Drink', sauce: 'Sauce', brownie: 'Brownie' };

function packing(api) {
  const say = popups();
  const ORDERS = 3;
  let time = 40, order = 1, need = [], items = [], flying = null, packed = 0, mistakes = 0, wait = 0, clock = 0;

  function deal() {
    const kinds = Object.keys(foods);
    need = [...kinds].sort(() => Math.random() - .5).slice(0, 3);
    const all = [...need, ...[...kinds].sort(() => Math.random() - .5), ...kinds.slice(0, 3)].slice(0, 12);
    const cells = Array.from({ length: 12 }, (_, i) => i).sort(() => Math.random() - .5);
    items = all.map((kind, i) => ({ kind, x: 48 + (cells[i] % 4) * 78 + rnd(-10, 10), y: 110 + Math.floor(cells[i] / 4) * 78 + rnd(-8, 8), phase: rnd(0, 6) }));
  }
  deal();
  const finish = () => {
    wait = .9;
    say.add(packed === ORDERS * 3 ? 'All packed!' : 'Time!');
  };

  return {
    hint: () => 'Click the items on the ticket to drop them into the Swish bag',
    update(dt) {
      say.update(dt); clock += dt;
      if (flying) {
        flying.t += dt * 3;
        if (flying.t >= 1) {
          flying = null;
          if (!need.length && wait <= 0) {
            if (order === ORDERS) finish();
            else { order++; say.add('Bag sealed!'); deal(); }
          }
        }
      }
      if (wait > 0) { if ((wait -= dt) <= 0) api.end(clamp(Math.round(packed / (ORDERS * 3) * 100 - mistakes * 5), 0, 100), `${packed} of ${ORDERS * 3} items packed`, `${mistakes} wrong grab${mistakes === 1 ? '' : 's'}.`); return; }
      if ((time -= dt) <= 0) { time = 0; finish(); }
    },
    down(x, y) {
      if (wait > 0 || x === undefined) return;
      const hit = items.find(i => Math.hypot(i.x - x, i.y - y) < 34);
      if (!hit) return;
      const wanted = need.indexOf(hit.kind);
      if (wanted < 0) { mistakes++; time = Math.max(0, time - 2); say.add('Not on the ticket', hit.x, hit.y, '#b3261e'); return; }
      need.splice(wanted, 1); items.splice(items.indexOf(hit), 1); packed++;
      flying = { ...hit, t: 0 };
    },
    draw(ctx) {
      counter(ctx);
      for (const item of items) {
        ctx.save(); ctx.translate(item.x, item.y + Math.sin(clock * 3 + item.phase) * 4);
        ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(0, 31, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
        dot(ctx, 0, 0, 34, '#fff6dccc', 0);
        ctx.lineWidth = 3; ctx.strokeStyle = '#8a5530'; ctx.stroke();
        foods[item.kind](ctx); ctx.restore();
      }
      sprite(ctx, 'ticket', 409, 122, 122, 162);
      text(ctx, `ORDER ${order}`, 409, 80, 24, '#8a3b20');
      need.forEach((kind, i) => text(ctx, foodNames[kind], 409, 108 + i * 23, 23, '#3a2213'));
      if (!need.length) text(ctx, 'Done!', 409, 125, 28, '#2c7a45');
      sprite(ctx, 'bag', 410, 266, 100);
      if (flying) {
        const t = flying.t;
        ctx.save(); ctx.translate(flying.x + (410 - flying.x) * t, flying.y + (225 - flying.y) * t - Math.sin(t * Math.PI) * 80); ctx.scale(1 - t * .5, 1 - t * .5); foods[flying.kind](ctx); ctx.restore();
      }
      hud(ctx, `PACKING  ${packed}/${ORDERS * 3}`, `${Math.ceil(time)}s`);
      meter(ctx, 130, 42, 180, 20, time / 40, time < 8 ? '#ef5248' : '#57d97f');
      say.draw(ctx);
    },
  };
}

// --------------------------------------------------------------- Lid and tape
function dispatch(api) {
  const say = popups();
  const dishes = ['fries', 'momo', 'sandwich', 'brownie', 'momo'];
  let number = 0, stage = 'lid', swing = 0, lid = { x: 240, y: 90 }, lidScore = 0, tape = null, total = 0, wait = 0, slide = 1;

  function next() {
    if (++number >= dishes.length) {
      const average = Math.round(total / dishes.length);
      return api.end(average, average >= 85 ? 'Every box sealed tight!' : average >= 55 ? 'Orders dispatched' : 'Some boxes are leaking', 'Drop the lid on centre, then drag the tape right across.');
    }
    stage = 'lid'; tape = null; slide = 1; lid = { x: 240, y: 90 };
  }
  const seal = (from, to) => {
    const covered = clamp((Math.min(to, 330) - Math.max(from, 150)) / 180, 0, 1);
    total += Math.round(lidScore * .5 + covered * 50);
    say.add(covered > .9 ? 'Sealed!' : 'Short tape', 240, 100, covered > .9 ? INK : '#b3261e');
    stage = 'sent'; wait = .9;
  };

  return {
    hint: () => ({ lid: 'Click to drop the lid when it is over the box', tape: 'Press on the left of the box and drag right across to tape it', sent: 'Off it goes' })[stage === 'drop' ? 'lid' : stage],
    update(dt) {
      say.update(dt);
      slide = Math.max(0, slide - dt * 3);
      if (stage === 'lid') { swing += dt * (2.2 + number * .3); lid.x = 240 + Math.sin(swing) * 150; }
      if (stage === 'drop') {
        lid.y = Math.min(196, lid.y + 700 * dt);
        if (lid.y === 196) {
          const off = Math.abs(lid.x - 240);
          if (off > 55) { say.add('Lid missed!', 240, 155, '#b3261e'); stage = 'lid'; lid.y = 90; total -= 8; }
          else { lidScore = off < 10 ? 100 : 100 - off; lid.x = 240 + (off < 10 ? 0 : lid.x - 240); stage = 'tape'; say.add(off < 10 ? 'Snug fit!' : 'Closed', 240, 100); }
        }
      }
      if (stage === 'sent' && (wait -= dt) <= 0) next();
    },
    down(x = 150) {
      if (stage === 'lid') stage = 'drop';
      else if (stage === 'tape') tape = { from: x, to: x };
    },
    move(x) { if (stage === 'tape' && tape) tape.to = Math.max(tape.to, x); },
    up() {
      if (stage === 'tape' && tape) {
        if (tape.to - tape.from > 40) seal(tape.from, tape.to);
        else tape = null;
      }
    },
    // The space bar tapes the whole box for keyboard players.
    key() { if (stage === 'tape') { tape = { from: 150, to: 330 }; seal(150, 330); } else this.down(); },
    draw(ctx) {
      counter(ctx);
      sprite(ctx, 'conveyor', 240, 308, 560, 84);
      const dx = slide * 320 + (stage === 'sent' ? (1 - wait / .9) * -360 : 0);
      const tapeStrip = (from, width) => {
        box(ctx, from, 214, width, 11, '#e6bd73', 2);
        ctx.fillStyle = '#fbe6b4'; ctx.fillRect(from, 216, width, 3);
      };
      ctx.save(); ctx.translate(dx, 0);
      const open = stage === 'lid' || stage === 'drop';
      if (open) { ctx.save(); ctx.translate(240, 203); ctx.scale(1.45, 1.3); foods[dishes[Math.min(number, dishes.length - 1)]](ctx); ctx.restore(); }
      sprite(ctx, 'container', 240, 251, 196, 66);
      if (!open) {
        sprite(ctx, 'lid', 240 + lid.x - 240, 219, 196, 28);
        if (tape && Math.min(330, tape.to) > Math.max(150, tape.from)) tapeStrip(Math.max(150, tape.from), Math.min(330, tape.to) - Math.max(150, tape.from));
        if (stage === 'tape' && !tape) { ctx.setLineDash([8, 8]); ctx.strokeStyle = '#fff3d2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(150, 219); ctx.lineTo(330, 219); ctx.stroke(); ctx.setLineDash([]); }
      }
      ctx.restore();
      if (open) sprite(ctx, 'lid', lid.x, lid.y + 9, 188, 27);
      hud(ctx, `DISPATCH  ${Math.min(number + 1, dishes.length)}/${dishes.length}`, stage === 'tape' ? 'Tape it' : 'Lid it');
      say.draw(ctx);
    },
  };
}

export const GAMES = {
  fry: { badge: 'box-fries', title: 'Fry station', about: 'Chop the potato, fry it golden, then pack it. Leave it too long and it burns.', make: fries },
  grill: { badge: 'box-sandwich', title: 'Sandwich tower', about: 'The crane swings each layer. Drop it so it lands on the stack. You have 3 lives.', make: sandwich },
  momos: { badge: 'box-momo', title: 'Momo folding', about: 'Fill just enough, then pinch every pleat. A badly made momo bursts in the steamer.', make: momos },
  prep: { badge: 'onion', title: 'Speed chopping', about: 'Onion, cabbage, tomato, cucumber. How many cuts can you make in 25 seconds?', make: prep },
  packing: { badge: 'bag', title: 'Grab and pack', about: 'Grab what is on the order ticket and drop it in the Swish bag. 3 orders, 40 seconds.', make: packing },
  dispatch: { badge: 'container', title: 'Lid and tape', about: 'Drop the lid on each box, then drag the tape across to seal it.', make: dispatch },
};

// Where each counter is, as percentages of the kitchen.
const tables = {
  fry: [5.7, 39.5, 25.3, 16], grill: [36.2, 41, 27.5, 14.5], momos: [69, 39.5, 25.3, 16],
  prep: [5.1, 65.5, 26, 16], packing: [36.2, 63, 27.5, 18.5], dispatch: [69, 64.5, 26, 17],
};

export function initGames(level) {
  const make = (tag, className, content) => {
    const element = document.createElement(tag);
    element.className = className;
    if (content) element.textContent = content;
    return element;
  };

  loadArt();
  const dialog = make('dialog', 'game-pop');
  const title = make('h2', 'game-title');
  const close = make('button', 'game-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close game');
  const stageBox = make('div', 'game-stage');
  const canvas = make('canvas', 'game-canvas');
  canvas.tabIndex = 0;
  const cover = make('div', 'game-cover');
  const heading = make('h3', '');
  const detail = make('p', '');
  const rating = make('div', 'game-stars');
  const start = make('button', 'game-start', 'Play');
  start.type = 'button';
  const hint = make('p', 'game-hint');
  hint.setAttribute('aria-live', 'polite');
  const badge = make('img', 'game-badge');
  badge.alt = '';
  const card = make('div', 'game-card');
  card.append(badge, rating, heading, detail, start);
  cover.append(card);
  stageBox.append(canvas, cover);
  dialog.append(title, close, stageBox, hint);
  document.body.append(dialog);

  const ctx = canvas.getContext('2d');
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = W * ratio; canvas.height = H * ratio;

  let current, game, frame, last, opener;

  function paint() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    game.draw(ctx);
  }
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    game.update(dt);
    if (!cover.hidden) return;               // the round just ended
    paint();
    hint.textContent = game.hint();
    frame = requestAnimationFrame(tick);
  }
  function play() {
    cancelAnimationFrame(frame);
    game = current.make(api);
    cover.hidden = true;
    canvas.focus();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const api = {
    end(score, headline, note) {
      paint();
      const count = stars(score / 100);
      rating.textContent = '★'.repeat(count) + '☆'.repeat(3 - count);
      heading.textContent = headline;
      detail.textContent = `${note} Score ${Math.max(0, score)}.`;
      start.textContent = 'Play again';
      cover.hidden = false;
      hint.textContent = '';
      start.focus();
    },
  };

  // Opens the popup over the table that was clicked, growing out of it.
  function open(id, table) {
    current = GAMES[id];
    opener = table;
    cancelAnimationFrame(frame);
    title.textContent = current.title;
    rating.textContent = '';
    heading.textContent = current.title;
    detail.textContent = current.about;
    start.textContent = 'Play';
    cover.hidden = false;
    hint.textContent = '';
    game = current.make(api);
    badge.src = `./assets/games/${current.badge}.png`;
    dialog.showModal();
    paint();
    Promise.all([ready(), document.fonts.load('24px Jersey')]).then(() => { if (dialog.open && !cover.hidden) paint(); });
    const from = table.getBoundingClientRect();
    const size = dialog.getBoundingClientRect();
    const x = clamp(from.x + from.width / 2 - size.width / 2, 8, innerWidth - size.width - 8);
    const y = clamp(from.y + from.height / 2 - size.height / 2, 8, innerHeight - size.height - 8);
    dialog.style.left = `${x}px`;
    dialog.style.top = `${y}px`;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.animate([
        { transform: `translate(${from.x + from.width / 2 - (x + size.width / 2)}px, ${from.y + from.height / 2 - (y + size.height / 2)}px) scale(${from.width / size.width})`, opacity: .3 },
        { transform: 'none', opacity: 1 },
      ], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    }
    start.focus();
  }

  const point = event => {
    const r = canvas.getBoundingClientRect();
    return [(event.clientX - r.left) / r.width * W, (event.clientY - r.top) / r.height * H];
  };
  canvas.addEventListener('pointerdown', event => { canvas.setPointerCapture(event.pointerId); game.down?.(...point(event)); });
  canvas.addEventListener('pointermove', event => game.move?.(...point(event)));
  canvas.addEventListener('pointerup', event => game.up?.(...point(event)));
  canvas.addEventListener('keydown', event => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (!event.repeat) game.key ? game.key() : game.down?.();
  });
  canvas.addEventListener('keyup', event => { if (event.code === 'Space') game.up?.(); });
  start.addEventListener('click', play);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { cancelAnimationFrame(frame); opener?.focus(); });

  const layer = make('div', 'level-layer table-layer');
  for (const [id, [left, top, width, height]] of Object.entries(tables)) {
    const table = make('button', 'table-spot');
    table.type = 'button';
    table.dataset.game = id;
    table.setAttribute('aria-label', `Play ${GAMES[id].title}`);
    Object.assign(table.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });
    table.append(make('span', 'table-play', '▶ Play'));
    table.addEventListener('click', () => open(id, table));
    layer.append(table);
  }
  level.querySelector('#level-crew').before(layer);
}
