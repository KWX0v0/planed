/**
 * gamification.js — 积分与抽卡系统
 * 游戏风格抽卡 + 用户自定义奖品管理
 */

// 优先级配置（兼容 storage.js 中的 const 定义）
var PRIORITIES = window.PRIORITIES || {
  high:   { name: '高', color: '#ef4444', points: 30 },
  medium: { name: '中', color: '#f59e0b', points: 20 },
  low:    { name: '低', color: '#3b82f6', points: 10 },
};

const Gamification = {
  LOTTERY_COST: 50,
  isDrawing: false,
  editingPrizeId: null,

  // ====== 积分管理 ======

  earnPoints(priority) {
    const pts = PRIORITIES[priority].points;
    Storage.addPoints(pts);
    this.updatePointsDisplay();
    EventBus.emit('points:changed', { amount: pts });
    return pts;
  },

  losePoints(priority) {
    const pts = PRIORITIES[priority].points;
    Storage.addPoints(-pts);
    this.updatePointsDisplay();
    EventBus.emit('points:changed', { amount: -pts });
    return pts;
  },

  checkDailyBonus(dateStr) {
    const tasks = Storage.getTasksByDate(dateStr);
    if (tasks.length === 0) return false;
    const allDone = tasks.every(t => t.completed);
    const game = Storage.getGame();
    if (allDone && game.lastCompletionDate !== dateStr) {
      Storage.addPoints(50);
      game.lastCompletionDate = dateStr;
      Storage.save();
      this.updatePointsDisplay();
      return true;
    }
    return false;
  },

  updateStreak() {
    const game = Storage.getGame();
    const today = Utils.todayStr();
    const tasks = Storage.getTasksByDate(today);
    const hasCompleted = tasks.length > 0 && tasks.every(t => t.completed);

    if (hasCompleted) {
      if (game.lastActiveDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = Utils.dateToStr(yesterday);
        if (game.lastActiveDate === yesterdayStr) {
          game.streak += 1;
        } else {
          game.streak = 1;
        }
        game.lastActiveDate = today;
        if (game.streak > game.bestStreak) {
          game.bestStreak = game.streak;
        }
        Storage.save();
      }
    }
    return game.streak;
  },

  updatePointsDisplay() {
    const game = Storage.getGame();
    const el = document.getElementById('pointsValue');
    if (el) {
      const current = parseInt(el.textContent) || 0;
      this.animateNumber(el, current, game.points, 400);
    }
  },

  animateNumber(el, from, to, duration) {
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const value = Math.round(from + (to - from) * progress);
      el.textContent = value;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  // ====== 抽卡系统 ======

  openLottery() {
    const game = Storage.getGame();
    document.getElementById('lotteryPoints').textContent = game.points;
    document.getElementById('lotteryModal').style.display = 'flex';
    this.resetGachaStage();
  },

  closeLottery() {
    document.getElementById('lotteryModal').style.display = 'none';
    this.isDrawing = false;
  },

  resetGachaStage() {
    // 重置为选卡界面
    document.getElementById('gachaStage').style.display = 'block';
    document.getElementById('gachaResult').style.display = 'none';
    document.getElementById('drawAgainBtn').style.display = 'none';
    document.getElementById('gachaHint').textContent = '选择一张卡牌，揭晓你的奖励';
    this.renderGachaCards();
  },

  renderGachaCards() {
    const container = document.getElementById('gachaCards');
    const cardCount = 5;
    let html = '';
    for (let i = 0; i < cardCount; i++) {
      html += `
        <div class="gacha-card-back" data-index="${i}" style="animation-delay: ${i * 0.1}s">
          ?
        </div>
      `;
    }
    container.innerHTML = html;

    // 绑定点击
    container.querySelectorAll('.gacha-card-back').forEach(card => {
      card.addEventListener('click', () => this.drawCard(card));
    });
  },

  drawCard(selectedCard) {
    if (this.isDrawing) return;
    this.isDrawing = true;

    const game = Storage.getGame();
    if (game.points < this.LOTTERY_COST) {
      Toast.show('积分不足，快去完成任务赚取积分吧！', 'warning');
      this.isDrawing = false;
      return;
    }

    // 扣积分
    Storage.spendPoints(this.LOTTERY_COST);
    this.updatePointsDisplay();
    document.getElementById('lotteryPoints').textContent = Storage.getGame().points;

    // 隐藏提示
    document.getElementById('gachaHint').textContent = '揭晓中...';

    // 禁用其他卡牌
    const allCards = document.querySelectorAll('#gachaCards .gacha-card-back');
    allCards.forEach(c => {
      if (c !== selectedCard) {
        c.style.opacity = '0.4';
        c.style.pointerEvents = 'none';
      }
    });

    // 随机选择奖品
    const prizes = Storage.getPrizes();
    if (prizes.length === 0) {
      Toast.show('请先添加奖品！', 'error');
      this.isDrawing = false;
      return;
    }
    const prize = prizes[Math.floor(Math.random() * prizes.length)];
    const rarity = prize.rarity || 'common';
    const rarityCfg = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;

    // 翻牌动画
    selectedCard.classList.add('flipping');

    // 等待翻牌动画后展示结果
    setTimeout(() => {
      this.showGachaResult(prize, rarity, rarityCfg);
    }, 700);
  },

  showGachaResult(prize, rarity, rarityCfg) {
    // 隐藏卡牌选择区
    document.getElementById('gachaStage').style.display = 'none';

    // 显示结果区
    const resultArea = document.getElementById('gachaResult');
    resultArea.style.display = 'block';

    // 渲染结果卡牌
    const wrapper = document.getElementById('resultCardWrapper');
    let cardHtml = `<div class="result-card" data-rarity="${rarity}">`;
    cardHtml += `<div class="result-card-emoji">${prize.emoji || '🎁'}</div>`;
    cardHtml += `<div class="result-card-name">${this.escape(prize.name)}</div>`;
    cardHtml += `<span class="result-card-rarity">${rarityCfg.label}</span>`;
    if (prize.points > 0) {
      cardHtml += `<div class="result-info">+${prize.points} 积分</div>`;
    } else if (prize.type === 'refund') {
      cardHtml += `<div class="result-info">🔄 积分已返还</div>`;
    }
    cardHtml += '</div>';
    wrapper.innerHTML = cardHtml;

    // 渲染结果信息
    const info = document.getElementById('resultInfo');
    let detailText = '';
    if (prize.type === 'refund') {
      Storage.addPoints(this.LOTTERY_COST);
      this.updatePointsDisplay();
      detailText = `积分已返还！再来一次吧`;
    } else if (prize.points > 0) {
      Storage.addPoints(prize.points);
      this.updatePointsDisplay();
      detailText = `获得 ${prize.points} 积分！`;
    } else {
      detailText = '再接再厉，下次一定中！';
    }

    info.innerHTML = `
      <div class="result-rarity" style="background:${rarityCfg.color};color:#fff;">${rarityCfg.name}</div>
      <div class="result-title">${this.escape(prize.name)}</div>
      <div class="result-detail">${detailText}</div>
    `;

    // 记录历史
    Storage.addLotteryHistory({
      date: Utils.todayStr(),
      time: Date.now(),
      prize: prize.name,
      points: prize.points,
      cost: this.LOTTERY_COST,
      rarity: rarity,
    });

    document.getElementById('lotteryPoints').textContent = Storage.getGame().points;

    // 显示"再抽一次"按钮
    const drawAgainBtn = document.getElementById('drawAgainBtn');
    if (Storage.getGame().points >= this.LOTTERY_COST) {
      drawAgainBtn.style.display = 'inline-flex';
    } else {
      drawAgainBtn.style.display = 'none';
    }

    this.isDrawing = false;
  },

  drawAgain() {
    if (this.isDrawing) return;
    this.resetGachaStage();
  },

  escape(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  // ====== 奖品管理 ======

  openPrizeManage() {
    document.getElementById('prizeModal').style.display = 'flex';
    this.renderPrizeList();
  },

  closePrizeManage() {
    document.getElementById('prizeModal').style.display = 'none';
    // 返回抽卡界面时刷新积分显示
    document.getElementById('lotteryPoints').textContent = Storage.getGame().points;
    this.resetGachaStage();
  },

  renderPrizeList() {
    const prizes = Storage.getPrizes();
    const listEl = document.getElementById('prizeList');

    if (prizes.length === 0) {
      listEl.innerHTML = '<p style="text-align:center;color:var(--color-text-light);padding:20px;">还没有奖品，点击下方按钮添加</p>';
      return;
    }

    listEl.innerHTML = prizes.map(prize => {
      const rarity = prize.rarity || 'common';
      const rarityCfg = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
      const iconContent = prize.image
        ? `<img src="${prize.image}" alt="">`
        : `${prize.emoji || '🎁'}`;
      const pointsText = prize.type === 'refund'
        ? '返还积分'
        : (prize.points > 0 ? `+${prize.points} 积分` : '无积分');

      return `
        <div class="prize-item" style="--prize-rarity-color: ${rarityCfg.color};">
          <div class="prize-item-icon">${iconContent}</div>
          <div class="prize-item-info">
            <div class="prize-item-name">${this.escape(prize.name)}</div>
            <div class="prize-item-meta">
              <span class="prize-item-rarity">${rarityCfg.name}</span>
              <span>${pointsText}</span>
            </div>
          </div>
          <div class="prize-item-actions">
            <button class="task-action-btn prize-edit" data-id="${prize.id}" title="编辑">✏️</button>
            <button class="task-action-btn delete prize-delete" data-id="${prize.id}" title="删除">🗑️</button>
          </div>
        </div>
      `;
    }).join('');

    // 绑定事件
    listEl.querySelectorAll('.prize-edit').forEach(btn => {
      btn.addEventListener('click', () => this.openPrizeEdit(btn.dataset.id));
    });
    listEl.querySelectorAll('.prize-delete').forEach(btn => {
      btn.addEventListener('click', () => this.deletePrize(btn.dataset.id));
    });
  },

  // 奖品编辑弹窗
  openPrizeEdit(prizeId) {
    this.editingPrizeId = prizeId || null;
    const titleEl = document.getElementById('prizeEditTitle');

    if (prizeId) {
      const prize = Storage.getPrizeById(prizeId);
      titleEl.textContent = '编辑奖品';
      document.getElementById('prizeName').value = prize.name;
      document.getElementById('prizePoints').value = prize.points;
      document.getElementById('prizeRarity').value = prize.rarity || 'common';
      document.getElementById('prizeEmoji').value = prize.emoji || '';
      document.getElementById('prizeType').value = prize.type || 'normal';
      document.getElementById('prizeImageUrl').value = '';
      this.currentPrizeImage = prize.image || '';
    } else {
      titleEl.textContent = '添加奖品';
      document.getElementById('prizeName').value = '';
      document.getElementById('prizePoints').value = '0';
      document.getElementById('prizeRarity').value = 'common';
      document.getElementById('prizeEmoji').value = '🎁';
      document.getElementById('prizeType').value = 'normal';
      document.getElementById('prizeImageUrl').value = '';
      this.currentPrizeImage = '';
    }

    this.updatePrizeImagePreview();
    document.getElementById('prizeEditModal').style.display = 'flex';
  },

  closePrizeEdit() {
    document.getElementById('prizeEditModal').style.display = 'none';
    this.editingPrizeId = null;
    this.currentPrizeImage = '';
  },

  updatePrizeImagePreview() {
    const preview = document.getElementById('prizeImagePreview');
    if (this.currentPrizeImage) {
      preview.innerHTML = `<img src="${this.currentPrizeImage}" alt="">`;
    } else {
      preview.innerHTML = '<span class="preview-placeholder">无图片</span>';
    }
  },

  // 图片上传处理（压缩为 base64）
  handleImageUpload(file) {
    if (!file || !file.type.startsWith('image/')) {
      Toast.show('请选择图片文件', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // 压缩到最大 200x200
        const canvas = document.createElement('canvas');
        const maxDim = 200;
        let { width, height } = img;
        if (width > height) {
          if (width > maxDim) { height = height * maxDim / width; width = maxDim; }
        } else {
          if (height > maxDim) { width = width * maxDim / height; height = maxDim; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        this.currentPrizeImage = canvas.toDataURL('image/jpeg', 0.8);
        this.updatePrizeImagePreview();
        Toast.show('图片已添加', 'success');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  },

  handleImageUrl() {
    const url = document.getElementById('prizeImageUrl').value.trim();
    if (!url) return;
    this.currentPrizeImage = url;
    this.updatePrizeImagePreview();
  },

  clearPrizeImage() {
    this.currentPrizeImage = '';
    document.getElementById('prizeImageUrl').value = '';
    this.updatePrizeImagePreview();
  },

  savePrize() {
    const name = document.getElementById('prizeName').value.trim();
    if (!name) {
      Toast.show('请输入奖品名称', 'error');
      return;
    }

    const data = {
      name,
      points: parseInt(document.getElementById('prizePoints').value) || 0,
      rarity: document.getElementById('prizeRarity').value,
      emoji: document.getElementById('prizeEmoji').value.trim() || '🎁',
      type: document.getElementById('prizeType').value,
      image: this.currentPrizeImage || '',
      color: RARITY_CONFIG[document.getElementById('prizeRarity').value].color,
    };

    if (this.editingPrizeId) {
      Storage.updatePrize(this.editingPrizeId, data);
      Toast.show('奖品已更新', 'success');
    } else {
      Storage.addPrize(data);
      Toast.show('奖品已添加', 'success');
    }

    this.closePrizeEdit();
    this.renderPrizeList();
  },

  deletePrize(id) {
    const prize = Storage.getPrizeById(id);
    if (!prize) return;
    // 简易确认：直接删除并提示
    Storage.deletePrize(id);
    Toast.show(`已删除「${prize.name}」`, 'success');
    this.renderPrizeList();
  },

  resetPrizes() {
    if (confirm('确定恢复默认奖品？当前自定义奖品将被替换。')) {
      Storage.resetPrizes();
      Toast.show('已恢复默认奖品', 'success');
      this.renderPrizeList();
    }
  },

  // ====== 初始化 ======
  init() {
    this.updatePointsDisplay();
    this.currentPrizeImage = '';

    // 安全绑定辅助函数
    const bind = (id, evt, handler) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(evt, handler);
    };

    // 抽卡入口
    bind('lotteryBtn', 'click', () => this.openLottery());
    bind('spinBtn', 'click', () => this.openLottery());

    bind('lotteryClose', 'click', () => this.closeLottery());
    bind('lotteryCancel', 'click', () => this.closeLottery());
    bind('drawAgainBtn', 'click', () => this.drawAgain());

    // 奖品管理
    bind('managePrizesBtn', 'click', () => this.openPrizeManage());
    bind('prizeModalClose', 'click', () => this.closePrizeManage());
    bind('prizeModalDone', 'click', () => this.closePrizeManage());
    bind('resetPrizesBtn', 'click', () => this.resetPrizes());

    // 奖品编辑
    bind('addPrizeBtn', 'click', () => this.openPrizeEdit());
    bind('prizeEditClose', 'click', () => this.closePrizeEdit());
    bind('prizeEditCancel', 'click', () => this.closePrizeEdit());
    bind('prizeEditSave', 'click', () => this.savePrize());

    // 图片上传
    bind('prizeImageUploadBtn', 'click', () => {
      const fileInput = document.getElementById('prizeImageFile');
      if (fileInput) fileInput.click();
    });
    bind('prizeImageFile', 'change', (e) => {
      if (e.target.files[0]) this.handleImageUpload(e.target.files[0]);
      e.target.value = '';
    });
    bind('prizeImageUrl', 'change', () => this.handleImageUrl());
    bind('prizeImageClearBtn', 'click', () => this.clearPrizeImage());

    // 点击遮罩关闭
    bind('lotteryModal', 'click', (e) => {
      if (e.target.id === 'lotteryModal') this.closeLottery();
    });
    bind('prizeModal', 'click', (e) => {
      if (e.target.id === 'prizeModal') this.closePrizeManage();
    });
    bind('prizeEditModal', 'click', (e) => {
      if (e.target.id === 'prizeEditModal') this.closePrizeEdit();
    });
  },
};

// ====== Toast 提示（全局工具）======
const Toast = {
  show(msg, type = '') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'toast ' + (type || 'info');
    el.style.display = 'block';
    // 强制回流后启动入场动画
    void el.offsetWidth;
    el.classList.remove('hiding');
    clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      el.classList.add('hiding');
      setTimeout(() => { el.style.display = 'none'; el.classList.remove('hiding'); }, 250);
    }, 2500);
  },
};
