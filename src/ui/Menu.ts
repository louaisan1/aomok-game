import { isMobileDevice } from '../utils/MobileDetect';

export type MenuAction = 'start' | 'settings';

export class MainMenu {
  private container: HTMLDivElement;
  private onAction: ((action: MenuAction) => void) | null = null;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'main-menu';
    this.build();
    document.body.appendChild(this.container);
  }

  private build(): void {
    const isMob = isMobileDevice();

    this.container.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      z-index: 500; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: white; user-select: none; -webkit-user-select: none;
    `;

    const title = document.createElement('h1');
    title.textContent = 'VELOCITY';
    title.style.cssText = `
      font-size: clamp(3rem, 8vw, 6rem); margin: 0 0 0.5rem 0;
      text-transform: uppercase; letter-spacing: 0.3em;
      background: linear-gradient(90deg, #ff6b35, #f7c948, #ff6b35);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-size: 200% auto;
      animation: shimmer 2s linear infinite;
    `;
    this.container.appendChild(title);

    const subtitle = document.createElement('p');
    subtitle.textContent = '3D RACING';
    subtitle.style.cssText = `
      font-size: clamp(0.8rem, 2vw, 1.2rem); color: rgba(255,255,255,0.5);
      letter-spacing: 0.5em; margin: 0 0 3rem 0;
    `;
    this.container.appendChild(subtitle);

    const startBtn = this.createButton('START RACE', () => {
      this.onAction?.('start');
    });
    this.container.appendChild(startBtn);

    const controls = document.createElement('div');
    controls.style.cssText = `
      margin-top: 3rem; text-align: center; color: rgba(255,255,255,0.4);
      font-size: clamp(0.7rem, 1.5vw, 0.9rem); line-height: 1.8;
      max-width: 90%;
    `;

    if (isMob) {
      controls.innerHTML = `
        <div style="color: rgba(255,255,255,0.6); margin-bottom: 8px;">TOUCH CONTROLS</div>
        Use on-screen buttons to drive<br>
        Gyroscope steering available
      `;
    } else {
      controls.innerHTML = `
        <div style="color: rgba(255,255,255,0.6); margin-bottom: 8px;">CONTROLS</div>
        W / &#x2191; &mdash; Accelerate &nbsp;&nbsp; S / &#x2193; &mdash; Brake<br>
        A / &#x2190; &mdash; Steer Left &nbsp;&nbsp; D / &#x2192; &mdash; Steer Right<br>
        SPACE &mdash; Handbrake &nbsp;&nbsp; ESC &mdash; Pause
      `;
    }
    this.container.appendChild(controls);
  }

  private createButton(text: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.cssText = `
      padding: 16px 60px; font-size: clamp(1rem, 2.5vw, 1.3rem);
      font-weight: bold; color: white; border: none; cursor: pointer;
      background: linear-gradient(135deg, #ff6b35, #e55a2d);
      border-radius: 50px; letter-spacing: 0.15em;
      text-transform: uppercase;
      box-shadow: 0 4px 20px rgba(255,107,53,0.4);
      transition: all 0.3s ease;
      font-family: inherit;
    `;
    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'scale(1.05)';
      btn.style.boxShadow = '0 6px 30px rgba(255,107,53,0.6)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'scale(1)';
      btn.style.boxShadow = '0 4px 20px rgba(255,107,53,0.4)';
    });
    btn.addEventListener('click', onClick);
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      onClick();
    });
    return btn;
  }

  setOnAction(callback: (action: MenuAction) => void): void {
    this.onAction = callback;
  }

  show(): void {
    this.container.style.display = 'flex';
  }

  hide(): void {
    this.container.style.display = 'none';
  }

  dispose(): void {
    this.container.remove();
  }
}
