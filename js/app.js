/**
 * app.js — 应用统一入口
 * 管理模块初始化顺序，确保依赖关系正确
 */
const App = {
  init() {
    // === 第 1 层：基础设施 ===
    Storage.init();

    // === 第 2 层：事件订阅（不产生 DOM 副作用） ===
    Stats.init();       // 订阅 date:changed / task:completed 等事件
    Mascot.init();      // 订阅 task:completed 等事件，初始化动画

    // === 第 3 层：UI 组件 ===
    Calendar.init();
    Gamification.init();
    Shop.init();
    StyleSwitcher.init();
    Shortcuts.init();

    // === 第 4 层：任务管理（依赖其他模块就绪） ===
    Tasks.init();

    // === 首次渲染 ===
    Stats.render();

    // === 恢复已保存的主题/皮肤 ===
    this._restoreTheme();

    // === 自动加载示例数据（URL 参数 ?demo=1） ===
    if (new URLSearchParams(location.search).has('demo')) {
      Demo.load();
    }
  },

  // 恢复上次保存的主题和吉祥物皮肤
  _restoreTheme() {
    const game = Storage.getGame();
    if (!game) return;

    // 恢复主题
    if (game.activeTheme && game.activeTheme !== 'default') {
      const body = document.body;
      body.classList.remove('theme-dark', 'theme-glass', 'theme-sakura', 'theme-cyber');
      body.classList.add('theme-' + game.activeTheme);
    }

    // 恢复皮肤
    if (game.activeSkin && game.activeSkin !== 'default') {
      const mascotBody = document.querySelector('.mascot-body');
      if (mascotBody) {
        mascotBody.dataset.skin = game.activeSkin;
      }
    }
  }
};

// 页面加载完成后统一启动
document.addEventListener('DOMContentLoaded', () => App.init());
