/**
 * style-switcher.js — 样式切换器
 * 支持全局主题和吉祥物皮肤的小窗预览与切换
 */
const StyleSwitcher = {
  // 主题列表（id 对应 CSS class: theme-{id}）
  _themes: [
    { id: 'default',  name: '默认主题',  desc: '清新浅色主题',                      icon: '🎨', previewBg: '#f8fafc', previewPrimary: '#6366f1', previewCard: '#ffffff',       previewBorder: '#e2e8f0' },
    { id: 'dark',     name: '🌙 深色模式', desc: '护眼深色主题',                      icon: '🌙', previewBg: '#0f172a', previewPrimary: '#818cf8', previewCard: '#1e293b',       previewBorder: '#334155' },
    { id: 'sakura',   name: '🌸 樱花粉',   desc: '温柔樱花粉配色',                  icon: '🌸', previewBg: '#fff1f2', previewPrimary: '#ec4899', previewCard: '#ffffff',       previewBorder: '#fbcfe8' },
    { id: 'glass',    name: '✨ 毛玻璃',   desc: '毛玻璃模糊特效',                  icon: '✨', previewBg: '#f8fafc', previewPrimary: '#6366f1', previewCard: 'rgba(255,255,255,0.55)', previewBorder: 'rgba(255,255,255,0.3)' },
    { id: 'cyber',    name: '🤖 赛博朋克', desc: '机械霓虹科技风',                  icon: '🤖', previewBg: '#0a0e17', previewPrimary: '#00f0ff', previewCard: '#111827',       previewBorder: '#1e3a5f' },
  ],

  // 皮肤列表 - 动物娘化系列
  _skins: [
    { id: 'default',  name: '🐧 企鹅娘·小冰', icon: '🐧', faceGrad: ['#e0e7ff','#c7d2fe','#a5b4fc'], earGrad: ['#1a1a2e','#0f3460'], blush: 'rgba(255,150,150,0.4)', desc: '经典企鹅娘，默认皮肤' },
    { id: 'fox',      name: '🦊 小狐娘·焰', icon: '🦊', faceGrad: ['#fff7ed','#ffedd5','#fed7aa'], earGrad: ['#ea580c','#c2410c'], blush: 'rgba(251,146,60,0.4)', desc: '巫女服狐娘，蓬松大尾' },
    { id: 'cat',      name: '🐱 猫娘·小夜', icon: '🐱', faceGrad: ['#fdf2f8','#f5d0fe','#e9d5ff'], earGrad: ['#3b0764','#2e1065'], blush: 'rgba(192,132,252,0.35)', desc: '异色瞳哥特猫娘，慵懒系' },
  ],

  // 主题 effect 映射（themeId → 商城商品 effect 值）
  _themeEffectMap: { dark: 'darkMode', glass: 'glassmorphism', sakura: 'sakura', cyber: 'cyberpunk' },

  _currentTab: 'theme',
  _hoverPreviewTimer: null,
  _restoreTimer: null,
  _baselineTheme: null,   // 进入弹窗时的原始主题（只捕获一次）
  _baselineSkin: null,    // 进入弹窗时的原始皮肤（只捕获一次）
  _isPreviewActive: false,

  // ====== 初始化 ======
  init() {
    const btn = document.getElementById('styleSwitcherBtn');
    if (btn) btn.addEventListener('click', () => this.open());

    const closeBtn = document.getElementById('styleSwitcherClose');
    if (closeBtn) closeBtn.addEventListener('click', () => this.close());

    const modal = document.getElementById('styleSwitcherModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target.id === 'styleSwitcherModal') this.close();
      });
    }

    document.querySelectorAll('.style-switcher-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.style-switcher-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this._currentTab = tab.dataset.tab;
        this._renderCurrentTab();
      });
    });
  },

  // ====== 打开弹窗 ======
  open() {
    const modal = document.getElementById('styleSwitcherModal');
    if (!modal) return;
    modal.style.display = 'flex';

    // 捕获当前实际状态作为基准（只做一次）
    this._capturBaseline();

    // 重置到第一个 tab
    document.querySelectorAll('.style-switcher-tab').forEach(t => t.classList.remove('active'));
    const firstTab = document.querySelector('.style-switcher-tab');
    if (firstTab) firstTab.classList.add('active');
    this._currentTab = 'theme';
    this._renderCurrentTab();
  },

  close() {
    // 关闭时恢复基准状态
    this._restoreBaseline();
    const modal = document.getElementById('styleSwitcherModal');
    if (modal) modal.style.display = 'none';
    this._isPreviewActive = false;
    this._baselineTheme = null;
    this._baselineSkin = null;
  },

  // ====== 捕获基准状态 ======
  _capturBaseline() {
    this._baselineTheme = this._readCurrentThemeFromDOM();
    this._baselineSkin = this._readCurrentSkinFromDOM();
  },

  // ====== 恢复基准状态 ======
  _restoreBaseline() {
    if (this._baselineTheme !== null) {
      this._applyThemeInstant(this._baselineTheme, false);
    }
    if (this._baselineSkin !== null) {
      this._applySkinInstant(this._baselineSkin, false);
    }
  },

  // ======  rendering ======
  _renderCurrentTab() {
    if (this._currentTab === 'theme') {
      this._renderThemes();
    } else {
      this._renderSkins();
    }
  },

  // ====== 渲染主题列表 ======
  _renderThemes() {
    const body = document.getElementById('styleSwitcherBody');
    if (!body) return;

    const activeTheme = this._readCurrentThemeFromDOM();

    let html = '<div class="style-switcher-grid">';
    this._themes.forEach(th => {
      const isActive  = activeTheme === th.id;
      const isOwned = this._isThemeOwned(th.id);
      const ownedClass  = isOwned ? '' : ' not-owned';
      const activeClass  = isActive ? ' active' : '';
      
      // 根据主题ID生成预览内容
      const previewContent = this._getThemePreviewContent(th.id);
      
      html += `
        <div class="style-preview-card${activeClass}${ownedClass}"
             data-theme-id="${th.id}"
             title="${isOwned ? '点击应用此主题' : '尚未拥有，请先到商城兑换'}">
          <div class="style-preview-window theme-preview ${th.id === 'cyber' ? 'cyber-preview' : ''}" id="preview-theme-${th.id}"
               style="--preview-bg:${th.previewBg}; --preview-primary:${th.previewPrimary}; --preview-card:${th.previewCard}; --preview-border:${th.previewBorder}">
            ${previewContent}
          </div>
          <div class="style-preview-info">
            <span class="style-preview-name">${th.icon} ${this._escape(th.name)}</span>
            ${isActive ? '<span class="style-preview-badge active-badge">使用中</span>' : (isOwned ? '<span class="style-preview-badge owned-badge">已拥有</span>' : '<span class="style-preview-badge" style="background:#fef2f2;color:#ef4444;">未拥有</span>')}
          </div>
        </div>`;
    });
    html += '</div>';
    body.innerHTML = html;

    // 绑定事件
    body.querySelectorAll('.style-preview-card').forEach(card => {
      const themeId = card.dataset.themeId;

      card.addEventListener('mouseenter', () => {
        if (this._isThemeOwned(themeId)) {
          this._hoverPreviewTheme(themeId);
        }
      });
      card.addEventListener('mouseleave', () => {
        this._cancelHoverPreview();
      });

      card.addEventListener('click', () => {
        if (!this._isThemeOwned(themeId)) {
          Toast.show('请先到商城兑换此主题！', 'warning');
          return;
        }
        this._applyThemePermanent(themeId);
      });
    });

    this._renderAllThemePreviews();
  },

  // 生成主题预览内容
  _getThemePreviewContent(themeId) {
    switch(themeId) {
      case 'cyber':
        return `
          <div class="preview-cyber-header"></div>
          <div class="preview-cyber-card"></div>
          <div class="preview-cyber-line"></div>
          <div class="preview-cyber-line"></div>
          <div class="preview-cyber-line"></div>
          <div class="preview-cyber-dot"></div>
        `;
      case 'dark':
        return `
          <div style="height:8px;border-radius:4px;background:#818cf8;opacity:0.7;width:60%;margin-bottom:8px;"></div>
          <div style="height:30px;border-radius:6px;background:#1e293b;border:1px solid #334155;width:100%;"></div>
          <div style="height:12px;border-radius:4px;background:#818cf8;opacity:0.3;width:80%;margin-top:4px;"></div>
        `;
      case 'sakura':
        return `
          <div style="height:8px;border-radius:4px;background:#ec4899;opacity:0.7;width:60%;margin-bottom:8px;"></div>
          <div style="height:30px;border-radius:6px;background:#fff;border:1px solid #fbcfe8;width:100%;"></div>
          <div style="height:12px;border-radius:4px;background:#ec4899;opacity:0.3;width:80%;margin-top:4px;"></div>
        `;
      case 'glass':
        return `
          <div style="height:8px;border-radius:4px;background:#6366f1;opacity:0.7;width:60%;margin-bottom:8px;"></div>
          <div style="height:30px;border-radius:6px;background:rgba(255,255,255,0.55);border:1px solid rgba(255,255,255,0.3);width:100%;backdrop-filter:blur(8px);"></div>
          <div style="height:12px;border-radius:4px;background:#6366f1;opacity:0.3;width:80%;margin-top:4px;"></div>
        `;
      default:
        return `
          <div style="height:8px;border-radius:4px;background:${themeId === 'default' ? '#6366f1' : '#6366f1'};opacity:0.7;width:60%;margin-bottom:8px;"></div>
          <div style="height:30px;border-radius:6px;background:#fff;border:1px solid #e2e8f0;width:100%;"></div>
          <div style="height:12px;border-radius:4px;background:#818cf8;opacity:0.3;width:80%;margin-top:4px;"></div>
        `;
    }
  },

  // ====== 渲染皮肤列表 ======
  _renderSkins() {
    const body = document.getElementById('styleSwitcherBody');
    if (!body) return;

    const activeSkin = this._readCurrentSkinFromDOM();

    let html = '<div class="style-switcher-grid">';
    this._skins.forEach(sk => {
      const isActive  = activeSkin === sk.id;
      const isOwned = this._isSkinOwned(sk.id);
      const ownedClass  = isOwned ? '' : ' not-owned';
      const activeClass  = isActive ? ' active' : '';
      html += `
        <div class="style-preview-card${activeClass}${ownedClass}"
             data-skin-id="${sk.id}"
             title="${isOwned ? '点击应用此皮肤' : '尚未拥有，请先到商城兑换'}">
          <div class="style-preview-window skin-preview" id="preview-skin-${sk.id}">
          </div>
          <div class="style-preview-info">
            <span class="style-preview-name">${this._escape(sk.name)}</span>
            ${isActive ? '<span class="style-preview-badge active-badge">使用中</span>' : (isOwned ? '<span class="style-preview-badge owned-badge">已拥有</span>' : '<span class="style-preview-badge" style="background:#fef2f2;color:#ef4444;">未拥有</span>')}
          </div>
        </div>`;
    });
    html += '</div>';
    body.innerHTML = html;

    body.querySelectorAll('.style-preview-card').forEach(card => {
      const skinId = card.dataset.skinId;

      card.addEventListener('mouseenter', () => {
        if (this._isSkinOwned(skinId)) {
          this._hoverPreviewSkin(skinId);
        }
      });
      card.addEventListener('mouseleave', () => {
        this._cancelHoverPreview();
      });

      card.addEventListener('click', () => {
        if (!this._isSkinOwned(skinId)) {
          Toast.show('请先到商城兑换此皮肤！', 'warning');
          return;
        }
        this._applySkinPermanent(skinId);
      });
    });

    this._renderAllSkinPreviews();
  },

  // ====== 渲染主题小窗预览 ======
  _renderAllThemePreviews() {
    this._themes.forEach(th => {
      const el = document.getElementById('preview-theme-' + th.id);
      if (!el) return;
      el.style.background = th.previewBg;
      el.innerHTML = `
        <div style="height:8px;border-radius:4px;background:${th.previewPrimary};opacity:0.7;width:60%;margin:8px 0 0 8px;"></div>
        <div style="height:24px;border-radius:5px;background:${th.previewCard};border:1px solid ${th.previewBorder};width:calc(100% - 16px);margin:8px 8px 0 8px;"></div>
        <div style="height:6px;border-radius:3px;background:${th.previewPrimary};opacity:0.25;width:80%;margin:4px 0 0 8px;"></div>
        <div style="height:6px;border-radius:3px;background:${th.previewPrimary};opacity:0.25;width:50%;margin:4px 0 0 8px;"></div>
      `;
    });
  },

  // ====== 渲染皮肤小窗预览 ======
  _renderAllSkinPreviews() {
    this._skins.forEach(sk => {
      const el = document.getElementById('preview-skin-' + sk.id);
      if (!el) return;
      const fg = sk.faceGrad;
      const eg = sk.earGrad;
      el.innerHTML = `
        <div style="position:relative;width:44px;height:44px;margin-top:10px;border-radius:50% 50% 46% 46%;background:linear-gradient(160deg,${fg[0]} 0%,${fg[1]} 50%,${fg[2]} 100%);box-shadow:0 2px 6px rgba(0,0,0,0.1);">
          <div style="position:absolute;top:-7px;left:2px;width:14px;height:16px;background:linear-gradient(135deg,${eg[0]},${eg[1]});border-radius:50% 50% 0 0;transform:rotate(-15deg);"></div>
          <div style="position:absolute;top:-7px;right:2px;width:14px;height:16px;background:linear-gradient(135deg,${eg[0]},${eg[1]});border-radius:50% 50% 0 0;transform:rotate(15deg);"></div>
          <div style="position:absolute;top:16px;left:11px;width:7px;height:8px;background:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;">
            <div style="width:3.5px;height:3.5px;background:#1c1917;border-radius:50%;"></div>
          </div>
          <div style="position:absolute;top:16px;right:11px;width:7px;height:8px;background:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;">
            <div style="width:3.5px;height:3.5px;background:#1c1917;border-radius:50%;"></div>
          </div>
          <div style="position:absolute;top:24px;left:50%;transform:translateX(-50%);width:5px;height:3.5px;background:#1c1917;border-radius:50%;"></div>
          <div style="position:absolute;top:29px;left:50%;transform:translateX(-50%);width:8px;height:4px;border-bottom:2px solid #7c3aed;border-radius:0 0 50% 50%;"></div>
          ${sk.blush ? `<div style="position:absolute;top:26px;left:5px;width:7px;height:4px;border-radius:50%;background:${sk.blush};"></div><div style="position:absolute;top:26px;right:5px;width:7px;height:4px;border-radius:50%;background:${sk.blush};"></div>` : ''}
        </div>`;
      el.style.background = '#f8fafc';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
    });
  },

  // ====== 悬停预览：主题 ======
  _hoverPreviewTheme(themeId) {
    // 总是恢复到基准，再预览目标
    this._restoreBaseline();
    this._applyThemeInstant(themeId, false);
    this._isPreviewActive = true;
  },

  // ====== 悬停预览：皮肤 ======
  _hoverPreviewSkin(skinId) {
    this._restoreBaseline();
    this._applySkinInstant(skinId, false);
    this._isPreviewActive = true;
  },

  // ====== 取消悬停预览 ======
  _cancelHoverPreview() {
    if (!this._isPreviewActive) return;
    this._restoreBaseline();
    this._isPreviewActive = false;
  },

  // ====== 永久应用主题 ======
  _applyThemePermanent(themeId) {
    this._applyThemeInstant(themeId);
    // 保存到 Storage
    const game = Storage.getGame();
    if (game) {
      game.activeTheme = themeId;
      Storage._data.game = game;
      Storage.save();
    }
    this._isPreviewActive = false;
    // 更新基准
    this._baselineTheme = themeId;
    Toast.show('🎨 主题已切换！', 'success');
    this._renderThemes();
  },

  // ====== 永久应用皮肤 ======
  _applySkinPermanent(skinId) {
    if (typeof Mascot !== 'undefined' && Mascot.setSkin) {
      Mascot.setSkin(skinId);
    }
    this._isPreviewActive = false;
    this._baselineSkin = skinId;
    Toast.show('🐱 皮肤已切换！', 'success');
    this._renderSkins();
  },

  // ====== 即时应用主题（仅 DOM，不保存）======
  _applyThemeInstant(themeId) {
    const body = document.body;
    body.classList.remove('theme-dark', 'theme-glass', 'theme-sakura', 'theme-cyber');
    if (themeId !== 'default') {
      body.classList.add('theme-' + themeId);
    }
  },

  // ====== 即时应用皮肤（仅 DOM，不保存）======
  _applySkinInstant(skinId) {
    const mascotBody = document.querySelector('.mascot-body');
    if (mascotBody) {
      mascotBody.dataset.skin = skinId;
    }
  },

  // ====== 从 DOM 读取当前主题 ======
  _readCurrentThemeFromDOM() {
    const body = document.body;
    if (body.classList.contains('theme-dark'))    return 'dark';
    if (body.classList.contains('theme-glass'))    return 'glass';
    if (body.classList.contains('theme-sakura'))   return 'sakura';
    if (body.classList.contains('theme-cyber'))    return 'cyber';
    return 'default';
  },

  // ====== 从 DOM 读取当前皮肤 ======
  _readCurrentSkinFromDOM() {
    const mascotBody = document.querySelector('.mascot-body');
    if (mascotBody && mascotBody.dataset.skin) {
      return mascotBody.dataset.skin;
    }
    return 'default';
  },

  // ====== 判断主题是否已拥有 ======
  _isThemeOwned(themeId) {
    if (themeId === 'default') return true;
    // 方式1：当前 DOM 中已应用此主题 → 说明已拥有
    if (this._readCurrentThemeFromDOM() === themeId) return true;
    // 方式2：检查商城商品 stock 是否为 0（已兑换）
    const items = Storage.getShopItems ? Storage.getShopItems() : [];
    const effect = this._themeEffectMap[themeId] || themeId;
    const item = items.find(i => i.effect === effect);
    if (item) return item.stock <= 0;
    return false;
  },

  // ====== 判断皮肤是否已拥有 ======
  _isSkinOwned(skinId) {
    if (skinId === 'default') return true;
    if (this._readCurrentSkinFromDOM() === skinId) return true;
    const items = Storage.getShopItems ? Storage.getShopItems() : [];
    const item = items.find(i => i.effect === skinId);
    if (item) return item.stock <= 0;
    return false;
  },

  // ====== 工具 ======
  _escape(s) {
    if (!s) return '';
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },
};

// StyleSwitcher 初始化由 App.init() 统一管理，不再自执行
