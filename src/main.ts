import { Game } from './game/Game';

async function main(): Promise<void> {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  if (!canvas) {
    throw new Error('Canvas element not found');
  }

  const game = new Game(canvas);
  await game.initialize();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Service worker registration is optional
      });
    });
  }
}

main().catch((error) => {
  console.error('Failed to initialize game:', error);
  const loadingScreen = document.getElementById('loading-screen');
  if (loadingScreen) {
    const textEl = document.getElementById('loading-text');
    if (textEl) {
      textEl.textContent = `Error: ${error.message}`;
      textEl.style.color = '#ff4444';
    }
  }
});
