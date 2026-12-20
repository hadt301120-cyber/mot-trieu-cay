// Số liệu và luật chơi. Không đụng tới đồ hoạ, nên chạy thử được bằng node.
export const GOAL = 1e8;      // phá đảo
export const MILESTONE = 1e6; // mốc ăn mừng giữa chừng

export const ZONES = [
  { name: 'Đồng cỏ',       at: 0,     hp: 10,    wood: 1 },
  { name: 'Rừng thông',    at: 2000,  hp: 120,   wood: 6 },
  { name: 'Rừng tre',      at: 20000, hp: 1500,  wood: 50 },
  { name: 'Rừng tuyết',    at: 12e4,  hp: 18000, wood: 400 },
  { name: 'Rừng phép',     at: 4e5,   hp: 2e5,   wood: 3000 },
  { name: 'Rừng mây',      at: 1.2e6, hp: 2.5e6, wood: 2.4e4 },
  { name: 'Rừng núi lửa',  at: 5e6,   hp: 2e7,   wood: 1.8e5 },
  { name: 'Rừng pha lê',   at: 1.8e7, hp: 1.5e8, wood: 1.2e6 },
  { name: 'Rừng sao đêm',  at: 4.5e7, hp: 1e9,   wood: 8e6 },
];

export const TOOLS = [
  { name: 'Tay không',         cost: 0,      dmg: 1 },
  { name: 'Rìu đá',            cost: 80,     dmg: 4.5 },
  { name: 'Rìu sắt',           cost: 4e3,    dmg: 45 },
  { name: 'Cưa tay',           cost: 1.2e5,  dmg: 450 },
  { name: 'Cưa máy',           cost: 4e6,    dmg: 5250 },
  { name: 'Máy gặt khổng lồ',  cost: 1.5e8,  dmg: 6.75e4 },
  { name: 'Rìu gió thần',      cost: 6e9,    dmg: 9e5 },
  { name: 'Kiếm ánh trăng',    cost: 2.5e11, dmg: 1.2e7 },
  { name: 'Búa sấm sét',       cost: 1e13,   dmg: 1.65e8 },
  { name: 'Lưỡi hái thiên hà', cost: 4e14,   dmg: 2.25e9 },
  { name: 'Rìu vũ trụ',        cost: 1.6e16, dmg: 3e10 },
];
export const TOOL_MAX = 10;

export const GLOVES = ['Tay trần', 'Găng vải', 'Găng da', 'Găng thép', 'Găng sấm sét', 'Găng ánh sao', 'Găng rồng', 'Găng pha lê', 'Găng mặt trời', 'Găng thiên hà', 'Găng thần thoại', 'Găng vô cực'];
export const HAND_MAX = 100;

export const HELPERS = [
  { name: 'Tiều phu',          cost: 50,     dps: 8 },
  { name: 'Gấu nâu',           cost: 2500,   dps: 150 },
  { name: 'Robot gỗ',          cost: 1e5,    dps: 3500 },
  { name: 'Đội máy xúc',       cost: 4e6,    dps: 8e4 },
  { name: 'Rồng gió',          cost: 1.5e8,  dps: 1.6e6 },
  { name: 'Phi thuyền laser',  cost: 6e9,    dps: 3e7 },
  { name: 'Pháp sư cây',       cost: 2.5e11, dps: 6e8 },
  { name: 'Người khổng lồ đá', cost: 1e13,   dps: 1.2e10 },
  { name: 'Hạm đội sao',       cost: 4e14,   dps: 2.4e11 },
];

// Skin: mua bằng vàng, mỗi skin sở hữu cộng thêm sát thương vĩnh viễn
export const SKINS = [
  { name: 'Nông dân nón rơm', cost: 0,    bonus: 0 },
  { name: 'Thợ rừng áo đỏ',   cost: 15,   bonus: .05 },
  { name: 'Ninja lá',         cost: 50,   bonus: .1 },
  { name: 'Hiệp sĩ gỗ',       cost: 150,  bonus: .2 },
  { name: 'Pháp sư rừng',     cost: 400,  bonus: .35 },
  { name: 'Phi hành gia',     cost: 1000, bonus: .5 },
  { name: 'Thần mặt trời',    cost: 2500, bonus: .8 },
  { name: 'Lợn con',          cost: 10,   bonus: .03 },
  { name: 'Thỏ Lợn',          cost: 6000, bonus: 1.5 },
];

// Bạn đồng hành từ gacha. type: tap (sát thương chặt), dps (người giúp), wood, gold, crit, all
export const CHARS = [
  { name: 'Bé Mầm',          r: 'N',   type: 'tap',  v: .08 },
  { name: 'Cậu Củi',         r: 'N',   type: 'dps',  v: .08 },
  { name: 'Thỏ Bông',        r: 'N',   type: 'wood', v: .08 },
  { name: 'Lan Sương',       r: 'R',   type: 'tap',  v: .15 },
  { name: 'Gấu Mật',         r: 'R',   type: 'dps',  v: .15 },
  { name: 'Cáo Lửa',         r: 'R',   type: 'gold', v: .1 },
  { name: 'Hikari Kiếm Gió', r: 'SR',  type: 'tap',  v: .3 },
  { name: 'Momo Thợ Máy',    r: 'SR',  type: 'dps',  v: .3 },
  { name: 'Yuki Băng',       r: 'SR',  type: 'crit', v: .05 },
  { name: 'Ren Lôi Thần',    r: 'SSR', type: 'tap',  v: .6 },
  { name: 'Aiko Thần Rừng',  r: 'SSR', type: 'wood', v: .4 },
  { name: 'Sora Thiên Hà',   r: 'UR',  type: 'all',  v: 1 },
];
export const RARITY = { N: .505, R: .3, SR: .15, SSR: .04, UR: .005 };
export const PULL = 100, PULL10 = 900, PITY = 60, MAX_STAR = 5;
export const starMult = st => st ? 1 + .5 * (st - 1) : 0;
export function charBonus(s, type) {
  let b = 0;
  CHARS.forEach((c, i) => { if (s.chars[i] && (c.type === type || (c.type === 'all' && (type === 'tap' || type === 'dps')))) b += c.v * starMult(s.chars[i]); });
  return b;
}
const pickRarity = rnd => { let x = rnd(); for (const r of ['UR', 'SSR', 'SR', 'R', 'N']) { if ((x -= RARITY[r]) < 0) return r; } return 'N'; };
// Quay n lượt. Trả về danh sách {i, star, isNew, refund}
export function pull(s, n, rnd = Math.random) {
  const out = [];
  for (let k = 0; k < n; k++) {
    s.pity = (s.pity || 0) + 1;
    let r = pickRarity(rnd);
    if (s.pity >= PITY && r !== 'SSR' && r !== 'UR') r = rnd() < .1 ? 'UR' : 'SSR';
    if (n === 10 && k === 9 && !out.some(o => 'SR SSR UR'.includes(CHARS[o.i].r)) && (r === 'N' || r === 'R')) r = 'SR';
    if (r === 'SSR' || r === 'UR') s.pity = 0;
    const pool = CHARS.map((c, i) => i).filter(i => CHARS[i].r === r);
    const i = pool[Math.floor(rnd() * pool.length)];
    const isNew = !s.chars[i];
    let refund = 0;
    if (s.chars[i] < MAX_STAR) s.chars[i]++; else { refund = 10; s.gold += refund; }
    out.push({ i, star: s.chars[i], isNew, refund });
  }
  return out;
}

export const fresh = () => ({
  gold: 0, auto: 0, ss: 0, energy: 0, skins: [1, 0, 0, 0, 0, 0, 0], skin: 0, zoneMax: 0,
  chars: CHARS.map(() => 0), comp: -1, pity: 0, skills: [0, 0, 0],
  boss: 0, bossMax: 0, kings: 0, kingAt: 0, won1: false, beat: BOSSES.map(() => 0),
  wood: 0, trees: 0, total: 0, cur: ZONES[0].hp,
  tool: 0, tl: TOOLS.map(() => 0), hand: 0, crit: 0,
  helpers: HELPERS.map(() => 0), won: false, t: Date.now(),
});
// bản lưu cũ có thể thiếu phần tử ở các mảng mới thêm
export function upgrade(s) {
  const f = fresh();
  for (const k of ['tl', 'helpers', 'skins', 'chars', 'skills', 'beat']) { const a = f[k]; (s[k] || []).forEach((v, i) => { if (i < a.length) a[i] = v; }); s[k] = a; }
  // boss mốc 10.000 kiểu cũ không còn nữa
  if (s.boss > 0 && bossAt(s.kingAt) < 0) { s.boss = s.bossMax = 0; }
  if (s.boss > 0 && !(s.bossT > 0)) s.bossT = BOSS_TIME;
  return s;
}

export const zoneOf = s => { let z = 0; ZONES.forEach((Z, i) => { if (s.trees >= Z.at) z = i; }); return z; };

// Sức tay
export const handMult = s => 1 + 0.2 * s.hand;
export const handCost = s => Math.round(12 * 1.3 ** s.hand);
export const gloveTier = l => Math.min(GLOVES.length - 1, Math.floor(l / 9));
export const gloveName = l => GLOVES[gloveTier(l)];
// Chí mạng
export const CRIT_MAX = 15;
export const critChance = s => Math.min(.9, 0.04 + 0.03 * s.crit + charBonus(s, 'crit'));
export const critCost = s => Math.round(150 * 2.6 ** s.crit);
// Dụng cụ (tối đa cấp 10)
export const toolMult = l => 1 + 0.25 * l;
export const toolUpCost = (s, i = s.tool) => Math.round(Math.max(15, TOOLS[i].cost * 0.3) * 1.42 ** s.tl[i]);
export const skinMult = s => 1 + SKINS.reduce((a, k, i) => a + (s.skins[i] ? k.bonus : 0), 0);
export const tapBase = s => TOOLS[s.tool].dmg * toolMult(s.tl[s.tool]) * handMult(s);
export const tapDmg = s => tapBase(s) * skinMult(s) * (1 + charBonus(s, 'tap'));
// Người giúp: cứ đủ 25 người cùng loại thì loại đó mạnh gấp đôi
export const helperCost = (s, i) => Math.round(HELPERS[i].cost * 1.15 ** s.helpers[i]);
export const helperDps = (s, i) => HELPERS[i].dps * s.helpers[i] * 2 ** Math.floor(s.helpers[i] / 25);
export const dpsBase = s => HELPERS.reduce((a, _, i) => a + helperDps(s, i), 0);
export const dps = s => dpsBase(s) * skinMult(s) * (1 + charBonus(s, 'dps'));
export const woodMult = s => (1 + charBonus(s, 'wood')) * mods.wood;
export const goldMult = s => 1 + charBonus(s, 'gold');

// Hoá Siêu Tiều Phu
export const SUPER = [
  { cost: 10,  mult: 2 },
  { cost: 60,  mult: 3 },
  { cost: 250, mult: 5 },
  { cost: 900, mult: 8 },
];
export const SUPER_DUR = 15, SUPER_NEED = 80;
// Kỹ năng mua bằng vàng, dùng bất cứ lúc nào, hồi chiêu theo giây (cd)
export const SKILLS = [
  { name: 'Phân Thân',          cost: 40,  cd: 30, desc: '3 phân thân cùng chặt trong 8 giây' },
  { name: 'Chưởng Năng Lượng',  cost: 150, cd: 45, desc: 'Luồng năng lượng gây sát thương bằng 60 nhát' },
  { name: 'Quả Cầu Nguyên Khí', cost: 500, cd: 90, desc: 'Quả cầu khổng lồ gây sát thương bằng 250 nhát' },
];
// Tự chặt
export const AUTO_MAX = 15;
export const autoRate = s => .6 * s.auto;
export const autoCost = s => Math.round(50 * 1.8 ** s.auto);
// hệ số tạm thời từ sự kiện (mưa gỗ)
export const mods = { wood: 1 };

// Boss chặn đường ở các mốc 100, 1.000, 10.000… Máu tính theo sức người chơi thường có ở mốc đó
// (khoảng 100 giây đánh liên tục) mà chỉ có 60 giây, nên thường phải thua vài lần, nâng cấp thêm mới qua được.
export const BOSSES = [
  { at: 100,  name: 'Cây Lão Già',     hp: 1e3,  gold: 15 },
  { at: 1e3,  name: 'Vua Thông',       hp: 2.2e4,  gold: 40 },
  { at: 1e4,  name: 'Thần Tre',        hp: 7e4,  gold: 80 },
  { at: 1e5,  name: 'Ma Cây Tuyết',    hp: 1.9e6,  gold: 150 },
  { at: 1e6,  name: 'Nữ Hoàng Hoa',    hp: 7e9,  gold: 300 },
  { at: 1e7,  name: 'Chúa Tể Núi Lửa', hp: 1.2e12,  gold: 600 },
  { at: 1e8,  name: 'Cây Thế Giới',    hp: 4e13,  gold: 1500 },
];
export const bossAt = n => BOSSES.findIndex(b => b.at === n);
export const curBoss = s => BOSSES[bossAt(s.kingAt)];
export const bossReward = s => { const i = Math.max(0, bossAt(s.kingAt)), z = zoneOf(s); return { wood: ZONES[z].wood * 3000 * woodMult(s), gold: BOSSES[i].gold * goldMult(s) }; };
const nextGate = s => { const b = BOSSES.find((b, i) => b.at > s.trees && !s.beat[i]); return b ? b.at : Infinity; };
function gate(s) {
  const i = bossAt(s.trees);
  if (i >= 0 && !s.beat[i] && s.boss <= 0) { s.kingAt = s.trees; s.boss = s.bossMax = BOSSES[i].hp; s.bossT = BOSS_TIME; return true; }
  return false;
}

// Gây sát thương. Vua Cây nhận đòn trước; phần dư chặt các cây tiếp theo. Trả về số cây đổ.
// Hết giờ đánh boss: quay về mốc trước đó (boss 100 thì về 0 cây). Gỗ và nâng cấp vẫn giữ.
export const BOSS_TIME = 60;
export function bossFail(s) {
  const i = bossAt(s.kingAt);
  s.trees = i > 0 ? BOSSES[i - 1].at : 0;
  s.boss = s.bossMax = 0; s.bossT = 0; s.fails = (s.fails || 0) + 1;
  s.cur = ZONES[zoneOf(s)].hp;
}

// noBoss: dừng lại khi gặp boss (dùng cho lúc vắng mặt, boss phải tự đánh)
export function hit(s, d, noBoss) {
  let felled = 0;
  while (d > 0) {
    if (s.boss > 0) {
      if (noBoss) break;
      if (d < s.boss) { s.boss -= d; break; }
      d -= s.boss; s.boss = 0; s.kings++;
      const bi = bossAt(s.kingAt); if (bi >= 0) s.beat[bi] = 1;
      const r = bossReward(s); s.wood += r.wood; s.gold += r.gold;
      continue;
    }
    if (d < s.cur) { s.cur -= d; break; }
    d -= s.cur; felled++; fell(s, 1);
    if (!gate(s)) {
      const z = ZONES[zoneOf(s)];
      const n = Math.min(Math.floor(d / z.hp), (ZONES[zoneOf(s) + 1]?.at ?? Infinity) - s.trees, nextGate(s) - s.trees);
      if (n > 0) { d -= n * z.hp; felled += n; fell(s, n); gate(s); }
    }
    s.cur = ZONES[zoneOf(s)].hp;
  }
  return felled;
}
function fell(s, n) {
  const z = ZONES[zoneOf(s)];
  s.gold += (Math.floor((s.trees + n) / 2000) - Math.floor(s.trees / 2000)) * goldMult(s);
  s.trees += n; s.total += n; s.wood += z.wood * n * woodMult(s);
}
