/**
 * 企鹅娘吉祥物 - 互动功能
 * 一只穿着企鹅服的可爱角色，会眨眼、挥翅膀、跟随鼠标、庆祝任务完成
 */
const Mascot = {
  _msgs: [
    '咕咕～今天也要元气满满哦！🐧',
    '记得喝水！保持水分很重要 💧',
    '任务完成后提交凭证，积分到手啦 📎',
    '坚持就是胜利！你已经很棒了 ✨',
    '适时休息一下，效率更高哦 ☕',
    '周计划可以帮你养成好习惯呢 ♻️',
    '积分商城里有好东西，快去兑换吧 🛍️',
    '晚上 21 点后可以规划明天的任务哦 🌙',
    '每完成一个任务都会获得积分，加油！ ⭐',
    '专注 25 分钟，然后休息 5 分钟，效率翻倍！ ⏱️',
    '咕咕嚎嚎！今天也要开心鸭～ 🎉',
    '累了就摸鱼一会儿吧...才怪！快去做任务！😆',
  ],

  _encourageMsgs: [
    '咕咕！还差一点点就完成了，冲鸭！💪',
    '今天的进展不错呢，继续保持～',
    '每一个小任务都是进步，你很棒的！',
    '休息一下再继续，效率更高哦～ 咕咕！',
  ],

  _celebrateMsgs: [
    '太厉害了！任务完成！ 咕咕嚎嚎！🎉',
    '耶！又完成一个，你真棒！ ⭐',
    '完美完成！继续加油哦～ 💪',
    '好棒！积分到手啦！ 咕！🪙',
    '太强了！！企鹅娘为你欢呼！！🐧✨',
  ],

  _blinkTimer: null,
  _speechTimer: null,
  _hideTimer: null,
  _idleTimer: null,
  _currentMsg: '',
  _isWaving: false,

  /**
   * 初始化吉祥物
   */
  init() {
    this._body = document.getElementById('mascotBody');
    this._speech = document.getElementById('mascotSpeech');
    this._pupilLeft = document.getElementById('mascotPupilLeft');
    this._pupilRight = document.getElementById('mascotPupilRight');
    this._mouth = document.getElementById('mascotMouth');

    if (!this._body) return;

    // 关闭按钮
    const closeBtn = document.getElementById('mascotCloseBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('mascotWrapper').style.display = 'none';
        // 30 分钟后恢复
        setTimeout(() => {
          const wrapper = document.getElementById('mascotWrapper');
          if (wrapper) wrapper.style.display = '';
        }, 1800000);
      });
    }

    // 点击事件：挥手欢呼 + 显示提示
    this._body.addEventListener('click', (e) => {
      e.stopPropagation();
      this._onTap();
    });

    // 订阅事件
    EventBus.on('task:completed', () => this.celebrate());
    EventBus.on('date:changed', () => this.onDateChange());
    EventBus.on('theme:changed', () => this.updateTheme());
    EventBus.on('skin:changed', (skinId) => this.setSkin(skinId));

    // 鼠标跟随
    document.addEventListener('mousemove', (e) => {
      if (!this._body) return;
      const rect = this._body.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / 30;
      const dy = (e.clientY - cy) / 30;
      const maxMove = 6;
      const mx = Math.max(-maxMove, Math.min(maxMove, dx));
      const my = Math.max(-maxMove, Math.min(maxMove, dy));
      if (this._pupilLeft) { this._pupilLeft.style.transform = `translate(${mx}px, ${my}px)`; }
      if (this._pupilRight) { this._pupilRight.style.transform = `translate(${mx}px, ${my}px)`; }
    });

    // 眨眼
    this._startBlinking();
    // 随机说话
    this._startRandomSpeech();
    // 空闲动画
    this._startIdleActions();
    // 监听任务变化
    this._observeTaskChanges();
    // 根据时间切换状态
    this._updateMoodByTime();
    setInterval(() => this._updateMoodByTime(), 60000);

    // 加载保存的皮肤
    setTimeout(() => this._loadSavedSkin(), 500);
  },

  // 日期变更时更新欢迎语
  onDateChange() {
    if (!this._speech) return;
    const h = new Date().getHours();
    let msg;
    if (h < 9) msg = '早上好！今天也要加油哦～ ☀️';
    else if (h < 12) msg = '上午好！任务都规划好了吗？ 📋';
    else if (h < 14) msg = '中午好！记得吃午饭补充能量～ 🍱';
    else if (h < 18) msg = '下午好！再努力一下就到晚上了 💪';
    else if (h < 21) msg = '晚上好！快检查一下任务完成了没 ⏰';
    else msg = '夜深了～规划明天的任务吧 🌙';
    this.say(msg);
  },

  // 主题变更
  updateTheme() {
    // 主题变更时吉祥物无需特别处理，皮肤独立
  },

  /**
   * 点击交互：先挥手欢呼，再显示提示
   */
  _onTap() {
    if (this._isWaving) return;
    this._isWaving = true;

    // 触发挥手动画
    this._body.classList.remove('wave', 'bounce');
    void this._body.offsetWidth;
    this._body.classList.add('wave');

    // 短暂延迟后显示气泡
    setTimeout(() => {
      this._showRandomTip();
    }, 300);

    // 动画结束后恢复
    setTimeout(() => {
      this._body.classList.remove('wave');
      this._isWaving = false;
    }, 800);
  },

  /**
   * 眼珠跟随鼠标
   */
  _followMouse(e) {
    if (!this._pupilLeft || !this._pupilRight) return;

    const bodyRect = this._body.getBoundingClientRect();
    const cx = bodyRect.left + bodyRect.width / 2;
    const cy = bodyRect.top + bodyRect.height / 2;

    const dx = (e.clientX - cx) / (window.innerWidth / 2);
    const dy = (e.clientY - cy) / (window.innerHeight / 2);

    const moveX = Math.max(-3, Math.min(3, dx * 3.5));
    const moveY = Math.max(-2.5, Math.min(2.5, dy * 3));

    this._pupilLeft.style.transform = `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px))`;
    this._pupilRight.style.transform = `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px))`;
  },

  /**
   * 开始眨眼
   */
  _startBlinking() {
    const blink = () => {
      const leftEye = this._body?.querySelector('.mascot-eye-left');
      const rightEye = this._body?.querySelector('.mascot-eye-right');
      if (leftEye && rightEye) {
        leftEye.classList.add('blinking');
        rightEye.classList.add('blinking');
        setTimeout(() => {
          leftEye.classList.remove('blinking');
          rightEye.classList.remove('blinking');
        }, 280);
      }
    };

    const scheduleBlink = () => {
      const delay = 2500 + Math.random() * 4000;
      this._blinkTimer = setTimeout(() => {
        blink();
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
  },

  /**
   * 定时随机说话
   */
  _startRandomSpeech() {
    const speak = () => {
      // 如果当前没有显示消息且没在睡觉，随机说一句
      if (this._speech && !this._speech.classList.contains('show') && !this._body.classList.contains('sleeping')) {
        const msg = this._msgs[Math.floor(Math.random() * this._msgs.length)];
        this.say(msg, 5000);
      }
      const delay = 18000 + Math.random() * 18000;
      this._speechTimer = setTimeout(speak, delay);
    };
    setTimeout(speak, 6000);
  },

  /**
   * 随机 idle 动作（轻微摇摆、小跳跃等）
   */
  _startIdleActions() {
    const idleAction = () => {
      if (this._body.classList.contains('sleeping') || this._body.classList.contains('celebrate')) return;

      const actions = ['tilt-left', 'tilt-right', 'hop'];
      const action = actions[Math.floor(Math.random() * actions.length)];

      switch (action) {
        case 'tilt-left':
          this._body.style.transform = `translateX(-2px) rotate(-3deg)`;
          setTimeout(() => { if (!this._body.classList.contains('sleeping')) this._body.style.transform = ''; }, 800);
          break;
        case 'tilt-right':
          this._body.style.transform = `translateX(2px) rotate(3deg)`;
          setTimeout(() => { if (!this._body.classList.contains('sleeping')) this._body.style.transform = ''; }, 800);
          break;
        case 'hop':
          this._body.style.transform = `translateY(-6px) scale(1.03)`;
          setTimeout(() => { if (!this._body.classList.contains('sleeping')) this._body.style.transform = ''; }, 350);
          break;
      }
    };

    // 每 8-15 秒触发一个随机动作
    const scheduleAction = () => {
      const delay = 8000 + Math.random() * 7000;
      this._idleTimer = setTimeout(() => {
        idleAction();
        scheduleAction();
      }, delay);
    };
    scheduleAction();
  },

  /**
   * 显示一条消息
   */
  say(text, duration = 4000) {
    if (!this._speech) return;
    this._speech.textContent = text;
    this._speech.classList.add('show');

    clearTimeout(this._hideTimer);
    this._hideTimer = setTimeout(() => {
      this._speech.classList.remove('show');
    }, duration);
  },

  /**
   * 点击：显示随机提示
   */
  _showRandomTip() {
    const tips = [
      ...this._msgs,
      '你知道吗？连续完成任务 7 天可以获得额外奖励哦！',
      '把大任务拆成小任务，完成起来更容易！',
      '晚上 21 点后规划明天的任务，早上起来直接开始！',
      '周计划一旦设置，每天都会自动出现，超方便的～',
      '完成任务后提交凭证，以后回顾起来会很有成就感！',
      '试试按优先级筛选任务，先做最重要的事情！',
      '咕咕！今天又是充满希望的一天！🌟',
    ];
    const tip = tips[Math.floor(Math.random() * tips.length)];
    this.say(tip, 6000);

    // 弹跳效果（与 wave 叠加）
    this._body.classList.remove('bounce');
    void this._body.offsetWidth;
    this._body.classList.add('bounce');
  },

  /**
   * 庆祝任务完成 — 跳跃 + 翅膀扇动
   */
  celebrate() {
    if (!this._body) return;

    // 嘴巴变成开心状
    if (this._mouth) this._mouth.classList.add('happy');

    // 清除其他动画状态
    this._body.classList.remove('wave', 'bounce');
    void this._body.offsetWidth;

    // 庆祝动画（跳跃+翅膀扇动）
    this._body.classList.remove('celebrate');
    void this._body.offsetWidth;
    this._body.classList.add('celebrate');

    // 说一句庆祝的话
    const msg = this._celebrateMsgs[Math.floor(Math.random() * this._celebrateMsgs.length)];
    this.say(msg, 4500);

    // 2.5秒后恢复嘴巴
    setTimeout(() => {
      if (this._mouth) this._mouth.classList.remove('happy');
    }, 2800);

    // 动画结束后移除 class
    setTimeout(() => {
      this._body.classList.remove('celebrate');
    }, 1000);
  },

  /**
   * 鼓励用户
   */
  encourage() {
    const msg = this._encourageMsgs[Math.floor(Math.random() * this._encourageMsgs.length)];
    this.say(msg, 4500);

    // 小幅度弹跳表示关心
    this._body.classList.remove('bounce');
    void this._body.offsetWidth;
    this._body.classList.add('bounce');
  },

  /**
   * 根据时间更新心情/状态
   */
  _updateMoodByTime() {
    if (!this._body) return;
    const hour = new Date().getHours();

    // 23点后睡觉
    if (hour >= 23 || hour < 6) {
      this._body.classList.add('sleeping');
      this._body.style.animation = 'none';
      if (!document.querySelector('.mascot-sleep-zzz')) {
        const zzz = document.createElement('div');
        zzz.className = 'mascot-sleep-zzz';
        zzz.textContent = 'Zzz...';
        this._body.appendChild(zzz);
      }
    } else {
      this._body.classList.remove('sleeping');
      this._body.style.animation = '';
      const zzz = document.querySelector('.mascot-sleep-zzz');
      if (zzz) zzz.remove();
    }
  },

  /**
   * 监听任务变化（用于触发庆祝）
   */
  _observeTaskChanges() {
    const taskList = document.getElementById('taskList');
    if (!taskList) return;

    let prevCompleted = 0;

    const checkTasks = () => {
      const tasks = Storage.getTasksByDate(Storage.getSelectedDate());
      const completed = tasks.filter(t => t.completed).length;
      const total = tasks.length;

      // 检测到新完成的任务
      if (completed > prevCompleted && prevCompleted > 0) {
        this.celebrate();
      }
      // 全部完成时特别庆祝
      if (total > 0 && completed === total && completed !== prevCompleted) {
        setTimeout(() => {
          this.say('🎉 今日任务全部完成！你太厉害了！企鹅娘超骄傲的！🐧✨', 6000);
        }, 1200);
      }
      prevCompleted = completed;
    };

    const observer = new MutationObserver(checkTasks);
    observer.observe(taskList, { childList: true, subtree: true });
    setInterval(checkTasks, 3000);
  },

  // ====== 切换皮肤 ======
  setSkin(skinName) {
    const body = document.querySelector('.mascot-body');
    if (!body) return;
    body.dataset.skin = skinName;

    const game = Storage.getGame();
    if (game) {
      game.activeSkin = skinName;
      Storage._data.game = game;
      Storage.save();
    }

    // 换皮肤时来个小庆祝
    this._body.classList.remove('bounce');
    void this._body.offsetWidth;
    this._body.classList.add('bounce');
  },

  getSkin() {
    const game = Storage.getGame();
    return game ? (game.activeSkin || 'default') : 'default';
  },

  _loadSavedSkin() {
    const skin = this.getSkin();
    if (skin && skin !== 'default') {
      this.setSkin(skin);
    }
  },
};

// Mascot 不再自执行初始化，由 App.init() 统一管理
