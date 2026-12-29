/**
 * Tracks keyboard and pointer input state for the game.
 */
export class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      justClicked: false,
    };

    this._onKeyDown = (e) => {
      if (!this.keys.has(e.code)) {
        this.justPressedKeys.add(e.code);
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.pointer.x = (e.clientX - rect.left) * scaleX;
      this.pointer.y = (e.clientY - rect.top) * scaleY;
    };

    this._onPointerDown = (e) => {
      this._onPointerMove(e);
      if (!this.pointer.isDown) {
        this.pointer.justClicked = true;
      }
      this.pointer.isDown = true;
    };

    this._onPointerUp = () => {
      this.pointer.isDown = false;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    this.canvas.addEventListener("pointermove", this._onPointerMove);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointerup", this._onPointerUp);
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  wasKeyJustPressed(code) {
    return this.justPressedKeys.has(code);
  }

  endFrame() {
    this.justPressedKeys.clear();
    this.pointer.justClicked = false;
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointerup", this._onPointerUp);
  }
}
