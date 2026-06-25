/**
 * tasks.js — 任务管理核心
 * 增删改查、完成切换、筛选过滤、任务列表渲染
 * 初始化整个应用
 */


const Tasks = {
  editingId: null,
  pendingDeleteId: null,
  _timeTimer: null,    // 时间检查定时器

  // ====== 初始化 ======
  init() {
    // 顶部日期
    document.getElementById('currentDate').textContent = Utils.formatDateLong(Utils.todayStr());

    // 其他模块的 init 由 App.init() 统一管理，Tasks 不再负责初始化它们

    // 按钮绑定
    document.getElementById('addTaskBtn').addEventListener('click', () => this.openModal());
    document.getElementById('modalClose').addEventListener('click', () => this.closeModal());
    document.getElementById('modalCancel').addEventListener('click', () => this.closeModal());
    document.getElementById('modalConfirm').addEventListener('click', () => this.saveTask());
    document.getElementById('taskModal').addEventListener('click', (e) => {
      if (e.target.id === 'taskModal') this.closeModal();
    });

    // 删除确认
    document.getElementById('confirmNo').addEventListener('click', () => this.closeConfirm());
    document.getElementById('confirmYes').addEventListener('click', () => this.confirmDelete());
    document.getElementById('confirmModal').addEventListener('click', (e) => {
      if (e.target.id === 'confirmModal') this.closeConfirm();
    });

    // 加载示例数据按钮
    const loadDemoBtn = document.getElementById('loadDemoBtn');
    if (loadDemoBtn) {
      loadDemoBtn.addEventListener('click', () => {
        if (typeof Demo !== 'undefined' && Demo.load) {
          Demo.load();
        }
      });
    }

    // 空状态中的添加按钮
    const emptyAddBtn = document.getElementById('emptyAddBtn');
    if (emptyAddBtn) {
      emptyAddBtn.addEventListener('click', () => this.openModal());
    }

    // 筛选器（单选按钮模式）
    document.querySelectorAll('#priorityFilters .filter-chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#priorityFilters .filter-chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.render();
      });
    });
    document.querySelectorAll('#categoryFilters .filter-chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#categoryFilters .filter-chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.render();
      });
    });

    // 周计划按钮
    const weeklyBtn = document.getElementById('weeklyBtn');
    if (weeklyBtn) {
      weeklyBtn.addEventListener('click', () => this.openWeeklyModal());
    }
    // 周计划弹窗关闭
    const weeklyModalClose = document.getElementById('weeklyModalClose');
    if (weeklyModalClose) weeklyModalClose.addEventListener('click', () => this.closeWeeklyModal());
    const weeklyModalCancel = document.getElementById('weeklyModalCancel');
    if (weeklyModalCancel) weeklyModalCancel.addEventListener('click', () => this.closeWeeklyModal());
    const weeklyModal = document.getElementById('weeklyModal');
    if (weeklyModal) {
      weeklyModal.addEventListener('click', (e) => {
        if (e.target.id === 'weeklyModal') this.closeWeeklyModal();
      });
    }
    // 周计划添加按钮
    const weeklyAddBtn = document.getElementById('weeklyAddBtn');
    if (weeklyAddBtn) weeklyAddBtn.addEventListener('click', () => this.openWeeklyTaskModal(null));
    // 周计划任务编辑弹窗
    const weeklyTaskModalClose = document.getElementById('weeklyTaskModalClose');
    if (weeklyTaskModalClose) weeklyTaskModalClose.addEventListener('click', () => this.closeWeeklyTaskModal());
    const weeklyTaskCancel = document.getElementById('weeklyTaskCancel');
    if (weeklyTaskCancel) weeklyTaskCancel.addEventListener('click', () => this.closeWeeklyTaskModal());
    const weeklyTaskSave = document.getElementById('weeklyTaskSave');
    if (weeklyTaskSave) weeklyTaskSave.addEventListener('click', () => this.saveWeeklyTask());
    const weeklyTaskModal = document.getElementById('weeklyTaskModal');
    if (weeklyTaskModal) {
      weeklyTaskModal.addEventListener('click', (e) => {
        if (e.target.id === 'weeklyTaskModal') this.closeWeeklyTaskModal();
      });
    }
    // 周计划删除确认
    const weeklyConfirmNo = document.getElementById('weeklyConfirmNo');
    if (weeklyConfirmNo) weeklyConfirmNo.addEventListener('click', () => this.closeWeeklyConfirm());
    const weeklyConfirmYes = document.getElementById('weeklyConfirmYes');
    if (weeklyConfirmYes) weeklyConfirmYes.addEventListener('click', () => this.confirmDeleteWeekly());
    const weeklyConfirmModal = document.getElementById('weeklyConfirmModal');
    if (weeklyConfirmModal) {
      weeklyConfirmModal.addEventListener('click', (e) => {
        if (e.target.id === 'weeklyConfirmModal') this.closeWeeklyConfirm();
      });
    }

    // 完成凭证弹窗事件
    const proofModalClose = document.getElementById('proofModalClose');
    if (proofModalClose) proofModalClose.addEventListener('click', () => this.closeProofModal());
    const proofModalSkip = document.getElementById('proofModalSkip');
    if (proofModalSkip) proofModalSkip.addEventListener('click', () => this.skipProof());
    const proofModalSubmit = document.getElementById('proofModalSubmit');
    if (proofModalSubmit) proofModalSubmit.addEventListener('click', () => this.submitProof());
    const proofModal = document.getElementById('proofModal');
    if (proofModal) {
      proofModal.addEventListener('click', (e) => {
        if (e.target.id === 'proofModal') this.closeProofModal();
      });
    }

    // 凭证 tab 切换
    document.querySelectorAll('.proof-tab').forEach(tab => {
      tab.addEventListener('click', () => this._switchProofTab(tab.dataset.tab));
    });

    // 凭证图片上传预览
    const proofUploadArea = document.getElementById('proofUploadArea');
    const proofImageInput = document.getElementById('proofImageInput');
    if (proofUploadArea && proofImageInput) {
      proofUploadArea.addEventListener('click', () => proofImageInput.click());
      proofImageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = document.getElementById('proofImagePreview');
          img.src = ev.target.result;
          img.style.display = 'block';
          document.getElementById('proofUploadPlaceholder').style.display = 'none';
        };
        reader.readAsDataURL(file);
      });
    }

    // 查看凭证弹窗关闭
    const proofViewModalClose = document.getElementById('proofViewModalClose');
    if (proofViewModalClose) proofViewModalClose.addEventListener('click', () => this.closeProofView());
    const proofViewModalClose2 = document.getElementById('proofViewModalClose2');
    if (proofViewModalClose2) proofViewModalClose2.addEventListener('click', () => this.closeProofView());
    const proofViewModal = document.getElementById('proofViewModal');
    if (proofViewModal) {
      proofViewModal.addEventListener('click', (e) => {
        if (e.target.id === 'proofViewModal') this.closeProofView();
      });
    }

    // 时间状态
    this.updateTimeState();
    this._timeTimer = setInterval(() => this.updateTimeState(), 60000); // 每分钟检查

    // 订阅日历日期切换事件，确保日历点击后任务列表即时刷新
    EventBus.on('date:changed', () => this.render());

    // 首次渲染
    this.render();
    Stats.render();
  },

  // ====== 任务列表渲染 ======
  getFilters() {
      const priorityBtn = document.querySelector('#priorityFilters .filter-chip-btn.active');
      const categoryBtn = document.querySelector('#categoryFilters .filter-chip-btn.active');
      return {
        priority: priorityBtn ? priorityBtn.dataset.filter : 'all',
        category: categoryBtn ? categoryBtn.dataset.filter : 'all',
      };
  },

  render() {
    const selectedDate = Storage.getSelectedDate();

    // 同步周计划到当天
    Storage.syncWeeklyTasksToDate(selectedDate);

    const isToday = Utils.isToday(selectedDate);
    const isPast = selectedDate < Utils.todayStr();
    const tasks = Storage.getTasksByDate(selectedDate);

    // 标题
    document.getElementById('taskDateTitle').textContent = isToday ? '今日任务' : Utils.formatDateDisplay(selectedDate);

    // 根据日期状态控制添加按钮
    const addBtn = document.getElementById('addTaskBtn');
    if (addBtn) {
      addBtn.style.display = isPast ? 'none' : '';
    }

    // 更新时间状态（控制按钮禁用/提示等）
    this.updateTimeState();

    // 进度
    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    document.getElementById('taskCount').textContent = `${done}/${total}`;
    const progressFill = document.getElementById('progressFill');
    progressFill.style.width = percent + '%';
    progressFill.classList.toggle('full', percent >= 100);
    document.getElementById('progressText').textContent = percent + '%';

    // 筛选
    const { priority, category } = this.getFilters();
    const filtered = tasks.filter(t =>
      (priority === 'all' || t.priority === priority) &&
      (category === 'all' || t.category === category)
    );

    // 更新筛选器计数
    this._updateFilterCounts(tasks);

    const listEl = document.getElementById('taskList');
    const emptyEl = document.getElementById('emptyState');

    if (filtered.length === 0) {
      listEl.innerHTML = '';
      emptyEl.style.display = 'block';
      // 如果所有任务都为空，显示"加载示例"按钮
      const allTasks = Storage.getTasks();
      const demoBtn = document.getElementById('loadDemoBtn');
      if (demoBtn) {
        demoBtn.style.display = allTasks.length === 0 ? 'inline-block' : 'none';
      }
      // 过去日期不显示空状态添加按钮
      const emptyAddBtn = document.getElementById('emptyAddBtn');
      if (emptyAddBtn) {
        emptyAddBtn.style.display = isPast ? 'none' : '';
      }
      return;
    }

    emptyEl.style.display = 'none';

    // 排序：未完成在前，按优先级排序
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    filtered.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    listEl.innerHTML = filtered.map(task => this.renderTaskItem(task, isToday)).join('');

    // 绑定事件（锁定任务的复选框不绑定点击）
    // 只有今日的任务才能切换完成状态
    if (isToday) {
      listEl.querySelectorAll('.task-checkbox:not(.disabled)').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleComplete(el.dataset.id);
        });
      });
      listEl.querySelectorAll('.task-edit').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.openModal(el.dataset.id);
        });
      });
      listEl.querySelectorAll('.task-delete').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.askDelete(el.dataset.id);
        });
      });
    } else {
      // 非今日：只能查看凭证，不能编辑/删除/完成
      listEl.querySelectorAll('.task-delete').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.askDelete(el.dataset.id);
        });
      });
    }

    // 凭证标识点击（所有日期都可查看）
    listEl.querySelectorAll('.task-proof-indicator').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.viewProof(el.dataset.id);
      });
    });
  },

  // ====== 时间状态更新 ======
  updateTimeState() {
    const addBtn = document.getElementById('addTaskBtn');
    const timeHint = document.getElementById('timeHint');
    const now = new Date();
    const h = now.getHours();
    const selectedDate = Storage.getSelectedDate();
    const isToday = Utils.isToday(selectedDate);
    const isPast = selectedDate < Utils.todayStr();

    // 过去日期：不允许添加计划
    if (isPast) {
      addBtn.disabled = true;
      addBtn.title = '过去的日期无法添加计划';
      addBtn.classList.add('btn-disabled');
      if (timeHint) {
        timeHint.textContent = '📅 这是过去的日期，无法添加或修改计划';
        timeHint.className = 'time-hint execution';
        timeHint.style.display = 'block';
      }
      return;
    }

    // 非今日（未来日期）：允许添加但显示提示
    if (!isToday) {
      addBtn.disabled = false;
      addBtn.title = '为未来日期添加计划';
      addBtn.classList.remove('btn-disabled');
      if (timeHint) {
        timeHint.textContent = '📅 你正在为未来日期添加计划';
        timeHint.className = 'time-hint planning';
        timeHint.style.display = 'block';
      }
      return;
    }

    // 今日：检查规划时间窗口
    // 更新添加按钮
    if (Utils.isPlanningTime()) {
      addBtn.disabled = false;
      addBtn.title = '添加计划';
      addBtn.classList.remove('btn-disabled');
    } else {
      addBtn.disabled = true;
      addBtn.title = '规划时间 21:00-09:00 外不可添加计划';
      addBtn.classList.add('btn-disabled');
    }

    // 更新时间提示
    if (timeHint) {
      if (Utils.isPlanningTime()) {
        // 规划窗口：计算到明天09:00的剩余分钟数
        const end = new Date(now);
        end.setDate(end.getDate() + 1);
        end.setHours(9, 0, 0, 0);
        const remainMins = Math.max(0, Math.round((end - now) / 60000));
        const rh = Math.floor(remainMins / 60);
        const rm = remainMins % 60;
        timeHint.textContent = `⏰ 规划窗口开放中（${rh > 0 ? rh + '小时' : ''}${rm}分钟后关闭）`;
        timeHint.className = 'time-hint planning';
        timeHint.style.display = 'block';
      } else {
        // 执行窗口：计算到今天21:00的剩余分钟数
        const end = new Date(now);
        end.setHours(21, 0, 0, 0);
        const remainMins = Math.max(0, Math.round((end - now) / 60000));
        const rh = Math.floor(remainMins / 60);
        const rm = remainMins % 60;
        timeHint.textContent = `⚡ 执行窗口中 · ${rh > 0 ? rh + '小时' : ''}${rm}分钟后锁定未完成计划`;
        timeHint.className = 'time-hint execution';
        timeHint.style.display = 'block';
      }
    }

    // 21:00 后锁定今日未完成任务
    const today = Utils.todayStr();
    if (Utils.isDateLocked(today)) {
      const lockedBefore = Storage.getTasksByDate(today).filter(t => !t.completed && !t.locked).length;
      Storage.lockTasksByDate(today, '21:00 后不可完成');
      const lockedAfter = Storage.getTasksByDate(today).filter(t => !t.completed && !t.locked).length;
      if (lockedBefore !== lockedAfter) {
        this.render();
        Stats.render();
        Calendar.render();
        Toast.show('今日未完成计划已锁定', 'warning');
      }
    }
  },

  renderTaskItem(task, isToday = true) {
    const priName = (PRIORITIES[task.priority] && PRIORITIES[task.priority].name) ? PRIORITIES[task.priority].name : task.priority;
    const catName = (CATEGORIES[task.category] && CATEGORIES[task.category].name) ? CATEGORIES[task.category].name : task.category;
    const pts = (PRIORITIES[task.priority] && PRIORITIES[task.priority].points) ? PRIORITIES[task.priority].points : 0;
    const isLocked = task.locked && !task.completed;

    let classes = 'task-item';
    if (task.completed) classes += ' completed';
    if (isLocked) classes += ' locked';
    if (task.priority) classes += ` priority-${task.priority}`;
    // 非今日日期：添加只读样式
    if (!isToday) classes += ' readonly-task';

    // 复选框：只有今日且非锁定任务才可点击
    const checkboxClass = task.completed ? 'checked' : '';
    const checkboxClickable = isToday && !isLocked && !task.completed;
    const checkboxDisabled = !checkboxClickable;

    return `
      <div class="${classes}" data-id="${task.id}">
        <div class="task-checkbox ${checkboxClass} ${checkboxDisabled ? 'disabled' : ''}"
             data-id="${task.id}"
             ${checkboxClickable ? '' : 'style="cursor:default;opacity:0.6"'}>
          ${isLocked ? '<span class="lock-icon">🔒</span>' : (task.completed ? '✓' : '')}
        </div>
        <div class="task-content">
          <div class="task-title">${this.escape(task.title)}</div>
          ${task.description ? `<div class="task-desc">${this.escape(task.description)}</div>` : ''}
          <div class="task-tags">
            <span class="task-tag priority-${task.priority}">${priName}</span>
            <span class="task-tag cat-${task.category}">${catName}</span>
            ${task.weeklyTaskId ? '<span class="task-tag tag-weekly">♻️ 周计划</span>' : ''}
            ${!task.completed && !isLocked ? `<span class="task-points">+${pts}</span>` : ''}
            ${isLocked ? `<span class="task-locked-tag">${this.escape(task.lockReason || '已锁定')}</span>` : ''}
            ${task.completed && task.proof ? `<span class="task-proof-indicator" data-id="${task.id}" title="查看完成凭证">📎</span>` : ''}
          </div>
        </div>
        <div class="task-actions">
          ${isToday && !isLocked ? `<button class="task-action-btn task-edit" data-id="${task.id}" title="编辑">✏️</button>` : ''}
          ${isToday ? `<button class="task-action-btn delete task-delete" data-id="${task.id}" title="${isLocked ? '删除锁定任务' : '删除'}">🗑️</button>` : ''}
        </div>
      </div>
    `;
  },

  escape(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  // ====== 完成切换 ======
  _pendingCompleteId: null,  // 等待提交凭证的任务ID

  toggleComplete(id) {
    const task = Storage.getTaskById(id);
    if (!task) return;

    // 安全检查：只能完成今日的任务
    if (!Utils.isToday(task.date)) {
      Toast.show('只能完成今日的任务', 'warning');
      return;
    }

    // 检查是否已被锁定
    if (task.locked && !task.completed) {
      Toast.show(`「${task.title}」${task.lockReason || '已锁定，不可完成'}`, 'warning');
      return;
    }

    if (!task.completed) {
      // 标记完成前，先弹凭证弹窗
      this._pendingCompleteId = id;
      this.openProofModal(id);
    } else {
      // 取消完成
      Storage.updateTask(id, { completed: false, completedAt: null, proof: null });
      Gamification.losePoints(task.priority);
      this.render();
      EventBus.emit('task:uncompleted', task);
    }
  },

  // ====== 提交完成凭证弹窗 ======
  openProofModal(taskId) {
    const task = Storage.getTaskById(taskId);
    if (!task) return;

    document.getElementById('proofTaskName').textContent = `任务：${task.title}`;

    // 重置状态
    document.getElementById('proofTextInput').value = '';
    document.getElementById('proofImagePreview').style.display = 'none';
    document.getElementById('proofUploadPlaceholder').style.display = 'flex';
    document.getElementById('proofImageInput').value = '';

    // 默认显示文字tab
    this._switchProofTab('text');

    document.getElementById('proofModal').style.display = 'flex';
  },

  _switchProofTab(tab) {
    document.querySelectorAll('.proof-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.getElementById('proofTabText').style.display = tab === 'text' ? 'block' : 'none';
    document.getElementById('proofTabImage').style.display = tab === 'image' ? 'block' : 'none';
  },

  closeProofModal() {
    document.getElementById('proofModal').style.display = 'none';
    this._pendingCompleteId = null;
  },

  // 提交凭证并完成任务
  submitProof() {
    const taskId = this._pendingCompleteId;
    if (!taskId) return;

    const activeTab = document.querySelector('.proof-tab.active');
    const tabType = activeTab ? activeTab.dataset.tab : 'text';

    let proof = null;

    if (tabType === 'text') {
      const text = document.getElementById('proofTextInput').value.trim();
      if (text) {
        proof = { type: 'text', content: text, timestamp: Date.now() };
      }
    } else if (tabType === 'image') {
      const preview = document.getElementById('proofImagePreview');
      if (preview.style.display !== 'none' && preview.src) {
        proof = { type: 'image', content: preview.src, timestamp: Date.now() };
      }
    }

    // 完成任务
    Storage.updateTask(taskId, { completed: true, completedAt: Date.now(), proof });
    const task = Storage.getTaskById(taskId);
    const earned = Gamification.earnPoints(task.priority);
    this.closeProofModal();
    Toast.show(`完成！+${earned} 积分`, 'success');

    // 吉祥物庆祝 — 通过事件总线
    EventBus.emit('task:completed', task);

    // 检查每日全部完成奖励
    if (Gamification.checkDailyBonus(task.date)) {
      setTimeout(() => Toast.show('今日全部完成！额外 +50 积分 🎉', 'success'), 600);
    }

    this.render();
    Calendar.render();
  },

  // 跳过凭证，直接完成
  skipProof() {
    const taskId = this._pendingCompleteId;
    if (!taskId) return;

    Storage.updateTask(taskId, { completed: true, completedAt: Date.now() });
    const task = Storage.getTaskById(taskId);
    const earned = Gamification.earnPoints(task.priority);
    this.closeProofModal();
    Toast.show(`完成！+${earned} 积分`, 'success');

    // 通过事件总线通知
    EventBus.emit('task:completed', task);

    if (Gamification.checkDailyBonus(task.date)) {
      setTimeout(() => Toast.show('今日全部完成！额外 +50 积分 🎉', 'success'), 600);
    }

    this.render();
    Calendar.render();
  },

  // ====== 查看凭证 ======
  viewProof(taskId) {
    const task = Storage.getTaskById(taskId);
    if (!task || !task.proof) return;

    const body = document.getElementById('proofViewBody');

    if (task.proof.type === 'text') {
      body.innerHTML = `
        <div class="proof-display">
          <div class="proof-display-text">${this.escape(task.proof.content)}</div>
          <div class="proof-display-meta">提交于 ${new Date(task.proof.timestamp).toLocaleString('zh-CN')}</div>
        </div>
      `;
    } else if (task.proof.type === 'image') {
      body.innerHTML = `
        <div class="proof-display">
          <img class="proof-display-image" src="${task.proof.content}" alt="完成凭证">
          <div class="proof-display-meta">提交于 ${new Date(task.proof.timestamp).toLocaleString('zh-CN')}</div>
        </div>
      `;
    }

    document.getElementById('proofViewModal').style.display = 'flex';
  },

  closeProofView() {
    document.getElementById('proofViewModal').style.display = 'none';
  },

  // ====== 模态框 ======
  openModal(taskId) {
    const modal = document.getElementById('taskModal');
    const title = document.getElementById('modalTitle');
    const selectedDate = Storage.getSelectedDate();
    const isPast = selectedDate < Utils.todayStr();

    // 过去日期不允许添加/编辑任务
    if (!taskId && isPast) {
      Toast.show('过去的日期无法添加计划', 'warning');
      return;
    }

    if (taskId) {
      // 编辑模式
      this.editingId = taskId;
      const task = Storage.getTaskById(taskId);
      title.textContent = '编辑计划';
      document.getElementById('taskTitle').value = task.title;
      document.getElementById('taskDesc').value = task.description || '';
      document.getElementById('taskDate').value = task.date;
      document.getElementById('taskPriority').value = task.priority;
      document.getElementById('taskCategory').value = task.category;
    } else {
      // 新增模式
      this.editingId = null;
      title.textContent = '添加计划';
      document.getElementById('taskTitle').value = '';
      document.getElementById('taskDesc').value = '';
      document.getElementById('taskPriority').value = 'medium';
      document.getElementById('taskCategory').value = 'work';

      // 根据时间窗口设定默认日期
      // 21:00～24:00 → 明天；00:00～09:00 → 当日
      let defaultDate;
      const now = new Date();
      const hour = now.getHours();
      if (hour >= 21 && hour < 24) {
        // 21:00~24:00 → 明天
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        defaultDate = Utils.dateToStr(tomorrow);
      } else {
        // 00:00~09:00 → 当天
        defaultDate = Utils.todayStr();
      }
      document.getElementById('taskDate').value = defaultDate;
    }

    modal.style.display = 'flex';
    setTimeout(() => document.getElementById('taskTitle').focus(), 100);
  },

  closeModal() {
    document.getElementById('taskModal').style.display = 'none';
    this.editingId = null;
  },

  saveTask() {
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) {
      Toast.show('请输入任务标题', 'error');
      return;
    }

    const data = {
      title,
      description: document.getElementById('taskDesc').value.trim(),
      date: document.getElementById('taskDate').value || Utils.todayStr(),
      priority: document.getElementById('taskPriority').value,
      category: document.getElementById('taskCategory').value,
    };

    if (this.editingId) {
      Storage.updateTask(this.editingId, data);
      Toast.show('计划已更新', 'success');
    } else {
      Storage.addTask(data);
      Toast.show('计划已添加', 'success');
    }

    this.closeModal();
    // 保存后重置筛选为"全部"，确保新任务可见
    this._resetFilters();
    // 如果日期变了，切换到任务所在日期
    Storage.setSelectedDate(data.date);
    Calendar.render();
    this.render();
    EventBus.emit('task:added', data);
  },

  // 重置筛选为"全部"
  _resetFilters() {
    const priorityBtns = document.querySelectorAll('#priorityFilters .filter-chip-btn');
    const categoryBtns = document.querySelectorAll('#categoryFilters .filter-chip-btn');
    priorityBtns.forEach(b => b.classList.remove('active'));
    categoryBtns.forEach(b => b.classList.remove('active'));
    // 激活"全部"按钮
    const allPriorityBtn = document.querySelector('#priorityFilters .filter-chip-btn[data-filter="all"]');
    const allCategoryBtn = document.querySelector('#categoryFilters .filter-chip-btn[data-filter="all"]');
    if (allPriorityBtn) allPriorityBtn.classList.add('active');
    if (allCategoryBtn) allCategoryBtn.classList.add('active');
  },

  // 更新筛选器计数徽标
  _updateFilterCounts(tasks) {
    // 优先级计数
    const priorityCounts = { all: tasks.length };
    tasks.forEach(t => {
      priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
    });
    document.querySelectorAll('#priorityFilters .filter-chip-btn').forEach(btn => {
      const filter = btn.dataset.filter;
      const count = priorityCounts[filter] || 0;
      const existing = btn.querySelector('.filter-count');
      if (existing) existing.textContent = count;
      else if (count > 0) btn.insertAdjacentHTML('beforeend', `<span class="filter-count">${count}</span>`);
    });

    // 分类计数
    const categoryCounts = { all: tasks.length };
    tasks.forEach(t => {
      categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
    });
    document.querySelectorAll('#categoryFilters .filter-chip-btn').forEach(btn => {
      const filter = btn.dataset.filter;
      const count = categoryCounts[filter] || 0;
      const existing = btn.querySelector('.filter-count');
      if (existing) existing.textContent = count;
      else if (count > 0) btn.insertAdjacentHTML('beforeend', `<span class="filter-count">${count}</span>`);
    });
  },

  // ====== 删除 ======
  askDelete(id) {
    this.pendingDeleteId = id;
    const task = Storage.getTaskById(id);
    document.getElementById('confirmText').textContent = `确定删除「${task.title}」吗？`;
    document.getElementById('confirmModal').style.display = 'flex';
  },

  closeConfirm() {
    document.getElementById('confirmModal').style.display = 'none';
    this.pendingDeleteId = null;
  },

  confirmDelete() {
    if (this.pendingDeleteId) {
      const task = Storage.getTaskById(this.pendingDeleteId);
      // 如果已完成，扣回积分
      if (task && task.completed) {
        Gamification.losePoints(task.priority);
      }
      Storage.deleteTask(this.pendingDeleteId);
      Toast.show('已删除', 'success');
      this.closeConfirm();
      this.render();
      EventBus.emit('task:deleted', task);
      Calendar.render();
    }
  },

  // ====== 周计划管理 ======
  _weeklyEditingId: null,
  _weeklyDeleteId: null,

  openWeeklyModal() {
    const modal = document.getElementById('weeklyModal');
    modal.style.display = 'flex';
    this.renderWeeklyList();
    this.updateWeeklyTimeHint();
  },

  closeWeeklyModal() {
    document.getElementById('weeklyModal').style.display = 'none';
    this._weeklyEditingId = null;
  },

  updateWeeklyTimeHint() {
    const hint = document.getElementById('weeklyTimeHint');
    if (!hint) return;
    if (Utils.isWeeklyPlanningTime()) {
      const targetMonday = Utils.getWeeklyTargetMonday();
      const targetDate = Utils.strToDate(targetMonday);
      hint.textContent = `⏰ 当前设置：${targetDate.getMonth() + 1}月${targetDate.getDate()}日（周一）开始的本周计划`;
      hint.className = 'time-hint planning';
      hint.style.display = 'block';
    } else {
      hint.textContent = '⚠️ 周计划仅可在周日或周一设置';
      hint.className = 'time-hint execution';
      hint.style.display = 'block';
    }
  },

  renderWeeklyList() {
    const listEl = document.getElementById('weeklyList');
    if (!listEl) return;

    const allWeekly = Storage.getAllWeeklyTasks();
    const canEdit = Utils.isWeeklyPlanningTime();

    if (allWeekly.length === 0) {
      listEl.innerHTML = '<div class="empty-state" style="padding:16px"><p>还没有周计划，点击下方按钮添加</p></div>';
      return;
    }

    listEl.innerHTML = allWeekly.map(wt => {
      const catName = CATEGORIES[wt.category] ? CATEGORIES[wt.category].name : wt.category;
      const priName = PRIORITIES[wt.priority] ? PRIORITIES[wt.priority].name : wt.priority;
      const targetDate = Utils.strToDate(wt.targetMonday);
      const weekLabel = `${targetDate.getMonth() + 1}月${targetDate.getDate()}日周`;
      return `
        <div class="weekly-item ${!canEdit ? 'readonly' : ''}" data-id="${wt.id}">
          <div class="weekly-item-content">
            <span class="weekly-item-title">${this.escape(wt.title)}</span>
            <span class="weekly-item-meta">
              <span class="task-tag priority-${wt.priority}">${priName}</span>
              <span class="task-tag cat-${wt.category}">${catName}</span>
              <span class="weekly-item-week">📅 ${weekLabel}</span>
            </span>
          </div>
          <div class="weekly-item-actions">
            ${canEdit ? `<button class="task-action-btn weekly-edit" data-id="${wt.id}" title="编辑">✏️</button>` : ''}
            ${canEdit ? `<button class="task-action-btn delete weekly-delete" data-id="${wt.id}" title="删除">🗑️</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    if (canEdit) {
      listEl.querySelectorAll('.weekly-edit').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.openWeeklyTaskModal(el.dataset.id);
        });
      });
      listEl.querySelectorAll('.weekly-delete').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.askDeleteWeekly(el.dataset.id);
        });
      });
    }
  },

  openWeeklyTaskModal(weeklyId) {
    const modal = document.getElementById('weeklyTaskModal');
    const title = document.getElementById('weeklyTaskModalTitle');
    this._populateWeeklyTargetSelect();

    if (weeklyId) {
      this._weeklyEditingId = weeklyId;
      const wt = Storage._data.weeklyTasks.find(t => t.id === weeklyId);
      if (!wt) return;
      title.textContent = '编辑周计划';
      document.getElementById('weeklyTaskTitle').value = wt.title;
      document.getElementById('weeklyTaskDesc').value = wt.description || '';
      document.getElementById('weeklyTaskPriority').value = wt.priority;
      document.getElementById('weeklyTaskCategory').value = wt.category;
      document.getElementById('weeklyTaskTarget').value = wt.targetMonday;
    } else {
      this._weeklyEditingId = null;
      title.textContent = '添加周计划';
      document.getElementById('weeklyTaskTitle').value = '';
      document.getElementById('weeklyTaskDesc').value = '';
      document.getElementById('weeklyTaskPriority').value = 'medium';
      document.getElementById('weeklyTaskCategory').value = 'work';
      document.getElementById('weeklyTaskTarget').value = Utils.getWeeklyTargetMonday();
    }

    modal.style.display = 'flex';
    setTimeout(() => document.getElementById('weeklyTaskTitle').focus(), 100);
  },

  _populateWeeklyTargetSelect() {
    const select = document.getElementById('weeklyTaskTarget');
    if (!select) return;
    const now = new Date();
    const day = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
    const nextMonday = new Date(monday);
    nextMonday.setDate(monday.getDate() + 7);

    select.innerHTML = '';
    if (Utils.isWeeklyPlanningTime()) {
      const target = Utils.getWeeklyTargetMonday();
      const targetDate = Utils.strToDate(target);
      const opt = document.createElement('option');
      opt.value = target;
      opt.textContent = `${targetDate.getMonth() + 1}月${targetDate.getDate()}日（本周）`;
      select.appendChild(opt);
    }
    const opt2 = document.createElement('option');
    opt2.value = Utils.dateToStr(nextMonday);
    opt2.textContent = `${nextMonday.getMonth() + 1}月${nextMonday.getDate()}日（下周）`;
    select.appendChild(opt2);
  },

  closeWeeklyTaskModal() {
    document.getElementById('weeklyTaskModal').style.display = 'none';
    this._weeklyEditingId = null;
  },

  saveWeeklyTask() {
    const title = document.getElementById('weeklyTaskTitle').value.trim();
    if (!title) {
      Toast.show('请输入周计划标题', 'error');
      return;
    }
    if (!Utils.isWeeklyPlanningTime()) {
      Toast.show('周计划仅可在周日或周一设置', 'error');
      return;
    }

    const data = {
      title,
      description: document.getElementById('weeklyTaskDesc').value.trim(),
      priority: document.getElementById('weeklyTaskPriority').value,
      category: document.getElementById('weeklyTaskCategory').value,
      targetMonday: document.getElementById('weeklyTaskTarget').value,
    };

    if (this._weeklyEditingId) {
      Storage.updateWeeklyTask(this._weeklyEditingId, data);
      Toast.show('周计划已更新', 'success');
    } else {
      Storage.addWeeklyTask(data);
      Toast.show('周计划已添加，将自动加入每日计划', 'success');
    }

    this.closeWeeklyTaskModal();
    this.renderWeeklyList();
    Storage.syncWeeklyTasksToDate(Storage.getSelectedDate());
    this.render();
    Calendar.render();
  },

  askDeleteWeekly(id) {
    this._weeklyDeleteId = id;
    const wt = Storage._data.weeklyTasks.find(t => t.id === id);
    document.getElementById('weeklyConfirmText').textContent = `确定删除周计划「${wt.title}」吗？（已生成的每日任务不会删除）`;
    document.getElementById('weeklyConfirmModal').style.display = 'flex';
  },

  closeWeeklyConfirm() {
    document.getElementById('weeklyConfirmModal').style.display = 'none';
    this._weeklyDeleteId = null;
  },

  confirmDeleteWeekly() {
    if (this._weeklyDeleteId) {
      Storage.deleteWeeklyTask(this._weeklyDeleteId);
      Toast.show('周计划已删除', 'success');
      this.closeWeeklyConfirm();
      this.renderWeeklyList();
    }
  },
};

// Tasks 初始化由 App.init() 统一管理，不再自执行
