// Keyboard (arrows / WASD, Space to jump, F to swipe) and touch (left thumb stick, JUMP and SWIPE buttons).
import type { MoveInput } from '../game/physics';

export interface PlayerInput extends MoveInput {
  /** True only on the frame the swipe button was pressed. */
  attack: boolean;
  /** True if that press was a pounce (SHIFT or RUN held at the moment of pressing). */
  pounce: boolean;
  /** How much to turn the camera this frame, in radians (from dragging). */
  look: number;
  /** -1, 0 or 1 while Q or E is held, to turn the camera. */
  turn: number;
  sprint: boolean;
  /** True only on the frame Cat-Sense was pressed (C, or the SENSE button). */
  sense: boolean;
}

export class Input {
  private keys = new Set<string>();
  private jumpQueued = false;
  private attackQueued = false;
  private pounceQueued = false;
  private senseQueued = false;
  private sprintTouch = false;
  private lookAcc = 0;
  private drag = { id: -1 as number | 'mouse', x: 0 };
  private stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  readonly touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  constructor(private stickEl: HTMLElement, private knobEl: HTMLElement, jumpBtn: HTMLElement, swipeBtn: HTMLElement, runBtn: HTMLElement) {
    addEventListener('keydown', (e) => {
      // typing in a text box (the feedback form) is not playing
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') e.preventDefault();
      if ((e.code === 'Space' || e.code === 'KeyJ') && !e.repeat) this.jumpQueued = true;
      if ((e.code === 'KeyF' || e.code === 'KeyK') && !e.repeat) {
        this.attackQueued = true;
        this.pounceQueued = e.shiftKey || this.sprintTouch;
      }
      if (e.code === 'KeyC' && !e.repeat) this.senseQueued = true;
      this.keys.add(e.code);
    });
    const senseBtn = document.getElementById('btn-sense');
    const sense = (e: Event) => {
      e.preventDefault();
      this.senseQueued = true;
    };
    senseBtn?.addEventListener('touchstart', sense, { passive: false });
    senseBtn?.addEventListener('mousedown', sense);
    addEventListener('keyup', (e) => this.keys.delete(e.code));

    // look around: drag with the mouse anywhere on the game, or drag with the right thumb
    const canvas = document.getElementById('game')!;
    canvas.addEventListener('mousedown', (e) => (this.drag = { id: 'mouse', x: e.clientX }));
    addEventListener('mousemove', (e) => {
      if (this.drag.id !== 'mouse') return;
      this.lookAcc -= (e.clientX - this.drag.x) * 0.006;
      this.drag.x = e.clientX;
    });
    addEventListener('mouseup', () => this.drag.id === 'mouse' && (this.drag = { id: -1, x: 0 }));
    addEventListener('blur', () => this.keys.clear());

    if (this.touch) document.body.classList.add('touch');
    const press = (e: Event) => {
      e.preventDefault();
      this.jumpQueued = true;
    };
    jumpBtn.addEventListener('touchstart', press, { passive: false });
    jumpBtn.addEventListener('mousedown', press);
    const swipe = (e: Event) => {
      e.preventDefault();
      this.attackQueued = true;
      this.pounceQueued = this.sprintTouch || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    };
    swipeBtn.addEventListener('touchstart', swipe, { passive: false });
    swipeBtn.addEventListener('mousedown', swipe);
    // RUN is held down, not tapped
    const runOn = (e: Event) => {
      e.preventDefault();
      this.sprintTouch = true;
      runBtn.classList.add('on');
    };
    const runOff = () => {
      this.sprintTouch = false;
      runBtn.classList.remove('on');
    };
    runBtn.addEventListener('touchstart', runOn, { passive: false });
    runBtn.addEventListener('touchend', runOff);
    runBtn.addEventListener('touchcancel', runOff);
    runBtn.addEventListener('mousedown', runOn);
    addEventListener('mouseup', runOff);

    addEventListener(
      'touchstart',
      (e) => {
        for (const t of Array.from(e.changedTouches)) {
          const onButton = !!(t.target as HTMLElement).closest('button');
          if (this.drag.id === -1 && t.clientX >= innerWidth * 0.5 && !onButton) this.drag = { id: t.identifier, x: t.clientX };
          if (this.stick.id === -1 && t.clientX < innerWidth * 0.5 && !onButton) {
            this.stick = { id: t.identifier, ox: t.clientX, oy: t.clientY, x: 0, y: 0 };
            this.stickEl.style.left = `${t.clientX - 60}px`;
            this.stickEl.style.top = `${t.clientY - 60}px`;
            this.stickEl.classList.add('on');
          }
        }
      },
      { passive: true },
    );
    addEventListener(
      'touchmove',
      (e) => {
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.drag.id) {
            this.lookAcc -= (t.clientX - this.drag.x) * 0.008;
            this.drag.x = t.clientX;
          }
          if (t.identifier !== this.stick.id) continue;
          const dx = t.clientX - this.stick.ox;
          const dy = t.clientY - this.stick.oy;
          const len = Math.hypot(dx, dy);
          const k = len > 50 ? 50 / len : 1;
          this.stick.x = (dx * k) / 50;
          this.stick.y = (dy * k) / 50;
          this.knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        }
      },
      { passive: true },
    );
    const end = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.drag.id) this.drag = { id: -1, x: 0 };
        if (t.identifier !== this.stick.id) continue;
        this.stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
        this.knobEl.style.transform = '';
        this.stickEl.classList.remove('on');
      }
    };
    addEventListener('touchend', end);
    addEventListener('touchcancel', end);
  }

  read(): PlayerInput {
    const k = (...codes: string[]) => codes.some((c) => this.keys.has(c));
    let x = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0);
    let z = (k('ArrowDown', 'KeyS') ? 1 : 0) - (k('ArrowUp', 'KeyW') ? 1 : 0);
    if (this.stick.id !== -1) {
      x = this.stick.x;
      z = this.stick.y;
    }
    const jump = this.jumpQueued;
    const attack = this.attackQueued;
    const pounce = this.pounceQueued;
    const sense = this.senseQueued;
    this.senseQueued = false;
    const look = this.lookAcc;
    this.jumpQueued = false;
    this.attackQueued = false;
    this.pounceQueued = false;
    this.lookAcc = 0;
    const turn = (k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0);
    const sprint = k('ShiftLeft', 'ShiftRight') || this.sprintTouch;
    return { x, z, jump, attack, pounce, look, turn, sprint, sense };
  }
}
