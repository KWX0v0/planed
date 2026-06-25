/**
 * calendar.js — 日历组件
 * 迷你月历渲染、月份导航、日期选择、任务指示器
 */

const Calendar = {
  viewYear: null,
  viewMonth: null,  // 0-11

  init() {
    const today = new Date();
    this.viewYear = today.getFullYear();
    this.viewMonth = today.getMonth();

    document.getElementById('prevMonth').addEventListener('click', () => this.changeMonth(-1));
    document.getElementById('nextMonth').addEventListener('click', () => this.changeMonth(1));

    this.render();
  },

  changeMonth(delta) {
    this.viewMonth += delta;
    if (this.viewMonth < 0) {
      this.viewMonth = 11;
      this.viewYear--;
    } else if (this.viewMonth > 11) {
      this.viewMonth = 0;
      this.viewYear++;
    }
    this.render();
  },

  render() {
    const grid = document.getElementById('calendarGrid');
    const title = document.getElementById('calTitle');
    const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];

    title.textContent = `${this.viewYear}年 ${monthNames[this.viewMonth]}`;

    // 获取月历数据
    const firstDay = new Date(this.viewYear, this.viewMonth, 1);
    const lastDay = new Date(this.viewYear, this.viewMonth + 1, 0);
    const startWeekday = firstDay.getDay();  // 0=周日
    const daysInMonth = lastDay.getDate();

    // 上月末尾
    const prevMonthLastDay = new Date(this.viewYear, this.viewMonth, 0).getDate();

    const cells = [];
    // 上月填充
    for (let i = startWeekday - 1; i >= 0; i--) {
      cells.push({ day: prevMonthLastDay - i, otherMonth: true, date: null });
    }
    // 本月
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = Utils.dateToStr(new Date(this.viewYear, this.viewMonth, d));
      cells.push({ day: d, otherMonth: false, date: dateStr });
    }
    // 下月填充
    const totalCells = Math.ceil(cells.length / 7) * 7;
    let nextDay = 1;
    while (cells.length < totalCells) {
      cells.push({ day: nextDay++, otherMonth: true, date: null });
    }

    // 获取所有有任务的日期集合
    const tasks = Storage.getTasks();
    const datesWithTasks = new Set(tasks.map(t => t.date));

    const selectedDate = Storage.getSelectedDate();
    const todayStr = Utils.todayStr();

    grid.innerHTML = cells.map(cell => {
      const classes = ['cal-day'];
      if (cell.otherMonth) classes.push('other-month');
      if (cell.date === todayStr) classes.push('today');
      if (cell.date === selectedDate) classes.push('selected');

      const dot = (cell.date && datesWithTasks.has(cell.date) && !cell.otherMonth) ? '<span class="dot"></span>' : '';
      const clickAttr = cell.date ? `data-date="${cell.date}"` : '';

      return `<div class="${classes.join(' ')}" ${clickAttr}>${cell.day}${dot}</div>`;
    }).join('');

    // 绑定点击事件
    grid.querySelectorAll('.cal-day[data-date]').forEach(el => {
      el.addEventListener('click', () => {
        const dateStr = el.dataset.date;
        Storage.setSelectedDate(dateStr);
        this.render();
        // 通过事件总线通知其他模块，不再硬编码 Tasks.render() / Stats.render()
        EventBus.emit('date:changed', dateStr);
      });
    });
  },
};
