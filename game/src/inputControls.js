// Keyboard and mouse: held keys, one-shot presses, drag to look and wheel to zoom.
export class InputControls {
  constructor(surface) {
    this.held = new Set();
    this.pressed = new Set();
    this.look = { x: 0, y: 0, zoom: 0 };
    this.dragging = false;
    addEventListener('keydown', (event) => {
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    });
    addEventListener('keyup', (event) => this.held.delete(event.code));
    addEventListener('blur', () => { this.held.clear(); this.dragging = false; });
    surface.addEventListener('pointerdown', (event) => { this.dragging = true; surface.setPointerCapture(event.pointerId); });
    surface.addEventListener('pointerup', () => { this.dragging = false; });
    surface.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      this.look.x += event.movementX;
      this.look.y += event.movementY;
    });
    surface.addEventListener('wheel', (event) => { this.look.zoom += event.deltaY; event.preventDefault(); }, { passive: false });
  }

  isDown(...codes) { return codes.some((code) => this.held.has(code)); }
  wasPressed(...codes) { return codes.some((code) => this.pressed.has(code)); }

  moveAxes() {
    return {
      forward: (this.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (this.isDown('KeyS', 'ArrowDown') ? 1 : 0),
      side: (this.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (this.isDown('KeyA', 'ArrowLeft') ? 1 : 0),
    };
  }

  /** Orbit with Q and E as well as the mouse. */
  applyOrbitKeys(dt) { this.look.x += ((this.isDown('KeyE') ? 1 : 0) - (this.isDown('KeyQ') ? 1 : 0)) * dt * 420; }

  takeLook() {
    const taken = { ...this.look };
    this.look.x = this.look.y = this.look.zoom = 0;
    return taken;
  }

  endFrame() { this.pressed.clear(); }
}
