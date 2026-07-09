/**
 * FocusFlow — TaskList
 * Presentation component handling task render lists, filters, form interactions, and saved status indicators.
 */

'use strict';

import { TasksController } from './TasksController.js';
import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class TaskList {
  static #taskListEl = null;
  static #addTaskForm = null;
  static #taskInput = null;
  static #taskPriority = null;
  static #taskPomodoros = null;
  static #tasksCountEl = null;
  static #clearCompletedBtn = null;
  static #tasksSavedIndicator = null;
  static #filterBtns = [];
  static #collapseBtn = null;

  /**
   * Cache DOM elements, bind event handlers, and subscribe to updates.
   */
  static init() {
    this.#taskListEl = document.getElementById('taskList');
    this.#addTaskForm = document.getElementById('addTaskForm');
    this.#taskInput = document.getElementById('taskInput');
    this.#taskPriority = document.getElementById('taskPriority');
    this.#taskPomodoros = document.getElementById('taskPomodoros');
    this.#tasksCountEl = document.getElementById('tasksCount');
    this.#clearCompletedBtn = document.getElementById('clearCompletedBtn');
    this.#tasksSavedIndicator = document.getElementById('tasksSavedIndicator');
    this.#filterBtns = document.querySelectorAll('.filter-btn');
    this.#collapseBtn = document.getElementById('tasksCollapseBtn');

    this.wireEvents();
    this.render();

    // Re-render list when tasks state mutates
    EventBus.on('tasks:updated', () => this.render());
    // Flash saving indicator when auto-save completes
    EventBus.on('tasks:saved', () => this.showSavedIndicator());
  }

  /**
   * Rebuild the HTML task elements matching current filter views.
   */
  static render() {
    if (!this.#taskListEl) return;
    
    const runtime = StateStore.getRuntime();
    const tasks = TasksController.getFiltered(runtime.taskFilter);

    this.#taskListEl.innerHTML = '';

    if (tasks.length === 0) {
      this.#taskListEl.innerHTML = `
        <li class="task-empty" role="listitem">
          <div class="task-empty-icon">📋</div>
          <p>${runtime.taskFilter === 'completed' ? 'No hay tareas completadas' : 'Sin tareas pendientes'}</p>
        </li>`;
    } else {
      tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item priority-${task.priority}${task.completed ? ' completed-task' : ''}${task.id === runtime.activeTaskId ? ' active-task' : ''}`;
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
            <div class="task-text">${this.escapeHtml(task.text)}</div>
            <div class="task-pomodoros">🍅 ${task.pomodorosDone}/${task.pomodoros}</div>
          </div>
          <button class="task-delete-btn" aria-label="Eliminar tarea ${this.escapeHtml(task.text)}" data-id="${task.id}" type="button">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>`;

        this.#taskListEl.appendChild(li);
      });
    }

    const pending = TasksController.getPendingCount();
    if (this.#tasksCountEl) {
      this.#tasksCountEl.textContent = `${pending} pendiente${pending !== 1 ? 's' : ''}`;
    }
  }

  /**
   * Display temporary save feedback indicator.
   */
  static showSavedIndicator() {
    if (!this.#tasksSavedIndicator) return;
    this.#tasksSavedIndicator.classList.add('visible');
    setTimeout(() => this.#tasksSavedIndicator?.classList.remove('visible'), 2000);
  }

  /**
   * Escapes HTML string contents safely.
   */
  static escapeHtml(str) {
    const el = document.createElement('div');
    el.appendChild(document.createTextNode(str));
    return el.innerHTML;
  }

  /**
   * Wire DOM events for lists, click elements and buttons.
   */
  static wireEvents() {
    this.#addTaskForm?.addEventListener('submit', e => {
      e.preventDefault();
      if (!this.#taskInput || !this.#taskInput.value.trim()) return;

      TasksController.add(
        this.#taskInput.value.trim(), 
        this.#taskPriority?.value || 'medium', 
        this.#taskPomodoros?.value || 1
      );
      
      this.#taskInput.value = '';
      if (this.#taskPomodoros) this.#taskPomodoros.value = 1;
      
      EventBus.emit('ui:show-toast', { message: '✅ Tarea agregada', type: 'success' });
    });

    this.#taskListEl?.addEventListener('click', e => {
      const deleteBtn = e.target.closest('.task-delete-btn');
      if (deleteBtn) {
        const id = deleteBtn.dataset.id;
        TasksController.remove(id);
        EventBus.emit('ui:show-toast', { message: '🗑 Tarea eliminada', type: 'info' });
        return;
      }

      const item = e.target.closest('.task-item');
      if (!item) return;
      const id = item.dataset.id;

      const checkbox = e.target.closest('.task-checkbox');
      if (checkbox) {
        TasksController.toggle(id);
        return;
      }

      // If clicked item is not the checkbox or delete button, toggle task active status
      TasksController.toggleActive(id);
    });

    this.#taskListEl?.addEventListener('keydown', e => {
      const checkbox = e.target.closest('.task-checkbox');
      if (checkbox && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const item = checkbox.closest('.task-item');
        if (item) {
          TasksController.toggle(item.dataset.id);
        }
      }
    });

    this.#clearCompletedBtn?.addEventListener('click', () => {
      TasksController.clearCompleted();
      EventBus.emit('ui:show-toast', { message: '🧹 Completadas eliminadas', type: 'info' });
    });

    this.#filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.#filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        TasksController.setFilter(btn.dataset.filter);
      });
    });

    this.#collapseBtn?.addEventListener('click', () => {
      const panel = document.querySelector('.tasks-panel');
      panel?.classList.toggle('collapsed');
    });
  }
}
