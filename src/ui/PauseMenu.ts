export type PauseAction = 'resume' | 'restart' | 'quit';

export class PauseMenu {
  private container: HTMLDivElement;
  private onAction: ((action: PauseAction) => void) | null = null;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'pause-menu';
    this.build();
    document.body.appendChild(this.container);
    this.hide();
  }

  private build(): void {
    this.container.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.8); display: flex; flex-direction: column;
      align-items: center; justify-content: center; z-index: 400;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: white; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      user-select: none; -webkit-user-select: none;
    `;

    const title = document.createElement('h2');
    title.textContent = 'PAUSED';
    title.style.cssText = `
      font-size: clamp(2rem, 5vw, 3rem); margin-bottom: 2rem;
      letter-spacing: 0.2em; color: #ff6b35;
    `;
    this.container.appendChild(title);

    const buttons: { text: string; action: PauseAction }[] = [
      { text: 'RESUME', action: 'resume' },
      { text: 'RESTART', action: 'restart' },
      { text: 'QUIT', action: 'quit' },
    ];

    for (const { text, action } of buttons) {
      const btn = document.createElement('button');
      btn.textContent = text;
      btn.style.cssText = `
        display: block; width: clamp(200px, 50vw, 300px); padding: 14px;
        margin: 8px 0; font-size: clamp(0.9rem, 2vw, 1.1rem); font-weight: bold;
        color: white; border: 2px solid rgba(255,255,255,0.2);
        background: rgba(255,255,255,0.05); border-radius: 8px;
        cursor: pointer; letter-spacing: 0.1em;
        transition: all 0.2s ease; font-family: inherit;
      `;
      btn.addEventListener('mouseenter', () => {
        btn.style.background = 'rgba(255,107,53,0.3)';
        btn.style.borderColor = '#ff6b35';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = 'rgba(255,255,255,0.05)';
        btn.style.borderColor = 'rgba(255,255,255,0.2)';
      });
      btn.addEventListener('click', () => this.onAction?.(action));
      btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        this.onAction?.(action);
      });
      this.container.appendChild(btn);
    }
  }

  setOnAction(callback: (action: PauseAction) => void): void {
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
