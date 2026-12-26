/* =========================================================
   萌宠英语乐园 · 首页 / 伙伴 / 我的（码工B · 美工 V5 整合版还原）
   - 使用 V5 交付的透明宠物切图、商品图、整屏背景层（assets/v5/）
   - 页面结构、色值、字号、圆角、文案按 V5《给码工的页面实现说明》与 28 张整屏稿还原
   - 与码工A游戏页互通：读取/写入 petGamesV1，监听 petgames:result
   - 本地数据保存在 petAppV2
   ========================================================= */
(() => {
'use strict';

/* ---------------- 基础工具 ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const shuffleArr = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/* ---------------- 美工图标库（16 个 SVG，内联，currentColor） ---------------- */
const ICON_PATHS = {
  nav_home: '<path d="M3 10.5 12 3.5l9 7"/><path d="M5.5 9.5V20.5h13V9.5"/><path d="M9.8 20.5v-6h4.4v6"/>',
  nav_game: '<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7.5 10.5v3.5M5.8 12.2h3.4"/><circle cx="16" cy="11.2" r="1"/><circle cx="18.2" cy="13.6" r="1"/>',
  nav_partner: '<ellipse cx="7" cy="8.2" rx="1.9" ry="2.4"/><ellipse cx="12" cy="6.6" rx="1.9" ry="2.4"/><ellipse cx="17" cy="8.2" rx="1.9" ry="2.4"/><path d="M12 11.4c3 0 5.2 2.2 5.2 4.6 0 1.9-1.4 3-3.1 3-1 0-1.5-.4-2.1-.4s-1.1.4-2.1.4c-1.7 0-3.1-1.1-3.1-3 0-2.4 2.2-4.6 5.2-4.6z"/>',
  nav_me: '<circle cx="12" cy="8" r="3.6"/><path d="M5.2 20.4c0-3.4 3-5.6 6.8-5.6s6.8 2.2 6.8 5.6"/>',
  ic_back: '<path d="M14.6 5.4 8 12l6.6 6.6"/>',
  ic_close: '<path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/>',
  ic_check: '<path d="M4.6 12.6l4.8 4.8L19.4 6.6"/>',
  ic_lock: '<rect x="4.8" y="10.4" width="14.4" height="9.6" rx="3"/><path d="M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4"/>',
  ic_star: '<path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.2 5.7L12 16.6 6.8 19.3 8 13.6 3.7 9.6l5.8-.7z"/>',
  ic_coin: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><path d="M12 9.6v4.8"/>',
  ic_mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8V21"/>',
  ic_book: '<path d="M12 6.8C10.4 5.4 8 4.8 4.6 5v13c3.4-.2 5.8.4 7.4 1.8 1.6-1.4 4-2 7.4-1.8V5c-3.4-.2-5.8.4-7.4 1.8z"/><path d="M12 6.8v13"/>',
  ic_trophy: '<path d="M8 4.4h8v4.2a4 4 0 0 1-8 0z"/><path d="M8 5.6H5.2v1.6c0 1.7 1.3 2.8 2.8 2.8M16 5.6h2.8v1.6c0 1.7-1.3 2.8-2.8 2.8"/><path d="M12 12.6v3.4M8.6 19.6h6.8l-.6-3.6H9.2z"/>',
  ic_settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.4v2.2M12 18.4v2.2M3.4 12h2.2M18.4 12h2.2M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6"/>',
  ic_shop: '<path d="M4 9.4h16l-1.2 10.2a1.6 1.6 0 0 1-1.6 1.4H6.8a1.6 1.6 0 0 1-1.6-1.4z"/><path d="M8.4 9.4V6.6a3.6 3.6 0 0 1 7.2 0v2.8"/><path d="M9.6 13.4h4.8"/>',
  ic_clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.4 2"/>',
  ic_send: '<path d="M20.5 3.8 3.6 10.9l6.6 2.6 2.6 6.6z"/><path d="M10.2 13.5 20.5 3.8"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

/* ---------------- 词库（与码工A示例词库一致：10 水果 + 10 动物） ---------------- */
const WORDS = [
  { w: 'apple', c: '苹果', e: '🍎', unit: 0 }, { w: 'banana', c: '香蕉', e: '🍌', unit: 0 },
  { w: 'grape', c: '葡萄', e: '🍇', unit: 0 }, { w: 'pear', c: '梨', e: '🍐', unit: 0 },
  { w: 'orange', c: '橙子', e: '🍊', unit: 0 }, { w: 'peach', c: '桃子', e: '🍑', unit: 0 },
  { w: 'lemon', c: '柠檬', e: '🍋', unit: 0 }, { w: 'melon', c: '甜瓜', e: '🍈', unit: 0 },
  { w: 'cherry', c: '樱桃', e: '🍒', unit: 0 }, { w: 'kiwi', c: '猕猴桃', e: '🥝', unit: 0 },
  { w: 'cat', c: '猫', e: '🐱', unit: 1 }, { w: 'dog', c: '狗', e: '🐶', unit: 1 },
  { w: 'pig', c: '猪', e: '🐷', unit: 1 }, { w: 'duck', c: '鸭子', e: '🦆', unit: 1 },
  { w: 'cow', c: '牛', e: '🐮', unit: 1 }, { w: 'fish', c: '鱼', e: '🐟', unit: 1 },
  { w: 'bird', c: '鸟', e: '🐦', unit: 1 }, { w: 'bear', c: '熊', e: '🐻', unit: 1 },
  { w: 'lion', c: '狮子', e: '🦁', unit: 1 }, { w: 'fox', c: '狐狸', e: '🦊', unit: 1 }
];

/* ---------------- 九只伙伴（V5 04 宠物形象·单体透明切图，名称/标签/解锁条件按 05-29） ---------------- */
function fruitWordsCollected() { const m = gameData().master || {}; return WORDS.filter(w => w.unit === 0 && (m[w.w] || 0) >= 1).length; }
const PET_DEFS = [
  { id: 'cat', name: '小橘', img: 'assets/v5/pets/xiaoju.png', tags: ['活泼', '爱聊天'], need: null, cond: '' },
  { id: 'dog', name: '豆豆', img: 'assets/v5/pets/doudou.png', tags: ['机灵', '爱奔跑'], need: null, cond: '' },
  { id: 'panda', name: '团团', img: 'assets/v5/pets/tuantuan.png', tags: ['温柔', '爱读书'], need: null, cond: '' },
  { id: 'bunny', name: '雪球', img: 'assets/v5/pets/xueqiu.png', tags: ['软萌', '爱胡萝卜'], need: () => (st.signin.count || 0) >= 7, cond: '连续签到 7 天' },
  { id: 'sheep', name: '绵绵', img: 'assets/v5/pets/mianmian.png', tags: ['温柔', '爱唱歌'], need: () => totalCorrect() >= 50, cond: '答对 50 道题' },
  { id: 'dragon', name: '腾腾', img: 'assets/v5/pets/tengteng.png', tags: ['勇敢', '会魔法'], need: () => studyStreak() >= 10, cond: '连续学习 10 天' },
  { id: 'tiger', name: '虎虎', img: 'assets/v5/pets/huhu.png', tags: ['勇敢', '爱运动'], need: () => earnedBadgeCount() >= 3, cond: '获得 3 枚勋章' },
  { id: 'turtle', name: '慢慢', img: 'assets/v5/pets/manman.png', tags: ['沉稳', '爱思考'], need: () => fruitWordsCollected() >= 5, cond: '收集 5 种水果单词' },
  { id: 'phoenix', name: '凤凤', img: 'assets/v5/pets/fengfeng.png', tags: ['热情', '爱飞翔'], need: () => levelOf(st.xp) >= 8, cond: '等级达到 Lv.8' }
];
function petDef(id) { return PET_DEFS.find(p => p.id === id) || PET_DEFS[0]; }

/* ---------------- 金币商店（5-05：服饰 / 食物 / 装修，三个分类都有真实商品） ---------------- */
const SHOP_CATS = ['服饰', '食物', '装修'];
const SHOP_ITEMS = [
  /* 服饰：可给宠物穿戴，头饰互相切换（帽子/蝴蝶结/皇冠三选一），眼镜、围巾可叠加 */
  { id: 'hat', cat: '服饰', slot: 'head', name: '猫咪帽子', line: '戴上它，萌力十足', price: 200, img: 'assets/v5/shop/cut/hat.png', emoji: '🎀' },
  { id: 'bow', cat: '服饰', slot: 'head', name: '蝴蝶结发饰', line: '粉粉嫩嫩超可爱', price: 180, img: 'assets/v5/shop/new/bow.png', emoji: '🎀' },
  { id: 'crown', cat: '服饰', slot: 'head', name: '公主小皇冠', line: '今天也是小公主', price: 260, img: 'assets/v5/shop/new/crown.png', emoji: '👑' },
  { id: 'glasses', cat: '服饰', slot: 'face', name: '圆框眼镜', line: '戴上像个小博士', price: 150, img: 'assets/v5/shop/new/glasses.png', emoji: '👓' },
  { id: 'scarf', cat: '服饰', slot: 'neck', name: '条纹小围巾', line: '暖暖和和去上学', price: 220, img: 'assets/v5/shop/new/scarf.png', emoji: '🧣' },
  /* 食物：购买后可在商店直接喂给宠物，增加饱食度 */
  { id: 'fish', cat: '食物', name: '小鱼干', line: '补充能量，学得更棒', price: 150, hunger: 12, img: 'assets/v5/shop/cut/fish.png', emoji: '🐟' },
  { id: 'carrot', cat: '食物', name: '脆脆胡萝卜', line: '香香脆脆，眼睛亮亮', price: 80, hunger: 8, img: 'assets/v5/shop/new/carrot.png', emoji: '🥕' },
  { id: 'apple', cat: '食物', name: '甜甜红苹果', line: '一天一个，精神满满', price: 100, hunger: 10, img: 'assets/v5/shop/new/apple.png', emoji: '🍎' },
  { id: 'cake', cat: '食物', name: '草莓小蛋糕', line: '奖励自己一块小甜点', price: 120, hunger: 15, img: 'assets/v5/shop/new/cake.png', emoji: '🍰' },
  /* 装修：地毯/小窝/盆栽/挂灯可同时摆在家里 */
  { id: 'rug', cat: '装修', slot: 'floor', name: '星星地毯', line: '让房间更温馨', price: 300, img: 'assets/v5/shop/cut/rug.png', emoji: '⭐' },
  { id: 'nest', cat: '装修', slot: 'bed', name: '云朵小窝', line: '软绵绵的快乐', price: 350, img: 'assets/v5/shop/cut/nest.png', emoji: '☁️' },
  { id: 'plant', cat: '装修', slot: 'left', name: '樱花小盆栽', line: '角落也有春天的味道', price: 200, img: 'assets/v5/shop/new/plant.png', emoji: '🌸' },
  { id: 'lamp', cat: '装修', slot: 'right', name: '月亮星星灯', line: '晚上也暖暖的', price: 240, img: 'assets/v5/shop/new/lamp.png', emoji: '🌙' }
];

/* ---------------- 成就勋章（5-20，9 枚，条件与真实数据一致） ---------------- */
const BADGE_DEFS = [
  { id: 'star', name: '小小闯关家', icon: '⭐', desc: '完成第一次闯关', cond: () => playCount() >= 1 },
  { id: 'book', name: '复习小书虫', icon: '📖', desc: '完成一次错题复习', cond: () => (st.reviewCount || 0) >= 1 },
  { id: 'medal', name: '答对小能手', icon: '🏅', desc: '累计答对 10 道题', cond: () => totalCorrect() >= 10 },
  { id: 'bolt', name: '闪电小手', icon: '⚡', desc: '单局正确率达到 100%', cond: () => gamesHistory().some(r => r.total > 0 && r.rate === 100) },
  { id: 'fire', name: '坚持小火苗', icon: '🔥', desc: '连续学习 3 天', cond: () => studyStreak() >= 3 },
  { id: 'flower', name: '单词园艺师', icon: '🌼', desc: '掌握 10 个单词', cond: () => masteredCount() >= 10 },
  { id: 'trophy', name: '闯关小达人', icon: '🏆', desc: '完成 10 次闯关', cond: () => playCount() >= 10 },
  { id: 'puzzle', name: '全能小选手', icon: '🧩', desc: '六种游戏各玩过一局', cond: () => distinctModes() >= 6 },
  { id: 'heart', name: '爱心小伙伴', icon: '💙', desc: '累计喂食 5 次', cond: () => (st.feedCount || 0) >= 5 }
];
function earnedBadgeCount() { return BADGE_DEFS.filter(b => !!st.badges[b.id]).length; }

/* ---------------- AI 语伴（V5 05-19~05-22 四个角色：Momo / AI 答疑助手 / 同学 Amy / 老师 Miss Li） ---------------- */
const CHAT_ROLES = [
  { id: 'pet', name: 'Momo', emoji: '🐱', sub: '今天想聊点什么？' },
  { id: 'assistant', name: 'AI答疑助手', emoji: '🤖', sub: '不会的题，问我' },
  { id: 'classmate', name: '同学 Amy', emoji: '👧', sub: '一起来练句型吧' },
  { id: 'teacher', name: '老师 Miss Li', emoji: '👩‍🏫', sub: '跟我读，给你打分' }
];
const CHAT_RULES = [
  { re: /hello|hi|你好|嗨/i, en: "Hello! Nice to meet you. What's your name?", zh: '你好！很高兴认识你，你叫什么名字？' },
  { re: /my name is|i'm|i am|我叫|名字/i, en: "Cool name! I'm Momo, your English buddy.", zh: '好名字！我是 Momo，你的英语伙伴。' },
  { re: /color|颜色/i, en: 'I like blue! It makes me feel calm. What is your favorite color?', zh: '我喜欢蓝色！它让我觉得很平静。你最喜欢什么颜色？' },
  { re: /blue|蓝色/i, en: 'Blue is beautiful! The sky is blue, and the sea is blue too.', zh: '蓝色很美！天空是蓝色的，大海也是蓝色的。' },
  { re: /red|红色/i, en: 'Red! Like a big red apple. Yummy!', zh: '红色！就像一个大红苹果，真好吃！' },
  { re: /green|绿色/i, en: 'Green! The grass and the trees are green.', zh: '绿色！小草和大树都是绿色的。' },
  { re: /yellow|黄色/i, en: 'Yellow! Like a little star and a sunny day.', zh: '黄色！就像小星星和晴朗的太阳。' },
  { re: /pink|粉色/i, en: 'Pink! Like a sweet peach and a pretty flower.', zh: '粉色！就像甜甜的桃子和漂亮的小花。' },
  { re: /i like|like|喜欢/i, en: 'That sounds fun! I like reading books with you. What do you like?', zh: '听起来真不错！我喜欢和你一起读书。你喜欢什么呢？' },
  { re: /i have|have|我有/i, en: 'Wow, you have it! Can you tell me more?', zh: '哇，你有它呀！可以再多说一点吗？' },
  { re: /this is|这是/i, en: 'Yes! You can say: This is my book. Great job!', zh: '对啦！你可以说：This is my book. 真棒！' },
  { re: /let's|let us|一起/i, en: "Let's play a game together!", zh: '我们一起玩个游戏吧！' },
  { re: /story|故事/i, en: 'Once upon a time, a little cat learned English with you every day. The end!', zh: '从前，一只小橘猫每天和你一起学英语。故事讲完啦！' },
  { re: /thank|谢谢/i, en: "You're welcome! Keep going, you're doing great!", zh: '不客气！继续加油，你做得很棒！' },
  { re: /bye|再见/i, en: 'Bye-bye! See you next time!', zh: '再见啦！下次见！' }
];

/* ---------------- 状态与存储 ---------------- */
const KEY = 'petAppV2';
const GAME_KEY = 'petGamesV1';

function defaults() {
  return {
    ver: 4,
    child: { name: '', grade: 1 },
    coins: 1280, xp: 0,
    activePet: 'cat', ownedPets: ['cat', 'dog', 'panda'],
    hunger: 70, mood: 85, intimacy: 60, lastTick: Date.now(),
    egg: { day: 1, hatched: false, lastSign: '', justHatched: false },
    signin: { lastDate: '', count: 0 },
    studyDays: {},
    usage: { date: dateKey(), studySeconds: 0, pausedDate: '' },
    parent: { limit: 20, remind: true, sound: true, weekly: true, restShownDate: '', snoozeDate: '', snoozeUntil: 0, snoozeCount: 0, restLocked: false, restLockedAt: 0, restDoneDate: '' },
    touchDaily: { date: dateKey(), count: 0, rewarded: 0, lastAt: 0 },
    tasks: { date: dateKey(), claimed: {} },
    wrongCounts: {}, reviewCount: 0, feedCount: 0,
    chatRole: 'pet',
    chats: {
      pet: [{ role: 'pet', who: 'pet', en: "Hello! I'm Momo. What would you like to talk about today?", zh: '我是 Momo，今天想聊点什么？', avatarImg: 'assets/v5/pets/xiaoju.png', at: 0 }],
      assistant: [{ role: 'pet', who: 'assistant', en: "Hi! I'm your AI helper. Ask me anything about English!", zh: '你好！我是 AI 答疑助手，有不会的题都可以问我。', avatarEmoji: '🤖', at: 0 }],
      classmate: [{ role: 'pet', who: 'classmate', en: "Hey! I'm Amy. Let's practice English together!", zh: '嗨！我是 Amy，我们一起练英语吧！', avatarEmoji: '👧', at: 0 }],
      teacher: [{ role: 'pet', who: 'teacher', en: "Good morning! I'm Miss Li. Read after me, and I'll help you.", zh: '早上好！我是 Miss Li，跟我读，我来帮你。', avatarEmoji: '👩‍🏫', at: 0 }],
      group: [{ role: 'sys', en: '公共公聊 · 小伙伴们都在这里，一起用英语聊天吧！', zh: 'Momo、AI 答疑助手、Amy 和 Miss Li 都在群里哦～', at: 0 }]
    },
    decor: {},
    badges: {},
    inventory: {},
    shopCat: '服饰',
    exam: { date: '', score: null, done: false }
  };
}
let st;
function load() {
  const d = defaults(); let raw = null, savedVer = 4;
  try { raw = localStorage.getItem(KEY); const parsed = raw ? JSON.parse(raw) : null; if (parsed) { savedVer = parsed.ver || 0; st = Object.assign(d, parsed); } else st = d; }
  catch (e) { st = d; }
  for (const k in d) if (st[k] === undefined) st[k] = d[k];
  // 老存档（V2/V5 早期）：已经有宠物的直接算已孵化；旧版单条 chat 迁移进 chats.pet
  if (raw) {
    if (!st.egg || st.egg.hatched === undefined) st.egg = { day: 4, hatched: true, lastSign: '', justHatched: false };
    // 第四轮：更早版本残留的已孵化存档会直接跳过蛋期，统一回到蛋期 D1（只重置一次）
    if (savedVer < 3) {
      st.egg = { day: 1, hatched: false, lastSign: '', justHatched: false };
      st.signin = { lastDate: '', count: 0 };
    }
    // 第五轮：孵化口径从“第4天”修正为“签到满3天”。已经到 D3/签到3次的存档打开即破壳
    if (st.egg && !st.egg.hatched && ((st.egg.day || 1) >= 3 || (st.signin && st.signin.count || 0) >= 3)) {
      st.egg.day = 3;
      st.egg.hatched = true;
      st.egg.justHatched = true;
    }
    st.ver = 4;
    if (!st.chats) st.chats = d.chats;
    if (!st.chats.pet || !st.chats.pet.length) st.chats.pet = d.chats.pet;
    if (st.chat && st.chat.length) { st.chats.pet = st.chat; delete st.chat; }
    if (!st.decor) st.decor = d.decor;
  }
  if (!st.parent) st.parent = d.parent; else { for (const k in d.parent) if (st.parent[k] === undefined) st.parent[k] = d.parent[k]; }
  if (!st.touchDaily || st.touchDaily.date !== dateKey()) st.touchDaily = { date: dateKey(), count: 0, rewarded: 0, lastAt: 0 };
  if (!st.tasks) st.tasks = d.tasks;
  if (!st.usage) st.usage = d.usage;
  ensureDay();
  applyDecay();
  save();
}
let saveWarn = '', saveTimer = null;
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
    if (window.PetCore) PetCore.syncLegacySnapshot(st);
  } catch (e) { saveWarn = '存储空间不足，请在家长设置中导出 JSON 备份'; }
}
function save() {
  // 写入防抖（120ms），页面隐藏/关闭前立即落盘（S02/性能要求）
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 120);
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { saveWarn = '存储不可用，本次记录仅在当前页面保留'; }
}
window.addEventListener('pagehide', saveNow);
function gameData() {
  try { return JSON.parse(localStorage.getItem(GAME_KEY)) || {}; }
  catch (e) { return {}; }
}
function saveGameData(gd) { try { localStorage.setItem(GAME_KEY, JSON.stringify(gd)); } catch (e) { } }

/* ---------------- 日期 / 每日重置 ---------------- */
function ensureDay() {
  const today = dateKey();
  if (!st.usage || st.usage.date !== today) st.usage = { date: today, studySeconds: 0, pausedDate: (st.usage && st.usage.pausedDate) || '' };
  if (!st.tasks || st.tasks.date !== today) st.tasks = { date: today, claimed: {} };
  if (!st.tasks.claimed) st.tasks.claimed = {};
  if (!st.touchDaily || st.touchDaily.date !== today) st.touchDaily = { date: today, count: 0, rewarded: 0, lastAt: 0 };
  if (st.parent && st.parent.snoozeDate !== today) st.parent.snoozeCount = 0;
}
function dayEntry(key) { const k = key || dateKey(); if (!st.studyDays[k]) st.studyDays[k] = { questions: 0, correct: 0, seconds: 0 }; return st.studyDays[k]; }
function applyDecay() {
  const now = Date.now();
  if (!st.lastTick) { st.lastTick = now; return; }
  const mins = Math.floor((now - st.lastTick) / 60000);
  if (mins > 0) {
    st.hunger = Math.max(10, Math.round(st.hunger - mins / 4));
    st.mood = Math.max(10, Math.round(st.mood - mins / 6));
    st.lastTick = now;
  }
}
function weekDays() {
  const arr = []; const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now); d.setDate(now.getDate() - i);
    const k = dateKey(d); const e = st.studyDays[k] || { questions: 0, correct: 0, seconds: 0 };
    arr.push({ key: k, wd: '周' + WEEK[d.getDay()], isToday: i === 0, minutes: Math.round((e.seconds || 0) / 60), questions: e.questions || 0, correct: e.correct || 0, seconds: e.seconds || 0 });
  }
  return arr;
}

/* ---------------- 学习统计 ---------------- */
function gamesHistory() { const h = gameData().history; return Array.isArray(h) ? h : []; }
function playCount() { return gamesHistory().filter(r => !r.review && r.total > 0).length; }
function distinctModes() { return new Set(gamesHistory().filter(r => r.total > 0).map(r => r.mode)).size; }
function totalQuestions() { return Object.values(st.studyDays).reduce((s, d) => s + (d.questions || 0), 0); }
function totalCorrect() { return Object.values(st.studyDays).reduce((s, d) => s + (d.correct || 0), 0); }
function masteredCount() { const m = gameData().master || {}; return WORDS.filter(w => (m[w.w] || 0) >= 3).length; }
function studiedWords() { const m = gameData().master || {}; return WORDS.filter(w => (m[w.w] || 0) >= 1).length; }
function studyStreak() {
  let n = 0; const now = new Date();
  for (let i = 0; i < 60; i++) {
    const d = new Date(now); d.setDate(now.getDate() - i); const e = st.studyDays[dateKey(d)];
    const active = e && ((e.questions || 0) > 0 || (e.seconds || 0) >= 60);
    if (active) n++; else if (i === 0) continue; else break;
  }
  return n;
}
function levelOf(xp) { return Math.floor((xp || 0) / 500) + 1; }
function xpInLevel(xp) { return (xp || 0) % 500; }

/* ---------------- 签到 ---------------- */
function yesterdayKey() { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); }
function signedToday() { return st.signin.lastDate === dateKey(); }
function nextSignDay() {
  const s = st.signin;
  if (s.lastDate === yesterdayKey()) return Math.min(7, (s.count || 0) + 1);
  if (s.lastDate === dateKey()) return s.count || 1;
  return 1;
}

/* ---------------- 错题本 ---------------- */
function wrongList() {
  const gd = gameData(); const gw = gd.wrong || {}; const map = {};
  for (const k in gw) {
    const q = gw[k] || {}; const wd = WORDS.find(x => x.w === k);
    if (q.kind === 'grammar' || q.kind === 'talk') {
      // 语法小侦探 / 情景对话的错题：句子类，展示在错题本，重练请回游戏内「错题」入口
      const gram = q.kind === 'grammar';
      map['G:' + k] = { w: k, display: q.text || k, c: gram ? '语法小侦探' : '情景对话', e: gram ? '🔍' : '💬', unit: gram ? -2 : -3, count: 1, letter: false, key: k, gameOnly: true };
    } else if (q.letter) {
      map['L:' + k] = { w: (q.w || k), display: String(q.w || k), c: '字母练习', e: '🔤', unit: -1, count: st.wrongCounts[k] || 1, letter: true, key: k };
    } else {
      const wd2 = wd || { c: q.c, e: q.e, unit: 0 };
      map[k] = { w: k, display: k, c: q.c || wd2.c, e: q.e || wd2.e, unit: wd ? wd.unit : 0, count: st.wrongCounts[k] || 1, letter: false, key: k };
    }
  }
  // 错题本以码工A的 petGamesV1.wrong 为准；仅在其中尚无 wrong 字段时，才用本页记录的次数兜底
  if (!gd.wrong) {
    for (const k in st.wrongCounts) {
      if ((st.wrongCounts[k] || 0) > 0 && !map[k] && !map['L:' + k]) {
        const wd = WORDS.find(x => x.w === k);
        if (wd) map[k] = { w: k, display: k, c: wd.c, e: wd.e, unit: wd.unit, count: st.wrongCounts[k], letter: false, key: k };
      }
    }
  }
  return Object.values(map);
}
function weakWords() {
  const wl = wrongList().filter(x => !x.letter && !x.gameOnly).sort((a, b) => b.count - a.count);
  const list = wl.slice(0, 3);
  if (list.length < 3) {
    const m = gameData().master || {};
    for (const w of WORDS) {
      if (list.length >= 3) break;
      if ((m[w.w] || 0) > 0 && (m[w.w] || 0) < 3 && !list.some(x => x.w === w.w)) list.push({ w: w.w, c: w.c, e: w.e, count: 1 });
    }
  }
  return list;
}

/* ---------------- 宠物 / 解锁 ---------------- */
function activePetDef() { return petDef(st.activePet); }
function petUnlocked(def) { return !def.need || st.ownedPets.includes(def.id); }
function checkPetUnlocks() {
  let changed = false;
  for (const def of PET_DEFS) {
    if (!st.ownedPets.includes(def.id) && def.need && def.need()) {
      st.ownedPets.push(def.id); changed = true; toast(`🎉 新伙伴解锁：${def.name}`);
    }
  }
  if (changed) save();
}

/* ---------------- 勋章 ---------------- */
function checkBadges() {
  let got = false;
  for (const b of BADGE_DEFS) {
    if (!st.badges[b.id] && b.cond()) { st.badges[b.id] = Date.now(); got = true; toast(`🏅 获得新勋章：${b.name}`); }
  }
  if (got) save();
  checkPetUnlocks();
}

/* ---------------- 每日任务 ---------------- */
function quizDoneToday() {
  const today = dateKey();
  return gamesHistory().some(r => r.mode === 2 && dateKey(new Date(r.session)) === today);
}
function taskStates() {
  ensureDay();
  const today = dateKey(); const d = st.studyDays[today] || { correct: 0 };
  const signed = signedToday();
  const cur = Math.min(10, d.correct || 0);
  const quizDone = quizDoneToday();
  return [
    { id: 'signin', title: '签到打卡', desc: '每天来签到，学习更坚持！', icon: '📅', done: signed, claimed: signed, cur: 0 },
    { id: 'correct10', title: '答对 10 道题', desc: '动动小手，开动脑筋吧！', icon: '📖', done: cur >= 10, claimed: !!st.tasks.claimed.correct10, cur },
    { id: 'quiz', title: '和妈妈玩一局抢答赛', desc: '和妈妈一起学习，更有趣！', icon: '👩‍👧', done: quizDone, claimed: !!st.tasks.claimed.quiz, cur: 0 }
  ];
}
function autoClaimTasks() {
  ensureDay();
  const rewards = { correct10: { coins: 10, xp: 10, title: '答对 10 道题' }, quiz: { coins: 15, xp: 15, title: '和妈妈玩一局抢答赛' } };
  for (const t of taskStates()) {
    if ((t.id === 'correct10' || t.id === 'quiz') && t.done && !st.tasks.claimed[t.id]) {
      st.tasks.claimed[t.id] = true; const rw = rewards[t.id];
      st.coins += rw.coins; st.xp += rw.xp; save();
      toast(`🎁 任务完成：${rw.title} · 金币 +${rw.coins}`, 2400);
    }
  }
}

/* ---------------- 蛋 ---------------- */
function checkEgg() {
  // V5：蛋期成长只跟“连续签到”走，学习时长不再推进孵化（保留函数供各结算入口调用）
}

/* ---------------- 提示 / 弹窗 / 弹层 ---------------- */
let gameToastQueue = [], gameToastOn = false, wasInGame = false;
function pumpGameToast() {
  const box = $('#toast'); if (!box || !gameToastQueue.length) { gameToastOn = false; return; }
  const it = gameToastQueue.shift();
  const el = document.createElement('div'); el.className = 'toast-item'; el.textContent = it.text;
  box.appendChild(el);
  setTimeout(() => { el.remove(); pumpGameToast(); }, Math.min(it.ms || 2200, 1500));
}
function toast(text, ms = 2200) {
  const box = $('#toast'); if (!box) return;
  // 游戏结算页自带奖励明细：后台触发的任务/勋章/伙伴通知排队逐条显示，避免叠成一堆挡住结算页
  if (state.view === 'game') {
    if (gameToastQueue.length >= 8) gameToastQueue.shift();
    gameToastQueue.push({ text, ms });
    if (!gameToastOn) { gameToastOn = true; pumpGameToast(); }
    return;
  }
  const el = document.createElement('div'); el.className = 'toast-item'; el.textContent = text;
  box.appendChild(el); setTimeout(() => el.remove(), ms);
}
function openModal(html, cls = '') {
  const m = $('#modal'); m.innerHTML = `<div class="modal ${cls}">${html}</div>`; m.hidden = false;
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; state.restModalOpen = false; state.parentVerifyOpen = false; state.parentVerifyCb = null; }
function openSheet(html) {
  const m = $('#sheetMask'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; state.sheetOpen = true;
}
function closeSheet() { const m = $('#sheetMask'); m.hidden = true; m.innerHTML = ''; state.sheetOpen = false; }

/* ---------------- 环形进度 ---------------- */
function ringSvg(size, pct, color, swPx = 8) {
  pct = clamp(pct, 0, 100);
  const sw = swPx / size * 100; const r = 50 - sw / 2 - 1; const c = 2 * Math.PI * r; const off = c * (1 - pct / 100);
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><circle class="ring-bg" cx="50" cy="50" r="${r.toFixed(2)}" fill="none" stroke-width="${sw.toFixed(2)}"/><circle class="ring-fg" cx="50" cy="50" r="${r.toFixed(2)}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(2)}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg>`;
}
function ringHtml(size, pct, color, label, emoji, swPx = 8) {
  pct = clamp(Math.round(pct), 0, 100);
  return `<span class="ring" style="width:${size}px;height:${size}px">${ringSvg(size, pct, color, swPx)}<span class="ring-center"><span class="rl">${label}</span><span class="rv" style="color:${color}">${pct}%</span><span class="ri">${emoji}</span></span></span>`;
}

/* =========================================================
   交互逻辑
   ========================================================= */
const state = { view: 'home', history: [], onboard: { name: '', grade: 1 }, parentDraft: null, sheetOpen: false, restModalOpen: false, offlineDismissed: false, examTab: 'daily', examIdx: 0, examPicks: {}, petAnim: '', petEmoji: '', petSay: '', chatRole: 'pet' };

/* ---------- 5-01 建档 ---------- */
function submitOnboard() {
  const name = (state.onboard.name || '').trim();
  if (!name) return toast('先给自己起个名字吧');
  st.child.name = name.slice(0, 10); st.child.grade = state.onboard.grade || 1;
  save(); state.view = 'home'; state.history = [];
  render(); window.scrollTo(0, 0);
  setTimeout(() => toast(`欢迎你，${st.child.name}！一起快乐学英语吧`), 220);
}

/* ---------- 5-03 签到 ---------- */
function openSignin() {
  if (signedToday()) return;
  const day = nextSignDay();
  let cells = '';
  for (let i = 1; i <= 7; i++) {
    let cls = '', inner = icon('ic_lock');
    if (i < day) { cls = 'done'; inner = icon('ic_check'); }
    else if (i === day) { cls = 'today'; inner = icon('ic_check'); }
    cells += `<div class="sign-day ${cls}"><div class="dot-wrap">${i === day ? '<span class="today-badge">今天</span>' : ''}<div class="dot">${inner}</div></div><span class="lbl">第${i}天</span></div>`;
  }
  openModal(`<button class="close-btn" data-act="modalClose" aria-label="关闭">${icon('ic_close')}</button>
    <h3>签到成功</h3><p class="sub">已连续签到 ${day} 天</p>
    <div class="sign-days">${cells}</div>
    <div class="sign-reward">${icon('ic_coin')}金币 +20</div>
    <button class="btn btn-primary" data-act="signinOk" data-arg="${day}">开心收下</button>`, 'sign-modal');
}
function openEggInfo() {
  if (!st.egg || st.egg.hatched) return;
  const stage = eggStage(); const left = Math.max(0, 3 - (st.egg.day || 1));
  openModal(`<button class="close-btn" data-act="modalClose" aria-label="关闭">${icon('ic_close')}</button>
    <img src="${EGG_IMGS[stage - 1]}" alt="蛋宝宝" style="width:190px;display:block;margin:0 auto 6px">
    <h3>蛋宝宝 · 第 ${stage} 天</h3>
    <p>再连续签到 <b>${left}</b> 天就孵出来啦！<br>每天签到，蛋壳上的裂纹就会多一条哦～</p>
    <div class="modal-actions"><button class="btn btn-primary" data-act="openSignin">${signedToday() ? '今天已签到' : '去签到'}</button><button class="btn btn-secondary" data-act="modalClose">再等等</button></div>`);
}
function confirmSignin(day) {
  if (st.signin && st.signin.lastDate === dateKey()) { closeModal(); toast('今天已经签到过啦，明天再来吧'); return; }
  if (window.PetCore) PetCore.signinOnServer();
  day = +day || nextSignDay();
  st.signin = { lastDate: dateKey(), count: day };
  st.coins += 20; st.xp += 10;
  // 蛋期成长：连续签到推进 D1→D2→D3，第 3 天签到后破壳孵出宠物
  if (st.egg && !st.egg.hatched) {
    st.egg.day = Math.min(3, Math.max(st.egg.day || 1, day));
    if (day >= 3 || st.egg.day >= 3) { st.egg.hatched = true; st.egg.justHatched = true; }
    st.egg.lastSign = dateKey();
  }
  save(); closeModal();
  autoClaimTasks(); checkBadges();
  toast(st.egg && st.egg.justHatched ? '签到成功，金币 +20 · 蛋壳裂开啦！' : '签到成功，金币 +20');
  render();
}

/* ---------- 5-04 宠物状态弹层 ---------- */
function openPetSheet() {
  const p = activePetDef(); const lv = levelOf(st.xp);
  const hungry = st.hunger < 40;
  const canFeed = st.coins >= 10;
  openSheet(`<div class="sheet-drag"></div>
    <button class="close-btn" data-act="sheetClose" aria-label="关闭">${icon('ic_close')}</button>
    <div class="sheet-pet-head"><div class="avatar"><img src="${p.img}" alt="${p.name}"></div><div><h3>${p.name}<span class="lv-pill">Lv.${lv}</span></h3></div></div>
    <div class="sheet-rings">${ringHtml(76, st.mood, '#FF8A5B', '开心值', '❤️', 8)}${ringHtml(76, st.hunger, '#7ED957', '饱食度', '🥣', 8)}${ringHtml(76, st.intimacy, '#F472B6', '亲密度', '💕', 8)}</div>
    <p class="sheet-guide">${hungry ? `${p.name}有点饿了，喂它吃点小鱼干吧～` : ''}</p>
    <div class="sheet-actions">
      <button class="btn btn-primary" data-act="sheetFeed">🐟 ${canFeed ? '喂小鱼干 -10金币' : '去赚金币'}</button>
      <button class="btn btn-secondary" data-act="sheetTalk">💬 和它说说话</button>
    </div>
    <button class="btn-link sheet-more" data-act="sheetSwitch">换个伙伴 ›</button>`);
}
function feedPet() {
  if (st.coins < 10) { closeSheet(); toast('金币不够啦，去闯关答对题就能赚金币'); tab('game'); return; }
  st.coins -= 10; st.hunger = Math.min(100, st.hunger + 8); st.intimacy = Math.min(100, st.intimacy + 2); st.feedCount = (st.feedCount || 0) + 1;
  save(); checkBadges();
  if (state.sheetOpen) { render(); openPetSheet(); } else render();
  toast('小鱼干真好吃！饱食度 +8');
}
function quickFeed() {
  if (st.coins < 10) { toast(`金币还差 ${10 - st.coins} 个，去闯关赚金币吧`); tab('game'); return; }
  feedPet();
}

/* ---------- 5-05 / 5-06 金币商店 ---------- */
function openInsufficient(it) {
  const diff = it.price - st.coins;
  openModal(`<button class="close-btn" data-act="modalClose" aria-label="关闭">${icon('ic_close')}</button>
    <div style="font-size:42px;line-height:1.2">🪙</div>
    <h3>金币还差 ${diff} 个</h3>
    <p><span style="white-space:nowrap">${it.name}要 ${it.price} 金币，</span><span style="white-space:nowrap">你现在有 ${st.coins} 金币</span><br>去闯关答对题就能赚金币</p>
    <div class="modal-actions"><button class="btn btn-primary" data-act="goGamesModal">去闯关赚金币</button><button class="btn btn-secondary" data-act="modalClose">再看看</button></div>`);
}
const EQUIP_IDS = SHOP_ITEMS.filter(x => x.slot).map(x => x.id);
const isEquip = it => !!(it && it.slot && EQUIP_IDS.includes(it.id));
function buyItem(id) {
  const it = SHOP_ITEMS.find(x => x.id === id); if (!it) return;
  if (st.coins < it.price) { openInsufficient(it); return; }
  st.coins -= it.price; st.inventory[id] = (st.inventory[id] || 0) + 1;
  if (isEquip(it)) {
    // 同部位只能戴一件（帽子/蝴蝶结/皇冠三选一），买到的新装扮自动换上
    if (it.slot === 'head') SHOP_ITEMS.forEach(o => { if (o.slot === 'head' && o.id !== id) st.decor[o.id] = false; });
    st.decor[id] = true;
  }
  save(); render();
  toast(isEquip(it) ? `买好啦！${it.name} 已自动装扮，去伙伴页看看吧～` : it.cat === '食物' ? `买好啦！${it.name} 已放进背包，点「喂宝贝」就能吃` : `买好啦！${it.name} 已放进背包`);
}
function toggleEquip(id) {
  const it = SHOP_ITEMS.find(x => x.id === id); if (!it || !isEquip(it) || !(st.inventory[id] > 0)) return;
  const next = !st.decor[id];
  if (next && it.slot === 'head') SHOP_ITEMS.forEach(o => { if (o.slot === 'head' && o.id !== id) st.decor[o.id] = false; });
  st.decor[id] = next; save(); render();
  toast(next ? `已给宠物装上：${it.name}` : `已卸下：${it.name}`, 1400);
}
function feedItem(id) {
  const it = SHOP_ITEMS.find(x => x.id === id); if (!it || it.cat !== '食物') return;
  if (!st.egg.hatched) { toast('蛋宝宝还没孵出来呢，先签到吧～'); return; }
  if (!(st.inventory[id] > 0)) { buyItem(id); return; }
  st.inventory[id]--; st.hunger = Math.min(100, (st.hunger || 0) + (it.hunger || 8)); st.intimacy = Math.min(100, (st.intimacy || 0) + 2); st.feedCount = (st.feedCount || 0) + 1; st.xp += 2;
  save(); checkBadges(); render();
  toast(`喂了${it.name}！${activePetDef().name} 饱食度 +${it.hunger || 8}`, 1600);
}

/* ---------- 伙伴互动：多种表情 / 摸一摸随机效果 / 动画 ---------- */
function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
const PET_REACTIONS = [
  { emoji: '😻', anim: 'p-bounce', say: '喵呜～好舒服呀！', mood: 5, intimacy: +3, xp: 2 },
  { emoji: '🥰', anim: 'p-wiggle', say: '最喜欢你摸我啦！', mood: 6, intimacy: +4, xp: 2 },
  { emoji: '😆', anim: 'p-jump', say: '嘿嘿，再来一次！', mood: 8, intimacy: +3, xp: 3 },
  { emoji: '😴', anim: 'p-sway', say: '呼噜呼噜…好困哦', mood: 4, intimacy: +2, xp: 1 },
  { emoji: '🤩', anim: 'p-spin', say: '哇！你摸到我的开关啦！', mood: 10, intimacy: +5, xp: 4 },
  { emoji: '🥳', anim: 'p-bounce', say: '开心到飞起来～', mood: 7, intimacy: +4, xp: 3 },
  { emoji: '😝', anim: 'p-wiggle', say: '痒痒的，哈哈！', mood: 6, intimacy: +3, xp: 2 },
  { emoji: '😌', anim: 'p-sway', say: '被摸摸，心情变好了', mood: 5, intimacy: +2, xp: 2 }
];
const PET_FEED_LINES = [
  { emoji: '🤤', anim: 'p-munch', say: '啊呜啊呜～小鱼干太好吃啦！' },
  { emoji: '😋', anim: 'p-jump', say: '谢谢投喂！我又有力气了！' },
  { emoji: '🥰', anim: 'p-wiggle', say: '你是世界上最好的主人！' }
];
function petReact(kind) {
  const list = kind === 'feed' ? PET_FEED_LINES : PET_REACTIONS;
  const r = list[rnd(0, list.length - 1)];
  state.petEmoji = r.emoji; state.petAnim = r.anim; state.petSay = r.say;
  clearTimeout(state._petT1); clearTimeout(state._petT2);
  const v = state.view; if (v === 'partner') { render(); spawnPetFx(kind === 'feed' ? '🐟' : r.emoji, kind === 'feed' ? 6 : 8); }
  state._petT1 = setTimeout(() => { state.petAnim = ''; }, 900);
  state._petT2 = setTimeout(() => { if (state.view === 'partner') { state.petEmoji = ''; state.petSay = ''; render(); } else { state.petEmoji = ''; state.petSay = ''; } }, 2400);
}
function spawnPetFx(ch, n) {
  const layer = document.getElementById('fxLayer'); if (!layer) return;
  const arr = ch === '🐟' ? ['🐟', '✨'] : [ch, '❤️', '✨', '💛'];
  for (let i = 0; i < (n || 8); i++) {
    const s = document.createElement('span'); s.className = 'fx-p'; s.textContent = arr[rnd(0, arr.length - 1)];
    s.style.left = rnd(12, 82) + '%'; s.style.animationDelay = (i * 70) + 'ms'; s.style.fontSize = rnd(16, 26) + 'px';
    layer.appendChild(s); setTimeout(() => s.remove(), 1500 + i * 70);
  }
}
const TOUCH_COOLDOWN_MS = 20 * 1000;
const TOUCH_DAILY_MAX = 6;
function petTouch() {
  if (!st.egg.hatched) { toast('蛋宝宝还没孵出来呢，先签到吧～'); return; }
  ensureDay();
  const td = st.touchDaily;
  const now = Date.now();
  const r = PET_REACTIONS[rnd(0, PET_REACTIONS.length - 1)];
  const elapsed = now - (td.lastAt || 0);
  // 摸一摸：20 秒冷却 + 每日 6 次有效奖励上限；只小幅加开心值，不再白送经验与亲密度
  if (elapsed < TOUCH_COOLDOWN_MS) {
    petReact('touch');
    const leftSec = Math.ceil((TOUCH_COOLDOWN_MS - elapsed) / 1000);
    toast(`${activePetDef().name}：${r.say}（${leftSec} 秒后可再获互动奖励）`, 1600);
    return;
  }
  td.lastAt = now;
  if (td.rewarded >= TOUCH_DAILY_MAX) {
    petReact('touch'); save();
    toast(`${activePetDef().name}今天摸够啦～去闯关赚金币买小鱼干吧（今日摸一摸奖励已领完）`, 1800);
    return;
  }
  td.count = (td.count || 0) + 1;
  td.rewarded = (td.rewarded || 0) + 1;
  st.mood = Math.min(100, (st.mood || 0) + 2);
  save();
  petReact('touch');
  toast(`${activePetDef().name}：${r.say} 开心值 +2（今日奖励 ${td.rewarded}/${TOUCH_DAILY_MAX}；经验与亲密靠闯关、喂食获得）`, 2000);
}
function feedWithFx() {
  if (!st.egg.hatched) { toast('蛋宝宝还没孵出来呢，先签到吧～'); return; }
  const before = st.feedCount || 0; feedPet();
  petReact('feed');
}

/* ---------- 伙伴切换 / 锁定轻抖 ---------- */
function switchPet(id) {
  if (!st.ownedPets.includes(id)) return;
  st.activePet = id; save(); render(); toast(`已经换成 ${petDef(id).name} 啦！`, 1500);
}
function choosePet(id) {
  if (!st.ownedPets.includes(id)) return;
  st.activePet = id; save();
  state.history = []; state.view = 'partner'; render(); window.scrollTo(0, 0);
  toast(`已经换成 ${petDef(id).name} 啦！`, 1500);
}
function shakeEl(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 450); }

/* ---------- 5-15 AI 语伴 ---------- */
function roleAvatarHtml(role) {
  if (role.id === 'pet') return `<img src="${activePetDef().img}" alt="${role.name}">`;
  return `<span style="font-size:20px">${role.emoji}</span>`;
}
function scrollChat() { window.scrollTo(0, document.body.scrollHeight); }
function generateReply(role, text) {
  const low = text.toLowerCase(); let en = '', zh = '';
  const wd = WORDS.find(w => low.includes(w.w) || text.includes(w.c));
  if (wd) {
    en = `${cap(wd.w)}! It's "${wd.c}". ${wd.unit === 0 ? 'It is a fruit.' : 'It is an animal.'} Can you say ${wd.w} three times?`;
    zh = `${wd.e} ${wd.w} 是「${wd.c}」的意思。大声读三遍：${wd.w}，${wd.w}，${wd.w}！`;
  } else {
    const rule = CHAT_RULES.find(r => r.re.test(low) || r.re.test(text));
    if (rule) { en = rule.en; zh = rule.zh; }
    else if (role.id === 'assistant') { en = "I'm not sure about this one. Let's ask Miss Li!"; zh = '这个我还不确定，问问 Miss Li 吧'; }
    else if (/[\u4e00-\u9fa5]/.test(text)) { en = "That's interesting! Can you try saying it in English?"; zh = '真有意思！试着用英语说说看吧，说错了也没关系哦。'; }
    else if (/[a-z]{2,}/i.test(low)) { en = 'Wow, you can speak English! I like talking with you. Tell me more!'; zh = '哇，你会用英语表达啦！我喜欢和你聊天，再多说一点吧！'; }
    else { en = 'Hmm, let me think... Can you say a little more?'; zh = '嗯…再跟我说一点点吧，我在认真听哦。'; }
  }
  if (role.id === 'pet') zh = '喵～ ' + zh;
  else if (role.id === 'assistant') zh = '🤖 ' + zh;
  else if (role.id === 'teacher') { en = 'Good try! ' + en; zh = zh + '（小提示：大声跟读，记得更牢哦）'; }
  else if (role.id === 'classmate') { en = 'Me too! ' + en; }
  return { en, zh };
}
const GROUP_ROLE = { id: 'group', name: '公共公聊', emoji: '👥', sub: 'Momo、AI 答疑助手、Amy、Miss Li 都在群里' };
const CHAT_FOLLOWS = {
  pet: [{ en: 'Meow~ I like it too! Tell me more!', zh: '喵～我也喜欢！再多说一点吧！' }],
  assistant: [{ en: 'Nice! Can you make a full sentence with it?', zh: '不错！你能用它造一个完整的句子吗？' }],
  classmate: [{ en: 'Me too! Let’s practice it together!', zh: '我也是！我们一起练一练吧！' }],
  teacher: [{ en: 'Good job! Read it aloud once more.', zh: '做得好！再大声读一遍。' }]
};
const CHAT_HEADS = {
  pet: ['AI 语伴 Momo', '专属私聊 · 用英语聊天，遇见更好的自己！'],
  assistant: ['AI 答疑助手', '专属私聊 · 不会的题，问我'],
  classmate: ['同学 Amy', '专属私聊 · 一起来练句型吧'],
  teacher: ['老师 Miss Li', '专属私聊 · 跟我读，给你打分'],
  group: ['公共公聊', '四个小伙伴都在群里，一起聊英语吧！']
};
function chatList(rid) {
  if (!st.chats) st.chats = {};
  if (!st.chats[rid] || !st.chats[rid].length) {
    const d = defaults();
    st.chats[rid] = rid === 'group' ? d.chats.group.slice() : d.chats.pet.slice().map(m => ({ ...m, who: rid, avatarImg: rid === 'pet' ? activePetDef().img : '', avatarEmoji: rid === 'pet' ? '' : (CHAT_ROLES.find(r => r.id === rid) || {}).emoji }));
    if (rid !== 'group') {
      const r = CHAT_ROLES.find(x => x.id === rid); if (r) {
        const greets = {
          assistant: ["Hi! I'm your AI helper. Ask me anything about English!", '你好！我是 AI 答疑助手，有不会的题都可以问我。'],
          classmate: ["Hey! I'm Amy. Let's practice English together!", '嗨！我是 Amy，我们一起练英语吧！'],
          teacher: ["Good morning! I'm Miss Li. Read after me, and I'll help you.", '早上好！我是 Miss Li，跟我读，我来帮你。']
        }[rid];
        if (greets) st.chats[rid] = [{ role: 'pet', who: rid, en: greets[0], zh: greets[1], avatarEmoji: r.emoji, at: 0 }];
      }
    }
    save();
  }
  return st.chats[rid];
}
function sendChat(raw, fixedRequestId) {
  const t = (raw || '').trim(); if (!t) return;
  const rid = st.chatRole || 'pet';
  const role = CHAT_ROLES.find(r => r.id === rid) || CHAT_ROLES[0];
  const isGroup = rid === 'group';
  const requestId = fixedRequestId || (crypto.randomUUID ? crypto.randomUUID() : 'rq-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8));
  const list = chatList(rid);
  const history = list.filter(m => m && (m.role === 'me' || m.role === 'pet') && m.en).slice(-16).map(m => ({ role: m.role === 'me' ? 'user' : 'assistant', text: String(m.en).slice(0, 200), zh: String(m.zh || '').slice(0, 200) }));
  list.push({ role: 'me', en: t, at: Date.now(), requestId });
  if (list.length > 60) st.chats[rid] = list.slice(-60);
  save(); render();
  const slot = $('#typingSlot');
  if (slot) slot.innerHTML = `<div class="bubble-row"><div class="b-ava">${isGroup ? '👥' : roleAvatarHtml(role)}</div><div class="bubble" style="background:#fff"><span class="typing">${isGroup ? '小伙伴们正在输入' : 'Thinking'}<i></i><i></i><i></i></span></div></div>`;
  scrollChat();

  const done = (reply, meta) => {
    const cur = chatList(rid);
    if (isGroup) {
      // 公聊：本次用户消息只计 1 次 AI 对话；首位由受控回复接话，避免多角色重复计次与未校验文案
      cur.push({ role: 'pet', who: 'pet', name: activePetDef().name, en: reply.en, zh: reply.zh, fb: meta.isFallback, src: meta.source, avatarImg: activePetDef().img, avatarEmoji: '', at: Date.now() });
    } else {
      cur.push({ role: 'pet', who: role.id, en: reply.en, zh: reply.zh, fb: meta.isFallback, src: meta.source, avatarImg: role.id === 'pet' ? activePetDef().img : '', avatarEmoji: role.id === 'pet' ? '' : role.emoji, at: Date.now() });
    }
    if (cur.length > 60) st.chats[rid] = cur.slice(-60);
    save();
    if (state.view === 'chat' && (st.chatRole || 'pet') === rid) { render(); scrollChat(); }
    else toast(isGroup ? '👥 公共公聊有新消息' : `💬 ${CHAT_HEADS[rid] ? CHAT_HEADS[rid][0] : '语伴'} 回复了你`);
  };

  if (window.PetCore) {
    PetCore.chat({ role: isGroup ? 'group' : rid, text: t, requestId, history })
      .then(res => done({ en: res.en || (res.reply && res.reply.en) || 'Hello!', zh: res.zh || (res.reply && res.reply.zh) || '' }, res))
      .catch(() => {
        const r = PetCore.localAIReply(isGroup ? 'group' : rid, t, { history });
        done({ en: r.en, zh: r.zh }, r);
      });
  } else {
    const reply = generateReply(role, t);
    setTimeout(() => done(reply, { isFallback: false, source: 'local-legacy' }), 260);
  }
}

/* ---------- 家长设置 / 5-22 到点提醒 ---------- */
function saveParentSettings() {
  openParentVerify('修改家长设置需要家长验证', function () { applyParentSettings(); });
}
function applyParentSettings() {
  const d = state.parentDraft || { ...st.parent };
  st.parent = { ...st.parent, limit: d.limit, remind: d.remind, sound: d.sound };
  try {
    localStorage.setItem('petSound0', d.sound ? 'on' : 'off');
    localStorage.setItem('petSound1', d.sound ? 'on' : 'off');
    window.dispatchEvent(new CustomEvent('pet-sound-change'));
  } catch (e) { }
  save(); state.parentDraft = null; toast('已保存家长设置');
  if (d.sound) { try { document.dispatchEvent(new Event('pet-correct')); } catch (e) { } }
  render();
}
function isRestLocked() {
  ensureDay();
  return !!(st.parent && st.parent.restLocked);
}
function guardGameEntry(actionFn) {
  if (!isRestLocked()) return true;
  openParentVerify('休息锁定中：重开学习闯关需家长验证', function () {
    st.parent.restLocked = false;
    st.parent.restLockedAt = 0;
    save();
    if (typeof actionFn === 'function') actionFn();
  });
  return false;
}
window.petRestGuard = guardGameEntry;

function openParentVerify(reason, onPass) {
  const a = rnd(7, 19), b = rnd(4, 15);
  state.parentVerifyAns = a + b;
  state.parentVerifyReason = reason || '请家长验证';
  state.parentVerifyCb = typeof onPass === 'function' ? onPass : null;
  state.parentVerifyOpen = true;
  state.restModalOpen = false;
  openModal(`
    <h3>家长验证</h3>
    <p class="muted small" style="margin-bottom:10px">${esc(state.parentVerifyReason)}</p>
    <div class="parent-verify-box" style="background:#fff6eb;border-radius:14px;padding:14px;margin-bottom:12px">
      <div id="parentVerifyQ" style="font-size:22px;font-weight:800;text-align:center;margin-bottom:10px">${a} + ${b} = ?</div>
      <input id="parentVerifyInput" type="number" inputmode="numeric" placeholder="请输入答案" autocomplete="off"
        style="width:100%;box-sizing:border-box;min-width:0;font-size:20px;padding:10px;border-radius:10px;border:2px solid #f0c89a;text-align:center">
      <p id="parentVerifyErr" class="small" style="color:#d43d2a;margin:8px 0 0;min-height:18px"></p>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" data-act="modalClose">取消</button>
      <button class="btn btn-primary" data-act="parentVerifyOk">确认验证</button>
    </div>`);
  setTimeout(() => { const i = $('#parentVerifyInput'); if (i) i.focus(); }, 60);
}
function submitParentVerify() {
  const input = $('#parentVerifyInput');
  const v = input ? Number(input.value) : NaN;
  if (!input || input.value.trim() === '' || !Number.isFinite(v) || Math.round(v) !== state.parentVerifyAns) {
    const err = $('#parentVerifyErr');
    if (err) err.textContent = '答案不正确，请家长重新输入（解锁未生效）';
    if (input) { input.value = ''; input.focus(); }
    return;
  }
  const cb = state.parentVerifyCb;
  closeModal();
  toast('家长验证通过');
  if (cb) cb();
}
function parentUnlockRestFlow() {
  openParentVerify('家长确认解除休息锁', function () {
    st.parent.restLocked = false;
    st.parent.restLockedAt = 0;
    save();
    render();
    toast('休息锁已由家长解除，可以开始学习啦');
  });
}
function lockBannerHtml() {
  if (!isRestLocked()) return '';
  const since = st.parent.restLockedAt ? new Date(st.parent.restLockedAt) : new Date();
  const hh = String(since.getHours()).padStart(2, '0') + ':' + String(since.getMinutes()).padStart(2, '0');
  return `<div class="card" style="margin:8px 0 10px;border:2px solid #f5a35c;background:linear-gradient(135deg,#fff7e8,#ffe9d4)">
    <div class="row" style="margin:0;align-items:center">
      <div class="grow"><b>休息锁定中（自 ${hh} 起）</b><p class="small muted" style="margin:4px 0 0">本应用内闯关已暂停；重开游戏需家长算术题验证，孩子无法自行绕开。</p></div>
      <button class="btn small" data-act="parentUnlockRest" style="flex:none">家长解锁</button>
    </div>
  </div>`;
}

function snoozeUsedToday() {
  const today = dateKey();
  return st.parent.snoozeDate === today ? (st.parent.snoozeCount || 1) : 0;
}
function checkRest() {
  if (state.restModalOpen || state.parentVerifyOpen || !st.child.name) return;
  if (isRestLocked()) return;
  const p = st.parent; if (!p.remind) return;
  ensureDay();
  const today = dateKey();
  if (p.restDoneDate === today) return;
  if (st.usage.studySeconds < p.limit * 60) return;
  if (p.snoozeUntil && Date.now() < p.snoozeUntil) return;
  const usedSnooze = snoozeUsedToday();
  const canSnooze = usedSnooze < 2;
  const mins = Math.max(1, Math.round(st.usage.studySeconds / 60));
  state.restModalOpen = true;
  openModal(`<button class="close-btn" data-act="restOk" aria-label="关闭">${icon('ic_close')}</button>
    <img class="rest-ill" src="${activePetDef().img}" alt="">
    <h3>该休息啦</h3>
    <p>今天已经学了 ${mins} 分钟，眼睛也要放假哦</p>
    <p class="small muted">“休息一下”后本应用内闯关会锁定，重开需家长验证。</p>
    <div class="modal-actions single" style="flex-direction:column;gap:8px">
      ${canSnooze ? `<button class="btn ghost" data-act="restSnooze">再学 5 分钟（需家长验证，今日剩 ${2 - usedSnooze} 次）</button>` : ''}
      <button class="btn btn-primary" data-act="restOk">休息一下</button>
    </div>`);
}
function restOk() {
  const today = dateKey();
  st.parent.restLocked = true;
  st.parent.restLockedAt = Date.now();
  st.parent.restDoneDate = today;
  st.usage.pausedDate = today;
  st.parent.snoozeUntil = 0;
  save();
  state.restModalOpen = false;
  closeModal();
  state.history = []; state.view = 'home'; render(); window.scrollTo(0, 0);
  toast('已进入休息锁定：本应用内闯关需家长验证后才能重开');
}
function restSnooze() {
  const used = snoozeUsedToday();
  if (used >= 2) { toast('今天“再学 5 分钟”已用完，请休息一下'); return; }
  openParentVerify('“再学 5 分钟”需要家长确认', function () {
    st.parent.snoozeDate = dateKey();
    st.parent.snoozeCount = used + 1;
    st.parent.snoozeUntil = Date.now() + 5 * 60 * 1000;
    save();
    closeModal();
    toast('家长已确认，再学 5 分钟');
  });
}


/* ---------- 错题复习 ---------- */
let review = null;
function startReview(word = null) {
  let list = wrongList().filter(x => !x.gameOnly);
  if (word) list = list.filter(x => x.w === word);
  if (!list.length) { toast(word ? '还没有可复习的单词错题哦' : '错题需要去游戏里重练哦，点右侧「去重练」'); return; }
  list = shuffleArr(list).map(x => ({ ...x, correct: x.letter ? String(x.w).toUpperCase() : x.c }));
  review = { list, idx: 0, right: 0, wrong: 0, picked: null, start: Date.now(), answers: [] };
  go('review');
}
function markRight(q) {
  const gd = gameData();
  if (q.letter) { if (gd.wrong) delete gd.wrong[q.key]; delete st.wrongCounts[q.key]; }
  else { if (gd.wrong) delete gd.wrong[q.w]; delete st.wrongCounts[q.w]; }
  saveGameData(gd); save();
}
function reviewPick(opt) {
  if (!review || review.picked) return;
  const q = review.list[review.idx]; review.picked = opt;
  review.answers = review.answers || [];
  review.answers.push({ questionId: 'rv-' + review.idx, knowledgeId: q.letter ? q.key : q.w, word: q.letter ? q.key : q.w, letter: !!q.letter, c: q.c, e: q.e, unit: q.unit || 0, actor: 'child', firstCorrect: opt === q.correct, finalCorrect: opt === q.correct });
  if (opt === q.correct) { review.right++; markRight(q); }
  else {
    review.wrong++; const k = q.letter ? q.key : q.w; st.wrongCounts[k] = (st.wrongCounts[k] || 0) + 1; save();
  }
  render();
}
function reviewNext() {
  if (!review) return;
  review.idx++; review.picked = null;
  if (review.idx >= review.list.length) { finishReview(); return; }
  render(); window.scrollTo(0, 0);
}
function finishReview() {
  const r = review; if (!r) { go('wrong'); return; }
  const secs = Math.max(1, Math.round((Date.now() - r.start) / 1000));
  ensureDay(); const d = dayEntry(); d.questions += r.list.length; d.correct += r.right; d.seconds += secs;
  st.usage.studySeconds += secs;
  // X06：复习不占收益上限、不发金币经验，统一交公共规则更新错题复习状态
  if (window.PetCore) PetCore.settleReview(r.answers || [], secs);
  st.reviewCount = (st.reviewCount || 0) + 1;
  review = null; save(); autoClaimTasks(); checkEgg(); checkBadges();
  openModal(`<div style="font-size:42px;line-height:1.2">🎉</div><h3>复习完成！</h3>
    <p>答对 ${r.right} / ${r.list.length} 题，已更新错题复习状态（复习不发放金币和经验哦）</p>
    <div class="modal-actions single"><button class="btn btn-primary" data-act="reviewDone">太棒啦</button></div>`);
}
function reviewDone() { closeModal(); state.history = []; state.view = 'wrong'; render(); window.scrollTo(0, 0); checkRest(); }

/* ---------- 游戏页联动 ---------- */
function gotoQuiz() {
  if (!guardGameEntry(function () { gotoQuiz(); })) return;
  state.history = []; state.view = 'game'; render(); window.scrollTo(0, 0);
  try { window.prepare(2); } catch (e) { }
}
function onGameResult(e) {
  const r = e.detail || {};
  if (!st.child.name) return;
  ensureDay();
  st.coins += r.coins || 0; st.xp += r.xp || 0;
  const d = dayEntry(); d.questions += r.total || 0; d.correct += r.correct || 0; d.seconds += r.seconds || 0;
  st.usage.studySeconds += r.seconds || 0;
  st.mood = Math.min(100, st.mood + 5); st.intimacy = Math.min(100, st.intimacy + 2);
  if (Array.isArray(r.answers)) {
    for (const a of r.answers) { if (a && !a.first) { const k = a.w || a.text || a.question; if (k) st.wrongCounts[k] = (st.wrongCounts[k] || 0) + 1; } }
  }
  save();
  autoClaimTasks(); checkEgg(); checkBadges();
  checkRest();
}

/* =========================================================
   视图渲染
   ========================================================= */
function subhead(title) {
  return `<div class="nav-head"><button class="icon-btn" data-act="back" aria-label="返回">${icon('ic_back')}</button><div class="nav-title">${title}</div><span class="spacer"></span></div>`;
}

/* ---------- 5-01 启动 · 建档 ---------- */
function viewOnboarding() {
  const ob = state.onboard; const ok = ob.name.trim().length > 0;
  return `<div class="ob-brand"><h1>萌宠英语乐园</h1><p>一起快乐学英语吧</p></div>
  <img class="ob-egg" src="assets/egg_cat.png" alt="蛋里的小猫">
  <div class="ob-form">
    <div class="ob-input">${icon('nav_me')}<input id="obName" maxlength="10" placeholder="给自己起个名字" value="${esc(ob.name)}" autocomplete="off"></div>
    <div class="ob-grades">${[[1, '🐣', '一年级'], [2, '🐱', '二年级'], [3, '🐶', '三年级']].map(([g, e, t]) => `<button class="ob-grade ${ob.grade === g ? 'on' : ''}" data-act="obGrade" data-arg="${g}">${e} ${t}</button>`).join('')}</div>
    <button class="btn btn-primary ob-submit" data-act="obSubmit" ${ok ? '' : 'disabled'}>开始学习 ›</button>
    <div class="ob-foot">${icon('ic_lock')}不用注册，数据保存在本机 <span style="color:#FF8F8F">❤</span></div>
  </div>`;
}

/* ---------- 5-02 首页 · 蛋期（D1-D3 蛋壳裂纹，签到满 3 天破壳） ---------- */
const EGG_IMGS = ['assets/v5/egg/egg_d1.png', 'assets/v5/egg/egg_d2.png', 'assets/v5/egg/egg_d3.png'];
function eggStage() { return Math.max(1, Math.min(3, st.egg.day || 1)); }
function viewHomeEgg() {
  const stage = eggStage(); const left = Math.max(0, 3 - (st.egg.day || 1));
  const signed = signedToday(); const dayN = signed ? (st.signin.count || 1) : nextSignDay();
  const examDone = st.exam && st.exam.date === dateKey() && st.exam.done;
  let unclaimed = 0; try { unclaimed = taskStates().filter(t => t.done && !t.claimed).length; } catch (e) { }
  const dots = [1, 2, 3].map(i => `<i class="${i < (st.signin.count || 0) + (signed ? 1 : 1) ? '' : ''} ${i <= Math.min(3, st.egg.day) ? 'on' : ''}"></i>`).join('');
  const segs = [1, 2, 3].map(i => `<i class="${i <= stage ? 'on' : ''}"></i>`).join('');
  return `
  <div class="home-top">
    <div class="signin-bar egg-sign ${signed ? 'done' : ''}" role="button" tabindex="0" data-act="openSignin" aria-label="签到">
      <span class="cal">${icon('ic_check')}</span>
      <span class="sb-text"><b>${signed ? '连续签到' : '签到领金币'}</b><small>${signed ? `第${st.egg.day}天` : `第${dayN}天`}</small></span>
      <span class="egg-dots">${dots}</span>
      ${signed ? '' : `<button class="sb-btn" data-act="openSignin">签到</button>`}
    </div>
    <div class="coin-pill"><span class="coin-ico">${icon('ic_star')}</span>${st.coins}<button class="plus" data-act="goShop" aria-label="金币商店">+</button></div>
  </div>
  <div class="home-greet">
    <h2>Hi，<span>${esc(st.child.name)}</span><em class="h2-heart">❤</em></h2>
    <p>一起快乐学英语吧！💚</p>
    <div class="greet-bubble">每天进步<br>一点点！</div>
  </div>
  <button class="egg-scene" data-act="eggTap" aria-label="蛋宝宝">
    <img class="egg-img" src="${EGG_IMGS[stage - 1]}" alt="第${stage}天的蛋宝宝">
    <span class="egg-hint">再签到 ${left} 天就孵出来啦</span>
  </button>
  <div class="egg-growth">
    <div class="eg-top"><b>成长进度 <em>${stage}/3</em></b></div>
    <div class="egg-bar">${segs}</div>
  </div>
  <div class="fn-row">
    <button class="fn-card" data-act="openSignin"><span class="fn-top"><b>每日签到</b><small>${signed ? '今日已签' : '点我去签到'}</small></span><span class="fn-ico">📅</span></button>
    <button class="fn-card" data-act="goShop"><span class="fn-top"><b>金币商店</b><small>赚取更多金币</small></span><span class="fn-ico">🪙</span></button>
    <button class="fn-card" data-act="goTask">${unclaimed ? `<i class="fn-dot">${unclaimed}</i>` : ''}<span class="fn-top"><b>每日任务</b><small>完成任务领奖励</small></span><span class="fn-ico">📋</span></button>
    <button class="fn-card" data-act="goExam"><span class="fn-top"><b>每日考试</b><small>&nbsp;</small></span><span class="fn-ico">📄<em class="fn-tag">${examDone ? '今日已考' : '今日未考'}</em></span></button>
  </div>
  <button class="week-bar" data-act="goExamWeek"><span>📅</span><b>每周考试</b><em>· 周六 9 点开考</em><span class="wk-go">›</span></button>
  <div class="home-cta egg-cta">
    <button class="btn btn-primary" data-act="goGames">开始闯关</button>
  </div>
  <div class="egg-tip">蛋没孵出来也能先玩</div>`;
}

/* ---------- 破壳瞬间（孵化动画首帧 05-03a） ---------- */
function viewHatch() {
  const p = activePetDef();
  return `<div class="hatch-overlay">
    <div class="hatch-rays"></div>
    <div class="hatch-pet"><img src="${p.img}" alt="${p.name}"></div>
    <div class="hatch-shell"></div>
    <div class="hatch-title">破壳啦！</div>
    <div class="hatch-sub">我是 ${p.name}，以后一起快乐学英语吧 ❤</div>
    <button class="btn btn-primary hatch-btn" data-act="hatchDone">带 ${p.name} 回家</button>
    <i class="hf hf1">✨</i><i class="hf hf2">💛</i><i class="hf hf3">⭐</i><i class="hf hf4">✨</i><i class="hf hf5">❤</i><i class="hf hf6">⭐</i>
  </div>`;
}

/* ---------- 商店装饰：戴帽子 / 星星地毯 / 云朵小窝（拥有并佩戴后生效） ---------- */
function decorOn(id) { return !!(st.decor && st.decor[id] && (st.inventory[id] || 0) > 0); }
function shopItem(id) { return SHOP_ITEMS.find(x => x.id === id); }
/* 背景装修（按前后层级摆放）：盆栽 / 挂灯 / 地毯 / 小窝 */
function petDecorHtml() {
  return ['plant', 'lamp', 'rug', 'nest'].filter(decorOn).map(n => { const it = shopItem(n); return `<img class="deco-${n}" src="${it.img}" alt="${it.name}">`; }).join('');
}
/* 宠物穿戴：眼镜、围巾、头饰（帽子/蝴蝶结/皇冠三选一） */
function petAccessoryHtml() {
  return ['glasses', 'scarf', 'hat', 'bow', 'crown'].filter(decorOn).map(n => {
    const it = shopItem(n); const cls = it.slot === 'head' ? `acc-head acc-${n}` : `acc-${n}`;
    return `<img class="pet-acc ${cls}" src="${it.img}" alt="${it.name}">`;
  }).join('');
}

/* ---------- 5-03 首页养成（V5：宠物场景 + 等级卡 + 状态环 + 四张功能卡 + 每周考试 + 开始闯关） ---------- */
function viewHome() {
  if (!st.egg.hatched) return viewHomeEgg();
  if (st.egg.justHatched) return viewHatch();
  const p = activePetDef(); const lv = levelOf(st.xp), exp = xpInLevel(st.xp), pct = Math.round(exp / 5);
  const signed = signedToday(); const dayN = signed ? (st.signin.count || 1) : nextSignDay();
  const examDone = st.exam && st.exam.date === dateKey() && st.exam.done;
  let unclaimed = 0; try { unclaimed = taskStates().filter(t => t.done && !t.claimed).length; } catch (e) { }
  return `
  <div class="home-top">
    <div class="signin-bar ${signed ? 'done' : ''}" role="button" tabindex="0" data-act="openSignin" aria-label="签到领金币">
      <span class="cal">${icon('ic_check')}</span>
      <span class="sb-text">${signed ? '<b>今天签过啦，<br>明天再来</b>' : `<b>签到领金币</b><small>第${dayN}天</small>`}</span>
      ${signed ? '' : `<button class="sb-btn" data-act="openSignin">签到</button>`}
    </div>
    <div class="coin-pill"><span class="coin-ico">${icon('ic_star')}</span>${st.coins}<button class="plus" data-act="goShop" aria-label="金币商店">+</button></div>
  </div>
  <div class="home-greet">
    <h2>Hi，<span>${esc(st.child.name)}</span><em class="h2-heart">❤</em></h2>
    <p>一起快乐学英语吧！💚</p>
    <div class="greet-bubble">每天进步<br>一点点！</div>
  </div>
  <div class="home-scene v5 ${decorOn('rug') ? 'has-rug' : ''} ${decorOn('nest') ? 'has-nest' : ''}">
    <div class="home-sign">今天也要<br>加油哦！<br>❤</div>
    <div class="home-pet-wrap">
      ${petDecorHtml()}
      <button class="home-pet" data-act="openPetSheet" aria-label="${p.name}的状态"><span class="pet-box pet-${p.id}"><img class="pet-img" src="${p.img}" alt="${p.name}">${petAccessoryHtml()}</span></button>
    </div>
  </div>
  <button class="home-level" data-act="openPetSheet" aria-label="等级卡">
    <span class="lv">Lv.${lv}</span>
    <span class="lv-mid"><b>${p.name}</b><span class="progress"><i style="width:${pct}%"></i><em>${pct}%</em></span></span>
    <span class="lv-right"><span class="coin-row">${icon('ic_coin')}${st.coins}</span><span style="display:block">${exp}/500</span></span>
  </button>
  <div class="home-rings">
    <button class="ring-wrap" data-act="openPetSheet" aria-label="开心值 ${st.mood}%">${ringHtml(78, st.mood, '#FF8A5B', '开心值', '❤️', 8)}</button>
    <button class="ring-wrap" data-act="openPetSheet" aria-label="饱食度 ${st.hunger}%">${ringHtml(78, st.hunger, '#7ED957', '饱食度', '🥣', 8)}</button>
  </div>
  <div class="fn-row">
    <button class="fn-card" data-act="openSignin"><span class="fn-top"><b>每日签到</b><small>${signed ? '今日已签' : '点我去签到'}</small></span><span class="fn-ico">📅</span></button>
    <button class="fn-card" data-act="goShop"><span class="fn-top"><b>金币商店</b><small>赚取更多金币</small></span><span class="fn-ico">🪙</span></button>
    <button class="fn-card" data-act="goTask">${unclaimed ? `<i class="fn-dot">${unclaimed}</i>` : ''}<span class="fn-top"><b>每日任务</b><small>完成任务领奖励</small></span><span class="fn-ico">📋</span></button>
    <button class="fn-card" data-act="goExam"><span class="fn-top"><b>每日考试</b><small>&nbsp;</small></span><span class="fn-ico">📄<em class="fn-tag">${examDone ? '今日已考' : '今日未考'}</em></span></button>
  </div>
  <button class="week-bar" data-act="goExamWeek"><span>📅</span><b>每周考试</b><em>· 周六 9 点开考</em><span class="wk-go">›</span></button>
  <div class="home-cta">
    <button class="btn btn-primary" data-act="goGames">⭐ 开始闯关 <span class="go">›</span></button>
  </div>`;
}

/* ---------- 5-18 伙伴乐园 · 蛋期（还没孵出来，先看蛋） ---------- */
function viewPartnerEgg() {
  const stage = eggStage(); const left = Math.max(0, 3 - (st.egg.day || 1));
  return `<div class="page-title pv5"><h1>伙伴乐园</h1><p>和小伙伴说两句英语吧</p></div>
  <div class="pc-panel partner-egg">
    <img class="egg-img sm" src="${EGG_IMGS[stage - 1]}" alt="蛋宝宝">
    <div class="pe-title">蛋宝宝还在孵化中…</div>
    <div class="pe-sub">再连续签到 <b>${left}</b> 天就能破壳啦，破壳后就能和它一起玩、一起聊天哦～</div>
    <button class="btn btn-primary pe-btn" data-act="openSignin">${signedToday() ? '今天已签到，明天再来' : '去签到'}</button>
  </div>
  <div class="pc-panel roles-panel">
    <div class="fav-head roles"><b>角色练习 ❤️</b></div>
    <div class="role-list">
      ${CHAT_ROLES.map((r, i) => `<button class="role-card r${i}" data-act="goChatRole" data-arg="${r.id}"><span class="rc-ava"><span class="rc-emo">${r.emoji}</span></span><span class="rc-text"><b>${({ pet: 'AI 语伴 Momo', assistant: 'AI 答疑助手', classmate: '同学 Amy', teacher: '老师 Miss Li' })[r.id]}</b><small>${r.sub}</small></span><span class="rc-go">›</span></button>`).join('')}
      <button class="role-card r4" data-act="goChatRole" data-arg="group"><span class="rc-ava"><span class="rc-emo">👥</span></span><span class="rc-text"><b>公共公聊</b><small>四个小伙伴都在群里，一起聊！</small></span><span class="rc-btn blue">进公聊 →</span></button>
    </div>
  </div>
  <div class="safe-bar">🛡️ 对话内容会经过词库校验，安全可控</div>`;
}

/* ---------- 5-18 伙伴乐园（V5 + 表情互动 / 装饰 / 多个私聊界面 + 公共公聊） ---------- */
function viewPartner() {
  if (!st.egg.hatched) return viewPartnerEgg();
  const p = activePetDef(); const lv = levelOf(st.xp);
  const ownedCount = PET_DEFS.filter(d => st.ownedPets.includes(d.id)).length;
  const mini = PET_DEFS.map(d => {
    const owned = st.ownedPets.includes(d.id), active = st.activePet === d.id;
    return `<button class="pm5 ${active ? 'active' : ''} ${owned ? '' : 'locked'}" data-act="${owned ? 'switchPet' : 'goPets'}" data-arg="${d.id}" aria-label="${d.name}${owned ? '' : '（未解锁）'}">
      <span class="pm5-img"><img src="${d.img}" alt="${d.name}">${owned ? '' : `<span class="pm5-lock">${icon('ic_lock')}</span>`}</span>
      <span class="pm5-name">${owned ? d.name : '未解锁'}</span>
    </button>`;
  }).join('');
  const roleNames = { pet: ['AI 语伴 Momo', '今天想聊点什么？'], assistant: ['AI 答疑助手', '不会的题，问我'], classmate: ['同学 Amy', '一起来练句型吧'], teacher: ['老师 Miss Li', '跟我读，给你打分'] };
  const roles = CHAT_ROLES.map((r, i) => `<button class="role-card r${i}" data-act="goChatRole" data-arg="${r.id}">
    <span class="rc-ava">${r.id === 'pet' ? `<img src="${p.img}" alt="">` : `<span class="rc-emo">${r.emoji}</span>`}</span>
    <span class="rc-text"><b>${roleNames[r.id][0]}</b><small>${roleNames[r.id][1]}</small></span>
    ${i === 0 ? '<span class="rc-btn orange">开始聊天 →</span>' : i === 1 ? '<span class="rc-btn blue">问一问 →</span>' : '<span class="rc-go">›</span>'}
  </button>`).join('');
  const groupCard = `<button class="role-card r4" data-act="goChatRole" data-arg="group"><span class="rc-ava"><span class="rc-emo">👥</span></span><span class="rc-text"><b>公共公聊</b><small>四个小伙伴都在群里，一起聊！</small></span><span class="rc-btn blue">进公聊 →</span></button>`;
  const anim = state.petAnim ? ` ${state.petAnim}` : '';
  const say = state.petSay ? `<div class="pet-say">${esc(state.petSay)}</div>` : '';
  const emo = state.petEmoji ? `<div class="pet-reaction">${state.petEmoji}</div>` : '';
  const decorCls = `${decorOn('rug') ? 'has-rug' : ''} ${decorOn('nest') ? 'has-nest' : ''}`;
  return `<div class="page-title pv5"><h1>伙伴乐园</h1><p>和小伙伴说两句英语吧</p></div>
  <section class="partner-card v5 ${anim}">
    <div class="pc-info"><div class="pc-name">${p.name}<span class="pc-lv">Lv.${lv}</span></div><div class="pc-tags">${p.tags.join(' · ')}</div></div>
    <div class="pc-stage ${decorCls}">
      ${petDecorHtml()}
      <div class="pet-box pet-${p.id}${anim}"><img class="pc-pet" src="${p.img}" alt="${p.name}">${petAccessoryHtml()}</div>
      ${emo}
      ${say}
      <div class="fx-layer" id="fxLayer"></div>
    </div>
    <div class="pc-feeds"><span class="feed-b">开心值+5</span><span class="feed-b green">饱食度+10</span></div>
    <button class="pc-decor-link" data-act="goShop">🎀 装扮 · 去商店 ›</button>
    <div class="pc-tools v5">
      <button class="pc-tool" data-act="quickFeed" aria-label="喂食">🐟<small>喂食</small></button>
      <button class="pc-tool" data-act="petTouch" aria-label="摸摸">✋<small>摸摸</small></button>
      <button class="pc-tool" data-act="goChat" aria-label="说话">💬<small>说话</small></button>
    </div>
  </section>
  <div class="pc-panel pets-panel">
    <div class="fav-head"><b>我的宠物 · ${ownedCount}/9 ❤️</b><button data-go="pets">全部 ›</button></div>
    <div class="pet-grid v5">${mini}</div>
  </div>
  <div class="pc-panel roles-panel">
    <div class="fav-head roles"><b>角色练习 ❤️</b></div>
    <div class="role-list">${roles}${groupCard}</div>
  </div>
  <div class="safe-bar">🛡️ 对话内容会经过词库校验，安全可控</div>`;
}

/* ---------- 5-29 宠物选择（V5：九宫格 3×3，已解锁彩色，未解锁置灰加锁并只写解锁条件） ---------- */
function viewPets() {
  const ownedCount = PET_DEFS.filter(d => st.ownedPets.includes(d.id)).length;
  const cards = PET_DEFS.map(d => {
    const owned = st.ownedPets.includes(d.id), active = st.activePet === d.id;
    return `<button class="pet-card v5 ${active ? 'active' : ''} ${owned ? '' : 'locked'}" data-act="${owned ? 'choosePet' : 'lockedPet'}" data-arg="${d.id}" aria-label="${d.name}${owned ? '' : '（' + d.cond + '）'}">
      <span class="pk-img"><img src="${d.img}" alt="${d.name}"></span>
      ${owned ? (active ? '<span class="pk-badge">使用中</span>' : '') : `<span class="pk-lock">${icon('ic_lock')}</span>`}
      <div class="pk-name">❤ ${d.name} ❤</div>
      <div class="pk-sub">${owned ? `· ${d.tags.join(' · ')} ·` : `· ${d.cond} ·`}</div>
    </button>`;
  }).join('');
  return `<div class="pets-top"><button class="icon-btn round orange" data-act="back" aria-label="返回">${icon('ic_back')}</button><div class="unlock-chip">🔒 已解锁 ${ownedCount}/9</div></div>
  <div class="pets-title v5"><h1>选择我的伙伴</h1><div class="pt-line">★ ❤ ★</div></div>
  <div class="pets-grid v5">${cards}</div>`;
}

/* ---------- 5-15 独立私聊 / 公共公聊（每个角色一个新界面，不再混在一个界面） ---------- */
function viewChat() {
  const rid = st.chatRole || 'pet';
  const isGroup = rid === 'group';
  const role = CHAT_ROLES.find(r => r.id === rid) || CHAT_ROLES[0];
  const head = CHAT_HEADS[rid] || CHAT_HEADS.pet;
  const headAvatar = isGroup ? '<span style="font-size:26px">👥</span>' : (rid === 'pet' ? `<img src="${activePetDef().img}" alt="${role.name}">` : `<span style="font-size:26px">${role.emoji}</span>`);
  const list = chatList(rid);
  if (window.PetCore) PetCore._currentChatRole = rid;
  const msgs = list.map((m, mi) => {
    if (m.role === 'sys') return `<div class="chat-sys">${esc(m.en)}${m.zh ? `<small>${esc(m.zh)}</small>` : ''}</div>`;
    if (m.role === 'me') return `<div class="bubble-row me"><div class="b-ava">🧒</div><div class="bubble"><span class="en">${esc(m.en)}</span></div></div>`;
    const ava = m.avatarImg ? `<img src="${m.avatarImg}" alt="">` : (m.avatarEmoji || '🐱');
    const who = isGroup ? (CHAT_ROLES.find(r => r.id === m.who) || {}) : null;
    const showName = isGroup || m.who === 'assistant' || m.who === 'classmate' || m.who === 'teacher';
    const nm = showName ? `<em class="b-name">${esc(m.name || (who && (who.id === 'pet' ? activePetDef().name : who.name)) || (m.who === 'pet' ? activePetDef().name : (CHAT_ROLES.find(r => r.id === m.who) || {}).name || ''))}</em>` : '';
    return `<div class="bubble-row"><div class="b-ava">${ava}</div><div class="bubble">${nm}<span class="en">${esc(m.en)}</span><button class="b-speak" data-act="speakChat" data-arg="${mi}" aria-label="朗读这条英语">🔊</button>${m.zh ? `<span class="zh">${esc(m.zh)}</span>` : ''}${m.fb ? `<small class="b-note">💡 已学词库内引导回复</small>` : ''}</div></div>`;
  }).join('');
  const chips = isGroup ? ['Hello!', 'My name is…', 'I like…', 'Thank you!']
    : rid === 'pet' ? ['I like…', 'I have…', 'This is…', 'Let’s…']
    : rid === 'assistant' ? ['我不懂…', '怎么说…', '为什么…', '再来一题']
    : rid === 'classmate' ? ['I like…', 'My name is…', 'Let’s play!', 'This is…']
    : ['Read after me', 'Hello!', 'I like…', 'Thank you!'];
  return `<div class="chat-head ${isGroup ? 'grp' : ''}">
    <button class="icon-btn" data-act="back" aria-label="返回">${icon('ic_back')}</button>
    <div class="ch-avatar">${headAvatar}</div>
    <div class="ch-title"><h1>${head[0]}<span class="chat-type ${isGroup ? 'grp' : 'dm'}">${isGroup ? '群聊' : '私聊'}</span></h1><p>${head[1]}</p></div>
  </div>
  ${isGroup ? `<div class="chat-members"><span>${CHAT_ROLES.map(r => r.id === 'pet' ? `<img src="${activePetDef().img}" alt="">` : r.emoji).join('')}</span><em>${activePetDef().name}、AI 答疑助手、Amy、Miss Li 都在群里</em></div>` : ''}
  <div class="chat-scroll" id="chatScroll">${msgs}<div id="typingSlot"></div></div>
  <div class="chat-chips">${chips.map(c => `<button class="chat-chip" data-act="chatChip" data-arg="${c.slice(0, -1)}">${c}</button>`).join('')}</div>
  <div class="chat-compose">
    <input id="chatInput" data-role="${rid}" maxlength="200" placeholder="${isGroup ? '在公共公聊里说点什么…' : 'Type your message...'}" autocomplete="off">
    <button class="mic-btn" data-act="micTap" aria-label="语音输入">${icon('ic_mic')}</button>
    <button class="send-btn" data-act="sendChat" aria-label="发送">${icon('ic_send')}</button>
  </div>
  <div class="mic-hint" id="micHint"></div>`;
}

/* ---------- 5-23 个人中心（V5：删掉每日任务入口，第四格改为宠物图鉴） ---------- */
function viewMe() {
  const p = activePetDef(); const lv = levelOf(st.xp);
  return `<div class="me-head">
    <div class="me-user"><div class="ava"><img src="${p.img}" alt=""></div><div><h2>${esc(st.child.name)}</h2><span class="me-lv">${icon('ic_star')} Lv.${lv}</span></div></div>
    <div class="coin-pill"><span class="coin-ico">${icon('ic_star')}</span>${st.coins}<button class="plus" data-act="goShop" aria-label="金币商店">+</button></div>
  </div>
  <button class="me-partner" data-act="goPetsCard">
    <img src="${p.img}" alt="${p.name}">
    <span class="mp-text"><b>我的伙伴</b><span>陪伴你学习的好伙伴</span><span class="mp-btn">更换伙伴 ›</span></span>
  </button>
  <div class="me-grid">
    <button class="me-tile t1" data-go="stats"><b>学情报告</b><small>查看学习进度</small><span class="emo">📊</span></button>
    <button class="me-tile t2" data-go="wrong"><b>错题本</b><small>记录错题点滴</small><span class="emo">📕</span></button>
    <button class="me-tile t3" data-go="parent"><b>家长设置</b><small>守护成长之路</small><span class="emo">🛡️</span></button>
    <button class="me-tile t4" data-go="pets"><b>宠物图鉴</b><small>解锁九只伙伴</small><span class="emo">🐾</span></button>
  </div>
  <button class="me-badge-card" data-go="badge"><b>成就勋章 · 收集更多荣誉</b><span class="emo">🏆</span></button>
  <div class="me-foot">ⓘ 数据保存在本机</div>`;
}

/* ---------- 5-17 学情周报 ---------- */
function viewStats() {
  const days = weekDays();
  const weekSec = days.reduce((s, d) => s + d.seconds, 0);
  const weekQ = days.reduce((s, d) => s + d.questions, 0), weekC = days.reduce((s, d) => s + d.correct, 0);
  const acc = weekQ ? Math.round(100 * weekC / weekQ) : 0;
  const maxMin = Math.max(1, ...days.map(d => d.minutes));
  const maxVal = Math.max(0, ...days.map(d => d.minutes));
  const bars = days.map(d => {
    const h = d.minutes > 0 ? Math.max(6, Math.round(120 * d.minutes / maxMin)) : 4;
    const isMax = d.minutes > 0 && d.minutes === maxVal;
    return `<div class="bar-col ${d.isToday ? 'today' : ''} ${isMax ? 'max' : ''}"><span class="bar-val">${d.minutes || ''}</span>${isMax ? '<span class="best-tag">最佳</span>' : ''}<div class="bar" style="height:${h}px"></div><span class="bar-lbl">${d.wd}</span></div>`;
  }).join('');
  const weak = weakWords();
  return `<div class="nav-head"><button class="icon-btn" data-act="back" aria-label="返回">${icon('ic_back')}</button><span></span><span class="spacer"></span></div>
  <div class="stats-title"><h1>本周学习报告</h1><p>坚持学习，遇见更好的自己 ❤️</p></div>
  <div class="stat-cards">
    <div class="stat-card s1"><div class="sc-ico">⏰</div><div class="sc-text"><div class="sc-label">学习时长</div><div class="sc-val">${Math.round(weekSec / 60)}<small> 分钟</small></div></div></div>
    <div class="stat-card s2"><div class="sc-ico">📖</div><div class="sc-text"><div class="sc-label">新增词汇</div><div class="sc-val">${studiedWords()}<small> 个</small></div></div></div>
    <div class="stat-card s3"><div class="sc-ico">🎯</div><div class="sc-text"><div class="sc-label">正确率</div><div class="sc-val">${acc}<small>%</small></div></div></div>
  </div>
  <section class="card" style="margin-top:12px">
    <div class="chart-head"><b>📊 每日学习时长</b><small>单位：分钟</small></div>
    <div class="bars">${bars}</div>
  </section>
  <section class="card" style="margin-top:12px">
    <div class="chart-head"><b>⚠️ 薄弱单词</b><small>多加练习，记得更牢！</small></div>
    ${weak.length ? `<div class="weak-list">${weak.map(w => `<span class="weak-chip"><span class="wc-e">${w.e || '📘'}</span><span><b>${esc(w.w)}</b><small>${esc(w.c)}</small></span></span>`).join('')}</div>` : '<p class="muted" style="margin-top:8px">还没有薄弱单词，继续保持哦！</p>'}
  </section>
  <div style="text-align:center;margin-top:10px"><button class="btn-link" data-go="parent">设置每日时长 ›</button></div>
  <p style="text-align:center;font-size:12px;color:#8B8077;margin-top:6px">—— 每天进步一点点 ——</p>`;
}

/* ---------- 5-18 错题本 / 07-01 空态 ---------- */
function viewWrong() {
  const all = wrongList();
  const head = `<div class="wrong-head">
    <div class="wh-top"><button class="icon-btn" data-act="back" aria-label="返回">${icon('ic_back')}</button><h1>我的错题本</h1><span class="wh-count">共 ${all.length} 个</span></div>
    <p>每一次复习，都是进步的小脚印！⭐</p>
  </div>`;
  if (!all.length) {
    return `${head}<div class="wrong-empty">
      <div class="we-img"><img src="${activePetDef().img}" alt=""></div>
      <h2>还没有错题，真厉害！</h2>
      <p>答错的题会自动出现在这里</p>
      <button class="btn btn-primary" data-act="goGames">去玩一局</button>
    </div>`;
  }
  const groups = [{ key: 0, cls: 'fruits', label: 'Unit 2 水果 Fruits' }, { key: 1, cls: 'animals', label: 'Unit 3 动物 Animals' }, { key: -1, cls: 'letters', label: '字母练习 Letters' }, { key: -2, cls: 'letters', label: '语法小侦探 Grammar' }, { key: -3, cls: 'letters', label: '情景对话 Talk' }];
  let body = '';
  for (const g of groups) {
    const list = all.filter(x => x.unit === g.key); if (!list.length) continue;
    body += `<div class="unit-pill ${g.cls}">${g.key === 0 ? '🍃' : g.key === 1 ? '🐾' : g.key === -1 ? '🔤' : g.key === -2 ? '🔍' : '💬'} ${g.label}</div>`;
    body += list.map(q => `<div class="wrong-card">
      <div class="wc-emo">${q.e || '📘'}</div>
      <div class="wc-mid"><div class="wc-word">${esc(q.display)}</div><span class="wc-cn">${esc(q.c)}</span></div>
      <div class="wc-right"><span class="wc-times">${q.gameOnly ? '游戏错题' : '错 ' + q.count + ' 次'}</span>${q.gameOnly ? `<button class="wc-btn" data-act="goGames">去重练</button>` : `<button class="wc-btn" data-act="reviewOne" data-arg="${esc(q.w)}">复习</button>`}</div>
    </div>`).join('');
  }
  const reviewable = all.some(x => !x.gameOnly);
  const cta = reviewable ? `<button class="btn btn-primary wrong-cta" data-act="reviewAll">开始复习 ›</button>` : `<button class="btn btn-primary wrong-cta" data-act="goGames">去游戏里重练 ›</button>`;
  return `${head}${body}${cta}
  <p style="text-align:center;font-size:12px;color:#8B8077;margin-top:8px">❤️ 温故而知新，你真棒！ ❤️</p>`;
}

/* ---------- 错题复习 ---------- */
function viewReview() {
  if (!review || review.idx >= review.list.length) return viewWrong();
  const q = review.list[review.idx];
  if (!q.opts) {
    q.opts = q.letter
      ? shuffleArr([q.correct, ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(x => x !== q.correct)]).slice(0, 4)
      : shuffleArr([q.c, ...shuffleArr(WORDS.filter(x => x.c !== q.c)).slice(0, 3).map(x => x.c)]);
  }
  const picked = review.picked;
  const opts = q.opts.map(o => {
    let cls = '';
    if (picked) { if (o === q.correct) cls = 'ok'; else if (o === picked) cls = 'bad'; }
    return `<button class="${cls}" data-act="reviewPick" data-arg="${esc(o)}" ${picked ? 'disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  return `${subhead('错题复习')}
  <div class="progress" style="margin:2px 0 10px"><i style="width:${Math.round(100 * review.idx / review.list.length)}%"></i></div>
  <section class="review-card">
    <div class="rv-emo">${q.e || '🔤'}</div>
    <div class="rv-word">${esc(q.display)}</div>
    <p class="rv-tip">${q.letter ? '选出它的大写字母' : '选出它的中文意思'}</p>
    <div class="review-opts">${opts}</div>
  </section>
  <div class="review-msg ${picked ? (picked === q.correct ? 'ok' : 'bad') : ''}">${picked ? (picked === q.correct ? '答对啦，复习进度已更新' : '再试一次就好') : `第 ${review.idx + 1} / ${review.list.length} 题`}</div>
  ${picked ? `<button class="btn btn-primary" style="width:100%;margin-top:6px" data-act="reviewNext">${review.idx + 1 < review.list.length ? '下一题 ›' : '查看结果 ›'}</button>` : ''}`;
}

/* ---------- 5-19 家长设置 ---------- */
function viewParent() {
  const d = state.parentDraft || (state.parentDraft = { ...st.parent });
  const pct = Math.min(100, Math.round(d.limit / 30 * 100));
  return `${subhead('家长设置')}
  <section class="card parent-card">
    <b>每日学习时长上限</b>
    <div class="big-ring"><span class="ring" style="width:140px;height:140px">${ringSvg(140, pct, '#FF8A5B', 14)}<span class="ring-center"><span class="rv">${d.limit}<small>分钟</small></span><span class="rl">当前设置</span></span></span></div>
    <div class="limit-pills">${[15, 20, 30].map(n => `<button class="limit-pill ${d.limit === n ? 'on' : ''}" data-act="setLimit" data-arg="${n}">${n} 分钟</button>`).join('')}</div>
  </section>
  <section class="card parent-card" style="padding-top:6px;padding-bottom:6px">
    <div class="set-row"><span>到点温和提醒</span><button class="switch ${d.remind ? 'on' : ''}" data-act="toggleRemind" role="switch" aria-checked="${d.remind}" aria-label="到点温和提醒"></button></div>
    <div class="set-row"><span>提示音</span><button class="switch ${d.sound ? 'on' : ''}" data-act="toggleSound" role="switch" aria-checked="${d.sound}" aria-label="提示音"></button></div>
  </section>
  <section class="card parent-card" style="padding-top:8px;padding-bottom:8px">
    <div class="set-row"><span>休息锁状态</span><b style="color:${isRestLocked() ? '#d9531e' : '#2c8a4b'}">${isRestLocked() ? '锁定中（闯关已拦截）' : '未锁定'}</b></div>
    ${isRestLocked() ? '<button class="btn btn-primary parent-save" data-act="parentUnlockRest" style="margin-top:8px">家长验证解除休息锁</button>' : ''}
  </section>
  <section class="card parent-card" style="padding-top:4px;padding-bottom:4px">
    <button class="report-row" data-go="stats"><b>学情周报</b><span>每周一生成 ›</span></button>
  </section>
  <button class="btn btn-primary parent-save" data-act="saveParent">保存设置</button>
  <p class="parent-note">家长保护：①点“休息一下”后本应用内闯关锁定，重开需家长算术验证；②“再学 5 分钟”每天最多 2 次且每次需家长验证；③保存家长设置需家长验证。H5 不锁手机系统屏幕，但应用内闯关入口已做真实拦截。</p>
  ${viewCorePanel()}`;
}

/* ---------- 码工 C：AI 服务 / 云同步 / 数据备份 / 统一词库小书面板 ---------- */
function viewCorePanel() {
  if (!window.PetCore) return '';
  const b = PetCore.backend;
  const aiSt = state.coreAIStats || { dialogueCount: 0, fallbackCount: 0, patterns: {} };
  const lanList = (b.serverInfo && b.serverInfo.lanUrls && b.serverInfo.lanUrls.length)
    ? b.serverInfo.lanUrls.map(u => `<div style="word-break:break-all">📱 手机同一 Wi-Fi 打开：<b>${esc(u)}</b></div>`).join('')
    : `<div>本机直连：${location.protocol === 'file:' ? '请先运行 node server.js' : esc(location.origin)}（手机与电脑需同一 Wi-Fi）</div>`;
  if (!window.PetCore._statsLoading) {
    window.PetCore._statsLoading = true;
    PetCore.chatStats().then(s => { state.coreAIStats = s; window.PetCore._statsLoading = false; });
  }
  return `<section class="card parent-card" style="text-align:left;margin-top:14px">
    <b style="display:block;margin-bottom:8px">🛠️ 后端服务与 AI 引擎（码工 C）</b>
    <div style="font-size:13px;color:#5B4A3E;line-height:1.7">
      <div><span class="core-dot ${b.online ? 'ok' : 'off'}"></span>后端连接：<b>${b.online ? '已连接 Node 服务' : '离线 / 本地规则模式（不影响使用）'}</b></div>
      <div>AI 模式：<b>${esc(b.aiLabel)}</b></div>
      ${lanList}
    </div>
    <div class="core-status-grid">
      <div class="core-stat">AI 对话 / 兜底次数<b>${aiSt.dialogueCount || 0} / ${aiSt.fallbackCount || 0}</b></div>
      <div class="core-stat">已学词库 / 总词库<b>${(PetCore.state.learn.learnedSet || []).length} / ${(PetCore.vocab.words || []).length} 词</b></div>
    </div>
    <div class="core-ops">
      <button data-act="refreshCoreStatus">🔄 刷新服务状态</button>
      <button class="primary" data-act="goVocab" data-go="vocab">📖 统一词库小书</button>
    </div>
    <div class="core-ops">
      <button data-act="cloudToggle">☁️ 云同步：${PetCore.cloudSyncEnabled() ? '开' : '关'}</button>
      <button data-act="cloudPushNow">⬆️ 立即同步到云端</button>
      <button data-act="cloudPullNow">⬇️ 从云端恢复</button>
      <button class="primary" data-act="exportBackup">💾 导出 JSON 备份</button>
      <button data-act="importBackup">📥 导入 JSON 备份</button>
    </div>
    <input type="file" id="importFile" accept=".json,application/json" style="display:none">
    <p class="core-hint">ⓘ 苹果 iOS 浏览器若长期（约 7 天）未打开网站可能清除本机存储，建议定期点「导出 JSON 备份」。云端同步属于加分能力，关闭后所有学习与游戏照常运行。</p>
  </section>`;
}

function viewVocab() {
  const u = state.vocabUnit !== undefined ? state.vocabUnit : 0;
  const V = PetCore ? PetCore.vocab : { words: [], units: [] };
  const units = (V.units && V.units.length) ? V.units : Array.from({ length: 12 }, (_, i) => ({ unit: i, name: '第' + (i + 1) + '单元' }));
  const list = (V.words || []).filter(w => w.unit === u);
  const m = (PetCore && PetCore.state.learn.mastery) || {};
  return `${subhead('统一词库小书（' + ((V.words && V.words.length) || 0) + ' 词）')}
  <div class="vocab-unit-bar">${units.map(x => `<button class="${x.unit === u ? 'on' : ''}" data-act="vocabUnit" data-arg="${x.unit}">${x.unit + 1}. ${esc(x.name || x.shortName || ('单元' + x.unit))}</button>`).join('')}</div>
  <section class="card" style="padding:12px 14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div style="font-size:13px;color:#6B5B4F">共 ${list.length} 词 · 点 🔊 听标准发音<br><small>已学词库会同步放宽 AI 聊天范围</small></div>
      <button class="btn btn-primary" style="min-height:48px;padding:0 14px;font-size:13px" data-act="learnUnit" data-arg="${u}">标记本单元已学</button>
    </div>
  </section>
  <div style="margin-top:10px">
  ${list.map(w => `<div class="vocab-card">
    <div class="vocab-emo">${w.emoji || '📘'}</div>
    <div class="vocab-info"><b>${esc(w.word)} <small style="font-weight:500;color:#8B8077">${esc(w.phonetic || '')}</small></b>
      <span>${esc(w.meaning)} · ${w.grade} 年级 · 掌握值 ${m[w.word] || 0}</span>
      <span style="color:#B39D8B">${esc(w.example || '')}</span>
    </div>
    <button class="vocab-speak" data-act="speakWord" data-arg="${esc(w.word)}" aria-label="朗读 ${esc(w.word)}">🔊</button>
  </div>`).join('')}
  </div>`;
}

// 导入备份文件读取（事件委托 change）
document.addEventListener('change', e => {
  const fi = e.target;
  if (!fi || fi.id !== 'importFile' || !fi.files || !fi.files[0]) return;
  const reader = new FileReader();
  reader.onload = () => {
    let obj = null;
    try { obj = JSON.parse(String(reader.result || '')); } catch (err) {}
    const res = window.PetCore ? PetCore.importLocalObject(obj) : { ok: false, message: '核心模块未加载' };
    if (res.ok) { toast('备份恢复成功，正在刷新页面…', 1600); setTimeout(() => location.reload(), 500); }
    else toast(res.message || '导入失败', 2600);
  };
  reader.readAsText(fi.files[0], 'utf-8');
});

window.addEventListener('petgames:result', function (e) {
  // 公共规则结算完成后刷新学情与错题显示（onGameResult 已先加币，这里只触发重绘）
  if (window.PetCore) PetCore.track('reward_get', { source: 'game_settle' });
});

/* ---------- 5-20 成就勋章（华丽重制：3D 金属奖章 + 放射光 + 月桂 + 丝带 + 扫光） ---------- */
const MEDAL_TONES = ['gold', 'royal', 'rose', 'silver', 'violet', 'emerald', 'gold', 'royal', 'rose'];
function viewBadge() {
  const earned = earnedBadgeCount();
  const grid = BADGE_DEFS.map((b, i) => {
    const got = !!st.badges[b.id];
    const tone = MEDAL_TONES[i % MEDAL_TONES.length];
    return `<button class="medal ${got ? 'earned' : 'locked'} tone-${tone}" data-act="badgeTap" data-arg="${b.id}" aria-label="${b.name}${got ? '已获得' : '已锁定'}">
      <span class="medal-stage">
        <span class="medal-rays"></span>
        <span class="medal-spark s1">✦</span><span class="medal-spark s2">✧</span><span class="medal-spark s3">✦</span>
        <span class="medal-laurel l">🌿</span><span class="medal-laurel r">🌿</span>
        <span class="medal-ribbon rl"></span><span class="medal-ribbon rr"></span>
        <span class="medal-rim"><span class="medal-core"><span class="medal-ico">${b.icon}</span><span class="medal-shine"></span></span></span>
        <span class="medal-star top">★</span>
        ${got ? '' : `<span class="medal-lock">🔒</span>`}
      </span>
      <span class="medal-name">${b.name}</span>
      <span class="medal-pill ${got ? 'on' : ''}">${got ? '已获得' : '已锁定'}</span>
    </button>`;
  }).join('');
  return `<div class="bd-page">
    <div class="bd-sky"><i class="bd-cloud c1">☁</i><i class="bd-cloud c2">☁</i><i class="bd-cloud c3">☁</i>
      <i class="bd-cf f1">🎉</i><i class="bd-cf f2">✨</i><i class="bd-cf f3">🎊</i><i class="bd-cf f4">⭐</i><i class="bd-cf f5">✨</i><i class="bd-cf f6">🎈</i></div>
    <div class="bd-head">
      <button class="icon-btn round orange bd-back" data-act="back" aria-label="返回">${icon('ic_back')}</button>
      <h1 class="bd-h1"><span>🏆</span>成就勋章<span>🏆</span></h1>
      <div class="bd-sub">收集每一枚闪耀的小勋章吧！</div>
      <div class="bd-count"><span class="bd-count-star">⭐</span>已获得 <b>${earned}</b>/${BADGE_DEFS.length}</div>
    </div>
    <div class="bd-board">${grid}</div>
    <div class="bd-best">
      <div class="bd-best-medal">🏅</div>
      <div class="bd-best-txt"><b>本周最佳</b><span>连续学习 <em>${studyStreak()}</em> 天，你真棒！</span></div>
      <img class="bd-best-pet" src="${activePetDef().img}" alt="">
    </div>
  </div>`;
}

/* ---------- 5-21 每日任务 ---------- */
function viewTask() {
  const ts = taskStates(); const doneCount = ts.filter(t => t.done).length;
  const rows = ts.map(t => {
    let prog = '', right = '';
    if (t.id === 'correct10') prog = `<div class="tc-prog"><div class="progress"><i style="width:${Math.min(100, t.cur * 10)}%"></i></div><span>${t.cur}/10</span></div>`;
    if (t.claimed) right = '<button class="tc-btn done" disabled>已领取</button>';
    else if (t.id === 'correct10') right = '<button class="tc-btn" data-act="taskAction" data-arg="correct10">去练习</button>';
    else if (t.id === 'quiz') right = '<button class="tc-btn" data-act="taskAction" data-arg="quiz">去玩</button>';
    else right = '<button class="tc-btn" data-act="taskAction" data-arg="signin">去签到</button>';
    return `<div class="task-card">
      <div class="tc-ico">${t.icon}</div>
      <div class="tc-mid"><div class="tc-title">${t.title}${t.claimed ? `<span class="ok-dot">${icon('ic_check')}</span>` : ''}</div><div class="tc-desc">${t.desc}</div>${prog}</div>
      ${right}
    </div>`;
  }).join('');
  return `<div class="task-top">
    <button class="icon-btn" data-act="back" aria-label="返回">${icon('ic_back')}</button>
    <h1>今日任务</h1>
    <div class="coin-pill plain"><span class="coin-ico">${icon('ic_star')}</span>${st.coins}</div>
  </div>
  <section class="card task-prog">
    <div class="tp-row"><b>已完成 <em>${doneCount}/3</em></b><span class="tp-tag">继续加油！⭐</span></div>
    <div class="tp-bar"><div class="progress green"><i style="width:${Math.round(doneCount / 3 * 100)}%"></i></div><span class="tp-num">${doneCount}/3</span></div>
  </section>
  ${rows}
  <div class="task-ill"><img src="${activePetDef().img}" alt=""></div>`;
}

/* ---------- 5-06 金币商店（V5：整屏背景 + 三个分类页签 + 2×2 商品网格，展示全部 4 件真实商品） ---------- */
function viewShop() {
  const cat = SHOP_CATS.includes(st.shopCat) ? st.shopCat : '服饰';
  // 每个分类只显示本分类商品（不再把其他分类混排到后面）
  const items = SHOP_ITEMS.filter(it => it.cat === cat);
  const cards = items.map(it => {
    const owned = st.inventory[it.id] || 0;
    const equip = isEquip(it);
    const on = equip && owned > 0 && st.decor[it.id];
    const buyBtn = `<button class="g-buy" data-act="buyItem" data-arg="${it.id}">购买</button>`;
    let btn, tag = '';
    if (equip) {
      btn = owned > 0 ? `<button class="g-buy ${on ? 'equipped' : 'equip'}" data-act="toggleEquip" data-arg="${it.id}">${on ? '使用中 ✓' : '给宠物用'}</button>` : buyBtn;
      tag = `<div class="g-deco-tag">${on ? '✨ 正在装扮中' : owned > 0 ? '已拥有 · 可给宠物装扮' : '可装扮宠物/场景'}</div>`;
    } else if (it.cat === '食物') {
      btn = owned > 0 ? `<button class="g-buy equip" data-act="feedItem" data-arg="${it.id}">喂宝贝</button>` : buyBtn;
      tag = `<div class="g-deco-tag">😋 饱食度 +${it.hunger || 8} · 亲密度 +2</div>`;
    } else {
      btn = buyBtn;
    }
    return `<div class="goods ${equip && owned > 0 ? 'owned' : ''}">
      <div class="g-img">${it.img ? `<img src="${it.img}" alt="${it.name}">` : `<span class="g-emo">${it.emoji}</span>`}</div>
      <div class="g-name">${it.name}</div>
      <div class="g-line">${it.line}</div>
      ${tag}
      <div class="g-bottom">
        <span class="g-price">${icon('ic_coin')}${it.price}${owned && (!equip || owned > 1) ? `<span class="g-owned">· 已拥有×${owned}</span>` : ''}</span>
        ${btn}
      </div>
    </div>`;
  }).join('');
  return `<div class="shop-head">
    <button class="icon-btn round white" data-act="back" aria-label="返回">${icon('ic_back')}</button>
    <div class="shop-banner">▸ 金币商店 ◂</div>
    <div class="coin-pill plain"><span class="coin-ico">${icon('ic_star')}</span>${st.coins}</div>
  </div>
  <div class="shop-hero">
    <div class="sign-l">开心学英语<br>兑换小礼物</div>
    <img class="cat" src="${activePetDef().img}" alt="">
    <div class="board">学习收获<br>更好的自己 ❤</div>
  </div>
  <div class="shop-tabs">${SHOP_CATS.map(c => `<button class="shop-tab ${c === cat ? 'on' : ''}" data-act="shopCat" data-arg="${c}">${c === '服饰' ? '👑' : c === '食物' ? '🍔' : '🛋️'} ${c}</button>`).join('')}</div>
  <div class="shop-grid">${cards}</div>
  <p style="text-align:center;font-size:12px;color:#8B8077;margin-top:12px">金币通过闯关、签到、每日任务获得～</p>`;
}

/* ---------- 5-09 每日考试 / 每周考试（V5：一次一题、A-D 选项、进度条、提交答案） ---------- */
const EXAM_Q = [
  { zh: '苹果', ans: 'apple', opts: ['apple', 'banana', 'orange', 'pear'] },
  { zh: '猫', ans: 'cat', opts: ['dog', 'cat', 'fish', 'duck'] },
  { zh: '香蕉', ans: 'banana', opts: ['apple', 'orange', 'banana', 'grape'] },
  { zh: '鸟', ans: 'bird', opts: ['fish', 'bird', 'lion', 'fox'] },
  { zh: '橙子', ans: 'orange', opts: ['peach', 'grape', 'apple', 'orange'] },
  { zh: '书', ans: 'book', opts: ['book', 'bag', 'box', 'bed'] },
  { zh: '水', ans: 'water', opts: ['milk', 'juice', 'water', 'tea'] },
  { zh: '红色的', ans: 'red', opts: ['blue', 'red', 'green', 'pink'] },
  { zh: '老师', ans: 'teacher', opts: ['doctor', 'farmer', 'driver', 'teacher'] },
  { zh: '太阳', ans: 'sun', opts: ['moon', 'star', 'sun', 'sky'] }
];
function viewExam() {
  const tab = state.examTab || 'daily';
  const today = dateKey();
  const done = st.exam && st.exam.date === today && st.exam.done;
  const picks = state.examPicks || {};
  let body = '';
  if (tab === 'weekly') {
    const wd = new Date().getDay();
    const open = wd === 6 && new Date().getHours() >= 9;
    body = `<div class="exam-card week">
      <div class="ex-ico">📅</div>
      <h3>每周考试</h3>
      <p>每周六 9:00 开本周卷，共 15 题</p>
      <div class="ex-note">${open ? '本周卷已开放，快去挑战吧！' : '本周考试将在周六 9:00 开放，先泡泡每日考试吧～'}</div>
      <button class="btn ${open ? 'btn-primary' : 'btn-disabled'}" ${open ? '' : 'disabled'}>${open ? '开始考试' : '周六 9:00 开考'}</button>
    </div>`;
  } else if (done) {
    const sc = st.exam.score || 0;
    body = `<div class="exam-card">
      <div class="ex-ico">${sc >= 8 ? '🎉' : '💪'}</div>
      <h3>今日考试已完成</h3>
      <p>答对 ${sc} / ${EXAM_Q.length} 题，得分 ${sc * 10} 分</p>
      <div class="ex-note">${sc >= 8 ? '太棒啦，明天再来挑战新题吧！' : '把错题记下来，明天再来进步一点点！'}</div>
      <button class="btn btn-disabled" disabled>明天再来</button>
    </div>`;
  } else {
    const idx = Math.min(state.examIdx || 0, EXAM_Q.length - 1);
    const q = EXAM_Q[idx];
    const letters = ['A', 'B', 'C', 'D'];
    const cur = picks[idx];
    const pct = Math.round((idx + 1) / EXAM_Q.length * 100);
    body = `<div class="exam-q">
      <div class="eq-head"><b>第 <em>${idx + 1}</em> 题</b> / 共 ${EXAM_Q.length} 题<span class="eq-spark">✦</span></div>
      <div class="eq-ask">选出正确的单词：${q.zh} 🍃</div>
      <div class="eq-list">${q.opts.map((o, oi) => `<button class="eq-opt ${cur === o ? 'on' : ''}" data-act="examPick" data-arg="${idx}:${o}"><b>${letters[oi]}</b>${o}</button>`).join('')}</div>
    </div>
    <div class="exam-prog"><i style="width:${pct}%"></i></div>
    <button class="btn btn-primary exam-submit" data-act="examSubmit">提交答案</button>
    <div class="exam-tip">交卷后可查看解析</div>`;
  }
  return `<div class="nav-head exam-head"><button class="icon-btn plain" data-act="back" aria-label="返回">${icon('ic_back')}</button><div class="nav-title">考试</div><span class="exam-count">共 10 题</span></div>
  <div class="exam-tabs"><button class="${tab === 'daily' ? 'on' : ''}" data-act="examTab" data-arg="daily">每日考试</button><button class="${tab === 'weekly' ? 'on' : ''}" data-act="examTab" data-arg="weekly">每周考试</button></div>
  ${body}`;
}
function submitExam() {
  const picks = state.examPicks || {};
  const idx = Math.min(state.examIdx || 0, EXAM_Q.length - 1);
  if (!picks[idx]) { toast('先选一个答案吧～'); return; }
  if (idx < EXAM_Q.length - 1) { state.examIdx = idx + 1; render(); window.scrollTo(0, 0); return; }
  let score = 0;
  EXAM_Q.forEach((q, i) => { if (picks[i] === q.ans) score++; });
  st.exam = { date: dateKey(), score, done: true };
  const d = dayEntry(); d.questions = (d.questions || 0) + EXAM_Q.length; d.correct = (d.correct || 0) + score;
  // X13：考试仅生成成绩与学习记录、错题入错题本，不发闯关金币经验
  if (window.PetCore) {
    const examAnswers = EXAM_Q.map((q, i) => ({ questionId: 'ex-' + i, knowledgeId: q.ans, word: q.ans, c: q.zh, e: '📘', unit: 0, actor: 'child', firstCorrect: picks[i] === q.ans, finalCorrect: picks[i] === q.ans }));
    PetCore.settleExam(examAnswers, 60);
  }
  save();
  toast(`交卷成功！答对 ${score} 题（成绩已记录，考试不发闯关金币经验）`, 2200);
  state.examPicks = {}; state.examIdx = 0; render(); window.scrollTo(0, 0);
}
const VIEWS = { onboarding: viewOnboarding, home: viewHome, partner: viewPartner, pets: viewPets, chat: viewChat, me: viewMe, stats: viewStats, wrong: viewWrong, review: viewReview, parent: viewParent, badge: viewBadge, task: viewTask, shop: viewShop, exam: viewExam, vocab: viewVocab };
const TABS = [['home', 'nav_home', '首页'], ['game', 'nav_game', '游戏'], ['partner', 'nav_partner', '伙伴'], ['me', 'nav_me', '我的']];

/* ---------------- 路由 / 渲染 ---------------- */
function activeTab() {
  const v = state.view;
  if (v === 'game') return 'game';
  if (['partner', 'pets', 'chat'].includes(v)) return 'partner';
  if (['me', 'stats', 'wrong', 'review', 'parent', 'badge', 'vocab'].includes(v)) return 'me';
  return 'home';
}
function renderTabbar() {
  const cur = activeTab();
  $('#tabbar').innerHTML = TABS.map(([id, ic, label]) => `<button data-tab="${id}" class="${cur === id ? 'on' : ''}" aria-label="${label}">${icon(ic)}<span>${label}</span></button>`).join('');
}
function render() {
  ensureDay();
  const app = $('#app'), gameRoot = $('#gameRoot'), tabbar = $('#tabbar');
  if (!st.child.name) state.view = 'onboarding';
  if (state.view === 'game' && st.child.name) {
    app.hidden = true; app.className = ''; gameRoot.hidden = false; tabbar.hidden = false; renderTabbar(); wasInGame = true; return;
  }
  try { const gd = $('#gameDlg'); if (gd && gd.open) gd.close(); } catch (e) { }
  if (wasInGame) { wasInGame = false; gameToastQueue.length = 0; const tb = $('#toast'); if (tb) tb.innerHTML = ''; }
  gameRoot.hidden = true;
  if (state.view === 'onboarding') {
    app.hidden = false; app.className = 'onboarding bg-me'; tabbar.hidden = true;
    app.innerHTML = VIEWS.onboarding();
    return;
  }
  const bgCls = state.view === 'home' ? 'bg-home' : state.view === 'shop' ? 'bg-shop' : 'bg-me';
  app.hidden = false; app.className = bgCls; tabbar.hidden = false;
  app.innerHTML = lockBannerHtml() + (VIEWS[state.view] || viewHome)();
  renderTabbar();
}
function tab(name) {
  if (name === 'game') {
    if (!guardGameEntry(function () { tab('game'); })) return;
    state.history = []; state.view = 'game'; render();
    try { if (typeof window.home === 'function') window.home(); } catch (e) { }
    window.scrollTo(0, 0); return;
  }
  state.history = []; state.view = name; render(); window.scrollTo(0, 0);
}
function go(view) {
  if (!st.child.name) return;
  if (view === 'game') return tab('game');
  if (view === 'parent') state.parentDraft = { ...st.parent };
  if (view === 'chat' || view === 'pets') state.history.push('partner');
  else if (view === 'shop' || view === 'task' || view === 'exam') state.history.push('home');
  else state.history.push(state.view);
  state.view = view; render();
  if (view === 'chat') scrollChat(); else window.scrollTo(0, 0);
}
function back() {
  const prev = state.history.pop();
  state.view = prev || 'home'; render(); window.scrollTo(0, 0);
}

/* ---------------- 事件委托 ---------------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-tab],[data-go],[data-act]');
  if (!el || el.disabled) return;
  if (el.dataset.tab) { tab(el.dataset.tab); return; }
  if (el.dataset.go) { go(el.dataset.go); return; }
  const a = el.dataset.act, arg = el.dataset.arg;
  switch (a) {
    /* onboarding */
    case 'obGrade': state.onboard.grade = +arg; render(); break;
    case 'obSubmit': submitOnboard(); break;
    /* common */
    case 'back': back(); break;
    case 'modalClose': closeModal(); break;
    case 'goShop': go('shop'); break;
    case 'goTask': go('task'); break;
    case 'goExam': state.examTab = 'daily'; state.examIdx = 0; state.examPicks = {}; go('exam'); break;
    case 'goExamWeek': state.examTab = 'weekly'; state.examIdx = 0; state.examPicks = {}; go('exam'); break;
    case 'examTab': state.examTab = arg; render(); break;
    case 'examPick': { const [qi, opt] = arg.split(':'); state.examPicks = state.examPicks || {}; state.examPicks[+qi] = opt; render(); break; }
    case 'examSubmit': submitExam(); break;
    case 'goChatRole': st.chatRole = arg || 'pet'; chatList(st.chatRole); save(); go('chat'); break;
    case 'petTouch': petTouch(); break;
    case 'eggTap': openEggInfo(); break;
    case 'eggDone': if (st.egg.justHatched) { st.egg.justHatched = false; save(); render(); } else { openEggInfo(); } break;
    case 'hatchDone': st.egg.justHatched = false; save(); render(); toast('欢迎回家，' + activePetDef().name + '！', 1600); break;
    case 'goGames': closeModal(); tab('game'); break;
    case 'goGamesModal': closeModal(); tab('game'); break;
    case 'goPets': go('pets'); break;
    case 'goPetsCard': go('pets'); break;
    case 'goChat': go('chat'); break;
    case 'backToChat': go('chat'); break;
    /* signin */
    case 'openSignin': openSignin(); break;
    case 'signinOk': confirmSignin(arg); break;
    /* pet sheet */
    case 'openPetSheet': openPetSheet(); break;
    case 'sheetClose': closeSheet(); break;
    case 'sheetFeed': feedWithFx(); break;
    case 'sheetTalk': closeSheet(); state.chatRole = 'pet'; chatList('pet'); go('chat'); break;
    case 'sheetSwitch': closeSheet(); go('pets'); break;
    /* partner */
    case 'quickFeed': feedWithFx(); break;
    case 'switchPet': switchPet(arg); break;
    case 'choosePet': choosePet(arg); break;
    case 'lockedPet': { shakeEl(el); const d = PET_DEFS.find(x => x.id === arg); if (d) toast(d.name + '还没解锁：' + d.cond, 1600); break; }
    /* chat */
    case 'chatRole': st.chatRole = arg; chatList(arg); save(); render(); toast(`已切换到：${(CHAT_HEADS[arg] || [''])[0]}`, 1400); scrollChat(); break;
    case 'chatChip': { const inp = $('#chatInput'); if (inp) { inp.value = (arg || '') + ' '; inp.focus(); } break; }
    case 'micTap': { if (window.PetCore) PetCore.handleMicTap(); else { const h = $('#micHint'); if (h) h.textContent = '可直接打字输入'; } break; }
    case 'speakChat': {
      const list = chatList(st.chatRole || 'pet'); const m = list[+arg];
      if (m && m.en) { const ok = PetCore ? PetCore.speakText(m.en, { lang: 'en-US' }) : false; if (!ok) toast('当前浏览器不支持语音朗读'); }
      break;
    }
    case 'speakWord': {
      if (window.PetCore) { const ok = PetCore.speakText(arg, { lang: 'en-US', rate: 0.82 }); if (!ok) toast('当前浏览器不支持语音朗读'); }
      break;
    }
    case 'vocabUnit': state.vocabUnit = +arg; render(); break;
    case 'learnUnit': {
      if (window.PetCore) { const r = PetCore.learnUnitWords(+arg); toast(`本单元 ${r.total} 个单词已加入已学词库（新增 ${r.added} 个），AI 聊天范围已同步！`, 2600); render(); }
      break;
    }
    case 'cloudToggle': if (window.PetCore) { PetCore.setCloudSync(!PetCore.cloudSyncEnabled()); render(); toast(PetCore.cloudSyncEnabled() ? '已开启云端自动同步' : '已关闭云同步，数据仅保存在本机（不影响任何功能）'); } break;
    case 'cloudPushNow': if (window.PetCore) { toast('正在同步到云端…', 1200); PetCore.cloudPush(true).then(r => toast(r.ok ? `同步成功（版本 ${r.revision}）` : (r.skipped ? '云端未连接或未开启同步' : '同步失败：' + (r.message || '请检查网络')), 2200)); } break;
    case 'cloudPullNow': if (window.PetCore) { toast('正在从云端拉取…', 1200); PetCore.cloudPull().then(r => { if (r.ok) { toast('已从云端恢复数据'); setTimeout(() => location.reload(), 500); } else toast(r.message || '恢复失败', 2400); }); } break;
    case 'exportBackup': if (window.PetCore) { PetCore.exportLocalFile(); toast('备份文件已下载，可发送到手机微信保存'); } break;
    case 'importBackup': { const fi = document.getElementById('importFile'); if (fi) fi.click(); break; }
    case 'refreshCoreStatus': if (window.PetCore) { toast('正在检测后端与 AI 服务…', 1200); PetCore.checkBackend().then(() => PetCore.apiBaseInfo()).then(() => PetCore.chatStats()).then(s => { state.coreAIStats = s; if (state.view === 'parent') render(); }); } break;
    case 'sendChat': { const inp = $('#chatInput'); if (inp) { const v = inp.value; inp.value = ''; sendChat(v); } break; }
    /* shop */
    case 'shopCat': st.shopCat = arg; save(); render(); break;
    case 'buyItem': buyItem(arg); break;
    case 'toggleEquip': toggleEquip(arg); break;
    case 'feedItem': feedItem(arg); break;
    /* parent */
    case 'setLimit': if (state.parentDraft) { state.parentDraft.limit = +arg; render(); } break;
    case 'toggleRemind': if (state.parentDraft) { state.parentDraft.remind = !state.parentDraft.remind; render(); } break;
    case 'toggleSound': if (state.parentDraft) { state.parentDraft.sound = !state.parentDraft.sound; render(); } break;
    case 'saveParent': saveParentSettings(); break;
    /* task */
    case 'taskAction':
      if (arg === 'signin') openSignin();
      else if (arg === 'correct10') { state.history = []; state.view = 'game'; render(); window.scrollTo(0, 0); }
      else if (arg === 'quiz') gotoQuiz();
      break;
    /* review */
    case 'reviewOne': startReview(arg); break;
    case 'reviewAll': startReview(null); break;
    case 'reviewPick': reviewPick(arg); break;
    case 'reviewNext': reviewNext(); break;
    case 'reviewDone': reviewDone(); break;
    /* badge */
    case 'badgeTap': {
      const b = BADGE_DEFS.find(x => x.id === arg); if (!b) break;
      if (st.badges[b.id]) openModal(`<button class="close-btn" data-act="modalClose" aria-label="关闭">${icon('ic_close')}</button><div style="font-size:44px;line-height:1.2">${b.icon}</div><h3>${b.name}</h3><p>${b.desc}</p><p style="margin-top:2px">获得时间：${new Date(st.badges[b.id]).toLocaleDateString('zh-CN')}</p><div class="modal-actions single"><button class="btn btn-primary" data-act="modalClose">知道啦</button></div>`);
      else openModal(`<button class="close-btn" data-act="modalClose" aria-label="关闭">${icon('ic_close')}</button><div style="font-size:44px;line-height:1.2">🔒</div><h3>${b.name}</h3><p>解锁条件：${b.desc}</p><div class="modal-actions single"><button class="btn btn-primary" data-act="modalClose">加油去完成</button></div>`);
      break;
    }
    /* rest */
    case 'restOk': restOk(); break; case 'parentVerifyOk': submitParentVerify(); break; case 'parentUnlockRest': parentUnlockRestFlow(); break;
    case 'restSnooze': restSnooze(); break;
    /* offline */
    case 'offlineRetry':
      if (navigator.onLine) { state.offlineDismissed = true; $('#offline').hidden = true; }
      else toast('还是没有连上，先玩离线关卡吧');
      break;
    case 'offlinePlay': state.offlineDismissed = true; $('#offline').hidden = true; break;
  }
});
document.addEventListener('input', e => {
  if (e.target && e.target.id === 'obName') {
    state.onboard.name = e.target.value;
    const btn = $('[data-act="obSubmit"]'); if (btn) btn.disabled = !state.onboard.name.trim();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && state.parentVerifyOpen && e.target && e.target.id === 'parentVerifyInput') { e.preventDefault(); submitParentVerify(); return; }
  if (e.target && e.target.id === 'obName' && e.key === 'Enter') { e.preventDefault(); submitOnboard(); }
  if (e.target && e.target.id === 'chatInput' && e.key === 'Enter') { e.preventDefault(); const v = e.target.value; e.target.value = ''; sendChat(v); }
});
/* 点遮罩关闭：签到/金币不足弹窗与 × 一样（不发奖）；提醒弹窗等同「休息一下」；半屏弹层点遮罩关闭 */
$('#modal').addEventListener('click', e => {
  if (e.target.id !== 'modal') return;
  if (state.restModalOpen) { restOk(); return; }
  closeModal();
});
$('#sheetMask').addEventListener('click', e => { if (e.target.id === 'sheetMask') closeSheet(); });

/* ---------------- 计时 / 到点提醒 / 衰减 ---------------- */
let tickSave = 0;
function tickUsage() {
  if (document.hidden || !st.child.name) return;
  if (state.view === 'chat') {
    ensureDay(); const d = dayEntry(); d.seconds += 1; st.usage.studySeconds += 1;
    if (++tickSave >= 5) { tickSave = 0; save(); }
  }
  checkRest();
}
function updateOffline() {
  const off = !navigator.onLine && !state.offlineDismissed;
  const el = $('#offline'); if (el) el.hidden = !off;
}

/* ---------------- 启动 ---------------- */
load();
try {
  const sndOn = !st.parent || st.parent.sound !== false;
  localStorage.setItem('petSound0', sndOn ? 'on' : 'off');
  localStorage.setItem('petSound1', sndOn ? 'on' : 'off');
  window.dispatchEvent(new CustomEvent('pet-sound-change'));
} catch (e) { }
render();
setTimeout(() => { const sk = $('#skeleton'); if (sk) sk.hidden = true; }, 380);
autoClaimTasks(); checkBadges(); if (state.view !== 'game') render();
window.addEventListener('petgames:result', onGameResult);
window.addEventListener('offline', () => { state.offlineDismissed = false; updateOffline(); });
window.addEventListener('online', () => { state.offlineDismissed = false; updateOffline(); });
updateOffline();
setInterval(tickUsage, 1000);
setInterval(() => {
  applyDecay(); save();
  if ((state.view === 'home' || state.view === 'partner') && !state.sheetOpen && $('#modal').hidden) render();
  if (state.sheetOpen && state.view !== 'game') openPetSheet();
}, 60000);
window.addEventListener('beforeunload', () => { try { save(); } catch (e) { } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else ensureDay(); });

})();