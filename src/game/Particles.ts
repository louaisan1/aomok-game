import { Scene } from '@babylonjs/core/scene';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color4, Vector3 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Car } from './Car';
import { PARTICLES } from '../utils/Constants';

export class ParticleEffects {
  private scene: Scene;
  private tireSmokeLeft: ParticleSystem;
  private tireSmokeRight: ParticleSystem;
  private sparks: ParticleSystem;
  private speedLines: ParticleSystem;
  private emitterLeft: Mesh;
  private emitterRight: Mesh;
  private sparkEmitter: Mesh;
  private speedEmitter: Mesh;

  constructor(scene: Scene) {
    this.scene = scene;

    this.emitterLeft = MeshBuilder.CreateBox('emitterL', { size: 0.1 }, scene);
    this.emitterLeft.isVisible = false;
    this.emitterRight = MeshBuilder.CreateBox('emitterR', { size: 0.1 }, scene);
    this.emitterRight.isVisible = false;
    this.sparkEmitter = MeshBuilder.CreateBox('sparkE', { size: 0.1 }, scene);
    this.sparkEmitter.isVisible = false;
    this.speedEmitter = MeshBuilder.CreateBox('speedE', { size: 0.1 }, scene);
    this.speedEmitter.isVisible = false;

    this.tireSmokeLeft = this.createTireSmoke(this.emitterLeft, 'smokeL');
    this.tireSmokeRight = this.createTireSmoke(this.emitterRight, 'smokeR');
    this.sparks = this.createSparks();
    this.speedLines = this.createSpeedLines();
  }

  private createTireSmoke(emitter: Mesh, name: string): ParticleSystem {
    const ps = new ParticleSystem(name, PARTICLES.SMOKE_COUNT, this.scene);

    ps.createPointEmitter(new Vector3(-0.3, 0, -0.3), new Vector3(0.3, 0.5, 0.3));
    ps.emitter = emitter;

    ps.color1 = new Color4(0.8, 0.8, 0.8, 0.4);
    ps.color2 = new Color4(0.6, 0.6, 0.6, 0.2);
    ps.colorDead = new Color4(0.4, 0.4, 0.4, 0);

    ps.minSize = 0.3;
    ps.maxSize = 1.2;
    ps.minLifeTime = 0.3;
    ps.maxLifeTime = PARTICLES.SMOKE_LIFETIME;

    ps.emitRate = 0;
    ps.gravity = new Vector3(0, 1, 0);
    ps.minEmitPower = 0.5;
    ps.maxEmitPower = 1.5;

    ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    ps.start();

    return ps;
  }

  private createSparks(): ParticleSystem {
    const ps = new ParticleSystem('sparks', PARTICLES.SPARK_COUNT, this.scene);

    ps.createPointEmitter(new Vector3(-0.5, 0.2, -0.5), new Vector3(0.5, 1, 0.5));
    ps.emitter = this.sparkEmitter;

    ps.color1 = new Color4(1, 0.8, 0.2, 1);
    ps.color2 = new Color4(1, 0.4, 0, 1);
    ps.colorDead = new Color4(1, 0.1, 0, 0);

    ps.minSize = 0.05;
    ps.maxSize = 0.15;
    ps.minLifeTime = 0.1;
    ps.maxLifeTime = PARTICLES.SPARK_LIFETIME;

    ps.emitRate = 0;
    ps.gravity = new Vector3(0, -5, 0);
    ps.minEmitPower = 3;
    ps.maxEmitPower = 8;

    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();

    return ps;
  }

  private createSpeedLines(): ParticleSystem {
    const ps = new ParticleSystem('speed', 20, this.scene);

    ps.createPointEmitter(new Vector3(-3, -1, 5), new Vector3(3, 2, 8));
    ps.emitter = this.speedEmitter;

    ps.color1 = new Color4(1, 1, 1, 0.3);
    ps.color2 = new Color4(0.8, 0.8, 1, 0.15);
    ps.colorDead = new Color4(1, 1, 1, 0);

    ps.minSize = 0.02;
    ps.maxSize = 0.05;
    ps.minLifeTime = 0.1;
    ps.maxLifeTime = 0.3;

    ps.emitRate = 0;
    ps.gravity = new Vector3(0, 0, -20);
    ps.minEmitPower = 10;
    ps.maxEmitPower = 20;

    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();

    return ps;
  }

  update(car: Car): void {
    const speed = car.getSpeed();
    const pos = car.position;
    const dir = car.direction;
    const right = new Vector3(-dir.z, 0, dir.x);

    const rearOffset = dir.scale(-2);
    this.emitterLeft.position = pos.add(rearOffset).add(right.scale(-0.8));
    this.emitterLeft.position.y = 0.1;
    this.emitterRight.position = pos.add(rearOffset).add(right.scale(0.8));
    this.emitterRight.position.y = 0.1;

    if (car.isDrifting && speed > 20) {
      const intensity = Math.min(50, speed * 0.5);
      this.tireSmokeLeft.emitRate = intensity;
      this.tireSmokeRight.emitRate = intensity;
    } else {
      this.tireSmokeLeft.emitRate = 0;
      this.tireSmokeRight.emitRate = 0;
    }

    this.sparkEmitter.position = pos.clone();
    this.sparkEmitter.position.y = 0.2;

    if (!car.isOnTrack && speed > 30) {
      this.sparks.emitRate = 30;
    } else {
      this.sparks.emitRate = 0;
    }

    this.speedEmitter.position = pos.add(dir.scale(3));
    this.speedEmitter.position.y = 1;

    if (speed > 80) {
      this.speedLines.emitRate = (speed - 80) * 0.5;
    } else {
      this.speedLines.emitRate = 0;
    }
  }

  dispose(): void {
    this.tireSmokeLeft.dispose();
    this.tireSmokeRight.dispose();
    this.sparks.dispose();
    this.speedLines.dispose();
    this.emitterLeft.dispose();
    this.emitterRight.dispose();
    this.sparkEmitter.dispose();
    this.speedEmitter.dispose();
  }
}
