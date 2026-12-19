// Số liệu và luật chơi. Không đụng tới đồ hoạ, nên chạy thử được bằng node.
export const GOAL = 1e6;

export const ZONES = [
  { name: 'Đồng cỏ',    at: 0,      hp: 10,     wood: 1 },
  { name: 'Rừng thông', at: 2000,   hp: 120,    wood: 6 },
  { name: 'Rừng tre',   at: 20000,  hp: 1500,   wood: 50 },
  { name: 'Rừng tuyết', at: 120000, hp: 18000,  wood: 400 },
  { name: 'Rừng phép',  at: 400000, hp: 200000, wood: 3000 },
];

export const TOOLS = [
  { name: 'Tay không',        cost: 0,    dmg: 1 },
  { name: 'Rìu đá',           cost: 80,   dmg: 6 },
  { name: 'Rìu sắt',          cost: 4e3,  dmg: 60 },
  { name: 'Cưa tay',          cost: 1.2e5, dmg: 600 },
  { name: 'Cưa máy',          cost: 4e6,  dmg: 7000 },
  { name: 'Máy gặt khổng lồ', cost: 1.5e8, dmg: 9e4 },
  { name: 'Rìu gió thần',     cost: 6e9,  dmg: 1.2e6 },
];

export const GLOVES = ['Tay trần', 'Găng vải', 'Găng da', 'Găng thép', 'Găng sấm sét', 'Găng ánh sao'];

export const HELPERS = [
  { name: 'Tiều phu',         cost: 50,    dps: 8 },
  { name: 'Gấu nâu',          cost: 2500,  dps: 150 },
  { name: 'Robot gỗ',         cost: 1e5,   dps: 3500 },
  { name: 'Đội máy xúc',      cost: 4e6,   dps: 8e4 },
  { name: 'Rồng gió',         cost: 1.5e8, dps: 1.6e6 },
  { name: 'Phi thuyền laser', cost: 6e9,   dps: 3e7 },
];

export const fresh = () => ({
  wood: 0, trees: 0, total: 0, cur: ZONES[0].hp,
  tool: 0, tl: [0, 0, 0, 0, 0, 0, 0], hand: 0, crit: 0,
  helpers: [0, 0, 0, 0, 0, 0], won: false, t: Date.now(),
});

export const zoneOf = s => { let z = 0; ZONES.forEach((Z, i) => { if (s.trees >= Z.at) z = i; }); return z; };

// Sức tay
export const handMult = s => 1 + 0.3 * s.hand;
export const handCost = s => Math.round(12 * 1.3 ** s.hand);
export const gloveName = l => GLOVES[Math.min(GLOVES.length - 1, Math.floor(l / 8))];
// Chí mạng
export const CRIT_MAX = 15;
export const critChance = s => 0.04 + 0.03 * s.crit;
export const critCost = s => Math.round(150 * 2.6 ** s.crit);
// Dụng cụ
export const toolMult = l => 1 + 0.35 * l;
export const toolUpCost = (s, i = s.tool) => Math.round(Math.max(15, TOOLS[i].cost * 0.3) * 1.42 ** s.tl[i]);
export const tapDmg = s => TOOLS[s.tool].dmg * toolMult(s.tl[s.tool]) * handMult(s);
// Người giúp: cứ đủ 25 người cùng loại thì loại đó mạnh gấp đôi
export const helperCost = (s, i) => Math.round(HELPERS[i].cost * 1.15 ** s.helpers[i]);
export const helperDps = (s, i) => HELPERS[i].dps * s.helpers[i] * 2 ** Math.floor(s.helpers[i] / 25);
export const dps = s => HELPERS.reduce((a, _, i) => a + helperDps(s, i), 0);

// Gây sát thương lên cây hiện tại; phần dư chặt luôn các cây sau. Trả về số cây đổ.
export function hit(s, d) {
  let felled = 0;
  while (d > 0) {
    const z = ZONES[zoneOf(s)];
    if (d < s.cur) { s.cur -= d; break; }
    d -= s.cur; felled++; fell(s, z, 1);
    const next = ZONES[zoneOf(s)];
    // chặt nhanh hàng loạt khi sát thương dư lớn, nhưng dừng ở ranh giới vùng mới
    const limit = (ZONES[zoneOf(s) + 1]?.at ?? Infinity) - s.trees;
    const n = Math.min(Math.floor(d / next.hp), limit);
    if (n > 0) { d -= n * next.hp; felled += n; fell(s, next, n); }
    s.cur = next.hp;
  }
  return felled;
}
function fell(s, z, n) {
  s.trees += n; s.total += n; s.wood += z.wood * n;
}
