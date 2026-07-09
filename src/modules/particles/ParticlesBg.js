/**
 * FocusFlow — ParticlesBg
 * Subtle HTML5 Canvas particle background animation.
 */

'use strict';

export class ParticlesBg {
  static #canvas = null;
  static #ctx = null;
  static #particles = [];
  static #animId = null;
  static #NUM = 60;

  /**
   * Initialize canvas variables and start animation loop.
   */
  static init() {
    this.#canvas = document.getElementById('particleCanvas');
    if (!this.#canvas) return;
    this.#ctx = this.#canvas.getContext('2d');
    
    this.resize();
    this.#particles = [];
    for (let i = 0; i < this.#NUM; i++) {
      this.#particles.push(this.createParticle(true));
    }
    
    window.addEventListener('resize', () => this.resize());
    this.loop();
  }

  /**
   * Resize canvas elements to window viewport size.
   */
  static resize() {
    if (!this.#canvas) return;
    this.#canvas.width  = window.innerWidth;
    this.#canvas.height = window.innerHeight;
  }

  /**
   * Create a particle descriptor object.
   * @param {boolean} [randomY] - Generate particle Y randomly within viewport height
   * @returns {Object} Particle configuration
   */
  static createParticle(randomY = false) {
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

  /**
   * The animation render loop.
   */
  static loop() {
    if (!this.#canvas || !this.#ctx) return;
    this.#ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.0003;

      if (p.y < -10 || p.alpha <= 0) {
        this.#particles[i] = this.createParticle(false);
        return;
      }

      this.#ctx.beginPath();
      this.#ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.#ctx.fillStyle = `hsla(${p.hue}, 80%, 70%, ${p.alpha})`;
      this.#ctx.fill();
    });
    this.#animId = requestAnimationFrame(() => this.loop());
  }
}
