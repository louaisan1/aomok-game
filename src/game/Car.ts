import { Scene } from '@babylonjs/core/scene';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Vector3, Color3, Quaternion, Matrix } from '@babylonjs/core/Maths/math';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CAR, TRACK } from '../utils/Constants';
import { Track } from './Track';

export interface CarInput {
  throttle: number;
  brake: number;
  steer: number;
}

export class Car {
  private scene: Scene;
  private track: Track;
  rootNode: TransformNode;
  private bodyMesh: Mesh;
  private wheelMeshes: Mesh[] = [];
  private color: string;

  speed: number = 0;
  private lateralSpeed: number = 0;
  position: Vector3;
  rotation: number = 0;
  direction: Vector3 = Vector3.Forward();
  isDrifting: boolean = false;
  isOnTrack: boolean = true;

  currentLap: number = 0;
  private lastCheckpoint: number = -1;
  private checkpointsPassed: Set<number> = new Set();
  raceTime: number = 0;
  bestLapTime: number = Infinity;
  private lapStartTime: number = 0;
  finished: boolean = false;
  racePosition: number = 1;
  totalProgress: number = 0;

  constructor(scene: Scene, track: Track, color: string, startPos: Vector3, startRotation: number) {
    this.scene = scene;
    this.track = track;
    this.color = color;
    this.position = startPos.clone();
    this.rotation = startRotation;

    this.rootNode = new TransformNode('car', scene);
    this.bodyMesh = this.createBody();
    this.createWheels();
    this.updateTransform();
  }

  private createBody(): Mesh {
    const parent = new TransformNode('carBody', this.scene);
    parent.parent = this.rootNode;

    const mainBody = MeshBuilder.CreateBox(
      'carMain',
      { width: CAR.BODY_WIDTH, height: CAR.BODY_HEIGHT, depth: CAR.BODY_LENGTH },
      this.scene
    );
    mainBody.parent = parent;
    mainBody.position.y = CAR.BODY_HEIGHT / 2 + CAR.WHEEL_RADIUS;

    const bodyMat = new StandardMaterial('carMat', this.scene);
    bodyMat.diffuseColor = Color3.FromHexString(this.color);
    bodyMat.specularColor = new Color3(0.8, 0.8, 0.8);
    bodyMat.specularPower = 32;
    mainBody.material = bodyMat;

    const cabin = MeshBuilder.CreateBox(
      'carCabin',
      { width: CAR.BODY_WIDTH * 0.8, height: CAR.BODY_HEIGHT * 0.7, depth: CAR.BODY_LENGTH * 0.4 },
      this.scene
    );
    cabin.parent = parent;
    cabin.position.y = CAR.BODY_HEIGHT + CAR.WHEEL_RADIUS + CAR.BODY_HEIGHT * 0.35 - 0.1;
    cabin.position.z = -CAR.BODY_LENGTH * 0.05;

    const cabinMat = new StandardMaterial('cabinMat', this.scene);
    cabinMat.diffuseColor = new Color3(0.15, 0.15, 0.2);
    cabinMat.specularColor = new Color3(1, 1, 1);
    cabinMat.specularPower = 64;
    cabinMat.alpha = 0.7;
    cabin.material = cabinMat;

    const spoiler = MeshBuilder.CreateBox(
      'spoiler',
      { width: CAR.BODY_WIDTH * 1.1, height: 0.08, depth: 0.6 },
      this.scene
    );
    spoiler.parent = parent;
    spoiler.position.y = CAR.BODY_HEIGHT + CAR.WHEEL_RADIUS + 0.3;
    spoiler.position.z = -CAR.BODY_LENGTH * 0.42;
    spoiler.material = bodyMat;

    const spoilerLeft = MeshBuilder.CreateBox(
      'spoilerL',
      { width: 0.1, height: 0.4, depth: 0.15 },
      this.scene
    );
    spoilerLeft.parent = parent;
    spoilerLeft.position.set(-CAR.BODY_WIDTH * 0.45, CAR.BODY_HEIGHT + CAR.WHEEL_RADIUS + 0.1, -CAR.BODY_LENGTH * 0.42);
    spoilerLeft.material = bodyMat;

    const spoilerRight = spoilerLeft.clone('spoilerR');
    spoilerRight.parent = parent;
    spoilerRight.position.x = CAR.BODY_WIDTH * 0.45;

    for (let side = -1; side <= 1; side += 2) {
      const headlight = MeshBuilder.CreateSphere(
        'headlight',
        { diameter: 0.25, segments: 8 },
        this.scene
      );
      headlight.parent = parent;
      headlight.position.set(
        side * CAR.BODY_WIDTH * 0.35,
        CAR.BODY_HEIGHT / 2 + CAR.WHEEL_RADIUS + 0.1,
        CAR.BODY_LENGTH * 0.48
      );
      const hlMat = new StandardMaterial('hlMat', this.scene);
      hlMat.diffuseColor = new Color3(1, 1, 0.8);
      hlMat.emissiveColor = new Color3(1, 1, 0.7);
      headlight.material = hlMat;

      const taillight = MeshBuilder.CreateBox(
        'taillight',
        { width: 0.3, height: 0.15, depth: 0.08 },
        this.scene
      );
      taillight.parent = parent;
      taillight.position.set(
        side * CAR.BODY_WIDTH * 0.35,
        CAR.BODY_HEIGHT / 2 + CAR.WHEEL_RADIUS,
        -CAR.BODY_LENGTH * 0.49
      );
      const tlMat = new StandardMaterial('tlMat', this.scene);
      tlMat.diffuseColor = new Color3(0.8, 0, 0);
      tlMat.emissiveColor = new Color3(0.6, 0, 0);
      taillight.material = tlMat;
    }

    return mainBody;
  }

  private createWheels(): void {
    const wheelMat = new StandardMaterial('wheelMat', this.scene);
    wheelMat.diffuseColor = new Color3(0.15, 0.15, 0.15);
    wheelMat.specularColor = new Color3(0.3, 0.3, 0.3);

    const offsets = [
      new Vector3(-CAR.BODY_WIDTH / 2 - CAR.WHEEL_WIDTH / 2, CAR.WHEEL_RADIUS, CAR.BODY_LENGTH * 0.32),
      new Vector3(CAR.BODY_WIDTH / 2 + CAR.WHEEL_WIDTH / 2, CAR.WHEEL_RADIUS, CAR.BODY_LENGTH * 0.32),
      new Vector3(-CAR.BODY_WIDTH / 2 - CAR.WHEEL_WIDTH / 2, CAR.WHEEL_RADIUS, -CAR.BODY_LENGTH * 0.32),
      new Vector3(CAR.BODY_WIDTH / 2 + CAR.WHEEL_WIDTH / 2, CAR.WHEEL_RADIUS, -CAR.BODY_LENGTH * 0.32),
    ];

    for (let i = 0; i < 4; i++) {
      const wheel = MeshBuilder.CreateCylinder(
        `wheel_${i}`,
        { height: CAR.WHEEL_WIDTH, diameter: CAR.WHEEL_RADIUS * 2, tessellation: 12 },
        this.scene
      );
      wheel.parent = this.rootNode;
      wheel.position = offsets[i];
      wheel.rotation.z = Math.PI / 2;
      wheel.material = wheelMat;
      this.wheelMeshes.push(wheel);
    }
  }

  update(deltaTime: number, input: CarInput): void {
    this.raceTime += deltaTime;

    const onTrack = this.track.isOnTrack(this.position);
    this.isOnTrack = onTrack;
    const surfaceFriction = onTrack ? 1.0 : 0.6;
    const maxSpeedMult = onTrack ? 1.0 : 0.5;

    if (input.throttle > 0) {
      this.speed += CAR.ACCELERATION * input.throttle * deltaTime * surfaceFriction;
    }
    if (input.brake > 0) {
      this.speed -= CAR.BRAKE_FORCE * input.brake * deltaTime;
    }

    const effectiveMaxSpeed = CAR.MAX_SPEED * maxSpeedMult;
    this.speed = Math.max(-effectiveMaxSpeed * 0.3, Math.min(effectiveMaxSpeed, this.speed));

    this.speed *= Math.pow(CAR.FRICTION, deltaTime * 60);

    if (Math.abs(this.speed) < 0.5) {
      this.speed *= 0.9;
    }

    const absSpeed = Math.abs(this.speed);
    const speedFactor = Math.min(absSpeed / CAR.MAX_SPEED, 1);
    const turnAmount = input.steer * CAR.TURN_SPEED * deltaTime * speedFactor;

    if (absSpeed > 2) {
      this.rotation += turnAmount * (this.speed > 0 ? 1 : -1);
    }

    this.isDrifting = Math.abs(input.steer) > CAR.DRIFT_THRESHOLD && absSpeed > 30;
    if (this.isDrifting) {
      this.lateralSpeed += input.steer * absSpeed * 0.1 * deltaTime;
      this.lateralSpeed *= CAR.DRIFT_FACTOR;
    } else {
      this.lateralSpeed *= 0.85;
    }

    this.direction = new Vector3(
      Math.sin(this.rotation),
      0,
      Math.cos(this.rotation)
    );

    const right = Vector3.Cross(this.direction, Vector3.Up());
    const movement = this.direction.scale(this.speed * deltaTime)
      .add(right.scale(this.lateralSpeed * deltaTime));

    this.position.addInPlace(movement);
    this.position.y = 0.0;

    this.handleBarrierCollision();
    this.updateCheckpoints();
    this.updateTransform();
    this.animateWheels(deltaTime);
  }

  private handleBarrierCollision(): void {
    const { point } = this.track.getClosestTrackPoint(this.position);
    const right = Vector3.Cross(point.direction, point.normal).normalize();
    const toPos = this.position.subtract(point.position);
    const lateralDist = Vector3.Dot(toPos, right);
    const halfWidth = point.width / 2;

    if (Math.abs(lateralDist) > halfWidth) {
      const pushDir = lateralDist > 0 ? -1 : 1;
      this.position.addInPlace(right.scale(pushDir * (Math.abs(lateralDist) - halfWidth + 0.5)));
      this.speed *= 0.7;
      this.lateralSpeed *= 0.5;
    }
  }

  private updateCheckpoints(): void {
    const checkpoints = this.track.getCheckpoints();
    const totalCheckpoints = checkpoints.length;

    for (let i = 0; i < totalCheckpoints; i++) {
      const dist = Vector3.Distance(
        new Vector3(this.position.x, 0, this.position.z),
        new Vector3(checkpoints[i].x, 0, checkpoints[i].z)
      );

      if (dist < TRACK.WIDTH) {
        if (!this.checkpointsPassed.has(i)) {
          const expectedNext = (this.lastCheckpoint + 1) % totalCheckpoints;
          if (i === expectedNext || this.lastCheckpoint === -1) {
            this.checkpointsPassed.add(i);
            this.lastCheckpoint = i;

            if (i === 0 && this.checkpointsPassed.size >= totalCheckpoints * 0.8) {
              this.currentLap++;
              const lapTime = this.raceTime - this.lapStartTime;
              if (lapTime < this.bestLapTime && this.currentLap > 1) {
                this.bestLapTime = lapTime;
              }
              this.lapStartTime = this.raceTime;
              this.checkpointsPassed.clear();

              if (this.currentLap > TRACK.TOTAL_LAPS) {
                this.finished = true;
              }
            }
          }
        }
      }
    }

    const progressInLap = this.checkpointsPassed.size / totalCheckpoints;
    this.totalProgress = (this.currentLap - 1) + progressInLap;
  }

  private updateTransform(): void {
    this.rootNode.position = this.position.clone();
    this.rootNode.rotation.y = this.rotation;
  }

  private animateWheels(deltaTime: number): void {
    const wheelSpin = (this.speed / CAR.WHEEL_RADIUS) * deltaTime;
    for (const wheel of this.wheelMeshes) {
      wheel.rotation.x += wheelSpin;
    }
  }

  getSpeed(): number {
    return Math.abs(this.speed);
  }

  getSpeedKmh(): number {
    return Math.abs(this.speed) * 3.6;
  }

  reset(pos: Vector3, rotation: number): void {
    this.position = pos.clone();
    this.rotation = rotation;
    this.speed = 0;
    this.lateralSpeed = 0;
    this.currentLap = 1;
    this.lastCheckpoint = -1;
    this.checkpointsPassed.clear();
    this.raceTime = 0;
    this.lapStartTime = 0;
    this.finished = false;
    this.totalProgress = 0;
    this.updateTransform();
  }
}
