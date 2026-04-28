import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math';
import { Car } from './Car';
import { CAMERA, CAR } from '../utils/Constants';

export class GameCamera {
  private camera: FreeCamera;
  private scene: Scene;
  private currentPosition: Vector3;
  private currentTarget: Vector3;
  private baseFov: number;

  constructor(scene: Scene, canvas: HTMLCanvasElement) {
    this.scene = scene;
    this.baseFov = (CAMERA.FOV_BASE * Math.PI) / 180;

    this.camera = new FreeCamera('gameCamera', new Vector3(0, 10, -20), scene);
    this.camera.fov = this.baseFov;
    this.camera.minZ = 0.5;
    this.camera.maxZ = 500;
    this.camera.attachControl(canvas, false);

    this.camera.inputs.clear();

    this.currentPosition = this.camera.position.clone();
    this.currentTarget = Vector3.Zero();
  }

  update(car: Car, deltaTime: number): void {
    const smoothing = 1 - Math.pow(1 - CAMERA.SMOOTHING, deltaTime * 60);

    const behind = car.direction.scale(-CAMERA.FOLLOW_DISTANCE);
    const targetPosition = car.position
      .add(behind)
      .add(new Vector3(0, CAMERA.FOLLOW_HEIGHT, 0));

    this.currentPosition = Vector3.Lerp(this.currentPosition, targetPosition, smoothing);

    const lookTarget = car.position.add(car.direction.scale(CAMERA.LOOK_AHEAD));
    lookTarget.y = 1.5;
    this.currentTarget = Vector3.Lerp(this.currentTarget, lookTarget, smoothing);

    this.camera.position = this.currentPosition;
    this.camera.setTarget(this.currentTarget);

    const speedRatio = car.getSpeed() / CAR.MAX_SPEED;
    const fovBoost = (CAMERA.FOV_SPEED_BOOST * Math.PI / 180) * speedRatio;
    this.camera.fov = this.baseFov + fovBoost;
  }

  getCamera(): FreeCamera {
    return this.camera;
  }

  setIntroPosition(position: Vector3, target: Vector3): void {
    this.camera.position = position;
    this.camera.setTarget(target);
    this.currentPosition = position.clone();
    this.currentTarget = target.clone();
  }
}
