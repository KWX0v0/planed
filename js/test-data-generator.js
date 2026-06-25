/**
 * test-data.js — 测试数据生成器
 * 在浏览器控制台中运行此脚本，自动生成测试数据
 * 使用方法：
 *   1. 打开 http://localhost:3004
 *   2. 按 F12 打开开发者工具
 *   3. 复制本文件内容粘贴到 Console 标签
 *   4. 按回车执行
 */

// 生成测试数据
(function generateTestData() {
  console.log('🚀 开始生成测试数据...');

  // 清空现有数据（v2 key）
  localStorage.removeItem('daily-planner-data-v2');
  localStorage.removeItem('daily-planner-data-v1');
  console.log('✅ 已清空现有数据');

  // 获取今天的日期
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  
  // 获取本周一的日期
  const monday = new Date(today);
  const day = today.getDay();
  const diff = today.getDate() - day + (day === 0 ? -6 : 1);
  monday.setDate(diff);
  const mondayStr = monday.toISOString().split('T')[0];

  // 生成本周日期数组
  const weekDates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekDates.push(d.toISOString().split('T')[0]);
  }

  // 测试任务数据
  const tasks = [
    // 今天的任务
    { title: '完成项目文档编写', description: '编写 API 文档和用户手册', date: todayStr, priority: 'high', category: 'work', completed: true },
    { title: '晨跑 30 分钟', description: '公园慢跑', date: todayStr, priority: 'medium', category: 'health', completed: true },
    { title: '阅读《深入理解计算机系统》', description: '第 3 章：程序的机器级表示', date: todayStr, priority: 'medium', category: 'study', completed: false },
    { title: '整理桌面和文件', description: '清理下载文件夹', date: todayStr, priority: 'low', category: 'life', completed: false },
    { title: '看一集技术视频', description: 'JavaScript 高级程序设计', date: todayStr, priority: 'low', category: 'play', completed: false },

    // 昨天的任务
    { title: '团队周会', description: '讨论本周工作计划', date: weekDates[0] === todayStr ? weekDates[0] : weekDates[0], priority: 'high', category: 'work', completed: true },
    { title: '健身房锻炼', description: '胸肌和三头肌训练', date: weekDates[0] === todayStr ? weekDates[0] : weekDates[0], priority: 'medium', category: 'health', completed: true },

    // 明天的任务
    { title: '客户演示准备', description: '准备 PPT 和 Demo', date: weekDates[2] === todayStr ? weekDates[2] : weekDates[2], priority: 'high', category: 'work', completed: false },
    { title: '买菜做饭', description: '去超市采购本周食材', date: weekDates[2] === todayStr ? weekDates[2] : weekDates[2], priority: 'medium', category: 'life', completed: false },

    // 本周其他日期的任务
    { title: '代码 Review', description: '审查队友的 PR', date: weekDates[3], priority: 'high', category: 'work', completed: false },
    { title: '学习 TypeScript', description: '泛型和高阶类型', date: weekDates[3], priority: 'medium', category: 'study', completed: false },
    { title: '瑜伽练习', description: '30 分钟线上课程', date: weekDates[4], priority: 'medium', category: 'health', completed: false },
    { title: '看电影', description: '《沙丘 2》', date: weekDates[5], priority: 'low', category: 'play', completed: false },
    { title: '家庭聚餐', description: '周末家庭聚餐', date: weekDates[6], priority: 'low', category: 'life', completed: false },
  ];

  // 周计划数据
  const weeklyTasks = [
    { title: '每日晨跑', description: '每天早上跑步 30 分钟', priority: 'medium', category: 'health' },
    { title: '完成工作日报', description: '每天下班前填写工作日报', priority: 'high', category: 'work' },
    { title: '学习 1 小时', description: '每天至少学习 1 小时新技术', priority: 'medium', category: 'study' },
  ];

  // 游戏数据
  const game = {
    points: 350,
    totalEarned: 500,
    lotteryHistory: [
      { prize: '积分+50', emoji: '🪙', points: 50, timestamp: Date.now() - 86400000 },
      { prize: '感谢参与', emoji: '😊', points: 0, timestamp: Date.now() - 172800000 },
    ],
    redeemHistory: [
      { itemName: '🌙 深色模式', itemIcon: '🌙', cost: 600, timestamp: Date.now() - 86400000 },
    ],
    streak: 3,
    bestStreak: 5,
    lastActiveDate: todayStr,
    lastCompletionDate: todayStr,
    prizes: null,
    activeSkin: 'default',
    activeTheme: 'default',
  };

  // 构建完整数据结构
  const data = {
    tasks: tasks.map((task, index) => ({
      id: 'test-task-' + (index + 1),
      title: task.title,
      description: task.description || '',
      date: task.date,
      priority: task.priority,
      category: task.category,
      completed: task.completed,
      completedAt: task.completed ? Date.now() - Math.random() * 86400000 : null,
      createdAt: Date.now() - Math.random() * 7 * 86400000,
      locked: false,
      lockReason: '',
      proof: null,
      weeklyTaskId: null,
    })),
    weeklyTasks: weeklyTasks.map((task, index) => ({
      id: 'test-weekly-' + (index + 1),
      title: task.title,
      description: task.description || '',
      targetMonday: mondayStr,
      priority: task.priority,
      category: task.category,
      createdAt: Date.now() - Math.random() * 7 * 86400000,
    })),
    shopItems: [
      { id: '_theme_dark', name: '🌙 深色模式', desc: '解锁深色主题，保护眼睛', icon: '🌙', cost: 600, stock: 0, category: 'theme', color: '#6366f1', effect: 'darkMode' },
      { id: '_theme_glass', name: '✨ 毛玻璃特效', desc: '卡片和弹窗启用毛玻璃模糊效果', icon: '✨', cost: 400, stock: 1, category: 'theme', color: '#06b6d4', effect: 'glassmorphism' },
      { id: '_theme_sakura', name: '🌸 樱花粉主题', desc: '温柔樱花粉配色，少女心爆棚', icon: '🌸', cost: 500, stock: 1, category: 'theme', color: '#ec4899', effect: 'sakura' },
      { id: '_theme_cyber', name: '🤖 赛博朋克', desc: '机械霓虹科技风主题', icon: '🤖', cost: 700, stock: 1, category: 'theme', color: '#00f0ff', effect: 'cyberpunk' },
      { id: '_skin_dog', name: '🐶 小狗狗皮肤', desc: '吉祥物变身可爱小柴犬', icon: '🐶', cost: 600, stock: 1, category: 'mascot', color: '#f59e0b', effect: 'dog' },
      { id: '_skin_fox', name: '🦊 小狐狸皮肤', desc: '吉祥物变身机灵小狐狸', icon: '🦊', cost: 600, stock: 1, category: 'mascot', color: '#f97316', effect: 'fox' },
      { id: '_skin_panda', name: '🐼 小熊猫皮肤', desc: '吉祥物变身憨憨小熊猫', icon: '🐼', cost: 800, stock: 1, category: 'mascot', color: '#3b82f6', effect: 'panda' },
      { id: '_skin_halloween', name: '🎃 万圣节皮肤', desc: '限时！吉祥物穿上万圣节装扮', icon: '🎃', cost: 300, stock: 5, category: 'mascot', color: '#a855f7', effect: 'halloween' },
    ],
    game: game,
    selectedDate: todayStr,
  };

  // 保存到 localStorage (v2 key)
  localStorage.setItem('daily-planner-data-v2', JSON.stringify(data));

  console.log('✅ 测试数据生成完成！');
  console.log('📊 统计数据：');
  console.log('  - 任务总数：', data.tasks.length);
  console.log('  - 已完成：', data.tasks.filter(t => t.completed).length);
  console.log('  - 待完成：', data.tasks.filter(t => !t.completed).length);
  console.log('  - 周计划：', data.weeklyTasks.length);
  console.log('  - 当前积分：', data.game.points);
  console.log('  - 连续打卡：', data.game.streak, '天');
  console.log('');
  console.log('🔄 请刷新页面查看效果！');
  console.log('   按 F5 或 Ctrl+R 刷新页面');

  return data;
})();
