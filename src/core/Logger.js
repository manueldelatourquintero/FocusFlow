/**
 * FocusFlow — Logger
 * Structured and styled console logs.
 */

'use strict';

export class Logger {
  static info(module, message, ...args) {
    console.log(
      `%c[${module}]%c ${message}`,
      'color: #3B82F6; font-weight: bold;',
      'color: inherit;',
      ...args
    );
  }

  static success(module, message, ...args) {
    console.log(
      `%c[${module}]%c ${message}`,
      'color: #22C55E; font-weight: bold;',
      'color: inherit;',
      ...args
    );
  }

  static warn(module, message, ...args) {
    console.warn(
      `%c[${module}]%c ${message}`,
      'color: #F59E0B; font-weight: bold;',
      'color: inherit;',
      ...args
    );
  }

  static error(module, message, error) {
    console.error(
      `%c[${module}]%c ${message}`,
      'color: #EF4444; font-weight: bold;',
      'color: inherit;',
      error
    );
  }
}
