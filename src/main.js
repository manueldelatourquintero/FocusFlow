/**
 * FocusFlow — main.js
 * App Bootstrap and entry point. Wired to HTML index layout module script tags.
 */

'use strict';

import { StateStore } from './domain/StateStore.js';
import { AudioService } from './services/AudioService.js';
import { NotificationService } from './services/NotificationService.js';
import { ClockController } from './modules/clock/ClockController.js';
import { ThemeController } from './modules/theme/ThemeController.js';
import { TooltipController } from './modules/tooltip/TooltipController.js';
import { ToastController } from './modules/toast/ToastController.js';
import { ParticlesBg } from './modules/particles/ParticlesBg.js';
import { QuotesController } from './modules/quotes/QuotesController.js';
import { TasksController } from './modules/tasks/TasksController.js';
import { TaskList } from './modules/tasks/TaskList.js';
import { StatisticsController } from './modules/statistics/StatisticsController.js';
import { StatsPanel } from './modules/statistics/StatsPanel.js';
import { ChartsRenderer } from './modules/statistics/ChartsRenderer.js';
import { SettingsModal } from './modules/settings/SettingsModal.js';
import { TimerController } from './modules/timer/TimerController.js';
import { TimerDisplay } from './modules/timer/TimerDisplay.js';
import { CompletionOverlay } from './modules/timer/CompletionOverlay.js';
import { Logger } from './core/Logger.js';

document.addEventListener('DOMContentLoaded', () => {
  try {
    // 1. Initialize State and Persistence
    StateStore.load();
    StateStore.computeTodayStats();

    // 2. Initialize Services (Infrastructure)
    AudioService.init();
    NotificationService.init();

    // 3. Initialize Shared presenters
    ClockController.init();
    ThemeController.init();
    TooltipController.init();
    ToastController.init();
    ParticlesBg.init();
    QuotesController.init();

    // 4. Initialize Feature Controller modules
    TasksController.init();
    TaskList.init();
    StatisticsController.init();
    StatsPanel.init();
    ChartsRenderer.init();
    SettingsModal.init();
    
    // 5. Initialize Timer UI controllers
    TimerController.init();
    TimerDisplay.init();
    CompletionOverlay.init();

    // 6. Setup periodic redraw for stats charts (every minute)
    setInterval(() => {
      ChartsRenderer.renderAll();
    }, 60000);

    Logger.success('App', 'FocusFlow successfully initialized in Clean Rearchitecture.');

    console.info(
      '%c⚡ FocusFlow%c v2.0 — Productividad Premium\n%cPresiona Space para iniciar. R para reiniciar. S para saltar. M para silenciar.',
      'color:#3B82F6;font-size:1.2em;font-weight:bold;',
      'color:#6366F1;font-size:1em;',
      'color:#94A3B8;font-size:0.85em;',
    );
  } catch (error) {
    Logger.error('App', 'Failed to initialize FocusFlow application bootstrap:', error);
  }
});
