/**
 * storage.js — 数据层
 * 封装 localStorage 读写，管理任务和游戏化数据
 */

const STORAGE_KEY = 'daily-planner-data-v2';
const DATA_VERSION = 2;

// 分类配置（var 声明自动挂到 window，供其他模块访问）
var CATEGORIES = {
  work:   { name: '工作', color: '#6366f1' },
  life:   { name: '生活', color: '#10b981' },
  study:  { name: '学习', color: '#8b5cf6' },
  health: { name: '健康', color: '#ec4899' },
  play:   { name: '娱乐', color: '#f97316' },
  other:  { name: '其他', color: '#6b7280' },
};

// 优先级配置（var 声明自动挂到 window，供其他模块访问）
var PRIORITIES = {
  high:   { name: '高', color: '#ef4444', points: 30 },
  medium: { name: '中', color: '#f59e0b', points: 20 },
  low:    { name: '低', color: '#3b82f6', points: 10 },
};

// 默认奖池（首次使用时初始化，用户可自由编辑）
const DEFAULT_PRIZES = [
  { name: '幸运大奖', emoji: '🎉', points: 200, color: '#ef4444', rarity: 'legendary' },
  { name: '积分+100', emoji: '🪙', points: 100, color: '#8b5cf6', rarity: 'epic' },
  { name: '积分+50',  emoji: '🪙', points: 50,  color: '#f59e0b', rarity: 'rare' },
  { name: '积分+20',  emoji: '🪙', points: 20,  color: '#10b981', rarity: 'uncommon' },
  { name: '再来一次', emoji: '🔄', points: 50,  color: '#3b82f6', rarity: 'rare' },
  { name: '感谢参与', emoji: '😊', points: 0,   color: '#94a3b8', rarity: 'common' },
];

// 稀有度配置
const RARITY_CONFIG = {
  common:    { name: '普通', color: '#94a3b8', glow: 'rgba(148,163,184,0.5)' },
  uncommon:  { name: '稀有', color: '#10b981', glow: 'rgba(16,185,129,0.6)' },
  rare:      { name: '精良', color: '#3b82f6', glow: 'rgba(59,130,246,0.6)' },
  epic:      { name: '史诗', color: '#8b5cf6', glow: 'rgba(139,92,246,0.7)' },
  legendary: { name: '传说', color: '#f59e0b', glow: 'rgba(245,158,11,0.8)' },
};

// ====== 数据结构 ======
// {
//   tasks: [...],
//   game: { points, totalEarned, lotteryHistory, streak, lastActiveDate, bestStreak },
//   selectedDate: "YYYY-MM-DD"
// }

const Storage = {
  _data: null,

  // 初始化 / 读取
  init() {
    // 1. 尝试加载现有数据
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // 兼容旧版本 key
      raw = localStorage.getItem('daily-planner-data-v1');
      if (raw) {
        // 旧数据存在，迁移后删除旧 key
        localStorage.removeItem('daily-planner-data-v1');
      }
    }

    if (raw) {
      try {
        this._data = JSON.parse(raw);
      } catch (e) {
        console.warn('[Storage] 数据解析失败，使用默认数据', e);
        this._data = this._defaultData();
      }
    } else {
      this._data = this._defaultData();
    }

    // 2. 数据版本迁移
    this._migrate();

    // 3. 确保字段完整
    if (!this._data.tasks) this._data.tasks = [];
    if (!this._data.weeklyTasks) this._data.weeklyTasks = [];
    if (!this._data.game) this._data.game = this._defaultGame();
    if (!this._data.selectedDate) this._data.selectedDate = Utils.todayStr();

    // 初始化奖品池（首次或迁移）
    if (!this._data.game.prizes || !Array.isArray(this._data.game.prizes) || this._data.game.prizes.length === 0) {
      this._data.game.prizes = DEFAULT_PRIZES.map(p => ({ ...p, id: Utils.uuid() }));
      this.save();
    }

    // 初始化商城商品（首次或迁移）
    if (!this._data.shopItems || !Array.isArray(this._data.shopItems)) {
      this._data.shopItems = this._defaultShopItems();
      this.save();
    }

    // 数据迁移：如果商城商品还是旧分类（life/study/special/health），重新初始化
    const shopItems = this._data.shopItems;
    if (shopItems && shopItems.length > 0) {
      const firstCat = shopItems[0].category;
      if (firstCat && !['theme', 'mascot'].includes(firstCat)) {
        this._data.shopItems = this._defaultShopItems();
        this.save();
      } else {
        this._mergeNewShopItems();
      }
    }

    // 确保 game 字段完整（兼容旧数据）
    if (!this._data.game.redeemHistory) this._data.game.redeemHistory = [];
    if (!this._data.game.prizes) this._data.game.prizes = DEFAULT_PRIZES.map(p => ({ ...p, id: Utils.uuid() }));

    // 启动时锁定所有过期未完成任务
    this.lockStaleTasks();

    return this._data;
  },

  // 数据版本迁移
  _migrate() {
    const version = this._data._version || 1;
    if (version >= DATA_VERSION) return;

    // v1 → v2: 为旧任务补上 locked/proof 字段
    if (version < 2) {
      (this._data.tasks || []).forEach(t => {
        if (t.locked === undefined) { t.locked = false; t.lockReason = ''; }
        if (t.proof === undefined) { t.proof = null; }
      });
      if (!this._data.game.redeemHistory) this._data.game.redeemHistory = [];
      if (!this._data.game.lastCompletionDate) this._data.game.lastCompletionDate = null;
    }

    // 更新版本号
    this._data._version = DATA_VERSION;
    this.save();
  },

  _defaultData() {
    return {
      tasks: [],
      weeklyTasks: [],    // 周计划
      shopItems: [],      // 商城商品
      game: this._defaultGame(),
      selectedDate: Utils.todayStr(),
    };
  },

  _defaultGame() {
    return {
      points: 0,
      totalEarned: 0,
      lotteryHistory: [],
      redeemHistory: [],   // 兑换历史
      streak: 0,
      bestStreak: 0,
      lastActiveDate: null,
      lastCompletionDate: null,  // 上一次"全部完成"的日期
      prizes: null, // 初始化时从 DEFAULT_PRIZES 填充
      activeSkin: "default",
      activeTheme: "default",
    };
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
  },

  // ====== 任务 CRUD ======
  getTasks() {
    return this._data.tasks;
  },

  getTasksByDate(dateStr) {
    return this._data.tasks.filter(t => t.date === dateStr);
  },

  getTaskById(id) {
    return this._data.tasks.find(t => t.id === id);
  },

  addTask(task) {
    task.id = Utils.uuid();
    task.createdAt = Date.now();
    task.completed = false;
    task.completedAt = null;
    task.locked = false;       // 是否被锁定（21点后未完成自动锁定）
    task.lockReason = '';       // 锁定原因
    task.proof = null;         // 完成凭证：{ type: 'text'|'image', content: string, timestamp: number }
    this._data.tasks.push(task);
    this.save();
    return task;
  },

  updateTask(id, updates) {
    const task = this.getTaskById(id);
    if (task) {
      Object.assign(task, updates);
      this.save();
    }
    return task;
  },

  deleteTask(id) {
    const idx = this._data.tasks.findIndex(t => t.id === id);
    if (idx >= 0) {
      this._data.tasks.splice(idx, 1);
      this.save();
      return true;
    }
    return false;
  },

  // 锁定某日期所有未完成的任务（21点后调用）
  lockTasksByDate(dateStr, reason) {
    const tasks = this.getTasksByDate(dateStr);
    let changed = false;
    tasks.forEach(t => {
      if (!t.completed && !t.locked) {
        t.locked = true;
        t.lockReason = reason || '21:00 后不可完成';
        changed = true;
      }
    });
    if (changed) this.save();
  },

  // 启动时锁定所有过期未完成任务
  lockStaleTasks() {
    const today = Utils.todayStr();
    const tasks = this._data.tasks;
    let changed = false;
    tasks.forEach(t => {
      if (!t.completed && !t.locked && Utils.isDateLocked(t.date)) {
        t.locked = true;
        if (t.date < today) {
          t.lockReason = '已过期';
        } else {
          t.lockReason = '21:00 后不可完成';
        }
        changed = true;
      }
    });
    if (changed) this.save();
  },

  // ====== 游戏化数据 ======
  getGame() {
    return this._data.game;
  },

  addPoints(amount) {
    this._data.game.points += amount;
    if (amount > 0) {
      this._data.game.totalEarned += amount;
    }
    this.save();
  },

  spendPoints(amount) {
    if (this._data.game.points < amount) return false;
    this._data.game.points -= amount;
    this.save();
    return true;
  },

  addLotteryHistory(entry) {
    this._data.game.lotteryHistory.unshift(entry);
    if (this._data.game.lotteryHistory.length > 50) {
      this._data.game.lotteryHistory.pop();
    }
    this.save();
  },

  // ====== 选中日期 ======
  getSelectedDate() {
    return this._data.selectedDate;
  },

  setSelectedDate(dateStr) {
    this._data.selectedDate = dateStr;
    this.save();
  },

  // ====== 奖品 CRUD ======
  getPrizes() {
    return this._data.game.prizes || [];
  },

  getPrizeById(id) {
    return this._data.game.prizes.find(p => p.id === id);
  },

  addPrize(prize) {
    prize.id = Utils.uuid();
    if (!prize.rarity) prize.rarity = 'common';
    if (!prize.emoji) prize.emoji = '🎁';
    if (!prize.image) prize.image = '';
    if (!prize.color) prize.color = RARITY_CONFIG[prize.rarity].color;
    this._data.game.prizes.push(prize);
    this.save();
    return prize;
  },

  updatePrize(id, updates) {
    const prize = this.getPrizeById(id);
    if (prize) {
      Object.assign(prize, updates);
      this.save();
    }
    return prize;
  },

  deletePrize(id) {
    const idx = this._data.game.prizes.findIndex(p => p.id === id);
    if (idx >= 0) {
      this._data.game.prizes.splice(idx, 1);
      this.save();
      return true;
    }
    return false;
  },

  resetPrizes() {
    this._data.game.prizes = DEFAULT_PRIZES.map(p => ({ ...p, id: Utils.uuid() }));
    this.save();
  },

  // ====== 周计划 CRUD ======
  // 获取某目标周的所有周计划（targetMonday 匹配）
  getWeeklyTasks(targetMonday) {
    return this._data.weeklyTasks.filter(t => t.targetMonday === targetMonday);
  },

  // 获取所有周计划（按 targetMonday 降序）
  getAllWeeklyTasks() {
    return this._data.weeklyTasks.slice().sort((a, b) => b.targetMonday.localeCompare(a.targetMonday));
  },

  // 添加周计划
  addWeeklyTask(task) {
    task.id = Utils.uuid();
    task.createdAt = Date.now();
    task.targetMonday = task.targetMonday || Utils.getWeeklyTargetMonday();
    this._data.weeklyTasks.push(task);
    this.save();
    return task;
  },

  // 更新周计划
  updateWeeklyTask(id, updates) {
    const task = this._data.weeklyTasks.find(t => t.id === id);
    if (task) {
      Object.assign(task, updates);
      this.save();
    }
    return task;
  },

  // 删除周计划
  deleteWeeklyTask(id) {
    const idx = this._data.weeklyTasks.findIndex(t => t.id === id);
    if (idx >= 0) {
      this._data.weeklyTasks.splice(idx, 1);
      this.save();
      return true;
    }
    return false;
  },

  // 同步周计划到每日任务
  // 对于某个目标周（targetMonday），将其所有周计划同步到该周的每日任务中
  // 已同步过的任务会有 weeklyTaskId 字段，避免重复创建
  syncWeeklyTasksToDate(dateStr) {
    const monday = Utils.getMondayOfWeek(dateStr);
    const weekTasks = this.getWeeklyTasks(monday);
    if (weekTasks.length === 0) return;

    // 同步到该周的每一天（周一到周日）
    const weekDates = Utils.getWeekDates(monday);
    let changed = false;

    weekDates.forEach(date => {
      weekTasks.forEach(wt => {
        // 检查该天是否已有该周计划对应的任务
        const exists = this._data.tasks.some(t => t.weeklyTaskId === wt.id && t.date === date);
        if (!exists) {
          this._data.tasks.push({
            id: Utils.uuid(),
            title: wt.title,
            description: wt.description || '',
            date: date,
            priority: wt.priority,
            category: wt.category,
            completed: false,
            completedAt: null,
            locked: false,
            lockReason: '',
            weeklyTaskId: wt.id,   // 关联周计划
          });
          changed = true;
        }
      });
    });

    if (changed) this.save();
  },

  // ====== 积分商城 ======
  // 默认商城商品
  _defaultShopItems() {
    return [
      // 全局样式
      { id: '_theme_dark', name: '🌙 深色模式', desc: '解锁深色主题，保护眼睛', icon: '🌙', cost: 600, stock: 1, category: 'theme', color: '#6366f1', effect: 'darkMode' },
      { id: '_theme_glass', name: '✨ 毛玻璃特效', desc: '卡片和弹窗启用毛玻璃模糊效果', icon: '✨', cost: 400, stock: 1, category: 'theme', color: '#06b6d4', effect: 'glassmorphism' },
      { id: '_theme_sakura', name: '🌸 樱花粉主题', desc: '温柔樱花粉配色，少女心爆棚', icon: '🌸', cost: 500, stock: 1, category: 'theme', color: '#ec4899', effect: 'sakura' },
      { id: '_theme_cyber', name: '🤖 赛博朋克', desc: '机械霓虹科技风主题', icon: '🤖', cost: 700, stock: 1, category: 'theme', color: '#00f0ff', effect: 'cyberpunk' },
      // 吉祥物皮肤 - 动物娘化系列
      { id: '_skin_fox', name: '🦊 小狐娘·焰', desc: '巫女服狐娘，蓬松大尾+铃铛腰带', icon: '🦊', cost: 800, stock: 1, category: 'mascot', color: '#ea580c', effect: 'fox' },
      { id: '_skin_cat', name: '🐱 猫娘·小夜', desc: '异色瞳哥特猫娘，慵懒月光系', icon: '🐱', cost: 800, stock: 1, category: 'mascot', color: '#7c3aed', effect: 'cat' },
    ];
  },

  // 获取商城商品列表
  getShopItems() {
    return this._data.shopItems || [];
  },

  // 获取单个商品
  getShopItemById(id) {
    const items = this.getShopItems();
    return items.find(item => item.id === id) || null;
  },

  // 自动合并新商品到现有商品列表
  _mergeNewShopItems() {
    const defaultItems = this._defaultShopItems();
    const existingItems = this._data.shopItems || [];
    const existingIds = new Set(existingItems.map(item => item.id));
    
    // 找出默认列表中有但现有列表中没有的商品
    const newItems = defaultItems.filter(item => !existingIds.has(item.id));
    
    if (newItems.length > 0) {
      console.log('[Storage] 自动添加新商品:', newItems.map(item => item.name));
      this._data.shopItems = existingItems.concat(newItems);
      this.save();
    }
  },

  // 初始化商城商品（首次使用时）
  initShopItems() {
    if (!this._data.shopItems || this._data.shopItems.length === 0) {
      this._data.shopItems = this._defaultShopItems();
      this.save();
    }
  },

  // 添加商城商品（管理员功能）
  addShopItem(item) {
    const items = this.getShopItems();
    item.id = Utils.uuid();
    item.createdAt = Date.now();
    items.push(item);
    this.save();
    return item;
  },

  // 更新商城商品
  updateShopItem(id, updates) {
    const items = this.getShopItems();
    const item = items.find(i => i.id === id);
    if (item) {
      Object.assign(item, updates);
      this.save();
    }
    return item;
  },

  // 删除商城商品
  deleteShopItem(id) {
    const items = this.getShopItems();
    const idx = items.findIndex(i => i.id === id);
    if (idx >= 0) {
      items.splice(idx, 1);
      this.save();
      return true;
    }
    return false;
  },

  // 兑换商品
  redeemShopItem(itemId) {
    const item = this.getShopItemById(itemId);
    if (!item) return { success: false, message: '商品不存在' };
    if (item.stock <= 0) return { success: false, message: '库存不足' };

    const game = this.getGame();
    if (game.points < item.cost) return { success: false, message: `积分不足，需要 ${item.cost} 积分` };

    game.points -= item.cost;

    item.stock -= 1;
    if (!game.redeemHistory) game.redeemHistory = [];
    game.redeemHistory.unshift({
      itemId: item.id,
      itemName: item.name,
      itemIcon: item.icon,
      cost: item.cost,
      timestamp: Date.now(),
    });
    if (game.redeemHistory.length > 50) {
      game.redeemHistory = game.redeemHistory.slice(0, 50);
    }

    this.save();
    return { success: true, message: `成功兑换「${item.name}」！`, item };
  },

  // 获取兑换历史
  getRedeemHistory() {
    const game = this.getGame();
    return game.redeemHistory || [];
  },
};

// ====== 工具函数 ======
const Utils = {
  uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  todayStr() {
    const d = new Date();
    return this.dateToStr(d);
  },

  dateToStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  strToDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  },

  formatDateDisplay(str) {
    const d = this.strToDate(str);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
  },

  formatDateLong(str) {
    const d = this.strToDate(str);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
  },

  isSameDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear()
      && d1.getMonth() === d2.getMonth()
      && d1.getDate() === d2.getDate();
  },

  isToday(str) {
    return str === this.todayStr();
  },

  // 时间窗口判断
  // 规划窗口：21:00 ～ 次日 09:00（可添加计划）
  isPlanningTime() {
    const h = new Date().getHours();
    return h >= 21 || h < 9;
  },

  // 执行窗口：09:00 ～ 21:00（可完成任务）
  isExecutionTime() {
    const h = new Date().getHours();
    return h >= 9 && h < 21;
  },

  // 判断某日期的任务是否已过锁定时间（21:00）
  // 返回 true 表示：该日期的任务已不可完成
  isDateLocked(dateStr) {
    const now = new Date();
    const today = this.todayStr();
    if (dateStr < today) return true;   // 过去日期已锁定
    if (dateStr === today) return now.getHours() >= 21;  // 今天且已过21点
    return false;  // 未来日期未锁定
  },

  // 获取"下一个规划窗口"的提示文本
  nextPlanningWindowText() {
    const now = new Date();
    const h = now.getHours();
    if (h >= 9 && h < 21) {
      // 当前在执行窗口，下一次规划窗口是今晚21:00
      return '今晚 21:00 开放规划';
    }
    return '';
  },

  // 获取本周（周一到周日）的日期数组
  getWeekDates(date) {
    const d = new Date(date);
    const day = d.getDay();
    const monday = new Date(d);
    monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const wd = new Date(monday);
      wd.setDate(monday.getDate() + i);
      dates.push(this.dateToStr(wd));
    }
    return dates;
  },

  // 周计划：获取设置窗口对应的"目标周一"
  // 规则：周日或周一进入设置窗口时，目标周一是：
  //   - 今天是周日 → 明天（下周一）
  //   - 今天是周一 → 今天
  getWeeklyTargetMonday() {
    const now = new Date();
    const day = now.getDay(); // 0=周日, 1=周一, ...
    const target = new Date(now);
    if (day === 0) {
      // 周日 → 下周一
      target.setDate(now.getDate() + 1);
    }
    // 周一 → 今天（默认）
    // 注意：只有周日或周一才应调用此函数
    return this.dateToStr(target);
  },

  // 判断是否在周计划设置窗口（周日00:00 ～ 周一23:59）
  isWeeklyPlanningTime() {
    const d = new Date();
    const day = d.getDay();
    return day === 0 || day === 1;
  },

  // 给一个日期字符串，判断它属于哪个"周计划目标周"（返回该周周一的日期字符串）
  // 用于判断某天的任务是否应由周计划生成
  getMondayOfWeek(dateStr) {
    const d = this.strToDate(dateStr);
    const day = d.getDay();
    const monday = new Date(d);
    monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    return this.dateToStr(monday);
  },

};


// Storage 不再自执行初始化，由 App.init() 统一管理
