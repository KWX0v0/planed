/**
 * event-bus.js — 轻量发布/订阅
 * 解耦模块间通信，替代硬编码的跨模块调用
 */
const EventBus = {
  _events: {},

  /**
   * 订阅事件
   * @param {string} event - 事件名
   * @param {Function} fn - 回调函数
   */
  on(event, fn) {
    (this._events[event] ||= []).push(fn);
  },

  /**
   * 取消订阅
   * @param {string} event - 事件名
   * @param {Function} fn - 回调函数
   */
  off(event, fn) {
    const list = this._events[event];
    if (list) this._events[event] = list.filter(f => f !== fn);
  },

  /**
   * 发布事件
   * @param {string} event - 事件名
   * @param {*} data - 事件数据
   */
  emit(event, data) {
    (this._events[event] || []).forEach(fn => {
      try { fn(data); } catch (e) { console.error(`[EventBus] ${event}:`, e); }
    });
  }
};
