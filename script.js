/**
 * FocusFlow — Professional Pomodoro App
 * script.js — Complete Application Logic
 *
 * Architecture:
 *  - State Module      : Single source of truth
 *  - Timer Module      : Pomodoro countdown logic
 *  - UI Module         : DOM updates & rendering
 *  - Sound Module      : Web Audio API sounds
 *  - Particle Module   : Canvas particle system
 *  - Chart Module      : Canvas charts
 *  - Tasks Module      : Task management
 *  - Settings Module   : Configuration
 *  - Notification Module : Browser notifications
 *  - App Init          : Bootstrap & event listeners
 */

'use strict';

/* ============================================================
   ── 1. STATE MODULE ──
   Central state store with localStorage persistence
   ============================================================ */
const State = (() => {
  const STORAGE_KEY = 'focusflow_v2';

  const DEFAULT_SETTINGS = {
    pomodoroTime:    25,
    shortBreakTime:  5,
    longBreakTime:   15,
    sessionsPerCycle: 4,
    autoStartBreaks:  false,
    autoStartPomodoros: false,
    soundEnabled:    true,
    notificationsEnabled: false,
    volume:          70,
    theme:           'dark',
  };

  const DEFAULT_DATA = {
    sessions: [],           // { date, mode, duration, timestamp }
    tasks: [],              // { id, text, completed, priority, pomodoros, pomodorosDone }
    stats: {
      totalSessions: 0,
      totalMinutes:  0,
      streak:        0,
      lastActiveDate: null,
    },
    lastReset: null,
  };

  let _state = {
    settings: { ...DEFAULT_SETTINGS },
    data:     JSON.parse(JSON.stringify(DEFAULT_DATA)),
    runtime: {
      currentMode:       'pomodoro',   // 'pomodoro' | 'shortBreak' | 'longBreak'
      timerRunning:      false,
      timeRemaining:     DEFAULT_SETTINGS.pomodoroTime * 60,
      totalTime:         DEFAULT_SETTINGS.pomodoroTime * 60,
      sessionCount:      0,            // sessions in current cycle
      completedToday:    0,
      todayMinutes:      0,
      isMuted:           false,
      focusMode:         false,
      activeTaskId:      null,
      taskFilter:        'all',
    },
  };

  /** Load persisted state from localStorage */
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.settings) Object.assign(_state.settings, parsed.settings);
      if (parsed.data)     Object.assign(_state.data, parsed.data);
    } catch (e) {
      console.warn('[FocusFlow] Could not load state:', e);
    }
  }

  /** Persist state to localStorage */
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        settings: _state.settings,
        data:     _state.data,
      }));
    } catch (e) {
      console.warn('[FocusFlow] Could not save state:', e);
    }
  }

  /** Get today's ISO date string */
  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  /** Compute today's stats from session history */
  function computeTodayStats() {
    const today = todayStr();
    const todaySessions = _state.data.sessions.filter(s => s.date === today && s.mode === 'pomodoro');
    _state.runtime.completedToday = todaySessions.length;
    _state.runtime.todayMinutes   = todaySessions.reduce((acc, s) => acc + (s.duration || 0), 0);
  }

  /** Update consecutive day streak */
  function updateStreak() {
    const today     = todayStr();
    const last      = _state.data.stats.lastActiveDate;
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const yStr      = yesterday.toISOString().slice(0, 10);

    if (last === today) return;
    if (last === yStr) {
      _state.data.stats.streak++;
    } else if (last !== today) {
      _state.data.stats.streak = 1;
    }
    _state.data.stats.lastActiveDate = today;
  }

  return {
    get:          () => _state,
    getSettings:  () => _state.settings,
    getRuntime:   () => _state.runtime,
    getData:      () => _state.data,
    load, save, todayStr, computeTodayStats, updateStreak,
    resetSettings: () => {
      _state.settings = { ...DEFAULT_SETTINGS };
      save();
    },
  };
})();


/* ============================================================
   ── 2. SOUND MODULE ──
   Web Audio API generated sounds — no external files needed
   ============================================================ */
const Sound = (() => {
  let audioCtx = null;

  function getCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  /**
   * Play a tone sequence
   * @param {Array} notes - [{freq, dur, type}]
   * @param {number} volume - 0 to 1
   */
  function playSequence(notes, volume = 0.5) {
    const state = State.getSettings();
    if (!state.soundEnabled || State.getRuntime().isMuted) return;

    const ctx = getCtx();
    let startTime = ctx.currentTime;

    notes.forEach(({ freq, dur, type = 'sine', gain: gVal }) => {
      const osc    = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.type      = type;
      osc.frequency.setValueAtTime(freq, startTime);

      const g = (gVal !== undefined ? gVal : volume) * (state.volume / 100);
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(g, startTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

      osc.start(startTime);
      osc.stop(startTime + dur + 0.05);

      startTime += dur * 0.8;
    });
  }

  return {
    start: () => playSequence([
      { freq: 440, dur: 0.12 },
      { freq: 523, dur: 0.12 },
      { freq: 659, dur: 0.18 },
    ], 0.4),

    pause: () => playSequence([
      { freq: 523, dur: 0.1 },
      { freq: 440, dur: 0.15 },
    ], 0.3),

    complete: () => playSequence([
      { freq: 523, dur: 0.15 },
      { freq: 659, dur: 0.15 },
      { freq: 784, dur: 0.15 },
      { freq: 1047, dur: 0.3 },
    ], 0.5),

    breakStart: () => playSequence([
      { freq: 784, dur: 0.2 },
      { freq: 659, dur: 0.2 },
      { freq: 523, dur: 0.25, type: 'triangle' },
    ], 0.35),

    tick: () => playSequence([
      { freq: 880, dur: 0.04 },
    ], 0.08),
  };
})();


/* ============================================================
   ── 3. PARTICLE MODULE ──
   Subtle floating particles on canvas background
   ============================================================ */
const Particles = (() => {
  let canvas, ctx, particles = [], animId;
  const NUM = 60;

  function init() {
    canvas = document.getElementById('particleCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    for (let i = 0; i < NUM; i++) particles.push(createParticle(true));
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createParticle(randomY = false) {
    return {
      x:    Math.random() * window.innerWidth,
      y:    randomY ? Math.random() * window.innerHeight : window.innerHeight + 10,
      r:    Math.random() * 1.8 + 0.4,
      vx:   (Math.random() - 0.5) * 0.3,
      vy:   -(Math.random() * 0.5 + 0.15),
      alpha: Math.random() * 0.4 + 0.05,
      hue:  Math.random() < 0.6 ? 220 : (Math.random() < 0.5 ? 260 : 160),
    };
  }

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.0003;

      if (p.y < -10 || p.alpha <= 0) {
        particles[i] = createParticle(false);
        return;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 80%, 70%, ${p.alpha})`;
      ctx.fill();
    });
    animId = requestAnimationFrame(loop);
  }

  return { init };
})();


/* ============================================================
   ── 4. CHART MODULE ──
   Canvas-based bar charts for weekly / monthly stats
   ============================================================ */
const Charts = (() => {
  /** Draw a bar chart on a canvas element */
  function drawBars(canvasEl, data, labels, color) {
    if (!canvasEl) return;
    const dpr = window.devicePixelRatio || 1;
    const w   = canvasEl.offsetWidth  || 220;
    const h   = canvasEl.offsetHeight || 100;
    canvasEl.width  = w * dpr;
    canvasEl.height = h * dpr;
    const ctx = canvasEl.getContext('2d');
    ctx.scale(dpr, dpr);

    const max     = Math.max(...data, 1);
    const barW    = (w - (data.length - 1) * 6) / data.length;
    const padB    = 18;
    const chartH  = h - padB;

    // Compute theme colors from CSS variables
    const style   = getComputedStyle(document.documentElement);
    const bg      = style.getPropertyValue('--bg-card').trim();
    const textMuted = style.getPropertyValue('--text-muted').trim();

    ctx.clearRect(0, 0, w, h);

    data.forEach((val, i) => {
      const x   = i * (barW + 6);
      const bH  = val > 0 ? Math.max((val / max) * chartH * 0.85, 4) : 0;
      const y   = chartH - bH;

      // Background bar
      ctx.fillStyle = bg;
      ctx.beginPath();
      roundRect(ctx, x, 0, barW, chartH, 4);
      ctx.fill();

      if (val > 0) {
        // Gradient fill
        const grad = ctx.createLinearGradient(x, y, x, chartH);
        grad.addColorStop(0, color + 'CC');
        grad.addColorStop(1, color + '55');
        ctx.fillStyle = grad;
        ctx.beginPath();
        roundRect(ctx, x, y, barW, bH, 4);
        ctx.fill();
      }

      // Label
      ctx.fillStyle = textMuted;
      ctx.font      = `bold ${Math.min(barW * 0.55, 9)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], x + barW / 2, h - 4);
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function updateWeekly() {
    const sessions = State.getData().sessions.filter(s => s.mode === 'pomodoro');
    const days     = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const counts   = Array(7).fill(0);
    const now      = new Date();

    sessions.forEach(s => {
      const d = new Date(s.timestamp);
      const diff = Math.floor((now - d) / 86400000);
      if (diff < 7) {
        const idx = d.getDay();
        counts[idx]++;
      }
    });

    // Reorder starting from today
    const today = now.getDay();
    const orderedCounts  = [...counts.slice(today + 1), ...counts.slice(0, today + 1)];
    const orderedLabels  = [...days.slice(today + 1), ...days.slice(0, today + 1)];

    const canvas = document.getElementById('weeklyChart');
    if (canvas) {
      const color = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim() || '#3B82F6';
      drawBars(canvas, orderedCounts, orderedLabels, color);
    }
  }

  function updateMonthly() {
    const sessions = State.getData().sessions.filter(s => s.mode === 'pomodoro');
    const now      = new Date();
    const weeks    = ['S1', 'S2', 'S3', 'S4'];
    const counts   = Array(4).fill(0);

    sessions.forEach(s => {
      const d = new Date(s.timestamp);
      if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
        const w = Math.min(Math.floor((d.getDate() - 1) / 7), 3);
        counts[w]++;
      }
    });

    const canvas = document.getElementById('monthlyChart');
    if (canvas) {
      const color = getComputedStyle(document.documentElement).getPropertyValue('--color-secondary').trim() || '#6366F1';
      drawBars(canvas, counts, weeks, color);
    }
  }

  return { updateWeekly, updateMonthly };
})();


/* ============================================================
   ── 5. CONFETTI MODULE ──
   Mini confetti animation on session completion
   ============================================================ */
const Confetti = (() => {
  let canvas, ctx, particles = [], animId;

  function init() {
    canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    ctx    = canvas.getContext('2d');
    canvas.width  = canvas.offsetParent?.offsetWidth  || 400;
    canvas.height = canvas.offsetParent?.offsetHeight || 300;
  }

  function launch() {
    init();
    if (!canvas) return;
    particles = [];
    const colors = ['#3B82F6', '#6366F1', '#22C55E', '#F59E0B', '#EC4899', '#14B8A6'];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x:    canvas.width  / 2 + (Math.random() - 0.5) * 100,
        y:    canvas.height / 2,
        vx:   (Math.random() - 0.5) * 8,
        vy:   Math.random() * -10 - 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size:  Math.random() * 6 + 3,
        alpha: 1,
        rot:   Math.random() * Math.PI * 2,
        rotV:  (Math.random() - 0.5) * 0.2,
      });
    }
    cancelAnimationFrame(animId);
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    particles.forEach(p => {
      p.vy  += 0.3;
      p.vx  *= 0.99;
      p.x   += p.vx;
      p.y   += p.vy;
      p.rot += p.rotV;
      p.alpha -= 0.016;

      if (p.alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.5);
        ctx.restore();
      }
    });

    if (alive) animId = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return { launch };
})();


/* ============================================================
   ── 6. TIMER MODULE ──
   Core countdown logic
   ============================================================ */
const Timer = (() => {
  let intervalId  = null;
  let onTickCb    = null;
  let onCompleteCb= null;

  /** Set callback functions */
  function setCallbacks(onTick, onComplete) {
    onTickCb     = onTick;
    onCompleteCb = onComplete;
  }

  /** Start the countdown */
  function start() {
    if (intervalId) return;
    intervalId = setInterval(() => {
      const rt = State.getRuntime();
      rt.timeRemaining--;

      if (rt.timeRemaining <= 0) {
        rt.timeRemaining = 0;
        stop();
        if (onCompleteCb) onCompleteCb();
      } else {
        if (onTickCb) onTickCb();
      }
    }, 1000);

    State.getRuntime().timerRunning = true;
  }

  /** Pause / stop interval */
  function stop() {
    clearInterval(intervalId);
    intervalId = null;
    State.getRuntime().timerRunning = false;
  }

  /** Reset to a given number of seconds */
  function reset(seconds) {
    stop();
    const rt = State.getRuntime();
    rt.timeRemaining = seconds;
    rt.totalTime     = seconds;
  }

  /** Get mode duration in seconds from settings */
  function getDuration(mode) {
    const s = State.getSettings();
    const map = {
      pomodoro:   s.pomodoroTime    * 60,
      shortBreak: s.shortBreakTime  * 60,
      longBreak:  s.longBreakTime   * 60,
    };
    return map[mode] || s.pomodoroTime * 60;
  }

  return { start, stop, reset, setCallbacks, getDuration };
})();


/* ============================================================
   ── 7. TASKS MODULE ──
   Task CRUD with localStorage persistence
   ============================================================ */
const Tasks = (() => {
  let saveTimeout = null;

  function getAll() { return State.getData().tasks; }

  function getFiltered(filter) {
    const all = getAll();
    if (filter === 'pending')   return all.filter(t => !t.completed);
    if (filter === 'completed') return all.filter(t => t.completed);
    return all;
  }

  function add(text, priority = 'medium', pomodoros = 1) {
    const task = {
      id:           Date.now().toString(36) + Math.random().toString(36).slice(2),
      text:         text.trim(),
      completed:    false,
      priority,
      pomodoros:    parseInt(pomodoros) || 1,
      pomodorosDone: 0,
      createdAt:    Date.now(),
    };
    State.getData().tasks.unshift(task);
    scheduleSave();
    return task;
  }

  function remove(id) {
    const data = State.getData();
    data.tasks = data.tasks.filter(t => t.id !== id);
    if (State.getRuntime().activeTaskId === id) {
      State.getRuntime().activeTaskId = null;
    }
    scheduleSave();
  }

  function toggle(id) {
    const task = getAll().find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      scheduleSave();
    }
  }

  function clearCompleted() {
    State.getData().tasks = getAll().filter(t => !t.completed);
    scheduleSave();
  }

  function scheduleSave() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      State.save();
      UI.showSavedIndicator();
    }, 500);
  }

  function getPendingCount() {
    return getAll().filter(t => !t.completed).length;
  }

  return { getAll, getFiltered, add, remove, toggle, clearCompleted, getPendingCount };
})();


/* ============================================================
   ── 8. NOTIFICATIONS MODULE ──
   Browser push notifications
   ============================================================ */
const Notifications = (() => {
  async function requestPermission() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }

  function send(title, body, icon = '🍅') {
    const s = State.getSettings();
    if (!s.notificationsEnabled) return;
    if (Notification.permission !== 'granted') return;

    try {
      new Notification(`FocusFlow — ${title}`, {
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><text y="26" font-size="28">' + icon + '</text></svg>',
      });
    } catch (e) {
      console.warn('[FocusFlow] Notification error:', e);
    }
  }

  return { requestPermission, send };
})();


/* ============================================================
   ── 9. QUOTES MODULE ──
   Motivational phrases that rotate
   ============================================================ */
const Quotes = (() => {
  const QUOTES = [
    "El foco es la nueva superinteligencia.",
    "Cada minuto de concentración es una inversión en tu futuro.",
    "La disciplina es elegir lo que quieres más sobre lo que quieres ahora.",
    "La excelencia no es un acto, es un hábito.",
    "Un Pomodoro a la vez. Así se construyen las grandes obras.",
    "La calidad de tu concentración determina la calidad de tus resultados.",
    "Haz hoy lo que otros no hacen para tener mañana lo que otros no tienen.",
    "El momento presente siempre habrá sido.",
    "Trabajo profundo = vida profunda.",
    "La distracción es el enemigo del éxito.",
    "Cada sesión completada es una victoria sobre la procrastinación.",
    "El genio es 1% inspiración y 99% Pomodoros.",
    "Pequeños pasos consistentes crean grandes distancias.",
    "Tu cerebro es tu herramienta más poderosa. Afílalo con el foco.",
  ];

  let currentIdx = Math.floor(Math.random() * QUOTES.length);

  function getCurrent() {
    return QUOTES[currentIdx];
  }

  function next() {
    currentIdx = (currentIdx + 1) % QUOTES.length;
    return getCurrent();
  }

  function rotate() {
    const el = document.getElementById('quoteText');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => {
      el.textContent  = next();
      el.style.opacity = '1';
    }, 400);
  }

  function init() {
    const el = document.getElementById('quoteText');
    if (el) el.textContent = getCurrent();
    setInterval(rotate, 30000);
  }

  return { init, rotate };
})();


/* ============================================================
   ── 10. UI MODULE ──
   All DOM rendering and update functions
   ============================================================ */
const UI = (() => {
  // DOM refs cached for performance
  const els = {};

  function cacheElements() {
    const ids = [
      'currentTime', 'currentDate', 'themeToggle', 'themeIcon',
      'focusModeBtn', 'settingsBtn', 'settingsModal', 'settingsClose',
      'productivityLabel', 'productivityBadge',
      'timerDisplay', 'timerModeLabel', 'ringProgress', 'ringWarning',
      'warningIndicator', 'sessionDots',
      'startPauseBtn', 'startPauseIcon', 'startPauseLabel',
      'resetBtn', 'skipBtn',
      'statusDot', 'statusText', 'currentSessionNum', 'totalSessionsNum',
      'statSessions', 'statTimeToday', 'statTotalTime', 'statStreak',
      'statLongest', 'statAvg', 'statTotalSessions',
      'motivationalQuote', 'quoteText',
      'taskList', 'taskInput', 'taskPriority', 'taskPomodoros',
      'addTaskForm', 'tasksCount', 'clearCompletedBtn', 'tasksSavedIndicator',
      'completionOverlay', 'completionTitle', 'completionSubtitle',
      'completionEmoji', 'completionContinueBtn', 'compSessions', 'compTime',
      'settingPomodoro', 'settingShortBreak', 'settingLongBreak',
      'settingSessions', 'settingAutoBreak', 'settingAutoPomodoro',
      'settingSound', 'settingNotifications', 'settingVolume', 'volumeValue',
      'saveSettingsBtn', 'resetSettingsBtn',
      'globalTooltip', 'toastContainer',
      'statusBar', 'statusIndicator',
      'statsCollapseBtn', 'tasksCollapseBtn',
      'appWrapper',
    ];
    ids.forEach(id => {
      els[id] = document.getElementById(id);
    });

    // Query selectors
    els.modeTabs    = document.querySelectorAll('.mode-tab');
    els.filterBtns  = document.querySelectorAll('.filter-btn');
    els.timerCard   = document.querySelector('.timer-card');
    els.settingNumBtns = document.querySelectorAll('.setting-num-btn');
  }

  /* ─ Clock ─ */
  function updateClock() {
    const now  = new Date();
    const time = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const date = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    if (els.currentTime) els.currentTime.textContent = time;
    if (els.currentDate) els.currentDate.textContent = date;
  }

  /* ─ Timer Display ─ */
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function updateTimerDisplay() {
    const rt = State.getRuntime();
    const formatted = formatTime(rt.timeRemaining);

    if (els.timerDisplay) els.timerDisplay.textContent = formatted;
    document.title = `${formatted} — FocusFlow`;

    updateProgressRing();
    updateWarningState();
  }

  function updateProgressRing() {
    const rt           = State.getRuntime();
    const CIRCUMFERENCE = 2 * Math.PI * 126; // r=126
    const progress     = rt.totalTime > 0 ? rt.timeRemaining / rt.totalTime : 1;
    const offset       = CIRCUMFERENCE * (1 - progress);

    if (els.ringProgress) {
      els.ringProgress.style.strokeDasharray  = CIRCUMFERENCE;
      els.ringProgress.style.strokeDashoffset = offset;
    }
  }

  function updateWarningState() {
    const rt      = State.getRuntime();
    const isWarn  = rt.currentMode === 'pomodoro' && rt.timeRemaining <= 300 && rt.timeRemaining > 0;
    const wrapper = document.querySelector('.timer-container');
    if (wrapper) wrapper.classList.toggle('warning-active', isWarn);
    if (els.warningIndicator) els.warningIndicator.classList.toggle('visible', isWarn && rt.timerRunning);
  }

  /* ─ Mode Label ─ */
  function updateModeLabel(mode) {
    const labels = {
      pomodoro:   '⚡ Tiempo de concentración',
      shortBreak: '☕ Descanso corto',
      longBreak:  '🌴 Descanso largo',
    };
    if (els.timerModeLabel) els.timerModeLabel.textContent = labels[mode] || '';

    // Update tab active state
    els.modeTabs.forEach(tab => {
      tab.classList.toggle('active', tab.dataset.mode === mode);
      tab.setAttribute('aria-selected', tab.dataset.mode === mode ? 'true' : 'false');
    });

    // Update CSS mode variable for color
    document.body.setAttribute('data-timer-mode', mode);
  }

  /* ─ Start/Pause Button ─ */
  function updateStartPauseBtn(isRunning) {
    if (!els.startPauseBtn) return;
    const PLAY_ICON  = `<polygon points="5 3 19 12 5 21 5 3"/>`;
    const PAUSE_ICON = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;

    els.startPauseIcon.innerHTML = isRunning ? PAUSE_ICON : PLAY_ICON;
    els.startPauseLabel.textContent = isRunning ? 'Pausar' : 'Iniciar';
    els.startPauseBtn.setAttribute('aria-label', isRunning ? 'Pausar temporizador [Espacio]' : 'Iniciar temporizador [Espacio]');
  }

  /* ─ Status Bar ─ */
  function updateStatus() {
    const rt = State.getRuntime();
    const modeLabels = {
      pomodoro:   'Concentración',
      shortBreak: 'Descanso corto',
      longBreak:  'Descanso largo',
    };

    let statusClass = '';
    let statusText  = '';

    if (rt.timerRunning) {
      statusClass = rt.currentMode === 'pomodoro' ? 'running' : 'break';
      statusText  = rt.currentMode === 'pomodoro' ? 'En sesión de trabajo' : modeLabels[rt.currentMode];
    } else if (rt.timeRemaining < rt.totalTime) {
      statusClass = 'paused';
      statusText  = 'Pausado';
    } else {
      statusText = 'Listo para iniciar';
    }

    if (els.statusDot) {
      els.statusDot.className = 'status-dot';
      if (statusClass) els.statusDot.classList.add(statusClass);
    }
    if (els.statusText) els.statusText.textContent = statusText;

    // Session counter
    const s = State.getSettings();
    const rt2 = State.getRuntime();
    if (els.currentSessionNum) els.currentSessionNum.textContent = rt2.sessionCount + 1;
    if (els.totalSessionsNum)  els.totalSessionsNum.textContent  = s.sessionsPerCycle;
  }

  /* ─ Session Dots ─ */
  function updateSessionDots() {
    if (!els.sessionDots) return;
    const s  = State.getSettings();
    const rt = State.getRuntime();
    const count = s.sessionsPerCycle;

    els.sessionDots.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('div');
      dot.className = 'session-dot';
      dot.setAttribute('aria-label', `Sesión ${i + 1}`);
      if (i < rt.sessionCount) dot.classList.add('completed');
      else if (i === rt.sessionCount) dot.classList.add('active');
      els.sessionDots.appendChild(dot);
    }
  }

  /* ─ Stats Panel ─ */
  function updateStats() {
    const rt   = State.getRuntime();
    const data = State.getData();

    // Today stats
    State.computeTodayStats();

    const totalMins  = data.stats.totalMinutes;
    const todayMins  = rt.todayMinutes;
    const sessions   = data.sessions.filter(s => s.mode === 'pomodoro');
    const totalHours = (totalMins / 60).toFixed(1);
    const todayHours = todayMins >= 60
      ? `${Math.floor(todayMins / 60)}h ${todayMins % 60}m`
      : `0h ${todayMins}m`;

    if (els.statSessions)      els.statSessions.textContent     = rt.completedToday;
    if (els.statTimeToday)     els.statTimeToday.textContent    = todayHours;
    if (els.statTotalTime)     els.statTotalTime.textContent    = `${totalHours}h`;
    if (els.statStreak)        els.statStreak.textContent       = data.stats.streak;
    if (els.statTotalSessions) els.statTotalSessions.textContent = data.stats.totalSessions;

    // Best stats
    if (sessions.length > 0) {
      const longest = Math.max(...sessions.map(s => s.duration || 0));
      if (els.statLongest) els.statLongest.textContent = longest > 0 ? `${longest} min` : '—';

      const days = new Set(sessions.map(s => s.date)).size;
      const avg  = days > 0 ? Math.round(sessions.length / days) : 0;
      if (els.statAvg) els.statAvg.textContent = avg > 0 ? `${avg} ses/día` : '—';
    }

    // Productivity Badge
    updateProductivityBadge();
  }

  function updateProductivityBadge() {
    const rt = State.getRuntime();
    let label = 'Listo';
    let badge = '⚡';

    if (rt.completedToday >= 8)       { label = 'Productivo'; badge = '🔥'; }
    else if (rt.completedToday >= 4)  { label = 'En flujo';   badge = '⚡'; }
    else if (rt.completedToday >= 2)  { label = 'Calentando'; badge = '🌱'; }
    else if (rt.timerRunning)         { label = 'Activo';      badge = '💪'; }

    if (els.productivityLabel) {
      els.productivityLabel.textContent = label;
      const icon = document.querySelector('.productivity-icon');
      if (icon) icon.textContent = badge;
    }
  }

  /* ─ Task List ─ */
  function renderTasks() {
    if (!els.taskList) return;
    const rt     = State.getRuntime();
    const tasks  = Tasks.getFiltered(rt.taskFilter);

    els.taskList.innerHTML = '';

    if (tasks.length === 0) {
      els.taskList.innerHTML = `
        <li class="task-empty" role="listitem">
          <div class="task-empty-icon">📋</div>
          <p>${rt.taskFilter === 'completed' ? 'No hay tareas completadas' : 'Sin tareas pendientes'}</p>
        </li>`;
    } else {
      tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item priority-${task.priority}${task.completed ? ' completed-task' : ''}${task.id === rt.activeTaskId ? ' active-task' : ''}`;
        li.setAttribute('role', 'listitem');
        li.setAttribute('data-id', task.id);
        li.setAttribute('aria-label', `Tarea: ${task.text}, ${task.completed ? 'completada' : 'pendiente'}`);

        li.innerHTML = `
          <div class="priority-bar"></div>
          <div class="task-checkbox" role="checkbox" aria-checked="${task.completed}" tabindex="0" aria-label="Marcar como ${task.completed ? 'pendiente' : 'completada'}">
            <svg class="task-checkbox-icon" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div class="task-content">
            <div class="task-text">${escapeHtml(task.text)}</div>
            <div class="task-pomodoros">🍅 ${task.pomodorosDone}/${task.pomodoros}</div>
          </div>
          <button class="task-delete-btn" aria-label="Eliminar tarea ${escapeHtml(task.text)}" data-id="${task.id}" type="button">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>`;

        els.taskList.appendChild(li);
      });
    }

    // Update task count
    const pending = Tasks.getPendingCount();
    if (els.tasksCount) els.tasksCount.textContent = `${pending} pendiente${pending !== 1 ? 's' : ''}`;
  }

  function escapeHtml(str) {
    const el = document.createElement('div');
    el.appendChild(document.createTextNode(str));
    return el.innerHTML;
  }

  /* ─ Settings Panel ─ */
  function openSettings() {
    if (!els.settingsModal) return;
    // Populate current values
    const s = State.getSettings();
    if (els.settingPomodoro)    els.settingPomodoro.value    = s.pomodoroTime;
    if (els.settingShortBreak)  els.settingShortBreak.value  = s.shortBreakTime;
    if (els.settingLongBreak)   els.settingLongBreak.value   = s.longBreakTime;
    if (els.settingSessions)    els.settingSessions.value    = s.sessionsPerCycle;
    if (els.settingAutoBreak)   els.settingAutoBreak.checked  = s.autoStartBreaks;
    if (els.settingAutoPomodoro)els.settingAutoPomodoro.checked = s.autoStartPomodoros;
    if (els.settingSound)       els.settingSound.checked      = s.soundEnabled;
    if (els.settingNotifications) els.settingNotifications.checked = s.notificationsEnabled;
    if (els.settingVolume)      els.settingVolume.value       = s.volume;
    if (els.volumeValue)        els.volumeValue.textContent   = `${s.volume}%`;

    els.settingsModal.classList.add('visible');
    els.settingsModal.setAttribute('aria-hidden', 'false');
    els.settingsClose?.focus();
  }

  function closeSettings() {
    if (!els.settingsModal) return;
    els.settingsModal.classList.remove('visible');
    els.settingsModal.setAttribute('aria-hidden', 'true');
    els.settingsBtn?.focus();
  }

  function saveSettings() {
    const s = State.getSettings();
    s.pomodoroTime       = parseInt(els.settingPomodoro?.value    || 25);
    s.shortBreakTime     = parseInt(els.settingShortBreak?.value  || 5);
    s.longBreakTime      = parseInt(els.settingLongBreak?.value   || 15);
    s.sessionsPerCycle   = parseInt(els.settingSessions?.value    || 4);
    s.autoStartBreaks    = els.settingAutoBreak?.checked   || false;
    s.autoStartPomodoros = els.settingAutoPomodoro?.checked || false;
    s.soundEnabled       = els.settingSound?.checked        || false;
    s.notificationsEnabled = els.settingNotifications?.checked || false;
    s.volume             = parseInt(els.settingVolume?.value || 70);

    if (s.notificationsEnabled) Notifications.requestPermission();

    State.save();
    App.applyTimerMode(State.getRuntime().currentMode, true);
    updateSessionDots();
    closeSettings();
    showToast('✅ Configuración guardada', 'success');
  }

  /* ─ Theme ─ */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    State.getSettings().theme = theme;
    State.save();

    const icon = els.themeIcon;
    if (!icon) return;
    if (theme === 'dark') {
      icon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
    } else {
      icon.innerHTML = `<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`;
    }

    // Redraw charts with updated colors
    setTimeout(() => {
      Charts.updateWeekly();
      Charts.updateMonthly();
    }, 350);
  }

  /* ─ Focus Mode ─ */
  function toggleFocusMode() {
    const rt  = State.getRuntime();
    rt.focusMode = !rt.focusMode;

    document.body.classList.toggle('focus-mode', rt.focusMode);

    if (rt.focusMode) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      showToast('🎯 Modo Focus activado — solo el cronómetro', 'info');
    } else {
      document.exitFullscreen?.().catch(() => {});
      showToast('👁 Modo normal restaurado', 'info');
    }
  }

  /* ─ Completion Overlay ─ */
  function showCompletionOverlay(mode) {
    if (!els.completionOverlay) return;
    const rt = State.getRuntime();

    const isPomodoro = mode === 'pomodoro';
    if (els.completionEmoji) els.completionEmoji.textContent = isPomodoro ? '🎉' : '✅';
    if (els.completionTitle) els.completionTitle.textContent = isPomodoro ? '¡Pomodoro completado!' : '¡Descanso terminado!';
    if (els.completionSubtitle) els.completionSubtitle.textContent = isPomodoro
      ? `¡Excelente trabajo! Has completado ${rt.completedToday} sesión${rt.completedToday !== 1 ? 'es' : ''} hoy.`
      : 'Listo para volver al trabajo. ¡Tú puedes!';

    if (els.compSessions) els.compSessions.textContent = rt.completedToday;
    if (els.compTime) {
      const m = rt.todayMinutes;
      els.compTime.textContent = m >= 60 ? `${Math.floor(m/60)}h ${m%60}m` : `${m}m`;
    }

    els.completionOverlay.classList.add('visible');
    els.completionOverlay.setAttribute('aria-hidden', 'false');

    if (isPomodoro) Confetti.launch();

    setTimeout(() => {
      hideCompletionOverlay();
      App.startNextMode();
    }, 5000);
  }

  function hideCompletionOverlay() {
    if (!els.completionOverlay) return;
    els.completionOverlay.classList.remove('visible');
    els.completionOverlay.setAttribute('aria-hidden', 'true');
  }

  /* ─ Saved Indicator ─ */
  function showSavedIndicator() {
    if (!els.tasksSavedIndicator) return;
    els.tasksSavedIndicator.classList.add('visible');
    setTimeout(() => els.tasksSavedIndicator?.classList.remove('visible'), 2000);
  }

  /* ─ Toast ─ */
  function showToast(message, type = 'info') {
    if (!els.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;

    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 3000);
  }

  /* ─ Tooltip ─ */
  function initTooltips() {
    const tooltip = els.globalTooltip;
    if (!tooltip) return;

    document.addEventListener('mouseover', e => {
      const target = e.target.closest('[data-tooltip]');
      if (!target) return;

      tooltip.textContent = target.dataset.tooltip;
      tooltip.classList.add('visible');

      const rect = target.getBoundingClientRect();
      const tipW = tooltip.offsetWidth;
      let left = rect.left + rect.width / 2 - tipW / 2;
      let top  = rect.bottom + 8;

      // Viewport clamping
      left = Math.max(8, Math.min(left, window.innerWidth - tipW - 8));
      if (top + 30 > window.innerHeight) top = rect.top - 34;

      tooltip.style.left = `${left}px`;
      tooltip.style.top  = `${top}px`;
    });

    document.addEventListener('mouseout', e => {
      if (!e.target.closest('[data-tooltip]')) return;
      tooltip.classList.remove('visible');
    });
  }

  return {
    cacheElements, updateClock, updateTimerDisplay, updateProgressRing,
    updateModeLabel, updateStartPauseBtn, updateStatus, updateSessionDots,
    updateStats, renderTasks, openSettings, closeSettings, saveSettings,
    applyTheme, toggleFocusMode, showCompletionOverlay, hideCompletionOverlay,
    showSavedIndicator, showToast, initTooltips, formatTime,
    get els() { return els; },
  };
})();


/* ============================================================
   ── 11. APP MODULE ──
   Bootstrap, event wiring, and flow orchestration
   ============================================================ */
const App = (() => {

  /* ─ Apply mode (pomodoro / shortBreak / longBreak) ─ */
  function applyTimerMode(mode, softReset = false) {
    const rt  = State.getRuntime();
    rt.currentMode = mode;

    const duration = Timer.getDuration(mode);
    if (!softReset || rt.timeRemaining === rt.totalTime) {
      Timer.reset(duration);
    } else {
      // Just update total without resetting current
      rt.totalTime = duration;
    }

    UI.updateModeLabel(mode);
    UI.updateTimerDisplay();
    UI.updateStartPauseBtn(false);
    UI.updateStatus();
  }

  /* ─ Start next mode after completion ─ */
  function startNextMode() {
    const rt = State.getRuntime();
    const s  = State.getSettings();

    if (rt.currentMode === 'pomodoro') {
      rt.sessionCount++;
      const isLongBreak = rt.sessionCount >= s.sessionsPerCycle;
      const nextMode    = isLongBreak ? 'longBreak' : 'shortBreak';
      if (isLongBreak) rt.sessionCount = 0;

      applyTimerMode(nextMode);
      UI.updateSessionDots();

      if (s.autoStartBreaks) {
        setTimeout(() => handleStartPause(), 500);
      }
    } else {
      applyTimerMode('pomodoro');
      if (s.autoStartPomodoros) {
        setTimeout(() => handleStartPause(), 500);
      }
    }
  }

  /* ─ On timer tick ─ */
  function onTick() {
    UI.updateTimerDisplay();
  }

  /* ─ On timer complete ─ */
  function onComplete() {
    const rt   = State.getRuntime();
    const mode = rt.currentMode;
    const s    = State.getSettings();

    // Record session
    if (mode === 'pomodoro') {
      const session = {
        date:      State.todayStr(),
        mode:      'pomodoro',
        duration:  s.pomodoroTime,
        timestamp: Date.now(),
      };
      State.getData().sessions.push(session);
      State.getData().stats.totalSessions++;
      State.getData().stats.totalMinutes += s.pomodoroTime;

      // Update active task pomodoro count
      if (rt.activeTaskId) {
        const task = Tasks.getAll().find(t => t.id === rt.activeTaskId);
        if (task) task.pomodorosDone++;
      }

      State.updateStreak();
      State.computeTodayStats();
      State.save();
    }

    Sound.complete();
    Notifications.send(
      mode === 'pomodoro' ? '¡Sesión completada!' : '¡Descanso terminado!',
      mode === 'pomodoro'
        ? `¡Buen trabajo! Tomaste ${s.pomodoroTime} min de concentración.`
        : 'Es hora de volver al trabajo.',
    );

    UI.updateStats();
    UI.renderTasks();
    Charts.updateWeekly();
    Charts.updateMonthly();

    UI.showCompletionOverlay(mode);
    UI.updateTimerDisplay();
    UI.updateStartPauseBtn(false);
    UI.updateStatus();
    UI.updateSessionDots();
  }

  /* ─ Start / Pause Handler ─ */
  function handleStartPause() {
    const rt = State.getRuntime();

    if (rt.timerRunning) {
      Timer.stop();
      Sound.pause();
      UI.showToast('⏸ Pausado', 'info');
    } else {
      Timer.start();
      Sound.start();
      Quotes.rotate();
    }

    UI.updateStartPauseBtn(rt.timerRunning);
    UI.updateStatus();
  }

  /* ─ Reset Handler ─ */
  function handleReset() {
    Timer.reset(Timer.getDuration(State.getRuntime().currentMode));
    UI.updateTimerDisplay();
    UI.updateStartPauseBtn(false);
    UI.updateStatus();
    UI.showToast('↺ Reiniciado', 'info');
  }

  /* ─ Skip Handler ─ */
  function handleSkip() {
    Timer.stop();
    const rt = State.getRuntime();
    if (rt.currentMode === 'pomodoro') {
      rt.sessionCount++;
      const s = State.getSettings();
      const isLong = rt.sessionCount >= s.sessionsPerCycle;
      if (isLong) rt.sessionCount = 0;
      applyTimerMode(isLong ? 'longBreak' : 'shortBreak');
    } else {
      applyTimerMode('pomodoro');
    }
    UI.updateSessionDots();
    UI.showToast('⏭ Sesión saltada', 'info');
  }

  /* ─ Mode Tab Handler ─ */
  function handleModeTabClick(mode) {
    Timer.stop();
    applyTimerMode(mode);
    UI.showToast(`Cambiado a ${mode === 'pomodoro' ? 'Pomodoro' : mode === 'shortBreak' ? 'Descanso Corto' : 'Descanso Largo'}`, 'info');
  }

  /* ─ Task Handlers ─ */
  function handleAddTask(e) {
    e.preventDefault();
    const input    = UI.els.taskInput;
    const priority = UI.els.taskPriority;
    const pomEl    = UI.els.taskPomodoros;

    if (!input || !input.value.trim()) return;

    Tasks.add(input.value.trim(), priority?.value || 'medium', pomEl?.value || 1);
    input.value = '';
    if (pomEl) pomEl.value = 1;
    UI.renderTasks();
    UI.showToast('✅ Tarea agregada', 'success');
  }

  function handleTaskListClick(e) {
    const rt = State.getRuntime();

    // Delete button
    const deleteBtn = e.target.closest('.task-delete-btn');
    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      Tasks.remove(id);
      UI.renderTasks();
      UI.showToast('🗑 Tarea eliminada', 'info');
      return;
    }

    // Checkbox or item click
    const item = e.target.closest('.task-item');
    if (!item) return;
    const id = item.dataset.id;

    const checkbox = e.target.closest('.task-checkbox');
    if (checkbox) {
      Tasks.toggle(id);
      UI.renderTasks();
      return;
    }

    // Set as active task
    rt.activeTaskId = rt.activeTaskId === id ? null : id;
    UI.renderTasks();
  }

  function handleTaskKeydown(e) {
    const checkbox = e.target.closest('.task-checkbox');
    if (checkbox && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const item = checkbox.closest('.task-item');
      if (item) Tasks.toggle(item.dataset.id);
      UI.renderTasks();
    }
  }

  /* ─ Keyboard Shortcuts ─ */
  function handleKeyboard(e) {
    // Ignore when typing in inputs
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (document.getElementById('settingsModal')?.classList.contains('visible')) return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        handleStartPause();
        break;
      case 'KeyR':
        e.preventDefault();
        handleReset();
        break;
      case 'KeyS':
        e.preventDefault();
        handleSkip();
        break;
      case 'KeyM':
        e.preventDefault();
        {
          const rt = State.getRuntime();
          rt.isMuted = !rt.isMuted;
          UI.showToast(rt.isMuted ? '🔇 Silenciado' : '🔊 Sonido activado', 'info');
        }
        break;
      case 'Escape':
        UI.closeSettings();
        UI.hideCompletionOverlay();
        break;
    }
  }

  /* ─ Settings Number Buttons ─ */
  function handleSettingNumBtn(e) {
    const btn = e.target.closest('.setting-num-btn');
    if (!btn) return;
    const action = btn.dataset.action;
    const target = btn.dataset.target;
    const input  = document.getElementById(target);
    if (!input) return;

    const val = parseInt(input.value);
    const min = parseInt(input.min || 1);
    const max = parseInt(input.max || 99);

    if (action === 'inc') input.value = Math.min(val + 1, max);
    if (action === 'dec') input.value = Math.max(val - 1, min);
  }

  /* ─ Periodic Updates ─ */
  function startPeriodicTasks() {
    setInterval(UI.updateClock, 1000);
    setInterval(() => {
      Charts.updateWeekly();
      Charts.updateMonthly();
    }, 60000);
  }

  /* ─ Wire All Events ─ */
  function wireEvents() {
    const els = UI.els;

    // Start/Pause
    els.startPauseBtn?.addEventListener('click', handleStartPause);

    // Reset
    els.resetBtn?.addEventListener('click', handleReset);

    // Skip
    els.skipBtn?.addEventListener('click', handleSkip);

    // Mode Tabs
    els.modeTabs.forEach(tab => {
      tab.addEventListener('click', () => handleModeTabClick(tab.dataset.mode));
    });

    // Theme Toggle
    els.themeToggle?.addEventListener('click', () => {
      const current = State.getSettings().theme;
      UI.applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Focus Mode
    els.focusModeBtn?.addEventListener('click', UI.toggleFocusMode);

    // Settings open/close/save
    els.settingsBtn?.addEventListener('click', UI.openSettings);
    els.settingsClose?.addEventListener('click', UI.closeSettings);
    els.saveSettingsBtn?.addEventListener('click', UI.saveSettings);
    els.resetSettingsBtn?.addEventListener('click', () => {
      State.resetSettings();
      UI.openSettings(); // repopulate
      applyTimerMode(State.getRuntime().currentMode, true);
      UI.showToast('Configuración restablecida', 'info');
    });

    // Close modal on overlay click
    els.settingsModal?.addEventListener('click', e => {
      if (e.target === els.settingsModal) UI.closeSettings();
    });

    // Volume slider
    els.settingVolume?.addEventListener('input', () => {
      if (els.volumeValue) els.volumeValue.textContent = `${els.settingVolume.value}%`;
    });

    // Setting num buttons
    document.querySelectorAll('.setting-num-btn').forEach(btn => {
      btn.addEventListener('click', handleSettingNumBtn);
    });

    // Tasks
    els.addTaskForm?.addEventListener('submit', handleAddTask);
    els.taskList?.addEventListener('click', handleTaskListClick);
    els.taskList?.addEventListener('keydown', handleTaskKeydown);
    els.clearCompletedBtn?.addEventListener('click', () => {
      Tasks.clearCompleted();
      UI.renderTasks();
      UI.showToast('🧹 Completadas eliminadas', 'info');
    });

    // Task Filter buttons
    els.filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        els.filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        State.getRuntime().taskFilter = btn.dataset.filter;
        UI.renderTasks();
      });
    });

    // Completion overlay continue
    els.completionContinueBtn?.addEventListener('click', () => {
      UI.hideCompletionOverlay();
      startNextMode();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);

    // Panel collapse toggles (basic toggle for mobile)
    els.statsCollapseBtn?.addEventListener('click', () => {
      const panel = document.querySelector('.stats-panel');
      panel?.classList.toggle('collapsed');
    });

    els.tasksCollapseBtn?.addEventListener('click', () => {
      const panel = document.querySelector('.tasks-panel');
      panel?.classList.toggle('collapsed');
    });

    // Redraw charts on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        Charts.updateWeekly();
        Charts.updateMonthly();
      }, 300);
    });
  }

  /* ─ Initialize Application ─ */
  function init() {
    // Load persisted state
    State.load();
    State.computeTodayStats();

    // Cache DOM elements
    UI.cacheElements();

    // Apply saved theme
    UI.applyTheme(State.getSettings().theme);

    // Wire events
    wireEvents();

    // Init particles
    Particles.init();

    // Init timer callbacks
    Timer.setCallbacks(onTick, onComplete);

    // Set initial timer state
    applyTimerMode('pomodoro');

    // Init clock
    UI.updateClock();

    // Init quotes
    Quotes.init();

    // Init tooltips
    UI.initTooltips();

    // Render initial tasks
    UI.renderTasks();

    // Update stats
    UI.updateStats();
    UI.updateSessionDots();
    UI.updateStatus();

    // Render charts
    setTimeout(() => {
      Charts.updateWeekly();
      Charts.updateMonthly();
    }, 100);

    // Start periodic updates
    startPeriodicTasks();

    console.info(
      '%c⚡ FocusFlow%c v2.0 — Productividad Premium\n%cPresiona Space para iniciar. R para reiniciar. S para saltar. M para silenciar.',
      'color:#3B82F6;font-size:1.2em;font-weight:bold;',
      'color:#6366F1;font-size:1em;',
      'color:#94A3B8;font-size:0.85em;',
    );
  }

  return { init, applyTimerMode, startNextMode };
})();


/* ============================================================
   ── 12. BOOTSTRAP ──
   ============================================================ */
document.addEventListener('DOMContentLoaded', App.init);
