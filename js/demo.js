/**
 * 示例数据加载器
 * 用法：
 *   1. URL 加参数：http://localhost:8080/?demo=1  （自动加载）
 *   2. 控制台运行：Demo.load()
 *   3. 清空数据：Demo.clear()
 */
const Demo = {
  // 默认奖品（与 storage.js 中的 DEFAULT_PRIZES 保持一致）
  _defaultPrizes() {
    return [
      { id: '', name: '幸运大奖',   emoji: '🎉', points: 200, color: '#ef4444', rarity: 'legendary', image: '', type: 'normal' },
      { id: '', name: '感谢参与',   emoji: '😊', points: 0,    color: '#94a3b8', rarity: 'common',    image: '', type: 'normal' },
      { id: '', name: '积分+50',    emoji: '🪙', points: 50,   color: '#f59e0b', rarity: 'uncommon',  image: '', type: 'normal' },
      { id: '', name: '再来一次',   emoji: '🔄', points: 50,   color: '#3b82f6', rarity: 'rare',      image: '', type: 'refund' },
      { id: '', name: '积分+20',    emoji: '🪙', points: 20,   color: '#10b981', rarity: 'common',    image: '', type: 'normal' },
      { id: '', name: '感谢参与',   emoji: '😊', points: 0,    color: '#94a3b8', rarity: 'common',    image: '', type: 'normal' },
      { id: '', name: '积分+100',   emoji: '🪙', points: 100,  color: '#8b5cf6', rarity: 'epic',      image: '', type: 'normal' },
      { id: '', name: '感谢参与',   emoji: '😊', points: 0,    color: '#94a3b8', rarity: 'common',    image: '', type: 'normal' },
    ].map(p => ({ ...p, id: Utils.uuid() }));
  },

  // 默认商城商品（与 storage.js 中的 _defaultShopItems 保持一致）
  _defaultShopItems() {
    return [
      // 全局样式
      { id: '', icon: '🌙', name: '深色模式', desc: '解锁深色主题，保护眼睛', cost: 600, stock: 1, category: 'theme', color: '#6366f1', effect: 'darkMode' },
      { id: '', icon: '✨', name: '毛玻璃特效', desc: '卡片和弹窗启用毛玻璃模糊效果', cost: 400, stock: 1, category: 'theme', color: '#06b6d4', effect: 'glassmorphism' },
      { id: '', icon: '🌸', name: '樱花粉主题', desc: '温柔樱花粉配色，少女心爆棚', cost: 500, stock: 1, category: 'theme', color: '#ec4899', effect: 'sakura' },
      { id: '', icon: '🤖', name: '赛博朋克', desc: '机械霓虹科技风主题', cost: 700, stock: 1, category: 'theme', color: '#00f0ff', effect: 'cyberpunk' },
      // 吉祥物皮肤 - 动物娘化系列
      { id: '', icon: '🦊', name: '小狐娘·焰', desc: '巫女服狐娘，蓬松大尾+铃铛腰带', cost: 800, stock: 1, category: 'mascot', color: '#ea580c', effect: 'fox' },
      { id: '', icon: '🐱', name: '猫娘·小夜', desc: '异色瞳哥特猫娘，慵懒月光系', cost: 800, stock: 1, category: 'mascot', color: '#7c3aed', effect: 'cat' },
    ].map(item => ({ ...item, id: Utils.uuid() }));
  },

  load() {
    // 确保 Storage 已初始化
    if (!Storage._data) Storage.init();

    const today = Utils.todayStr();
    const todayDate = Utils.strToDate(today);

    // 本周一到周日
    const monday = new Date(todayDate);
    monday.setDate(todayDate.getDate() - (todayDate.getDay() === 0 ? 6 : todayDate.getDay() - 1));
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      weekDates.push(Utils.dateToStr(d));
    }

    // 下周一到周日
    const nextMonday = new Date(monday);
    nextMonday.setDate(monday.getDate() + 7);
    const nextWeekDates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(nextMonday);
      d.setDate(nextMonday.getDate() + i);
      nextWeekDates.push(Utils.dateToStr(d));
    }

    const data = {
      tasks: [],
      weeklyTasks: [],
      shopItems: this._defaultShopItems(),
      game: {
        points: 10000,
        totalEarned: 520,
        lotteryHistory: [
          { prizeName: '积分+50',  rarity: 'uncommon',  timestamp: Date.now() - 86400000 },
          { prizeName: '幸运大奖', rarity: 'legendary', timestamp: Date.now() - 432000000 },
        ],
        streak: 3,
        bestStreak: 5,
        lastActiveDate: today,
        lastCompletionDate: today,
        prizes: this._defaultPrizes(),
        redeemHistory: [],
        activeSkin: 'default',
        activeTheme: 'default',
      },
      selectedDate: today,
    };

    // ===== 本周每日任务 =====
    const taskTemplates = [
      // 周一
      { title: '团队周会', desc: '同步本周进展', date: weekDates[0], priority: 'high',   category: 'work',   completed: true },
      { title: '整理本周计划', desc: '', date: weekDates[0], priority: 'medium', category: 'work',   completed: true },
      { title: '晨跑 30 分钟', desc: '', date: weekDates[0], priority: 'medium', category: 'health',  completed: true },
      // 周二
      { title: '完成项目方案初稿', desc: 'PPT + 需求文档', date: weekDates[1], priority: 'high',   category: 'work',   completed: true },
      { title: '英语听力练习', desc: 'BBC 30 分钟', date: weekDates[1], priority: 'low',    category: 'study',  completed: false },
      { title: '午休散步', desc: '', date: weekDates[1], priority: 'low',    category: 'health',  completed: true },
      // 周三（今天）
      { title: '代码评审', desc: 'Review 小李的 PR', date: weekDates[2], priority: 'high',   category: 'work',   completed: false },
      { title: '准备周五演示', desc: 'Demo 脚本 + 截图', date: weekDates[2], priority: 'high',   category: 'work',   completed: false },
      { title: '阅读《设计模式》', desc: '第 3 章观察者模式', date: weekDates[2], priority: 'medium', category: 'study',  completed: false },
      { title: '健身房', desc: '胸+三头', date: weekDates[2], priority: 'medium', category: 'health',  completed: false },
      { title: '交水电费', desc: '', date: weekDates[2], priority: 'low',    category: 'life',   completed: true },
      // 周四
      { title: '客户沟通会议', desc: '下午 2 点，确认需求细节', date: weekDates[3], priority: 'high',   category: 'work',   completed: false },
      { title: '提交周报', desc: '', date: weekDates[3], priority: 'medium', category: 'work',   completed: false },
      { title: '学习 TypeScript', desc: '泛型章节', date: weekDates[3], priority: 'medium', category: 'study',  completed: false },
      // 周五
      { title: '项目演示', desc: '向产品/设计演示方案', date: weekDates[4], priority: 'high',   category: 'work',   completed: false },
      { title: '周末计划制定', desc: '', date: weekDates[4], priority: 'low',    category: 'life',   completed: false },
      // 周六
      { title: '睡到自然醒', desc: '', date: weekDates[5], priority: 'low',  category: 'life',   completed: false },
      { title: '看一部电影', desc: '补一下囤的电影', date: weekDates[5], priority: 'low',  category: 'life',   completed: false },
      // 周日
      { title: '周总结 & 复盘', desc: '记录本周收获', date: weekDates[6], priority: 'medium', category: 'study',  completed: false },
      { title: '准备下周计划', desc: '', date: weekDates[6], priority: 'medium', category: 'work',   completed: false },
      // 娱乐
      { title: '看一集动漫', desc: '间谍过家家 S2', date: weekDates[5], priority: 'low', category: 'play', completed: true },
      { title: '打一局王者荣耀', desc: '', date: weekDates[3], priority: 'low', category: 'play', completed: false },
      { title: '看脱口秀综艺', desc: '吐槽大会 new episode', date: weekDates[4], priority: 'low', category: 'play', completed: true },
    ];

    // 凭证示例：文字凭证和图片凭证
    const sampleProofs = [
      null,
      { type: 'text', content: '已完成，代码已合并到 main 分支，PR#342 已通过 Review。', timestamp: Date.now() - 3600000 },
      { type: 'text', content: '跑了 5.2 公里，平均配速 5分42秒，心率区间达标。', timestamp: Date.now() - 7200000 },
      { type: 'text', content: '读完第 3 章，整理了观察者模式的笔记，附 UML 图。', timestamp: Date.now() - 18000000 },
      { type: 'text', content: '水电费已缴纳，支付宝账单截图已保存。', timestamp: Date.now() - 10800000 },
      { type: 'text', content: '会议记录已整理并发到群组，参会人员均已确认。', timestamp: Date.now() - 86400000 },
    ];
    let proofIdx = 0;

    taskTemplates.forEach(t => {
      const task = {
        id: Utils.uuid(),
        title: t.title,
        description: t.desc,
        date: t.date,
        priority: t.priority,
        category: t.category,
        completed: t.completed,
        completedAt: t.completed ? Date.now() - Math.random() * 86400000 : null,
        locked: false,
        lockReason: '',
        weeklyTaskId: null,
        proof: null,
      };
      // 已完成的任务随机分配凭证
      if (t.completed && proofIdx < sampleProofs.length) {
        task.proof = sampleProofs[proofIdx];
        proofIdx++;
      }
      // 今天之前未完成的任务 → 锁定
      if (!t.completed && t.date < today) {
        task.locked = true;
        task.lockReason = '21:00 后未完成任务已锁定';
      }
      data.tasks.push(task);
    });

    // ===== 周计划（本周）=====
    const weeklyTemplates = [
      { title: '每日晨跑/散步', desc: '至少 20 分钟', targetMonday: Utils.dateToStr(monday), priority: 'medium', category: 'health' },
      { title: '阅读 30 分钟', desc: '技术书籍或散文', targetMonday: Utils.dateToStr(monday), priority: 'low',    category: 'study'  },
      { title: '整理桌面和代码', desc: '保持工作环境整洁', targetMonday: Utils.dateToStr(monday), priority: 'low',    category: 'work'   },
    ];
    weeklyTemplates.forEach(wt => {
      data.weeklyTasks.push({
        id: Utils.uuid(),
        title: wt.title,
        description: wt.desc,
        targetMonday: wt.targetMonday,
        priority: wt.priority,
        category: wt.category,
        createdAt: Date.now(),
      });
    });

    // ===== 周计划（下周）=====
    const nextWeeklyTemplates = [
      { title: '每日 LeetCode 一题', desc: '保持算法手感', targetMonday: Utils.dateToStr(nextMonday), priority: 'medium', category: 'study'  },
      { title: '早起 7:30', desc: '', targetMonday: Utils.dateToStr(nextMonday), priority: 'high',   category: 'health' },
    ];
    nextWeeklyTemplates.forEach(wt => {
      data.weeklyTasks.push({
        id: Utils.uuid(),
        title: wt.title,
        description: wt.desc,
        targetMonday: wt.targetMonday,
        priority: wt.priority,
        category: wt.category,
        createdAt: Date.now(),
      });
    });

    // 写入 localStorage (v2 key)
    localStorage.setItem('daily-planner-data-v2', JSON.stringify(data));

    // 提示用户
    console.log('✅ 示例数据已加载！刷新页面即可看到效果。');
    if (typeof Toast !== 'undefined') {
      Toast.show('✅ 示例数据已加载！刷新页面即可看到效果', 'success');
    }
  },

  // 清空数据
  clear() {
    localStorage.removeItem('daily-planner-data-v2');
    localStorage.removeItem('daily-planner-data-v1');
    if (typeof App !== 'undefined' && App.init) {
      App.init();
    }
  },
};

console.log('✅ Demo 已加载！在控制台运行 Demo.load() 加载示例数据，或访问 ?demo=1 自动加载。');

// demo=1 自动加载已由 App.init() 统一处理，此处不再自执行
