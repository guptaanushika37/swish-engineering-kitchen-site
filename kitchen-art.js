export const levelSize = { width: 600, height: 350 };
export const stations = [
  { id: 'fry', name: 'Loaded Fries', x: 25, y: 148, lead: 'mayank-abhijeet', action: 'Frying potatoes and adding toppings' },
  { id: 'grill', name: 'Sandwiches', x: 216, y: 148, lead: 'hardik-srivastava', action: 'Toasting and filling bhurji sandwiches' },
  { id: 'momos', name: 'Momos', x: 406, y: 148, lead: 'shashank-juyal', action: 'Steaming and plating momos' },
  { id: 'prep', name: 'Prep', x: 25, y: 240, lead: 'debarshi-chaudhuri', action: 'Prepping ingredients' },
  { id: 'packing', name: 'Packing', x: 216, y: 240, lead: 'shivanshu-ahuja', action: 'Packing the order' },
  { id: 'dispatch', name: 'Dispatch', x: 406, y: 240, action: 'Handing off the order' },
];


// Where each teammate stands, in level units (600 x 350, measured against the painted kitchen).
// Everyone stands on open floor right beside their own station, with feet clear of every counter:
//   back lane  (feet y ~123-127): behind the fries, sandwich and momo counters
//   mid lane   (feet y ~217):     between the two counter rows, in front of the prep, packing and dispatch counters
//   side aisles (x 16 / 201 / 397 / 583): the floor strips between neighbouring stations
// Spots are staggered, 33+ units apart, so nobody overlaps a neighbour or forms a straight line.
// `flip` mirrors a person; `carry` marks who hands the order on during service.
export const crewSpots = {
  fry: [
    { x: 48, y: 125 }, { x: 88, y: 122, flip: 1, carry: 1 }, { x: 128, y: 126 }, { x: 160, y: 123, flip: 1 },
    { x: 16, y: 172 }, { x: 201, y: 172, flip: 1 },
  ],
  grill: [
    { x: 238, y: 124, flip: 1 }, { x: 278, y: 127, carry: 1 }, { x: 318, y: 122 }, { x: 358, y: 126, flip: 1 },
    { x: 397, y: 172 }, { x: 397, y: 232, flip: 1 },
  ],
  momos: [
    { x: 430, y: 125 }, { x: 470, y: 122, flip: 1, carry: 1 }, { x: 510, y: 126, flip: 1 }, { x: 550, y: 123 },
    { x: 583, y: 172, flip: 1 }, { x: 583, y: 232 },
  ],
  prep: [
    { x: 50, y: 217 }, { x: 90, y: 218, flip: 1, carry: 1 }, { x: 130, y: 217, flip: 1 }, { x: 170, y: 218 },
    { x: 16, y: 232 }, { x: 16, y: 292, flip: 1 },
  ],
  packing: [
    { x: 240, y: 217, flip: 1 }, { x: 280, y: 218, carry: 1 }, { x: 312, y: 314 }, { x: 356, y: 315, flip: 1 },
    { x: 201, y: 232 }, { x: 201, y: 292, flip: 1 },
  ],
  dispatch: [
    { x: 430, y: 217, flip: 1 }, { x: 470, y: 218, carry: 1 }, { x: 510, y: 217 }, { x: 550, y: 218, flip: 1 },
    { x: 397, y: 292 }, { x: 583, y: 292, flip: 1 },
  ],
};

// Painted details that sit on the kitchen art, in pixels of the 1660 x 947 painting.
export const roomArtSize = { width: 1660, height: 947 };
export const bagLabels = [{ x: 643, y: 673 }, { x: 705, y: 673 }, { x: 764, y: 673 }, { x: 813, y: 673 }];
export const nameplates = {
  fry: { x: 432, y: 497 }, grill: { x: 955, y: 497 }, momos: { x: 1485, y: 497 },
  prep: { x: 435, y: 747 }, packing: { x: 955, y: 747 }, dispatch: { x: 1490, y: 747 },
};

const c = {
  dark: '#142e20', deepest: '#10291c', outline: '#274935', wall: '#426749',
  wallLight: '#6c905e', edge: '#a9bc81', highlight: '#dde4ae', middle: '#9caf78',
  counter: '#b4c593', shadow: '#5e8157', lower: '#46704d', drawer: '#386146',
  apron: '#50744b', lit: '#ccf595', lime: '#90c667', floor: '#93ae83',
};

function shape(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function casework(ctx, x, y, width, depth = 25) {
  shape(ctx, x + 3, y + 5, width, depth, '#607f5e');
  shape(ctx, x, y, width, depth, c.outline);
  shape(ctx, x + 1, y + 1, width - 2, 14, c.counter);
  shape(ctx, x + 2, y + 1, width - 4, 2, c.highlight);
  shape(ctx, x + 1, y + 14, width - 2, 2, c.edge);
  shape(ctx, x + 2, y + 16, width - 4, depth - 18, c.lower);
  for (let i = 3; i < width - 10; i += 22) {
    shape(ctx, x + i, y + 17, 18, depth - 19, c.drawer);
    shape(ctx, x + i + 1, y + 17, 16, 1, c.shadow);
    shape(ctx, x + i + 6, y + 20, 7, 1, c.edge);
  }
  shape(ctx, x + 2, y + depth - 2, width - 4, 1, c.deepest);
}

function plant(ctx, x, y) {
  shape(ctx, x + 3, y + 11, 11, 4, '#48694c');
  shape(ctx, x + 4, y + 9, 9, 7, c.dark);
  shape(ctx, x + 5, y + 10, 7, 5, '#75a262');
  shape(ctx, x + 6, y + 1, 5, 11, '#456e43');
  shape(ctx, x + 1, y + 3, 6, 5, '#5a8f49');
  shape(ctx, x + 10, y + 4, 5, 5, '#5d974f');
  shape(ctx, x + 5, y, 4, 5, '#94c46f');
  shape(ctx, x + 9, y + 3, 3, 3, '#b0d27c');
}

function box(ctx, x, y, type = 'lid') {
  shape(ctx, x, y, 14, 11, c.outline);
  shape(ctx, x + 1, y + 1, 12, 7, type === 'produce' ? '#94ad69' : '#cfdaa0');
  shape(ctx, x + 1, y + 8, 12, 2, '#8ba467');
  if (type === 'produce') {
    shape(ctx, x + 2, y + 2, 10, 5, '#3e6c3d');
    shape(ctx, x + 3, y + 2, 4, 3, '#9dc269');
    shape(ctx, x + 7, y + 3, 4, 3, '#81ad5f');
    shape(ctx, x + 4, y + 5, 2, 2, '#628f49');
  } else {
    shape(ctx, x + 3, y + 2, 8, 1, c.highlight);
    shape(ctx, x + 6, y + 4, 2, 3, '#83a257');
    shape(ctx, x + 5, y + 5, 4, 1, '#83a257');
  }
}

function board(ctx, x, y) {
  shape(ctx, x, y, 22, 10, '#526e42');
  shape(ctx, x + 1, y + 1, 20, 8, '#b8c481');
  shape(ctx, x + 2, y + 1, 17, 1, '#d9de96');
  shape(ctx, x + 5, y + 3, 6, 5, '#658b4d');
  shape(ctx, x + 10, y + 4, 4, 3, '#8ab958');
  shape(ctx, x + 13, y + 3, 6, 1, c.dark);
  shape(ctx, x + 15, y + 4, 5, 2, '#e1e9b1');
}

function sink(ctx, x, y) {
  shape(ctx, x, y, 26, 13, c.outline);
  shape(ctx, x + 1, y + 1, 24, 11, '#c8d7a3');
  shape(ctx, x + 2, y + 3, 10, 7, '#7a9e77');
  shape(ctx, x + 14, y + 3, 10, 7, '#729372');
  shape(ctx, x + 4, y + 4, 5, 4, '#5f8164');
  shape(ctx, x + 16, y + 4, 5, 4, '#4c7058');
  shape(ctx, x + 11, y - 2, 4, 2, c.dark);
  shape(ctx, x + 12, y - 1, 2, 6, '#e0e9b7');
}

function cooktop(ctx, x, y, kind) {
  shape(ctx, x, y - 2, 36, 18, c.dark);
  shape(ctx, x + 1, y - 1, 34, 16, '#718f70');
  shape(ctx, x + 3, y, 30, 11, kind === 'fry' ? '#9da961' : '#42684b');
  if (kind === 'fry') {
    for (const offset of [5, 19]) {
      shape(ctx, x + offset, y + 1, 12, 9, '#526f48');
      shape(ctx, x + offset + 1, y + 2, 10, 6, '#b4c476');
      for (let i = 2; i <= 9; i += 2) shape(ctx, x + offset + i, y + 2, 1, 6, '#718957');
      shape(ctx, x + offset + 4, y - 4, 4, 6, '#376044');
    }
  } else {
    for (let i = 3; i < 33; i += 3) shape(ctx, x + i, y + 1, 1, 9, '#274b37');
    for (const offset of [6, 15, 24]) {
      shape(ctx, x + offset + 1, y + 2, 5, 6, '#819e54');
      shape(ctx, x + offset, y + 3, 7, 4, '#819e54');
      shape(ctx, x + offset + 2, y + 3, 3, 1, '#b2c471');
    }
  }
  shape(ctx, x + 3, y + 11, 30, 3, '#a7bb81');
  shape(ctx, x + 25, y + 12, 2, 1, c.deepest);
  shape(ctx, x + 29, y + 12, 2, 1, '#d4f282');
}

function monitor(ctx, x, y) {
  shape(ctx, x, y, 20, 13, '#173524');
  shape(ctx, x + 2, y + 2, 16, 8, '#466f4e');
  shape(ctx, x + 3, y + 3, 4, 2, '#c5e693');
  shape(ctx, x + 9, y + 3, 6, 1, '#9fbe75');
  shape(ctx, x + 9, y + 6, 7, 1, '#9fbe75');
  shape(ctx, x + 8, y + 12, 4, 4, c.dark);
  shape(ctx, x + 5, y + 15, 10, 1, c.dark);
}

function plate(ctx, x, y) {
  shape(ctx, x + 2, y, 12, 10, '#6b9767');
  shape(ctx, x, y + 2, 16, 6, '#6b9767');
  shape(ctx, x + 2, y + 1, 11, 8, '#daebb5');
  shape(ctx, x + 1, y + 3, 14, 4, '#daebb5');
  shape(ctx, x + 4, y + 3, 8, 5, '#6e9150');
  shape(ctx, x + 4, y + 2, 8, 3, '#afc67c');
  shape(ctx, x + 5, y + 3, 2, 1, '#e3e6a8');
}

function bag(ctx, x, y) {
  shape(ctx, x + 3, y, 9, 4, c.dark);
  shape(ctx, x + 4, y + 1, 7, 3, '#c5d394');
  shape(ctx, x, y + 3, 15, 10, c.outline);
  shape(ctx, x + 1, y + 3, 13, 9, '#b5ce83');
  shape(ctx, x + 2, y + 4, 2, 7, '#d5dda5');
  shape(ctx, x + 7, y + 5, 2, 5, '#5e8b52');
  shape(ctx, x + 5, y + 7, 6, 1, '#5e8b52');
}

function fridge(ctx, x, y, width) {
  shape(ctx, x, y, width, 19, c.deepest);
  shape(ctx, x + 1, y + 1, width - 2, 15, '#9eb68b');
  shape(ctx, x + 2, y + 2, width - 4, 2, '#c6d9a1');
  shape(ctx, x + 2, y + 5, width - 4, 10, '#75946c');
  for (let offset = 16; offset < width - 3; offset += 16) {
    shape(ctx, x + offset, y + 4, 1, 12, '#547960');
    shape(ctx, x + offset - 3, y + 9, 1, 4, '#dee8b3');
  }
  shape(ctx, x + 2, y + 16, width - 4, 1, '#3b6550');
}

function room(ctx) {
  shape(ctx, 0, 0, 600, 350, '#233e2c');
  for (let y = 0; y < 350; y += 5) {
    for (let x = (y * 3) % 11; x < 600; x += 12) {
      shape(ctx, x, y, 2, 1, (x + y) % 3 === 0 ? '#32513a' : '#294733');
    }
  }
  shape(ctx, 15, 15, 572, 324, '#1b3527');
  shape(ctx, 9, 8, 581, 328, '#30533d');
  shape(ctx, 12, 11, 575, 321, c.dark);
  shape(ctx, 17, 34, 566, 289, c.floor);
  for (let y = 34; y < 323; y += 11) {
    for (let x = 17; x < 583; x += 11) {
      const chip = (x * 911 + y * 613) % 11;
      const width = Math.min(11, 583 - x);
      const height = Math.min(11, 323 - y);
      shape(ctx, x, y, width - 1, height - 1, ['#a3b88e', '#a7bd92', '#9fb78d'][chip % 3]);
      if (chip % 4 === 0) shape(ctx, x + 3, y + 4, 2, 1, '#93aa83');
      if (chip % 5 === 0) shape(ctx, x + 7, y + 7, 1, 1, '#b1c79b');
    }
  }
  shape(ctx, 16, 14, 568, 21, '#577b58');
  shape(ctx, 16, 14, 568, 2, '#b1c792');
  shape(ctx, 16, 17, 568, 2, '#789c70');
  shape(ctx, 16, 30, 568, 3, '#416a4f');
  shape(ctx, 16, 33, 568, 2, '#254b3a');
  for (let x = 24; x < 575; x += 12) {
    shape(ctx, x, 19, 1, 11, '#668a63');
    if (x % 36 === 0) shape(ctx, x + 3, 23, 5, 1, '#8ca87b');
  }
  for (const x of [35, 158, 237, 365, 442, 529]) {
    shape(ctx, x, 20, 27, 10, c.dark);
    shape(ctx, x + 2, 21, 23, 7, '#a9c391');
    shape(ctx, x + 3, 22, 10, 4, '#c9dca7');
    shape(ctx, x + 13, 22, 1, 6, '#769a74');
  }
  for (const x of [76, 247, 439]) fridge(ctx, x, 23, 64);
  for (const x of [17, 570]) {
    shape(ctx, x, 35, 12, 286, '#5d845c');
    shape(ctx, x + 1, 36, 1, 285, '#a4bd83');
    shape(ctx, x + 10, 36, 1, 285, '#315641');
  }
  for (const x of [20, 563]) {
    plant(ctx, x, 53);
    plant(ctx, x, 269);
  }
  shape(ctx, 18, 321, 565, 4, '#476e50');
  shape(ctx, 18, 325, 565, 6, '#77946b');
  shape(ctx, 20, 325, 562, 2, '#99ad78');
  shape(ctx, 18, 332, 565, 2, '#112f20');
}

function aisle(ctx) {
  shape(ctx, 29, 154, 542, 24, '#8ca881');
  shape(ctx, 29, 156, 542, 1, '#b8cc98');
  shape(ctx, 29, 175, 542, 1, '#b8cc98');
  for (let x = 41; x < 563; x += 18) shape(ctx, x, 166, 8, 1, '#bed09b');
  for (const x of [105, 291, 476]) {
    shape(ctx, x, 164, 15, 5, '#88a17a');
    shape(ctx, x + 2, 166, 12, 1, '#d1e4ac');
    shape(ctx, x + 11, 165, 5, 3, '#d1e4ac');
    shape(ctx, x + 10, 164, 1, 1, '#d1e4ac');
    shape(ctx, x + 10, 168, 1, 1, '#d1e4ac');
  }
}

function workstation(ctx, station) {
  const { x, y, id } = station;
  shape(ctx, x, y + 17, 166, 39, '#89a482');
  shape(ctx, x + 1, y + 55, 164, 1, '#b5c99b');
  for (let n = 1; n < 164; n += 12) shape(ctx, x + n, y + 20, 1, 34, '#8ea784');
  casework(ctx, x, y, 166);
  for (const offset of [0, 55, 110]) {
    const k = x + offset;
    if (id === 'prep') {
      board(ctx, k + 6, y + 2);
      box(ctx, k + 32, y + 3, 'produce');
    } else if (id === 'grill' || id === 'fry') {
      cooktop(ctx, k + 6, y + 1, id);
      shape(ctx, k + 46, y + 4, 6, 5, '#7d9c6b');
    } else if (id === 'assembly') {
      plate(ctx, k + 8, y + 3);
      box(ctx, k + 32, y + 1, 'produce');
    } else if (id === 'packing') {
      bag(ctx, k + 9, y - 1);
      box(ctx, k + 31, y + 2);
    } else {
      monitor(ctx, k + 8, y - 1);
      box(ctx, k + 33, y + 3);
    }
  }
}

function servicePass(ctx) {
  casework(ctx, 173, 289, 255, 24);
  for (const x of [184, 203, 223, 365, 385, 404]) bag(ctx, x, 286);
  shape(ctx, 246, 286, 107, 23, '#31513a');
  shape(ctx, 248, 288, 103, 19, '#557f55');
  shape(ctx, 249, 288, 101, 1, '#a8ca8d');
  shape(ctx, 247, 310, 106, 3, '#203f2e');
  for (const x of [263, 281, 299, 317, 335]) {
    shape(ctx, x - 4, 296, 9, 3, '#b4d68e');
    shape(ctx, x - 1, 293, 3, 9, '#b4d68e');
  }
  shape(ctx, 262, 319, 76, 18, '#264d37');
  shape(ctx, 264, 320, 72, 13, '#527e52');
  shape(ctx, 267, 322, 66, 1, '#9fb881');
  shape(ctx, 277, 327, 44, 1, '#b6d090');
  shape(ctx, 299, 326, 2, 5, '#b6d090');
  shape(ctx, 297, 328, 6, 1, '#b6d090');
  casework(ctx, 37, 298, 98, 20);
  sink(ctx, 45, 298);
  box(ctx, 84, 299, 'produce');
  box(ctx, 105, 299);
  casework(ctx, 465, 298, 98, 20);
  plate(ctx, 472, 299);
  monitor(ctx, 501, 295);
  box(ctx, 539, 300);
}

export function drawKitchen(canvas) {
  const ctx = canvas.getContext('2d');
  room(ctx);
  aisle(ctx);
  stations.forEach(station => workstation(ctx, station));
  servicePass(ctx);
}

const icons = {
  prep: ['0000000000','0011111000','0100000100','0101100110','0100000100','0111111100','0010001000','0000000000'],
  grill: ['0000100000','0000010000','0001010000','0010101000','0010001000','0011011000','0001110000','0000000000'],
  fry: ['0010101000','0010101000','0011111000','0111111100','0100000100','0101010100','0111111100','0000000000'],
  assembly: ['0001110000','0011111000','0110001100','0101110100','0010001000','0111111100','0011111000','0000000000'],
  packing: ['0001110000','0001010000','0011111000','0010001000','0010101000','0010001000','0011111000','0000000000'],
  dispatch: ['0100010000','0100001000','0111111100','0100001000','0100010000','0100000000','0111111000','0000000000'],
  sound: ['0000100000','0001100100','0111100010','0100101010','0100101010','0111100010','0001100100','0000100000'],
  'sound-off': ['0000100000','0001100000','0111101010','0100100100','0100101010','0111100000','0001100000','0000100000'],
  bell: ['0000100000','0001110000','0010101000','0010101000','0010001000','0111111100','0000100000','0000000000'],
  cursor: ['0010000000','0011000000','0010100000','0010010000','0011111000','0010100000','0000010000','0000000000'],
  map: ['0011111100','0010101000','0010001000','0011101000','0010001000','0010101000','0011111100','0000000000'],
  crew: ['0001100000','0001100000','0000000110','0011110110','0100001000','0100001110','0111111010','0000000000'],
  search: ['0001110000','0010001000','0010001000','0010001000','0001110000','0000011000','0000001100','0000000000'],
  knife: ['0000000010','0000000100','0000001100','0000011100','0000111100','0001110000','0011100000','0110000000'],
  tray: ['0000000000','0000000000','0010101000','0001010000','0111111100','0100000100','0011111000','0000000000'],
  steam: ['0000100000','0001010000','0010001000','0100000100','0111111100','0100000100','0111111100','0000000000'],
  ticket: ['0011111000','0010001000','0011101000','0010001000','0011101000','0010001000','0011111000','0000000000'],
  potato: ['0001111000','0010001100','0100100100','0100000100','0101000100','0010011000','0001110000','0000000000'],
};

export function drawIcon(canvas, icon, color = '#8df0ad') {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 16, 16);
  const bitmap = icons[icon] ?? icons.map;
  bitmap.forEach((line, y) => {
    [...line].forEach((bit, x) => {
      if (bit === '1') shape(ctx, x + 3, y + 4, 1, 1, color);
    });
  });
}

export function drawPackingPrinter(canvas) {
  const ctx = canvas.getContext('2d');
  shape(ctx, 2, 25, 52, 5, '#233e2b');
  // Inventory terminal, cable, and thermal printer share one counter.
  shape(ctx, 4, 2, 27, 19, '#1c3234');
  shape(ctx, 5, 3, 25, 2, '#b3c8b1');
  shape(ctx, 7, 6, 21, 13, '#475d55');
  shape(ctx, 9, 7, 17, 10, '#1a3f31');
  shape(ctx, 10, 8, 4, 3, '#bdf082');
  shape(ctx, 16, 8, 8, 1, '#9cb972');
  shape(ctx, 16, 11, 5, 1, '#87a86e');
  shape(ctx, 10, 14, 13, 1, '#abd082');
  shape(ctx, 14, 21, 7, 4, '#324943');
  shape(ctx, 9, 24, 17, 2, '#b3c8b1');
  shape(ctx, 26, 23, 13, 2, '#263b3a');
  shape(ctx, 34, 15, 18, 14, '#223d3b');
  shape(ctx, 35, 15, 16, 2, '#d0d8b6');
  shape(ctx, 35, 18, 16, 9, '#829b84');
  shape(ctx, 37, 21, 12, 2, '#172b27');
  shape(ctx, 48, 18, 2, 2, '#cbf48a');
}
