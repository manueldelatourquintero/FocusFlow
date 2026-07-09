/**
 * FocusFlow — Confetti
 * Subtle canvas explosion confetti rendering upon completing a pomodoro focus session.
 */

'use strict';

export class Confetti {
  static #canvas = null;
  static #ctx = null;
  static #particles = [];
  static #animId = null;

  /**
   * Lazily cache canvas nodes and size properties matching layout envelopes.
   */
  static init() {
    this.#canvas = document.getElementById('confettiCanvas');
    if (!this.#canvas) return;
    this.#ctx = this.#canvas.getContext('2d');
    this.#canvas.width  = this.#canvas.offsetParent?.offsetWidth  || 400;
    this.#canvas.height = this.#canvas.offsetParent?.offsetHeight || 300;
  }

  /**
   * Instantiate and velocity launch individual colored shapes.
   */
  static launch() {
    this.init();
    if (!this.#canvas) return;
    
    this.#particles = [];
    const colors = ['#3B82F6', '#6366F1', '#22C55E', '#F59E0B', '#EC4899', '#14B8A6'];
    for (let i = 0; i < 80; i++) {
      this.#particles.push({
        x:    this.#canvas.width / 2 + (Math.random() - 0.5) * 100,
        y:    this.#canvas.height / 2,
        vx:   (Math.random() - 0.5) * 8,
        vy:   Math.random() * -10 - 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size:  Math.random() * 6 + 3,
        alpha: 1,
        rot:   Math.random() * Math.PI * 2,
        rotV:  (Math.random() - 0.5) * 0.2,
      });
    }
    cancelAnimationFrame(this.#animId);
    this.draw();
  }

  /**
   * Render loop for falling canvas confetti shapes.
   */
  static draw() {
    if (!this.#canvas || !this.#ctx) return;
    this.#ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    let alive = false;

    this.#particles.forEach(p => {
      p.vy  += 0.3;
      p.vx  *= 0.99;
      p.x   += p.vx;
      p.y   += p.vy;
      p.rot += p.rotV;
      p.alpha -= 0.016;

      if (p.alpha > 0) {
        alive = true;
        this.#ctx.save();
        this.#ctx.globalAlpha = Math.max(0, p.alpha);
        this.#ctx.translate(p.x, p.y);
        this.#ctx.rotate(p.rot);
        this.#ctx.fillStyle = p.color;
        this.#ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.5);
        this.#ctx.restore();
      }
    });

    if (alive) {
      this.#animId = requestAnimationFrame(() => this.draw());
    } else {
      this.#ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    }
  }
}
