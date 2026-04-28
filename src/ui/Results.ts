import { Car } from '../game/Car';

export type ResultAction = 'restart' | 'quit';

interface RaceResult {
  name: string;
  time: number;
  isPlayer: boolean;
}

export class ResultsScreen {
  private container: HTMLDivElement;
  private onAction: ((action: ResultAction) => void) | null = null;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'results-screen';
    this.container.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.85); display: flex; flex-direction: column;
      align-items: center; justify-content: center; z-index: 450;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: white; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      user-select: none; -webkit-user-select: none;
    `;
    document.body.appendChild(this.container);
    this.hide();
  }

  show(results: RaceResult[]): void {
    this.container.innerHTML = '';

    const title = document.createElement('h2');
    title.textContent = 'RACE COMPLETE';
    title.style.cssText = `
      font-size: clamp(1.8rem, 4vw, 3rem); margin-bottom: 1.5rem;
      letter-spacing: 0.2em;
      background: linear-gradient(90deg, #ff6b35, #f7c948);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    `;
    this.container.appendChild(title);

    const table = document.createElement('div');
    table.style.cssText = `
      width: clamp(280px, 80vw, 500px); margin-bottom: 2rem;
    `;

    results
      .sort((a, b) => a.time - b.time)
      .forEach((result, index) => {
        const row = document.createElement('div');
        const isPlayer = result.isPlayer;
        row.style.cssText = `
          display: flex; justify-content: space-between; align-items: center;
          padding: 10px 16px; margin: 4px 0; border-radius: 8px;
          background: ${isPlayer ? 'rgba(255,107,53,0.2)' : 'rgba(255,255,255,0.05)'};
          border: 1px solid ${isPlayer ? 'rgba(255,107,53,0.4)' : 'rgba(255,255,255,0.1)'};
          font-size: clamp(0.85rem, 1.8vw, 1rem);
        `;

        const posColors = ['#ffd700', '#c0c0c0', '#cd7f32'];
        const posColor = posColors[index] || '#ffffff';

        row.innerHTML = `
          <span style="color: ${posColor}; font-weight: bold; min-width: 30px;">${index + 1}.</span>
          <span style="flex: 1; ${isPlayer ? 'color: #ff6b35; font-weight: bold;' : ''}">${result.name}</span>
          <span style="color: rgba(255,255,255,0.7);">${this.formatTime(result.time)}</span>
        `;
        table.appendChild(row);
      });

    this.container.appendChild(table);

    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = 'display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;';

    for (const { text, action } of [
      { text: 'RACE AGAIN', action: 'restart' as ResultAction },
      { text: 'MAIN MENU', action: 'quit' as ResultAction },
    ]) {
      const btn = document.createElement('button');
      btn.textContent = text;
      btn.style.cssText = `
        padding: 14px 40px; font-size: clamp(0.85rem, 2vw, 1rem);
        font-weight: bold; color: white; border: none; cursor: pointer;
        background: ${action === 'restart' ? 'linear-gradient(135deg, #ff6b35, #e55a2d)' : 'rgba(255,255,255,0.1)'};
        border-radius: 50px; letter-spacing: 0.1em;
        ${action === 'restart' ? 'box-shadow: 0 4px 20px rgba(255,107,53,0.4);' : 'border: 2px solid rgba(255,255,255,0.2);'}
        transition: all 0.3s ease; font-family: inherit;
      `;
      btn.addEventListener('click', () => this.onAction?.(action));
      btn.addEventListener('touchend', (e) => { e.preventDefault(); this.onAction?.(action); });
      btnContainer.appendChild(btn);
    }

    this.container.appendChild(btnContainer);
    this.container.style.display = 'flex';
  }

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }

  setOnAction(callback: (action: ResultAction) => void): void {
    this.onAction = callback;
  }

  hide(): void {
    this.container.style.display = 'none';
  }

  dispose(): void {
    this.container.remove();
  }
}
