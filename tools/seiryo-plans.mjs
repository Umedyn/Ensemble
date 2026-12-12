// The drawn floor plans of Seiryo High and its dorm (task 7-2), for
// scenarios/seiryo-high:
//
//   node tools/seiryo-plans.mjs
//
// Two sheets. The school: its four floors (the ground floor and its grounds,
// the first-years' floor, the older years' floor, the roof). The dorm: the
// ground floor, the girls' and boys' wings upstairs, the drying deck. Each
// room is a hand-placed polygon. Writes sites/<place>.svg (the picture:
// floors, walls and furniture, decoration only) and sites/<place>.json (a
// site map with the rooms as authored and their shapes), and sets the place's
// siteInfo map and the world's "sites". The dorm's map also draws the dorm
// start's own room. Building again keeps the rest of world.json as it is.
// Original drawing, made for Ensemble.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORLD = path.join(root, 'scenarios', 'seiryo-high');

// ---------- drawing helpers ----------
const pts = (p) => p.map(([x, y]) => `${x},${y}`).join(' ');
function sheet(W, H) {
  const out = [];
  const add = (s) => out.push(s);
  const rect = (x, y, w, h, fill, extra) => add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra || ''}/>`);
  const label = (text, y) => add(`<text x="40" y="${y}" font-family="sans-serif" font-size="22" font-weight="bold" fill="#6b6658">${text}</text>`);
  // Rows of small things: desks, lockers, computers.
  const grid = (x0, y0, x1, y1, dx, dy, w, h, fill, extra) => { for (let y = y0; y + h <= y1; y += dy) for (let x = x0; x + w <= x1; x += dx) rect(x, y, w, h, fill, extra); };
  const stairs = (x, y, w, h) => { for (let i = 8; i < h; i += 10) add(`<line x1="${x + 6}" y1="${y + i}" x2="${x + w - 6}" y2="${y + i}" stroke="#a49c8c" stroke-width="2"/>`); };
  // Toilet stalls along one wall, sinks along the other.
  const toilets = (x, y, w, h) => {
    for (let i = 0; i + 26 <= w - 8; i += 28) { rect(x + 6 + i, y + 6, 24, 30, '#e4e8ec', ' stroke="#9aa3ab" stroke-width="2"'); }
    for (let i = 0; i + 20 <= w - 8; i += 26) add(`<ellipse cx="${x + 16 + i}" cy="${y + h - 14}" rx="9" ry="6" fill="#ffffff" stroke="#9aa3ab" stroke-width="2"/>`);
  };
  // Lockers along the top, a bench, shower stalls along the bottom.
  const changing = (x, y, w, h) => {
    grid(x + 6, y + 6, x + w - 6, y + 22, 14, 16, 12, 16, '#9fb0bf');
    rect(x + 10, y + h / 2 - 6, w - 20, 10, '#b59a6e');
    for (let i = 0; i + 22 <= w - 8; i += 24) rect(x + 6 + i, y + h - 30, 22, 24, '#d6e6ef', ' stroke="#8fb0c4" stroke-width="2"');
  };
  const walls = (shapes, outdoor) => Object.entries(shapes).forEach(([id, p]) => add(outdoor[id]
    ? `<polygon points="${pts(p)}" fill="none" stroke="#8b8576" stroke-width="3" stroke-dasharray="${outdoor[id] === 'dashed' ? '10 6' : '2 0'}"/>`
    : `<polygon points="${pts(p)}" fill="none" stroke="#4a4a52" stroke-width="8" stroke-linejoin="miter"/>`));
  const floors = (shapes, fill) => Object.entries(shapes).forEach(([id, p]) => add(`<polygon points="${pts(p)}" fill="${fill(id)}"/>`));
  const svg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">\n${out.join('\n')}\n</svg>\n`;
  return { add, rect, label, grid, stairs, toilets, changing, walls, floors, svg };
}

// ---------- Seiryo High ----------
const SCHOOL = {
  W: 1800, H: 2140,
  shapes: {
    // Ground floor: the old wing (west), the main building, the gym and the grounds (east), the gate (south).
    'old-wing': [[40, 300], [300, 300], [300, 640], [200, 640], [200, 380], [40, 380]],
    'art-room': [[40, 380], [200, 380], [200, 540], [40, 540]],
    'old-store': [[40, 540], [200, 540], [200, 640], [40, 640]],
    walkway: [[300, 560], [380, 560], [380, 620], [300, 620]],
    'ground-hall': [[380, 540], [1000, 540], [1000, 620], [460, 620], [460, 700], [380, 700]],
    'staff-room': [[380, 420], [600, 420], [600, 540], [380, 540]],
    principal: [[600, 420], [720, 420], [720, 540], [600, 540]],
    nurse: [[720, 420], [820, 420], [820, 540], [720, 540]],
    cafeteria: [[820, 420], [900, 420], [900, 320], [1000, 320], [1000, 540], [820, 540]],
    'supply-room': [[460, 620], [560, 620], [560, 720], [460, 720]],
    entrance: [[560, 620], [780, 620], [780, 720], [560, 720]],
    'toilets-ground': [[780, 620], [880, 620], [880, 720], [780, 720]],
    'broadcast-room': [[880, 620], [1000, 620], [1000, 720], [880, 720]],
    gate: [[460, 720], [1360, 720], [1360, 900], [620, 900], [620, 960], [460, 960]],
    courtyard: [[1000, 440], [1360, 440], [1360, 720], [1000, 720]],
    'changing-girls': [[1020, 100], [1100, 100], [1100, 220], [1020, 220]],
    'changing-boys': [[1020, 220], [1100, 220], [1100, 340], [1020, 340]],
    'gym-store': [[1020, 340], [1100, 340], [1100, 440], [1020, 440]],
    gym: [[1100, 100], [1360, 100], [1360, 200], [1300, 200], [1300, 440], [1100, 440]],
    'behind-gym': [[1300, 200], [1360, 200], [1360, 440], [1300, 440]],
    field: [[1360, 60], [1760, 60], [1760, 560], [1520, 560], [1520, 900], [1360, 900]],
    pool: [[1520, 560], [1760, 560], [1760, 900], [1520, 900]],
    // First floor.
    'club-room': [[200, 1100], [300, 1100], [300, 1220], [200, 1220]],
    'classroom-1a': [[380, 1060], [580, 1060], [580, 1160], [380, 1160]],
    'classroom-1b': [[580, 1060], [780, 1060], [780, 1160], [580, 1160]],
    'classroom-1c': [[780, 1060], [1000, 1060], [1000, 1160], [780, 1160]],
    'computer-lab': [[1000, 1060], [1300, 1060], [1300, 1160], [1000, 1160]],
    hallway: [[380, 1160], [1300, 1160], [1300, 1240], [460, 1240], [460, 1320], [380, 1320]],
    'toilets-1': [[460, 1240], [560, 1240], [560, 1320], [460, 1320]],
    library: [[560, 1240], [860, 1240], [860, 1380], [700, 1380], [700, 1340], [560, 1340]],
    'council-room': [[860, 1240], [1000, 1240], [1000, 1340], [860, 1340]],
    'science-lab': [[1000, 1240], [1180, 1240], [1180, 1360], [1000, 1360]],
    'science-prep': [[1180, 1240], [1300, 1240], [1300, 1340], [1180, 1340]],
    'judo-dojo': [[1360, 1060], [1640, 1060], [1640, 1340], [1360, 1340]],
    // Second floor.
    'classrooms-2': [[380, 1500], [700, 1500], [700, 1600], [380, 1600]],
    'classrooms-3': [[700, 1500], [1000, 1500], [1000, 1600], [700, 1600]],
    'home-ec': [[1000, 1500], [1300, 1500], [1300, 1600], [1000, 1600]],
    'upper-hall': [[380, 1600], [1300, 1600], [1300, 1680], [460, 1680], [460, 1760], [380, 1760]],
    'toilets-2': [[460, 1680], [560, 1680], [560, 1760], [460, 1760]],
    'music-room': [[560, 1680], [860, 1680], [860, 1800], [620, 1800], [620, 1760], [560, 1760]],
    'guidance-room': [[860, 1680], [1000, 1680], [1000, 1780], [860, 1780]],
    'study-room': [[1000, 1680], [1300, 1680], [1300, 1780], [1000, 1780]],
    // The roof.
    rooftop: [[380, 1900], [1300, 1900], [1300, 2100], [460, 2100], [460, 2040], [380, 2040]],
  },
  // Doors the shared edge can't place: the roof door is at the end of the corridor.
  doors: { 'upper-hall|rooftop': [1275, 1640] },
  floors: [['Ground floor and grounds', 40], ['First floor', 1030], ['Second floor', 1470], ['The roof', 1870]],
  outdoor: { gate: 'solid', courtyard: 'solid', 'behind-gym': 'solid', field: 'solid', pool: 'dashed', rooftop: 'dashed' },
  fill: { gate: '#d8d0bb', courtyard: '#c9d4b0', 'behind-gym': '#c4bda9', field: '#8db878', pool: '#7db3d6', rooftop: '#bdb9b0',
    'old-wing': '#e2cfa8', 'art-room': '#e2cfa8', 'old-store': '#d8c49c', 'club-room': '#e2cfa8', walkway: '#d6d0c4', gym: '#dcc08c', 'judo-dojo': '#d9cf8f',
    'toilets-ground': '#e6ebee', 'toilets-1': '#e6ebee', 'toilets-2': '#e6ebee', 'changing-girls': '#e3e9ee', 'changing-boys': '#e3e9ee',
    'gym-store': '#d6cbb4', 'supply-room': '#e4ddd0', 'science-prep': '#e4ddd0' },
};
function schoolPicture() {
  const { W, H, shapes, floors, outdoor, fill } = SCHOOL;
  const d = sheet(W, H);
  const { add, rect, grid } = d;
  add(`<rect width="${W}" height="${H}" fill="#ebe6da"/>`);
  floors.forEach(([name, y]) => d.label(name, y));
  d.floors(shapes, (id) => fill[id] || '#f3eee3');
  // The grounds.
  add('<g fill="none" stroke="#d6dfe8" stroke-width="3">' + [600, 660, 720, 780, 840].map((y) => `<line x1="1530" y1="${y}" x2="1750" y2="${y}"/>`).join('') + '</g>');
  add('<rect x="1380" y="80" width="360" height="460" rx="150" fill="none" stroke="#c9845a" stroke-width="18"/>');
  add('<path d="M1440 760 L1440 640 L1500 700 Z" fill="#c9a06a" stroke="#fff" stroke-width="3"/>');
  [[490, 760], [560, 800], [640, 760], [720, 800], [800, 760], [880, 800], [520, 900], [580, 930]].forEach(([x, y]) => add(`<circle cx="${x}" cy="${y}" r="26" fill="#f1b7c6" stroke="#d98aa0" stroke-width="2"/>`));
  add('<circle cx="1180" cy="580" r="60" fill="#8fae6e" stroke="#6f8f52" stroke-width="3"/>');
  [[1060, 680], [1240, 680], [1100, 480]].forEach(([x, y]) => rect(x - 40, y - 8, 80, 16, '#a88b62'));
  for (let y = 220; y < 440; y += 22) for (let x = 1310; x < 1360; x += 22) add(`<circle cx="${x}" cy="${y}" r="2" fill="#9a937e"/>`);
  // Classrooms: desks and blackboards.
  const desks = (x0, y0, x1, y1) => grid(x0 + 24, y0 + 20, x1 - 24, y1 - 20, 28, 22, 16, 11, '#c8b48c');
  desks(380, 1060, 580, 1160); desks(580, 1060, 780, 1160); desks(780, 1060, 1000, 1160); desks(380, 1500, 700, 1600); desks(700, 1500, 1000, 1600);
  [[400, 1068], [600, 1068], [800, 1068], [400, 1508], [720, 1508], [1020, 1068]].forEach(([x, y]) => rect(x, y, 140, 6, '#4f6b55'));
  // The library, the council room, the cafeteria, the staff room, the principal, the nurse, the shoe lockers, the art room.
  for (let x = 580; x < 850; x += 34) rect(x, 1255, 12, 70, '#9b7b55');
  rect(720, 1350, 120, 18, '#c8b48c');
  rect(880, 1270, 100, 40, '#b59a6e');
  for (let y = 350; y < 530; y += 36) rect(920, y, 70, 14, '#c8b48c');
  rect(835, 440, 50, 80, '#d9c9a8');
  [[400, 440], [460, 440], [520, 440], [400, 490], [460, 490], [520, 490]].forEach(([x, y]) => rect(x, y, 44, 26, '#c8b48c'));
  rect(620, 440, 80, 30, '#8c6b4a'); rect(625, 490, 70, 26, '#7a5b46');
  rect(735, 435, 30, 70, '#ffffff', ' stroke="#c4bdb0"'); rect(780, 435, 30, 70, '#ffffff', ' stroke="#c4bdb0"');
  for (let x = 575; x < 770; x += 24) rect(x, 630, 16, 50, '#9b8f7a');
  for (let y = 400; y < 530; y += 46) [60, 130].forEach((x) => rect(x, y, 50, 30, '#c8b48c'));
  // New rooms on the ground floor: supply shelves and the copier, toilets, the broadcasting desk, the old storeroom's stacks.
  rect(468, 628, 84, 12, '#a99b84'); rect(468, 700, 84, 12, '#a99b84'); rect(490, 652, 40, 34, '#7f8790');
  d.toilets(780, 620, 100, 100);
  rect(890, 632, 100, 22, '#5c5f6b'); add('<circle cx="940" cy="690" r="10" fill="#3a3d45"/>');
  [[52, 552, 56, 34], [116, 552, 70, 22], [60, 594, 40, 36], [110, 584, 80, 46]].forEach(([x, y, w, h]) => rect(x, y, w, h, '#b9a682', ' stroke="#8f7f62" stroke-width="2"'));
  // The gym: court and stage; the changing rooms; the storeroom's mats and vaulting box.
  add('<rect x="1120" y="140" width="160" height="260" fill="none" stroke="#ffffff" stroke-width="3"/><circle cx="1200" cy="270" r="36" fill="none" stroke="#ffffff" stroke-width="3"/>');
  rect(1110, 108, 180, 28, '#9b7b55');
  d.changing(1020, 100, 80, 120); d.changing(1020, 220, 80, 120);
  rect(1030, 350, 60, 22, '#7d97b4'); rect(1030, 376, 60, 22, '#7d97b4'); rect(1036, 404, 46, 28, '#b08a5a', ' stroke="#8a6a44" stroke-width="2"');
  // First floor: computers, the science lab and its shelves, toilets, the judo mats.
  grid(1020, 1086, 1290, 1150, 34, 30, 26, 16, '#7f8790', ' stroke="#5c636b" stroke-width="1"');
  d.toilets(460, 1240, 100, 80);
  [1262, 1300, 1338].forEach((y) => rect(1016, y - 8, 150, 16, '#2f3236'));
  rect(1190, 1250, 100, 10, '#a99b84'); rect(1190, 1320, 100, 10, '#a99b84'); add('<circle cx="1240" cy="1290" r="12" fill="#efe9dc" stroke="#9a937e" stroke-width="2"/>');
  for (let y = 1070; y < 1330; y += 40) for (let x = 1370; x + 60 <= 1630; x += 64) rect(x, y, 60, 36, 'none', ' stroke="#b8ad6e" stroke-width="2"');
  // Second floor: cooking stations, toilets, the piano, the guidance desk, study carrels.
  grid(1020, 1520, 1290, 1590, 66, 40, 54, 28, '#c9c4ba', ' stroke="#8d877c" stroke-width="2"');
  d.toilets(460, 1680, 100, 80);
  add('<path d="M580 1700 h90 a40 40 0 0 1 0 50 h-90 z" fill="#2e2b28"/>');
  for (let y = 1705; y < 1795; y += 22) add(`<line x1="700" y1="${y}" x2="850" y2="${y}" stroke="#c8b48c" stroke-width="3"/>`);
  rect(890, 1710, 80, 30, '#8c6b4a'); rect(895, 1750, 24, 18, '#7a5b46'); rect(941, 1750, 24, 18, '#7a5b46');
  grid(1016, 1696, 1290, 1770, 34, 40, 28, 26, '#c8b48c', ' stroke="#9b8a66" stroke-width="2"');
  add('<circle cx="250" cy="1150" r="22" fill="none" stroke="#5c5f6b" stroke-width="5"/><line x1="250" y1="1150" x2="285" y2="1120" stroke="#5c5f6b" stroke-width="6"/>');
  for (let x = 50; x < 300; x += 18) add(`<line x1="${x}" y1="300" x2="${x}" y2="380" stroke="#d2bd92" stroke-width="2"/>`);
  // Stairs in each corridor's bend, and to the old wing's top floor.
  [[380, 620, 80, 80], [380, 1240, 80, 80], [380, 1680, 80, 80], [210, 580, 80, 50]].forEach(([x, y, w, h]) => d.stairs(x, y, w, h));
  add('<circle cx="1150" cy="2000" r="44" fill="#d6d3cc" stroke="#8d8a83" stroke-width="4"/>');
  rect(388, 2048, 64, 44, '#a7a39a');
  d.walls(shapes, outdoor);
  return d.svg();
}

// ---------- the dorm ----------
const DORM = {
  W: 1200, H: 1440,
  shapes: {
    // Ground floor: the hall runs east to west, the front door at the foot of its stem.
    'dorm-study': [[240, 80], [380, 80], [380, 300], [240, 300]],
    'dorm-lounge': [[380, 80], [700, 80], [700, 300], [380, 300]],
    'dorm-kitchen': [[700, 80], [820, 80], [820, 300], [700, 300]],
    'dorm-entrance': [[380, 300], [820, 300], [820, 380], [680, 380], [680, 540], [520, 540], [520, 380], [380, 380]],
    'dorm-bath': [[160, 300], [380, 300], [380, 540], [160, 540]],
    'dorm-office': [[380, 380], [520, 380], [520, 540], [380, 540]],
    laundry: [[680, 380], [820, 380], [820, 540], [680, 540]],
    'dorm-store': [[820, 300], [960, 300], [960, 460], [820, 460]],
    // Upstairs: the girls' wing (west) and the boys' wing (east), the landing between.
    'girls-wing': [[160, 900], [560, 900], [560, 980], [160, 980]],
    'kazuha-room': [[160, 780], [260, 780], [260, 900], [160, 900]],
    'ayaka-room': [[260, 780], [360, 780], [360, 900], [260, 900]],
    'lena-room': [[360, 780], [460, 780], [460, 900], [360, 900]],
    'kaede-room': [[460, 780], [560, 780], [560, 900], [460, 900]],
    'girls-washroom': [[160, 980], [300, 980], [300, 1080], [160, 1080]],
    'boys-wing': [[640, 900], [1040, 900], [1040, 980], [640, 980]],
    'goro-room': [[640, 780], [740, 780], [740, 900], [640, 900]],
    'boys-washroom': [[900, 980], [1040, 980], [1040, 1080], [900, 1080]],
    // The roof.
    'dorm-roof': [[160, 1220], [1040, 1220], [1040, 1400], [160, 1400]],
  },
  doors: {},
  floors: [['Ground floor', 40], ['Upstairs', 740], ['The roof', 1180]],
  outdoor: { 'dorm-roof': 'dashed' },
  fill: { 'dorm-roof': '#bdb9b0', 'dorm-bath': '#dfe9ee', 'girls-washroom': '#e6ebee', 'boys-washroom': '#e6ebee', laundry: '#e3e7ea', 'dorm-store': '#e4ddd0', 'dorm-kitchen': '#ece6d8' },
};
// Other residents' rooms: drawn, never rooms of the game (decoration only).
const DORM_OTHERS = [[300, 980, 130, 100], [430, 980, 130, 100], [740, 780, 100, 120], [840, 780, 100, 120], [940, 780, 100, 120], [640, 980, 130, 100], [770, 980, 130, 100]];
function dormPicture() {
  const { W, H, shapes, floors, outdoor, fill } = DORM;
  const d = sheet(W, H);
  const { add, rect, grid } = d;
  add(`<rect width="${W}" height="${H}" fill="#ebe6da"/>`);
  floors.forEach(([name, y]) => d.label(name, y));
  DORM_OTHERS.forEach(([x, y, w, h]) => rect(x, y, w, h, '#ece7dc'));
  d.floors(shapes, (id) => fill[id] || '#f3eee3');
  // Ground floor: study desks, the dining tables and TV, the kitchen, the bath, the office, the laundry, the storeroom, the shoe racks.
  grid(256, 100, 370, 290, 56, 46, 44, 18, '#c8b48c');
  [[400, 110], [400, 180], [540, 110], [540, 180]].forEach(([x, y]) => rect(x, y, 120, 34, '#b59a6e'));
  rect(400, 250, 90, 14, '#2e2b28'); rect(430, 264, 30, 8, '#5c5f6b');
  rect(710, 92, 100, 26, '#c9c4ba', ' stroke="#8d877c" stroke-width="2"'); rect(710, 180, 34, 60, '#ffffff', ' stroke="#9aa3ab" stroke-width="2"');
  [[730, 126], [770, 126]].forEach(([x, y]) => add(`<circle cx="${x}" cy="${y + 20}" r="12" fill="#d9d4ca" stroke="#8d877c" stroke-width="2"/>`));
  rect(190, 330, 160, 120, '#b9d6e2', ' stroke="#8fb0c4" stroke-width="3"');
  grid(190, 470, 350, 530, 28, 30, 22, 22, '#d6e6ef', ' stroke="#8fb0c4" stroke-width="2"');
  rect(396, 396, 70, 30, '#8c6b4a'); rect(476, 396, 30, 60, '#a99b84'); rect(396, 470, 40, 40, '#d9c9a8');
  grid(692, 392, 812, 430, 30, 30, 26, 26, '#ffffff', ' stroke="#9aa3ab" stroke-width="2"');
  d.stairs(740, 470, 70, 60);
  rect(830, 310, 120, 14, '#a99b84'); rect(830, 436, 120, 14, '#a99b84'); [[840, 340], [890, 350], [860, 390]].forEach(([x, y]) => rect(x, y, 40, 30, '#b9a682', ' stroke="#8f7f62" stroke-width="2"'));
  for (let x = 530; x < 670; x += 22) rect(x, 470, 16, 50, '#9b8f7a');
  rect(560, 540, 80, 12, '#a49c8c');
  // Stairs up to each wing from the hall's two ends.
  d.stairs(386, 304, 60, 72); d.stairs(754, 304, 60, 72);
  // Upstairs: a bed and a desk in each room, the washrooms, the landing.
  Object.entries(shapes).filter(([id]) => /-room$/.test(id)).map(([, p]) => p[0]).concat(DORM_OTHERS.filter(([, y]) => y === 780).map(([x, y]) => [x, y]))
    .forEach(([x, y]) => { rect(x + 10, y + 12, 34, 70, '#d9d0bd', ' stroke="#a89f8c" stroke-width="2"'); rect(x + 56, y + 12, 34, 22, '#b59a6e'); });
  DORM_OTHERS.filter(([, y]) => y === 980).forEach(([x, y]) => { rect(x + 10, y + 18, 34, 70, '#d9d0bd', ' stroke="#a89f8c" stroke-width="2"'); rect(x + 80, y + 66, 34, 22, '#b59a6e'); });
  d.toilets(160, 980, 140, 100); d.toilets(900, 980, 140, 100);
  rect(560, 900, 80, 80, '#ddd6c8'); d.stairs(566, 904, 68, 72);
  add('<line x1="600" y1="780" x2="600" y2="900" stroke="#4a4a52" stroke-width="8"/>');
  // The roof: laundry lines, the stair hut.
  [1260, 1300, 1340].forEach((y) => add(`<line x1="260" y1="${y}" x2="940" y2="${y}" stroke="#8d8a83" stroke-width="2"/>`));
  rect(180, 1240, 60, 50, '#a7a39a');
  DORM_OTHERS.forEach(([x, y, w, h]) => rect(x, y, w, h, 'none', ' stroke="#4a4a52" stroke-width="8"'));
  d.walls(shapes, outdoor);
  return d.svg();
}

// ---------- the maps ----------
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
function writeJSON(f, data) {
  const crlf = fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('\r\n');
  const s = JSON.stringify(data, null, 2) + '\n';
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
}
const worldFile = path.join(WORLD, 'world.json');
const world = readJSON(worldFile);
const startRooms = fs.readdirSync(path.join(WORLD, 'starts')).flatMap((f) => readJSON(path.join(WORLD, 'starts', f)).locations || []);
const PLACES = [
  { id: 'seiryo', name: 'Seiryo High', type: 'school', entry: 'gate', plan: SCHOOL, picture: schoolPicture },
  { id: 'dorm', name: 'The Seiryo dorm', type: 'dormitory', entry: 'dorm-entrance', plan: DORM, picture: dormPicture },
];
PLACES.forEach(({ id, name, type, entry, plan, picture }) => {
  // The place's rooms in the world, and any a start adds (the dorm start's own room).
  const rooms = world.locations.concat(startRooms.filter((l) => !world.locations.some((w) => w.id === l.id))).filter((l) => l.site === id);
  const ids = new Set(rooms.map((l) => l.id));
  const missing = rooms.filter((l) => !plan.shapes[l.id]).map((l) => l.id).concat(Object.keys(plan.shapes).filter((r) => !ids.has(r)));
  if (missing.length) throw new Error(`${name}: rooms and shapes don't match: ${missing.join(', ')}`);
  const map = {
    id, name, type, place: id, tags: [], setting: ['modern'],
    credit: `Drawn for Ensemble (${name})`, license: 'PolyForm Noncommercial 1.0.0, with the game',
    image: `sites/${id}.svg`, width: plan.W, height: plan.H, entry,
    rooms: rooms.map((l) => Object.assign({ id: l.id, name: l.name, desc: l.desc },
      ['size', 'level', 'outside', 'features'].reduce((o, k) => (l[k] != null ? Object.assign(o, { [k]: l[k] }) : o), {}),
      { shape: plan.shapes[l.id], links: (l.links || []).filter((k) => ids.has(k.to)).map((k) => Object.assign({ to: k.to, kind: k.kind }, plan.doors[`${l.id}|${k.to}`] ? { at: plan.doors[`${l.id}|${k.to}`] } : {})) })),
  };
  fs.writeFileSync(path.join(WORLD, 'sites', `${id}.svg`), picture());
  writeJSON(path.join(WORLD, 'sites', `${id}.json`), map);
  world.sites = [...new Set((world.sites || []).concat(id))];
  world.siteInfo[id] = Object.assign({}, world.siteInfo[id], { map: id });
  console.log(`${name}: ${rooms.length} rooms drawn on a ${plan.W} × ${plan.H} sheet.`);
});
writeJSON(worldFile, world);
