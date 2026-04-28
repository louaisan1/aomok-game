import { Car } from './Car';
import { TRACK } from '../utils/Constants';
import { isMobileDevice } from '../utils/MobileDetect';

export class HUD {
  private container: HTMLDivElement;
  private speedDisplay: HTMLDivElement;
  private lapDisplay: HTMLDivElement;
  private positionDisplay: HTMLDivElement;
  private timeDisplay: HTMLDivElement;
  private miniInfo: HTMLDivElement;
  private countdownOverlay: HTMLDivElement | null = null;
  private messageOverlay: HTMLDivElement;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'hud';
    this.container.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0;
      pointer-events: none; z-index: 50;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      user-select: none; -webkit-user-select: none;
    `;

    const isMob = isMobileDevice();
    const fontSize = isMob ? '14px' : '16px';
    const padding = isMob ? '8px 12px' : '12px 20px';

    this.speedDisplay = this.createPanel('bottom-right', `
      font-size: ${isMob ? '2rem' : '3rem'}; font-weight: bold;
      text-align: center; min-width: ${isMob ? '80px' : '120px'};
    `);

    this.lapDisplay = this.createPanel('top-left', `font-size: ${fontSize};`);
    this.positionDisplay = this.createPanel('top-center', `
      font-size: ${isMob ? '1.5rem' : '2rem'}; font-weight: bold; text-align: center;
    `);
    this.timeDisplay = this.createPanel('top-right', `font-size: ${fontSize};`);
    this.miniInfo = this.createPanel('bottom-left', `font-size: ${isMob ? '12px' : '14px'};`);

    this.messageOverlay = document.createElement('div');
    this.messageOverlay.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      font-size: clamp(2rem, 5vw, 4rem); font-weight: bold; color: white;
      text-shadow: 0 0 20px rgba(255,107,53,0.8), 0 0 40px rgba(255,107,53,0.4);
      text-align: center; z-index: 200; pointer-events: none;
      opacity: 0; transition: opacity 0.3s ease;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    `;
    document.body.appendChild(this.messageOverlay);

    document.body.appendChild(this.container);
  }

  private createPanel(position: string, extraStyles: string): HTMLDivElement {
    const panel = document.createElement('div');
    let posStyles = '';

    const isMob = isMobileDevice();
    const margin = isMob ? '8px' : '15px';

    switch (position) {
      case 'top-left':
        posStyles = `top: ${margin}; left: ${margin};`;
        break;
      case 'top-center':
        posStyles = `top: ${margin}; left: 50%; transform: translateX(-50%);`;
        break;
      case 'top-right':
        posStyles = `top: ${margin}; right: ${margin};`;
        break;
      case 'bottom-left':
        posStyles = `bottom: ${isMob ? '180px' : margin}; left: ${margin};`;
        break;
      case 'bottom-right':
        posStyles = `bottom: ${isMob ? '180px' : margin}; right: ${margin};`;
        break;
    }

    panel.style.cssText = `
      position: fixed; ${posStyles}
      background: rgba(0,0,0,0.6); color: white;
      padding: ${isMob ? '6px 10px' : '10px 18px'};
      border-radius: 8px; backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(255,255,255,0.1);
      ${extraStyles}
    `;

    this.container.appendChild(panel);
    return panel;
  }

  update(playerCar: Car, totalCars: number): void {
    const speedKmh = Math.round(playerCar.getSpeedKmh());
    const speedColor = speedKmh > 200 ? '#ff4444' : speedKmh > 150 ? '#ff9944' : '#ffffff';
    this.speedDisplay.innerHTML = `
      <span style="color: ${speedColor}">${speedKmh}</span>
      <div style="font-size: 0.4em; color: rgba(255,255,255,0.6);">KM/H</div>
    `;

    const lap = Math.max(1, Math.min(playerCar.currentLap, TRACK.TOTAL_LAPS));
    this.lapDisplay.innerHTML = `
      <div style="color: rgba(255,255,255,0.6); font-size: 0.8em;">LAP</div>
      <div><span style="color: #ff6b35; font-size: 1.3em;">${lap}</span> / ${TRACK.TOTAL_LAPS}</div>
    `;

    const pos = playerCar.racePosition;
    const suffix = pos === 1 ? 'ST' : pos === 2 ? 'ND' : pos === 3 ? 'RD' : 'TH';
    const posColor = pos === 1 ? '#ffd700' : pos <= 3 ? '#c0c0c0' : '#ffffff';
    this.positionDisplay.innerHTML = `
      <span style="color: ${posColor}">${pos}</span><span style="font-size: 0.5em; color: ${posColor}">${suffix}</span>
      <div style="font-size: 0.4em; color: rgba(255,255,255,0.6);">/ ${totalCars}</div>
    `;

    const time = this.formatTime(playerCar.raceTime);
    const bestLap = playerCar.bestLapTime < Infinity
      ? this.formatTime(playerCar.bestLapTime)
      : '--:--.---';
    this.timeDisplay.innerHTML = `
      <div style="color: rgba(255,255,255,0.6); font-size: 0.8em;">TIME</div>
      <div>${time}</div>
      <div style="color: rgba(255,255,255,0.4); font-size: 0.8em; margin-top: 4px;">BEST: ${bestLap}</div>
    `;

    const status = playerCar.isDrifting ? '<span style="color: #ff6b35;">DRIFT!</span>' :
      !playerCar.isOnTrack ? '<span style="color: #ff4444;">OFF TRACK</span>' : '';
    this.miniInfo.innerHTML = status;
    this.miniInfo.style.opacity = status ? '1' : '0';
  }

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }

  async showCountdown(): Promise<void> {
    this.countdownOverlay = document.createElement('div');
    this.countdownOverlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      display: flex; align-items: center; justify-content: center;
      z-index: 300; pointer-events: none;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    `;
    document.body.appendChild(this.countdownOverlay);

    const numbers = ['3', '2', '1', 'GO!'];
    for (const num of numbers) {
      await this.showCountdownNumber(num);
    }

    this.countdownOverlay.remove();
    this.countdownOverlay = null;
  }

  private showCountdownNumber(text: string): Promise<void> {
    return new Promise((resolve) => {
      if (!this.countdownOverlay) { resolve(); return; }

      const el = document.createElement('div');
      el.textContent = text;
      el.style.cssText = `
        font-size: clamp(4rem, 15vw, 10rem); font-weight: bold; color: white;
        text-shadow: 0 0 30px rgba(255,107,53,0.8), 0 0 60px rgba(255,107,53,0.4);
        animation: countdownPop 0.8s ease-out forwards;
      `;

      if (!document.getElementById('countdown-style')) {
        const style = document.createElement('style');
        style.id = 'countdown-style';
        style.textContent = `
          @keyframes countdownPop {
            0% { transform: scale(2); opacity: 0; }
            20% { transform: scale(1); opacity: 1; }
            80% { transform: scale(1); opacity: 1; }
            100% { transform: scale(0.5); opacity: 0; }
          }
        `;
        document.head.appendChild(style);
      }

      this.countdownOverlay.innerHTML = '';
      this.countdownOverlay.appendChild(el);

      setTimeout(resolve, 800);
    });
  }

  showMessage(text: string, duration: number = 2000): void {
    this.messageOverlay.textContent = text;
    this.messageOverlay.style.opacity = '1';
    setTimeout(() => {
      this.messageOverlay.style.opacity = '0';
    }, duration);
  }

  setVisible(visible: boolean): void {
    this.container.style.display = visible ? 'block' : 'none';
  }

  dispose(): void {
    this.container.remove();
    this.messageOverlay.remove();
    if (this.countdownOverlay) this.countdownOverlay.remove();
  }
}
