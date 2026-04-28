import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3, Color3, Color4 } from '@babylonjs/core/Maths/math';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import '@babylonjs/core/Meshes/meshBuilder';

import { Track } from './Track';
import { Car, CarInput } from './Car';
import { AIDriver } from './AIDriver';
import { Controls } from './Controls';
import { GameCamera } from './Camera';
import { ParticleEffects } from './Particles';
import { HUD } from './HUD';
import { MainMenu } from '../ui/Menu';
import { PauseMenu } from '../ui/PauseMenu';
import { ResultsScreen } from '../ui/Results';
import { COLORS, AI, TRACK } from '../utils/Constants';
import { getPerformanceTier } from '../utils/MobileDetect';

type GameState = 'menu' | 'countdown' | 'racing' | 'paused' | 'results';

const AI_NAMES = ['STORM', 'BLAZE', 'VIPER', 'GHOST', 'NITRO'];

export class Game {
  private canvas: HTMLCanvasElement;
  private engine: Engine;
  private scene: Scene;
  private track: Track;
  private playerCar!: Car;
  private aiCars: Car[] = [];
  private aiDrivers: AIDriver[] = [];
  private controls: Controls;
  private camera!: GameCamera;
  private particles!: ParticleEffects;
  private hud: HUD;
  private mainMenu: MainMenu;
  private pauseMenu: PauseMenu;
  private resultsScreen: ResultsScreen;
  private state: GameState = 'menu';
  private allCars: Car[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    const performanceTier = getPerformanceTier();
    const antialias = performanceTier !== 'low';

    this.engine = new Engine(canvas, antialias, {
      preserveDrawingBuffer: false,
      stencil: false,
      disableWebGL2Support: false,
      doNotHandleContextLost: true,
    });

    if (performanceTier === 'low') {
      this.engine.setHardwareScalingLevel(2);
    } else if (performanceTier === 'medium') {
      this.engine.setHardwareScalingLevel(1.5);
    }

    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.04, 0.04, 0.12, 1);
    this.scene.ambientColor = new Color3(0.15, 0.15, 0.2);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.003;
    this.scene.fogColor = new Color3(0.04, 0.04, 0.12);

    this.controls = new Controls();
    this.hud = new HUD();
    this.mainMenu = new MainMenu();
    this.pauseMenu = new PauseMenu();
    this.resultsScreen = new ResultsScreen();

    this.track = new Track(this.scene);

    this.setupMenuCallbacks();
    this.setupPauseKey();

    window.addEventListener('resize', () => this.engine.resize());
  }

  async initialize(): Promise<void> {
    this.updateLoadingBar(10, 'Building track...');
    this.setupLighting();

    this.updateLoadingBar(30, 'Generating environment...');
    this.track.build();

    this.updateLoadingBar(60, 'Creating vehicles...');
    this.createCars();

    this.updateLoadingBar(80, 'Setting up camera...');
    this.camera = new GameCamera(this.scene, this.canvas);

    this.updateLoadingBar(90, 'Initializing effects...');
    this.particles = new ParticleEffects(this.scene);

    this.updateLoadingBar(100, 'Ready!');

    await new Promise((resolve) => setTimeout(resolve, 500));

    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.add('hidden');
      setTimeout(() => loadingScreen.remove(), 500);
    }

    this.hud.setVisible(false);
    this.state = 'menu';

    this.startRenderLoop();
  }

  private updateLoadingBar(percent: number, text: string): void {
    const bar = document.getElementById('loading-bar');
    const textEl = document.getElementById('loading-text');
    if (bar) bar.style.width = `${percent}%`;
    if (textEl) textEl.textContent = text;
  }

  private setupLighting(): void {
    const hemiLight = new HemisphericLight('hemi', new Vector3(0, 1, 0), this.scene);
    hemiLight.intensity = 0.6;
    hemiLight.diffuse = new Color3(0.9, 0.85, 0.8);
    hemiLight.groundColor = new Color3(0.2, 0.2, 0.3);

    const dirLight = new DirectionalLight('dir', new Vector3(-0.5, -1, 0.5), this.scene);
    dirLight.intensity = 0.8;
    dirLight.diffuse = new Color3(1, 0.95, 0.85);
    dirLight.position = new Vector3(50, 100, 50);
  }

  private createCars(): void {
    const startPositions = this.track.getStartPositions();
    const startDir = this.track.getStartDirection();
    const startRotation = Math.atan2(startDir.x, startDir.z);

    this.playerCar = new Car(
      this.scene, this.track, COLORS.PLAYER, startPositions[0], startRotation
    );
    this.playerCar.currentLap = 1;

    this.aiCars = [];
    this.aiDrivers = [];
    const aiCount = Math.min(AI.COUNT, startPositions.length - 1);

    for (let i = 0; i < aiCount; i++) {
      const color = COLORS.AI_CARS[i % COLORS.AI_CARS.length];
      const car = new Car(
        this.scene, this.track, color, startPositions[i + 1], startRotation
      );
      car.currentLap = 1;
      this.aiCars.push(car);

      const difficulty = 0.5 + (i / aiCount) * 0.5;
      const driver = new AIDriver(car, this.track, difficulty, AI_NAMES[i]);
      this.aiDrivers.push(driver);
    }

    this.allCars = [this.playerCar, ...this.aiCars];
  }

  private setupMenuCallbacks(): void {
    this.mainMenu.setOnAction((action) => {
      if (action === 'start') {
        this.startRace();
      }
    });

    this.pauseMenu.setOnAction((action) => {
      switch (action) {
        case 'resume':
          this.resumeRace();
          break;
        case 'restart':
          this.pauseMenu.hide();
          this.restartRace();
          break;
        case 'quit':
          this.pauseMenu.hide();
          this.returnToMenu();
          break;
      }
    });

    this.resultsScreen.setOnAction((action) => {
      this.resultsScreen.hide();
      if (action === 'restart') {
        this.restartRace();
      } else {
        this.returnToMenu();
      }
    });
  }

  private setupPauseKey(): void {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state === 'racing') {
          this.pauseRace();
        } else if (this.state === 'paused') {
          this.resumeRace();
        }
      }
    });
  }

  private async startRace(): Promise<void> {
    this.mainMenu.hide();
    this.hud.setVisible(true);
    this.state = 'countdown';

    this.controls.setEnabled(false);

    this.camera.setIntroPosition(
      this.playerCar.position.add(new Vector3(0, 15, -20)),
      this.playerCar.position
    );

    await this.hud.showCountdown();

    this.controls.setEnabled(true);
    this.state = 'racing';
  }

  private pauseRace(): void {
    this.state = 'paused';
    this.pauseMenu.show();
    this.controls.setEnabled(false);
  }

  private resumeRace(): void {
    this.state = 'racing';
    this.pauseMenu.hide();
    this.controls.setEnabled(true);
  }

  private restartRace(): void {
    const startPositions = this.track.getStartPositions();
    const startDir = this.track.getStartDirection();
    const startRotation = Math.atan2(startDir.x, startDir.z);

    this.playerCar.reset(startPositions[0], startRotation);
    this.playerCar.currentLap = 1;

    for (let i = 0; i < this.aiCars.length; i++) {
      this.aiCars[i].reset(startPositions[i + 1], startRotation);
      this.aiCars[i].currentLap = 1;
    }

    this.startRace();
  }

  private returnToMenu(): void {
    this.state = 'menu';
    this.hud.setVisible(false);
    this.mainMenu.show();

    const startPositions = this.track.getStartPositions();
    const startDir = this.track.getStartDirection();
    const startRotation = Math.atan2(startDir.x, startDir.z);
    this.playerCar.reset(startPositions[0], startRotation);
    this.playerCar.currentLap = 1;
    for (let i = 0; i < this.aiCars.length; i++) {
      this.aiCars[i].reset(startPositions[i + 1], startRotation);
      this.aiCars[i].currentLap = 1;
    }
  }

  private startRenderLoop(): void {
    this.engine.runRenderLoop(() => {
      const deltaTime = Math.min(this.engine.getDeltaTime() / 1000, 0.05);

      if (this.state === 'racing') {
        this.updateRace(deltaTime);
      }

      if (this.state === 'racing' || this.state === 'countdown') {
        this.camera.update(this.playerCar, deltaTime);
      } else if (this.state === 'menu') {
        this.updateMenuCamera(deltaTime);
      }

      this.scene.render();
    });
  }

  private updateRace(deltaTime: number): void {
    const playerInput = this.controls.getInput();
    this.playerCar.update(deltaTime, playerInput);

    for (let i = 0; i < this.aiCars.length; i++) {
      const aiInput = this.aiDrivers[i].update(deltaTime, this.allCars);
      this.aiCars[i].update(deltaTime, aiInput);
    }

    this.handleCarCollisions();
    this.updatePositions();

    this.particles.update(this.playerCar);
    this.hud.update(this.playerCar, this.allCars.length);

    if (this.checkRaceComplete()) {
      this.endRace();
    }
  }

  private handleCarCollisions(): void {
    for (let i = 0; i < this.allCars.length; i++) {
      for (let j = i + 1; j < this.allCars.length; j++) {
        const carA = this.allCars[i];
        const carB = this.allCars[j];

        const dist = Vector3.Distance(carA.position, carB.position);
        const minDist = 3.5;

        if (dist < minDist && dist > 0.01) {
          const pushDir = carA.position.subtract(carB.position).normalize();
          const overlap = (minDist - dist) / 2;

          carA.position.addInPlace(pushDir.scale(overlap));
          carB.position.addInPlace(pushDir.scale(-overlap));

          carA.speed *= 0.9;
          carB.speed *= 0.9;
        }
      }
    }
  }

  private updatePositions(): void {
    const sorted = [...this.allCars].sort((a, b) => b.totalProgress - a.totalProgress);
    sorted.forEach((car, index) => {
      car.racePosition = index + 1;
    });
  }

  private checkRaceComplete(): boolean {
    return this.playerCar.finished || this.allCars.every((car) => car.finished);
  }

  private endRace(): void {
    this.state = 'results';
    this.controls.setEnabled(false);
    this.hud.setVisible(false);

    const results = this.allCars.map((car, index) => ({
      name: index === 0 ? 'YOU' : this.aiDrivers[index - 1].getName(),
      time: car.raceTime,
      isPlayer: index === 0,
    }));

    this.resultsScreen.show(results);
  }

  private updateMenuCamera(deltaTime: number): void {
    const time = performance.now() / 1000;
    const radius = 80;
    const x = Math.cos(time * 0.1) * radius + 30;
    const z = Math.sin(time * 0.1) * radius + 80;

    this.camera.setIntroPosition(
      new Vector3(x, 30, z),
      new Vector3(30, 0, 80)
    );
  }

  dispose(): void {
    this.controls.destroy();
    this.hud.dispose();
    this.mainMenu.dispose();
    this.pauseMenu.dispose();
    this.resultsScreen.dispose();
    this.particles.dispose();
    this.scene.dispose();
    this.engine.dispose();
  }
}
