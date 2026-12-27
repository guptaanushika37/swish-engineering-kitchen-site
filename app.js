import { atlas, crew } from './assets/crew.js';
import { levelSize, stations, crewSpots, roomArtSize, bagLabels, nameplates, drawKitchen, drawIcon, drawPackingPrinter } from './kitchen-art.js';
import { startCrewMotion } from './crew-motion.js';
import { steps } from './story.js';
import { details } from './team-profiles.js';
import { initGames } from './games.js';
import { founders, artSize } from './founders.js';

const byId = id => document.getElementById(id);
const level = byId('level');
const roster = byId('crew-grid');
const search = byId('crew-search');
const status = byId('map-status');
const profile = byId('profile-dialog');
const crewDialog = byId('crew-dialog');
const engineeringTitle = 'Engineering at Swish';
const stationButtons = [];
const markerByPerson = new Map();
const actors = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const roomArt = byId('room-art');
function showRoomArt() {
  if (!roomArt.naturalWidth) return;
  level.closest('.scene').style.setProperty('--room-ratio', roomArt.naturalWidth / roomArt.naturalHeight);
  roomArt.hidden = false;
}
roomArt.addEventListener('load', showRoomArt);
if (roomArt.complete) showRoomArt();

let activeStation = '';
let lastProfileButton;
let inService = false;
let served = 0;
let shipped = 0;
let audio;
let soundEnabled = false;
let riderBusy = false;
let queuedPickup = false;

const groups = new Map(stations.map(station => [station.id, []]));
const leaders = new Set();
for (const station of stations) {
  const leader = crew.find(person => person.id === station.lead);
  if (!leader) continue;
  groups.get(station.id).push(leader);
  leaders.add(leader.id);
}
let stationIndex = 0;
for (const person of crew) {
  if (leaders.has(person.id)) continue;
  while (groups.get(stations[stationIndex % stations.length].id).length >= crewSpots[stations[stationIndex % stations.length].id].length) stationIndex++;
  groups.get(stations[stationIndex % stations.length].id).push(person);
  stationIndex++;
}
const carriers = new Map();
const stationByPerson = new Map();
for (const station of stations) {
  for (const person of groups.get(station.id)) stationByPerson.set(person.id, station);
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function button(className, text) {
  const element = node('button', className, text);
  element.type = 'button';
  return element;
}

function place(element, x, y) {
  element.style.setProperty('--x', (x / levelSize.width * 100) + '%');
  element.style.setProperty('--y', (y / levelSize.height * 100) + '%');
}

function sprite(person) {
  const element = node('span', 'sprite');
  element.setAttribute('aria-hidden', 'true');
  element.style.setProperty('--atlas-width', (atlas.columns * 100) + '%');
  element.style.setProperty('--atlas-height', (atlas.rows * 100) + '%');
  element.style.setProperty('--sprite-x', ((person.sprite % atlas.columns) / (atlas.columns - 1) * 100) + '%');
  element.style.setProperty('--sprite-y', (Math.floor(person.sprite / atlas.columns) / (atlas.rows - 1) * 100) + '%');
  return element;
}

function profileTitle(person) {
  if (details[person.id]?.heading) return details[person.id].heading;
  if (!person.hasAvatar || !person.profile) return engineeringTitle;
  return details[person.id]?.title ?? engineeringTitle;
}

function tone(pitch = 540, length = .09) {
  if (!soundEnabled || !audio || audio.state !== 'running') return;
  const wave = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;
  wave.type = 'triangle';
  wave.frequency.setValueAtTime(pitch, now);
  volume.gain.setValueAtTime(.062, now);
  volume.gain.exponentialRampToValueAtTime(.001, now + length);
  wave.connect(volume);
  volume.connect(audio.destination);
  wave.start(now);
  wave.stop(now + length);
}

function showProfile(person, trigger) {
  lastProfileButton = trigger;
  byId('profile-name').textContent = person.name;
  const portrait = byId('profile-sprite');
  portrait.hidden = false;
  portrait.replaceChildren(person.role ? founderFace(person) : sprite(person));
  const heading = person.role ?? details[person.id]?.heading;
  byId('profile-heading').textContent = heading ?? '';
  byId('profile-heading').hidden = !heading;
  byId('profile-work-section').hidden = !heading;
  const link = byId('profile-link');
  link.hidden = !person.profile;
  if (person.profile) link.href = person.profile;
  else link.removeAttribute('href');
  tone();
  profile.showModal();
  byId('close-profile').focus();
}

function addStationButton(station) {
  const item = button('filter');
  const label = station ? station.name : 'All stations';
  item.append(node('span', '', label));
  const id = station?.id ?? '';
  item.setAttribute('aria-pressed', String(!id));
  item.addEventListener('click', () => selectStation(activeStation === id ? '' : id));
  stationButtons.push({ element: item, id });
  byId('crew-filters').append(item);
}

function selectStation(id) {
  activeStation = id;
  for (const item of stationButtons) item.element.setAttribute('aria-pressed', String(item.id === id));
  tone(450);
  renderRoster();
}

function renderRoster() {
  const query = search.value.trim().toLocaleLowerCase();
  const shown = crew.filter(person =>
    (!activeStation || stationByPerson.get(person.id).id === activeStation) && person.name.toLocaleLowerCase().includes(query));
  const cards = document.createDocumentFragment();
  for (const person of shown) {
    const card = button('crew-card');
    card.toggleAttribute('data-chef', person.chef);
    const copy = node('span');
    copy.append(node('strong', '', person.name));
    copy.append(node('small', person.hasAvatar ? '' : 'crew-role-on-hover', profileTitle(person)));
    card.append(sprite(person), copy);
    card.addEventListener('click', () => showProfile(person, card));
    cards.append(card);
  }
  roster.replaceChildren(cards);
  byId('empty-state').hidden = shown.length !== 0;
  byId('crew-count').textContent = shown.length + (shown.length === 1 ? ' teammate' : ' teammates');
}

function buildMap() {
  addStationButton(null);
  for (const station of stations) {
    addStationButton(station);
    if (['grill', 'fry', 'momos'].includes(station.id)) {
      const vents = { fry: [34, 62], grill: [70, 95], momos: [29, 55, 84] };
      vents[station.id].forEach((offset, index) => {
        const steam = node('span', 'steam');
        place(steam, station.x + offset, station.y + 3);
        steam.style.setProperty('--steam-delay', (-.6 * index) + 's');
        byId('level-effects').append(steam);
      });
    }

    addNameplate(station);
    const spots = crewSpots[station.id];
    const group = groups.get(station.id);
    // The featured teammate takes a settled spot with room around it.
    const featuredIndex = group.findIndex(person => person.id === 'anushika-gupta');
    if (featuredIndex >= 0 && group.length > 2) [group[2], group[featuredIndex]] = [group[featuredIndex], group[2]];
    group.forEach((person, index) => {
      const cook = button('cook');
      const featured = person.id === 'anushika-gupta';
      const base = spots[index % spots.length];
      const lap = Math.floor(index / spots.length);
      const spot = { ...base, x: base.x + lap * 16, y: base.y + lap * 5 };
      const { x, y: footY } = spot;
      place(cook, x, footY);
      if (featured) cook.dataset.featured = '';
      if (spot.carry) carriers.set(station.id, person);
      cook.setAttribute('aria-label', 'Meet ' + person.name);
      const tag = node('span', 'cook-tag');
      tag.append(node('span', '', person.name));
      if (profileTitle(person) === engineeringTitle) {
        tag.append(node('small', '', engineeringTitle));
        cook.setAttribute('aria-description', engineeringTitle);
      }
      tag.setAttribute('aria-hidden', 'true');
      cook.style.setProperty('--idle-delay', (-.32 * (person.sprite % 9)) + 's');
      cook.style.setProperty('--work-time', (3 + (person.sprite % 7) * .24) + 's');
      const body = sprite(person);
      const bubble = node('span', 'cook-bubble');
      bubble.setAttribute('aria-hidden', 'true');
      cook.append(body, tag, bubble);
      cook.addEventListener('click', () => showProfile(person, cook));
      byId('level-crew').append(cook);
      const actor = { element: cook, person, x, y: footY, body, bubble };
      if (spot.flip) body.style.scale = '-1 1';
      if (spot.roam && !reducedMotion.matches) startWalking(actor, spot.roam);
      actors.push(actor);
      markerByPerson.set(person.id, actor);
    });
  }
}

const walkers = new Set();
const percentX = x => (x / levelSize.width * 100) + '%';
const percentY = y => (y / levelSize.height * 100) + '%';

// A walker strolls to a far point and back, pausing at each end and facing the way it goes.
function startWalking(actor, [toX, toY]) {
  const { element, body, x, y, person } = actor;
  const speed = 9 + (person.sprite % 4) * 1.6;
  const pause = 2.4 + (person.sprite % 3);
  const trip = Math.hypot(toX - x, toY - y) / speed;
  const total = trip * 2 + pause * 2;
  const wait = pause / total;
  const goes = toX >= x ? 1 : -1;
  const at = (offset, px, py) => ({ offset, left: percentX(px), top: percentY(py) });
  const walk = element.animate([
    at(0, x, y), at(wait, x, y), at(.5, toX, toY), at(.5 + wait, toX, toY), at(1, x, y),
  ], { duration: total * 1000, iterations: Infinity, delay: -(person.sprite * 2300 % (total * 1000)) });
  const facing = body.animate([
    { offset: 0, scale: goes + ' 1' }, { offset: .4999, scale: goes + ' 1' },
    { offset: .5, scale: -goes + ' 1' }, { offset: 1, scale: -goes + ' 1' },
  ], { duration: total * 1000, iterations: Infinity, delay: walk.effect.getTiming().delay });
  element.dataset.walking = '';
  actor.walk = [walk, facing];
  walkers.add(actor);
  element.addEventListener('pointerenter', () => actor.walk.forEach(item => item.pause()));
  element.addEventListener('pointerleave', () => actor.walk.forEach(item => item.play()));
  element.addEventListener('focus', () => actor.walk.forEach(item => item.pause()));
  element.addEventListener('blur', () => actor.walk.forEach(item => item.play()));
}

function addNameplate(station) {
  const at = nameplates[station.id];
  const plate = node('span', 'nameplate', station.name);
  plate.style.setProperty('--px', (at.x / roomArtSize.width * 100) + '%');
  plate.style.setProperty('--py', (at.y / roomArtSize.height * 100) + '%');
  byId('level-props').append(plate);
}

function addBagLabels() {
  for (const at of bagLabels) {
    const label = node('span', 'bag-label', 'SWISH');
    label.style.setProperty('--px', (at.x / roomArtSize.width * 100) + '%');
    label.style.setProperty('--py', (at.y / roomArtSize.height * 100) + '%');
    byId('level-props').append(label);
  }
}

// Engineers talk shop between orders. A few speech bubbles pop up at a time.
const chatter = ['LGTM!', 'Ship it!', 'Merge it', 'Tests green', 'Hotfix!', 'Deploy?', 'PR is up', 'On call', 'No bugs', 'Rebase?', 'Order up!', 'Fries ready', 'Sprint!', 'Code freeze', '+1'];
function startChatter() {
  if (reducedMotion.matches) return;
  const talk = () => {
    const talking = actors.filter(actor => actor.element.dataset.talking !== undefined);
    if (talking.length < 3) {
      const quiet = actors.filter(actor => actor.element.dataset.talking === undefined);
      const actor = quiet[Math.floor(Math.random() * quiet.length)];
      actor.bubble.textContent = chatter[Math.floor(Math.random() * chatter.length)];
      actor.element.dataset.talking = '';
      setTimeout(() => delete actor.element.dataset.talking, 2600);
    }
    setTimeout(talk, 1100 + Math.random() * 1500);
  };
  setTimeout(talk, 1500);
}

const hold = duration => new Promise(resolve => setTimeout(resolve, duration));

function printPackingTicket() {
  const printer = byId('packing-printer');
  if (printer.classList.contains('printing')) return;
  printer.classList.add('printing');
  setTimeout(() => printer.classList.remove('printing'), 1700);
}

// Hovering or focusing the scooter holds it where it is until you move away.
let riderHeld = false;

function holdRider(held) {
  riderHeld = held;
  const rider = byId('delivery-rider');
  rider.toggleAttribute('data-held', held);
  rider.getAnimations().forEach(animation => held ? animation.pause() : animation.play());
}

function releaseRider() {
  const rider = byId('delivery-rider');
  if (!profile.open && !rider.matches(':hover') && !rider.querySelector(':focus-visible')) holdRider(false);
}

function founderFace(person) {
  const face = node('img', 'founder-face');
  face.src = `./assets/${person.id}.png`;
  face.alt = '';
  return face;
}

function addFounders() {
  const rider = byId('delivery-rider');
  const percent = (value, total) => `${value / total * 100}%`;
  for (const person of founders) {
    const [x, y, width, height] = person.area;
    const spot = button('founder');
    spot.setAttribute('aria-label', `Meet ${person.name}, ${person.role}`);
    Object.assign(spot.style, {
      left: percent(x, artSize.width), top: percent(y, artSize.height),
      width: percent(width, artSize.width), height: percent(height, artSize.height),
    });
    const tag = node('span', 'founder-tag');
    tag.append(node('span', '', person.name), node('small', '', person.role));
    tag.style.left = percent(person.head[0] - x, width);
    tag.setAttribute('aria-hidden', 'true');
    spot.append(tag);
    spot.addEventListener('click', () => showProfile(person, spot));
    spot.addEventListener('focus', () => { if (spot.matches(':focus-visible')) holdRider(true); });
    spot.addEventListener('blur', () => setTimeout(releaseRider));
    rider.append(spot);
  }
  rider.addEventListener('pointerover', () => holdRider(true));
  rider.addEventListener('pointerout', () => setTimeout(releaseRider));
  profile.addEventListener('close', () => setTimeout(releaseRider));
}

addFounders();

async function dispatchRider(fromOrder = false) {
  const rider = byId('delivery-rider');
  const riderArt = rider.querySelector('img');
  const parcel = byId('pickup-parcel');
  const road = rider.closest('.pickup-road');
  if (riderBusy || !riderArt.complete || !riderArt.naturalWidth) {
    if (fromOrder) queuedPickup = true;
    return;
  }
  riderBusy = true;
  parcel.hidden = false;
  if (reducedMotion.matches) {
    await hold(900);
    parcel.hidden = true;
    riderBusy = false;
    return;
  }
  rider.hidden = false;
  road.dataset.delivery = 'arriving';
  const stop = '48%';
  const arrival = rider.animate([{ left: '112%' }, { left: stop }], {
    duration: 3100, easing: 'cubic-bezier(.30,.05,.44,1)', fill: 'forwards',
  });
  if (riderHeld) arrival.pause();
  try {
    await arrival.finished;
    road.dataset.delivery = 'pickup';
    await hold(420);
    parcel.classList.add('loading-parcel');
    await hold(460);
    parcel.classList.remove('loading-parcel');
    parcel.hidden = true;
    road.dataset.delivery = 'departing';
    shipped++;
    const counter = byId('shipped-count');
    counter.textContent = String(shipped).padStart(2, '0');
    const box = counter.parentElement;
    box.removeAttribute('data-bump');
    void box.offsetWidth;
    box.dataset.bump = '';
    const departure = rider.animate([{ left: stop }, { left: '-18%' }], {
      duration: 2900, easing: 'cubic-bezier(.31,.04,.72,1)', fill: 'forwards',
    });
    arrival.cancel();
    if (riderHeld) departure.pause();
    await departure.finished;
    departure.cancel();
  } finally {
    rider.hidden = true;
    holdRider(false);
    road.dataset.delivery = 'idle';
    parcel.hidden = true;
    riderBusy = false;
    if (queuedPickup) {
      queuedPickup = false;
      setTimeout(dispatchRider, 850);
    }
  }
}

async function handOff(station, next) {
  const person = carriers.get(station.id);
  const actor = person && markerByPerson.get(person.id);
  if (!actor || reducedMotion.matches) return hold(650);
  const scaleX = level.clientWidth / levelSize.width;
  const scaleY = level.clientHeight / levelSize.height;
  const aisleX = Math.min(571, station.x + 170);
  const nextX = next ? Math.min(571, next.x + 170) : 324;
  const lane = station.y > 200 && (!next || next.y > 200) ? 318 : 214;
  const dropY = next ? (next.y > 200 ? 316 : next.y + 65) : 343;
  const points = [
    [actor.x, actor.y], [aisleX, actor.y], [aisleX, lane],
    [nextX, lane], [nextX, dropY],
  ];
  const distance = points.slice(1).reduce((total, [x, y], i) =>
    total + Math.hypot(x - points[i][0], y - points[i][1]), 0);
  const duration = Math.min(2200, Math.max(550, distance * 5));
  const frames = points.map(([x, y]) => ({
    translate: (x - actor.x) * scaleX + 'px ' + (y - actor.y) * scaleY + 'px',
  }));
  actor.element.classList.add('carrying');
  const movement = actor.element.animate(frames, { duration, fill: 'forwards' });
  try {
    await movement.finished;
    await hold(240);
    actor.element.animate(frames.toReversed(), { duration }).finished.finally(() => {
      actor.element.classList.remove('carrying');
    });
    movement.cancel();
  } catch {
    actor.element.classList.remove('carrying');
  }
}

async function ringForService() {
  if (inService) return;
  inService = true;
  const bell = byId('service-bell');
  const token = byId('order-token');
  const shift = byId('shift-label');
  const order = String(++served).padStart(2, '0');
  const dishes = [stations[0], stations[1], stations[2]];
  const dish = dishes[(served - 1) % dishes.length];
  const stationFor = key => key === 'dish' ? dish : stations.find(item => item.id === key);
  // Group the story steps by the station they happen at; the order only moves between stations.
  const stops = [];
  for (const step of steps) {
    const station = stationFor(step.station);
    if (stops.at(-1)?.station === station) stops.at(-1).steps.push(step);
    else stops.push({ station, steps: [step] });
  }
  bell.disabled = true;
  status.hidden = false;
  shift.textContent = 'ORDER ' + order + ' IN PROGRESS';
  tone(880, .2);
  place(token, stops[0].station.x + 83, stops[0].station.y + 28);
  token.hidden = false;
  for (const [index, stop] of stops.entries()) {
    const { station } = stop;
    place(token, station.x + 83, station.y + 28);
    if (station.id === 'packing') printPackingTicket();
    for (const step of stop.steps) {
      status.textContent = 'Order ' + order + ' · ' + step.say.replace('{dish}', dish.name.toLowerCase()).replace('{action}', station.action.toLowerCase());
      tone(410 + step.stage * 38);
      if (step !== stop.steps.at(-1)) await hold(reducedMotion.matches ? 300 : 900);
    }
    await handOff(station, stops[index + 1]?.station);
  }
  token.hidden = true;
  status.textContent = 'Order ' + order + ' shipped!';
  dispatchRider(true);
  shift.textContent = 'SERVICE OPEN';
  tone(990, .18);
  bell.disabled = false;
  inService = false;
  setTimeout(() => { if (!inService && served === Number(order)) status.hidden = true; }, 3200);
}

document.querySelectorAll('canvas[data-icon]').forEach(canvas => drawIcon(canvas, canvas.dataset.icon));
drawKitchen(byId('kitchen-art'));
initGames(byId('level'));
drawPackingPrinter(byId('printer-art'));
buildMap();
addBagLabels();
startCrewMotion(actors.filter(actor => !actor.walk));
startChatter();
setTimeout(printPackingTicket, 1400);
setInterval(printPackingTicket, 10500);
setTimeout(dispatchRider, 5200);
setInterval(() => { if (!inService) dispatchRider(); }, 21000);
renderRoster();
search.addEventListener('input', renderRoster);
byId('service-bell').addEventListener('click', ringForService);
byId('open-crew').addEventListener('click', () => crewDialog.showModal());
byId('close-crew').addEventListener('click', () => crewDialog.close());
crewDialog.addEventListener('click', event => { if (event.target === crewDialog) crewDialog.close(); });
byId('close-profile').addEventListener('click', () => profile.close());
profile.addEventListener('click', event => { if (event.target === profile) profile.close(); });
profile.addEventListener('close', () => lastProfileButton?.focus());
byId('sound-toggle').addEventListener('click', async event => {
  const toggle = event.currentTarget;
  if (!soundEnabled) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    await audio.resume();
  }
  soundEnabled = !soundEnabled;
  toggle.setAttribute('aria-pressed', String(soundEnabled));
  drawIcon(toggle.querySelector('canvas'), soundEnabled ? 'sound' : 'sound-off');
  tone(710);
});

// Opening animation: Swish-style wordmark reveal, then a pixel-tile wipe reveals the kitchen.
{
  const intro = document.getElementById('intro');
  if (intro) {
    const tiles = intro.querySelector('.intro-tiles');
    for (let i = 0; i < 84; i++) {
      const tile = document.createElement('s');
      tile.style.setProperty('--d', String((i * 7) % 13));
      tiles.append(tile);
    }
    setTimeout(() => {
      intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'steps(5,end)', delay: 3000, fill: 'forwards' }).finished
        .finally(() => intro.classList.add('done'));
    }, 0);
    setTimeout(() => intro.classList.add('done'), 4600);
  }
}
