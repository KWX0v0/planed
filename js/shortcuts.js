/**
 * shortcuts.js — 键盘快捷键
 * 提升操作效率
 */
const Shortcuts = {
  init() {
    document.addEventListener('keydown', (e) => {
      // 在输入框中不触发快捷键
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
      // 有模态框打开时，Esc 优先关闭弹窗
      if (e.key === 'Escape') {
        this._closeTopModal();
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'n':
          e.preventDefault();
          Tasks.openModal();
          break;
        case 't':
          e.preventDefault();
          Storage.setSelectedDate(Utils.todayStr());
          EventBus.emit('date:changed', Utils.todayStr());
          Calendar.render();
          break;
        case 'arrowleft':
          Calendar.changeMonth(-1);
          break;
        case 'arrowright':
          Calendar.changeMonth(1);
          break;
      }
    });
  },

  _closeTopModal() {
    // 按优先级关闭弹窗
    const modals = [
      { id: 'prizeEditModal', style: 'flex' },
      { id: 'prizeModal', style: 'flex' },
      { id: 'lotteryModal', style: 'flex' },
      { id: 'shopModal', style: 'flex' },
      { id: 'weeklyTaskModal', style: 'flex' },
      { id: 'weeklyModal', style: 'flex' },
      { id: 'styleSwitcherModal', style: 'flex' },
      { id: 'proofModal', style: 'flex' },
      { id: 'proofViewModal', style: 'flex' },
      { id: 'taskModal', style: 'flex' },
      { id: 'confirmModal', style: 'flex' },
      { id: 'weeklyConfirmModal', style: 'flex' },
      { id: 'shopConfirmModal', style: 'flex' },
    ];

    for (const { id, style } of modals) {
      const el = document.getElementById(id);
      if (el && (el.style.display === style || el.style.display === 'flex')) {
        el.style.display = 'none';
        return;
      }
    }
  }
};
