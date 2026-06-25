/**
 * shop.js — 积分商城
 * 商品浏览、兑换、兑换历史
 */
const Shop = {
  _redeemItemId: null,

  // ====== 初始化 ======
  init() {
    // 商城入口按钮
    const shopBtn = document.getElementById('shopBtn');
    if (shopBtn) {
      shopBtn.addEventListener('click', () => this.openShopModal());
    }

    // 商城弹窗关闭
    const shopModalClose = document.getElementById('shopModalClose');
    if (shopModalClose) shopModalClose.addEventListener('click', () => this.closeShopModal());
    const shopModalCancel = document.getElementById('shopModalCancel');
    if (shopModalCancel) shopModalCancel.addEventListener('click', () => this.closeShopModal());
    const shopModal = document.getElementById('shopModal');
    if (shopModal) {
      shopModal.addEventListener('click', (e) => {
        if (e.target.id === 'shopModal') this.closeShopModal();
      });
    }

    // 兑换确认
    const shopConfirmNo = document.getElementById('shopConfirmNo');
    if (shopConfirmNo) shopConfirmNo.addEventListener('click', () => this.closeRedeemConfirm());
    const shopConfirmYes = document.getElementById('shopConfirmYes');
    if (shopConfirmYes) shopConfirmYes.addEventListener('click', () => this.confirmRedeem());

    // 兑换历史
    const shopHistoryBtn = document.getElementById('shopHistoryBtn');
    if (shopHistoryBtn) {
      shopHistoryBtn.addEventListener('click', () => this.toggleHistory());
    }
    const shopHistoryClose = document.getElementById('shopHistoryClose');
    if (shopHistoryClose) {
      shopHistoryClose.addEventListener('click', () => this.closeHistory());
    }

    // 分类筛选
    document.querySelectorAll('.shop-category-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.shop-category-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.renderShopItems(e.currentTarget.dataset.category || 'all');
      });
    });
  },

  // ====== 打开商城 ======
  openShopModal() {
    const modal = document.getElementById('shopModal');
    if (modal) modal.style.display = 'flex';
    // 默认渲染当前选中的分类
    const activeBtn = document.querySelector('.shop-category-btn.active');
    this.renderShopItems(activeBtn ? activeBtn.dataset.category : 'theme');
    this.updateShopPoints();
  },

  closeShopModal() {
    const modal = document.getElementById('shopModal');
    if (modal) modal.style.display = 'none';
    this._redeemItemId = null;
    // 同时关闭历史面板
    const panel = document.getElementById('shopHistoryPanel');
    if (panel) panel.classList.remove('show');
  },

  // ====== 更新积分显示 ======
  updateShopPoints() {
    const game = Storage.getGame();
    const el = document.getElementById('shopPointsValue');
    if (el) el.textContent = game.points;
  },

  // ====== 渲染商品列表 ======
  renderShopItems(category) {
    const grid = document.getElementById('shopItemsGrid');
    if (!grid) return;

    let items = [];
    try {
      items = Storage.getShopItems();
    } catch (e) {
      console.error('获取商城商品失败:', e);
      grid.innerHTML = '<div class="shop-empty">加载商品失败，请刷新页面</div>';
      return;
    }

    if (category && category !== 'all') {
      items = items.filter(item => item.category === category);
    }

    if (items.length === 0) {
      grid.innerHTML = '<div class="shop-empty">暂无商品</div>';
      return;
    }

    const game = Storage.getGame();
    const now = Date.now();

    grid.innerHTML = items.map(item => {
      const canAfford = game.points >= item.cost;
      const inStock = item.stock > 0;
      const cardClass = [
        'shop-item',
        !inStock ? 'out-of-stock' : '',
        !canAfford ? 'cannot-afford' : '',
      ].filter(Boolean).join(' ');

      return `
        <div class="${cardClass}" data-id="${item.id}">
          <div class="shop-item-icon" style="background: ${item.color}20; color: ${item.color}">
            <span>${item.icon}</span>
          </div>
          <div class="shop-item-info">
            <div class="shop-item-name">${this.escape(item.name)}</div>
            <div class="shop-item-desc">${this.escape(item.desc || '')}</div>
            <div class="shop-item-footer">
              <span class="shop-item-cost"><span class="coin-icon" style="width:16px;height:16px;font-size:10px;vertical-align:middle;">✦</span> ${item.cost}</span>
              <span class="shop-item-stock">库存: ${item.stock}</span>
            </div>
          </div>
          <button class="btn btn-shop-redeem ${!canAfford || !inStock ? 'btn-disabled' : ''}"
                  data-id="${item.id}"
                  ${!canAfford || !inStock ? 'disabled' : ''}>
            ${!inStock ? '已售罄' : !canAfford ? '积分不足' : '兑换'}
          </button>
        </div>
      `;
    }).join('');

    // 绑定兑换按钮事件
    grid.querySelectorAll('.btn-shop-redeem:not([disabled])').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.askRedeem(btn.dataset.id);
      });
    });
  },

  // ====== 兑换确认 ======
  askRedeem(itemId) {
    const item = Storage.getShopItemById(itemId);
    if (!item) {
      Toast.show('商品不存在', 'error');
      return;
    }

    this._redeemItemId = itemId;
    const game = Storage.getGame();

    const confirmText = document.getElementById('shopConfirmText');
    if (confirmText) {
      confirmText.textContent = `确认兑换「${item.icon} ${item.name}」？\n将消耗 ${item.cost} 积分（当前积分：${game.points}）`;
    }
    const confirmModal = document.getElementById('shopConfirmModal');
    if (confirmModal) confirmModal.style.display = 'flex';
  },

  closeRedeemConfirm() {
    const confirmModal = document.getElementById('shopConfirmModal');
    if (confirmModal) confirmModal.style.display = 'none';
    this._redeemItemId = null;
  },

  confirmRedeem() {
    if (!this._redeemItemId) return;

    let result;
    try {
      result = Storage.redeemShopItem(this._redeemItemId);
    } catch (e) {
      console.error('兑换失败:', e);
      Toast.show('兑换失败，请重试', 'error');
      this.closeRedeemConfirm();
      return;
    }

    if (result.success) {
      Toast.show(result.message, 'success');
      this.showRedeemSuccess(result.item);
      const activeBtn = document.querySelector('.shop-category-btn.active');
      this.renderShopItems(activeBtn ? activeBtn.dataset.category : 'theme');
      this.updateShopPoints();
      // 同步更新顶部积分显示
      const pointsVal = document.getElementById('pointsValue');
      if (pointsVal) pointsVal.textContent = Storage.getGame().points;
      // 应用商品效果
      if (result.item && result.item.effect) {
        Shop.applyEffect(result.item.effect, result.item.id);
      }
    } else {
      Toast.show(result.message, 'error');
    }

    this.closeRedeemConfirm();
  },

  // ====== 兑换成功动画 ======
  showRedeemSuccess(item) {
    const overlay = document.getElementById('redeemSuccessOverlay');
    if (!overlay) return;

    const card = document.getElementById('redeemSuccessCard');
    if (card) {
      card.innerHTML = `
        <div class="redeem-success-icon" style="color: ${item.color}">${item.icon}</div>
        <div class="redeem-success-name">${this.escape(item.name)}</div>
        <div class="redeem-success-desc">${this.escape(item.desc || '')}</div>
        <div class="redeem-success-cost">- ${item.cost} <span class="coin-icon" style="width:16px;height:16px;font-size:10px;vertical-align:middle;">✦</span></div>
      `;
    }

    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.remove('show');
    }, 2500);
  },

  // ====== 兑换历史 ======
  toggleHistory() {
    const panel = document.getElementById('shopHistoryPanel');
    if (!panel) return;

    if (panel.classList.contains('show')) {
      panel.classList.remove('show');
      return;
    }

    this.renderHistory();
    panel.classList.add('show');
  },

  closeHistory() {
    const panel = document.getElementById('shopHistoryPanel');
    if (panel) panel.classList.remove('show');
  },

  renderHistory() {
    const list = document.getElementById('shopHistoryList');
    if (!list) return;

    let history = [];
    try {
      history = Storage.getRedeemHistory();
    } catch (e) {
      console.error('获取兑换历史失败:', e);
      list.innerHTML = '<div class="shop-empty">加载失败</div>';
      return;
    }

    if (history.length === 0) {
      list.innerHTML = '<div class="shop-empty">暂无兑换记录</div>';
      return;
    }

    list.innerHTML = history.map(h => {
      const date = new Date(h.timestamp);
      const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
      return `
        <div class="shop-history-item">
          <span class="shop-history-icon">${h.itemIcon || '🎁'}</span>
          <span class="shop-history-name">${this.escape(h.itemName || '')}</span>
          <span class="shop-history-cost">-<span class="coin-icon" style="width:14px;height:14px;font-size:9px;vertical-align:middle;">✦</span> ${h.cost}</span>
          <span class="shop-history-date">${dateStr}</span>
        </div>
      `;
    }).join('');
  },

  // ====== 工具 ======
  escape(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },
  // ====== 应用商品效果 ======
  applyEffect(effect, itemId) {
    // effect → themeId 映射（与 storage.js 中 _defaultShopItems 的 effect 值对应）
    const effectToThemeId = {
      darkMode: 'dark',
      glassmorphism: 'glass',
      sakura: 'sakura',
      cyberpunk: 'cyber',
    };

    // 全局样式效果
    if (effectToThemeId[effect]) {
      const themeId = effectToThemeId[effect];
      if (typeof StyleSwitcher !== 'undefined' && StyleSwitcher._applyThemePermanent) {
        StyleSwitcher._applyThemePermanent(themeId);
      } else {
        // 降级：直接操作 DOM（不持久化）
        document.body.classList.remove('theme-dark', 'theme-glass', 'theme-sakura', 'theme-cyber');
        document.body.classList.add('theme-' + themeId);
        Toast.show('🎨 主题已切换！', 'success');
      }
      return;
    }

    // 吉祥物皮肤效果
    const skinEffects = ['fox', 'cat', 'dog', 'panda', 'halloween'];
    if (skinEffects.includes(effect)) {
      if (typeof Mascot !== 'undefined' && Mascot.setSkin) {
        Mascot.setSkin(effect);
      }
      Toast.show('🐱 皮肤已切换！', 'success');
    }
  },
};

// Shop 初始化由 App.init() 统一管理，不再自执行
