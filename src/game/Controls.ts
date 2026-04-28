import { CarInput } from './Car';
import { isMobileDevice, supportsGyroscope } from '../utils/MobileDetect';

interface TouchButton {
  id: string;
  element: HTMLDivElement;
  active: boolean;
}

export class Controls {
  private keys: Map<string, boolean> = new Map();
  private isMobile: boolean;
  private useGyroscope: boolean = false;
  private gyroSteer: number = 0;
  private touchButtons: Map<string, TouchButton> = new Map();
  private touchContainer: HTMLDivElement | null = null;
  private gyroCalibration: number = 0;
  private gyroCalibrated: boolean = false;
  private enabled: boolean = true;

  constructor() {
    this.isMobile = isMobileDevice();

    if (this.isMobile) {
      this.setupTouchControls();
    }
    this.setupKeyboardControls();
  }

  private setupKeyboardControls(): void {
    window.addEventListener('keydown', (e) => {
      this.keys.set(e.code, true);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.set(e.code, false);
    });
  }

  private setupTouchControls(): void {
    this.touchContainer = document.createElement('div');
    this.touchContainer.id = 'touch-controls';
    this.touchContainer.style.cssText = `
      position: fixed; bottom: 0; left: 0; right: 0;
      height: 50%; pointer-events: none; z-index: 100;
      display: flex; justify-content: space-between; align-items: flex-end;
      padding: 20px; user-select: none; -webkit-user-select: none;
    `;
    document.body.appendChild(this.touchContainer);

    const leftGroup = document.createElement('div');
    leftGroup.style.cssText = 'display: flex; gap: 10px; pointer-events: auto;';

    const rightGroup = document.createElement('div');
    rightGroup.style.cssText = 'display: flex; gap: 10px; pointer-events: auto;';

    this.createTouchButton('left', '\u25C0', leftGroup);
    this.createTouchButton('right', '\u25B6', leftGroup);

    this.createTouchButton('gas', '\u25B2', rightGroup);
    this.createTouchButton('brake', '\u25BC', rightGroup);

    this.touchContainer.appendChild(leftGroup);

    if (supportsGyroscope()) {
      const gyroBtn = document.createElement('div');
      gyroBtn.style.cssText = `
        position: fixed; top: 60px; right: 20px; z-index: 101;
        width: 44px; height: 44px; border-radius: 22px;
        background: rgba(255,255,255,0.15); border: 2px solid rgba(255,255,255,0.3);
        display: flex; align-items: center; justify-content: center;
        font-size: 18px; color: white; pointer-events: auto; cursor: pointer;
      `;
      gyroBtn.textContent = '\uD83D\uDCF1';
      gyroBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.toggleGyroscope();
        gyroBtn.style.background = this.useGyroscope
          ? 'rgba(255,107,53,0.5)' : 'rgba(255,255,255,0.15)';
      });
      document.body.appendChild(gyroBtn);
    }

    this.touchContainer.appendChild(rightGroup);
  }

  private createTouchButton(id: string, label: string, parent: HTMLElement): void {
    const btn = document.createElement('div');
    const size = Math.min(window.innerWidth, window.innerHeight) * 0.12;
    const btnSize = Math.max(50, Math.min(80, size));

    btn.style.cssText = `
      width: ${btnSize}px; height: ${btnSize}px; border-radius: ${btnSize / 2}px;
      background: rgba(255,255,255,0.15); border: 2px solid rgba(255,255,255,0.3);
      display: flex; align-items: center; justify-content: center;
      font-size: ${btnSize * 0.4}px; color: white; user-select: none;
      -webkit-user-select: none; touch-action: none;
      backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
      transition: background 0.1s;
    `;
    btn.textContent = label;

    const touchBtn: TouchButton = { id, element: btn, active: false };

    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      touchBtn.active = true;
      btn.style.background = 'rgba(255,107,53,0.5)';
    });
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      touchBtn.active = false;
      btn.style.background = 'rgba(255,255,255,0.15)';
    });
    btn.addEventListener('touchcancel', () => {
      touchBtn.active = false;
      btn.style.background = 'rgba(255,255,255,0.15)';
    });

    this.touchButtons.set(id, touchBtn);
    parent.appendChild(btn);
  }

  private toggleGyroscope(): void {
    this.useGyroscope = !this.useGyroscope;
    if (this.useGyroscope) {
      this.gyroCalibrated = false;

      const requestPermission = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
      if (typeof requestPermission === 'function') {
        requestPermission().then((state: string) => {
          if (state === 'granted') {
            this.startGyroscope();
          } else {
            this.useGyroscope = false;
          }
        });
      } else {
        this.startGyroscope();
      }
    }
  }

  private startGyroscope(): void {
    window.addEventListener('deviceorientation', (e) => {
      if (!this.useGyroscope) return;
      const gamma = e.gamma || 0;

      if (!this.gyroCalibrated) {
        this.gyroCalibration = gamma;
        this.gyroCalibrated = true;
      }

      const adjusted = gamma - this.gyroCalibration;
      this.gyroSteer = Math.max(-1, Math.min(1, adjusted / 30));
    });
  }

  getInput(): CarInput {
    if (!this.enabled) {
      return { throttle: 0, brake: 0, steer: 0 };
    }

    let throttle = 0;
    let brake = 0;
    let steer = 0;

    if (this.isKeyDown('ArrowUp') || this.isKeyDown('KeyW')) throttle = 1;
    if (this.isKeyDown('ArrowDown') || this.isKeyDown('KeyS')) brake = 1;
    if (this.isKeyDown('ArrowLeft') || this.isKeyDown('KeyA')) steer = -1;
    if (this.isKeyDown('ArrowRight') || this.isKeyDown('KeyD')) steer = 1;
    if (this.isKeyDown('Space')) brake = 1;

    if (this.isMobile) {
      const gas = this.touchButtons.get('gas');
      const brk = this.touchButtons.get('brake');
      const left = this.touchButtons.get('left');
      const right = this.touchButtons.get('right');

      if (gas?.active) throttle = 1;
      if (brk?.active) brake = 1;

      if (this.useGyroscope) {
        steer = this.gyroSteer;
      } else {
        if (left?.active) steer = -1;
        if (right?.active) steer = 1;
      }
    }

    return { throttle, brake, steer };
  }

  private isKeyDown(code: string): boolean {
    return this.keys.get(code) || false;
  }

  isKey(code: string): boolean {
    return this.isKeyDown(code);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  destroy(): void {
    if (this.touchContainer) {
      this.touchContainer.remove();
    }
  }
}
