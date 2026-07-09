/**
 * FocusFlow — QuotesData
 * Collection of motivational phrases and manager for tracking rotation indices.
 */

'use strict';

export const QUOTES = [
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

export class QuotesManager {
  static #currentIdx = Math.floor(Math.random() * QUOTES.length);

  /**
   * Get current quote.
   * @returns {string} Quote text
   */
  static getCurrent() {
    return QUOTES[this.#currentIdx];
  }

  /**
   * Rotate index to next quote.
   * @returns {string} New quote text
   */
  static next() {
    this.#currentIdx = (this.#currentIdx + 1) % QUOTES.length;
    return this.getCurrent();
  }
}
