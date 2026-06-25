/**
 * stats.js — 统计模块
 * 环形完成率、本周柱状图、分类饼图、连续打卡
 * 通过 EventBus 订阅事件，不再被其他模块直接调用
 */
const Stats = {
  // 初始化：订阅事件
  init() {
    EventBus.on('date:changed', () => this.render());
    EventBus.on('task:completed', () => this.render());
    EventBus.on('task:uncompleted', () => this.render());
    EventBus.on('task:added', () => this.render());
    EventBus.on('task:deleted', () => this.render());
    EventBus.on('theme:changed', () => this.render());
  },

  render() {
    this.renderRing();
    this.renderBarChart();
    this.renderPieChart();
    this.renderStreak();
  },

  // 今日完成率环形图
  renderRing() {
    const selectedDate = Storage.getSelectedDate();
    const tasks = Storage.getTasksByDate(selectedDate);
    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    const ringFill = document.getElementById('ringFill');
    const ringText = document.getElementById('ringText');

    // 周长 = 2 * π * 52 ≈ 326.7
    const circumference = 326.7;
    const offset = circumference - (circumference * percent / 100);
    ringFill.style.strokeDashoffset = offset;
    ringText.textContent = percent + '%';
  },

  // 本周柱状图
  renderBarChart() {
    const selectedDate = Storage.getSelectedDate();
    const dateObj = Utils.strToDate(selectedDate);
    const weekDates = Utils.getWeekDates(dateObj);
    const todayStr = Utils.todayStr();

    const data = weekDates.map(dateStr => {
      const tasks = Storage.getTasksByDate(dateStr);
      const done = tasks.filter(t => t.completed).length;
      return { dateStr, done, isToday: dateStr === todayStr };
    });

    const maxDone = Math.max(...data.map(d => d.done), 1);
    const weekdays = ['一', '二', '三', '四', '五', '六', '日'];

    const barChart = document.getElementById('barChart');
    barChart.innerHTML = data.map((d, i) => {
      const height = (d.done / maxDone) * 70;
      const countLabel = d.done > 0 ? `<span class="bar-count">${d.done}</span>` : '';
      return `
        <div class="bar-col">
          <div class="bar ${d.isToday ? 'today' : ''}" style="height: ${Math.max(height, 2)}px">
            ${countLabel}
          </div>
          <span class="bar-label">${weekdays[i]}</span>
        </div>
      `;
    }).join('');
  },

  // 分类分布饼图
  renderPieChart() {
    const allTasks = Storage.getTasks();
    const counts = {};
    Object.keys(CATEGORIES).forEach(cat => { counts[cat] = 0; });
    allTasks.forEach(t => { if (CATEGORIES[t.category]) counts[t.category] = (counts[t.category] || 0) + 1; });

    const total = allTasks.length;
    const pieChart = document.getElementById('pieChart');
    const pieLegend = document.getElementById('pieLegend');

    if (total === 0) {
      pieChart.innerHTML = `<circle cx="60" cy="60" r="50" fill="none" stroke="#e2e8f0" stroke-width="16"/>`;
      pieLegend.innerHTML = '<span style="color:#94a3b8;font-size:12px">暂无数据</span>';
      return;
    }

    // 生成 SVG 饼图
    const cx = 60, cy = 60, r = 50;
    let svgContent = '';
    let startAngle = -Math.PI / 2; // 从顶部开始

    Object.entries(counts).forEach(([cat, count]) => {
      if (!CATEGORIES[cat]) return;
      if (count === 0) return;
      if (count === total) {
        svgContent += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${CATEGORIES[cat].color}"/>`;
        return;
      }
      const angle = (count / total) * 2 * Math.PI;
      const endAngle = startAngle + angle;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = angle > Math.PI ? 1 : 0;

      svgContent += `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArc} 1 ${x2},${y2} Z" fill="${CATEGORIES[cat].color}" stroke="#fff" stroke-width="1.5"/>`;
      startAngle = endAngle;
    });

    // 中心圆（环形效果）
    const isDark = document.body.classList.contains('theme-dark');
    const centerFill = isDark ? '#1e293b' : '#fff';
    const textColor = isDark ? '#f1f5f9' : '#1e293b';
    const subTextColor = isDark ? '#94a3b8' : '#94a3b8';
    svgContent += `<circle cx="${cx}" cy="${cy}" r="26" fill="${centerFill}"/>`;
    svgContent += `<text x="${cx}" y="${cy - 4}" fill="${textColor}" font-size="18" font-weight="700" text-anchor="middle">${total}</text>`;
    svgContent += `<text x="${cx}" y="${cy + 12}" fill="${subTextColor}" font-size="9" text-anchor="middle">总任务</text>`;

    pieChart.innerHTML = svgContent;

    // 图例
    pieLegend.innerHTML = Object.entries(counts)
      .filter(([cat, count]) => cat && CATEGORIES[cat] && count > 0)
      .map(([cat, count]) => {
        return `
          <div class="pie-legend-item">
            <span class="pie-legend-color" style="background:${CATEGORIES[cat].color}"></span>
            <span>${CATEGORIES[cat].name}</span>
            <span class="pie-legend-count">${count}</span>
          </div>
        `;
      }).join('');
  },

  // 连续打卡
  renderStreak() {
    Gamification.updateStreak();
    const game = Storage.getGame();
    const el = document.getElementById('streakValue');
    el.textContent = game.streak;
  },
};
