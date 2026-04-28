import { Vector3 } from '@babylonjs/core/Maths/math';
import { Car, CarInput } from './Car';
import { Track, TrackPoint } from './Track';
import { AI, CAR } from '../utils/Constants';

export class AIDriver {
  private car: Car;
  private track: Track;
  private trackPoints: TrackPoint[];
  private speedMultiplier: number;
  private currentTargetIndex: number = 0;
  private smoothSteer: number = 0;
  private reactionTimer: number = 0;
  private cachedInput: CarInput = { throttle: 0, brake: 0, steer: 0 };
  private aggressiveness: number;
  private name: string;

  constructor(car: Car, track: Track, difficulty: number, name: string) {
    this.car = car;
    this.track = track;
    this.trackPoints = track.getTrackPoints();
    this.name = name;

    this.speedMultiplier = 0.75 + difficulty * 0.25 + (Math.random() - 0.5) * AI.SPEED_VARIANCE;
    this.aggressiveness = 0.5 + difficulty * 0.5;
  }

  update(deltaTime: number, otherCars: Car[]): CarInput {
    this.reactionTimer += deltaTime;
    if (this.reactionTimer < AI.REACTION_TIME) {
      return this.cachedInput;
    }
    this.reactionTimer = 0;

    const carPos = this.car.position;
    const { index } = this.track.getClosestTrackPoint(carPos);

    const lookAhead = AI.LOOK_AHEAD + Math.floor(this.car.getSpeed() / 20);
    this.currentTargetIndex = (index + lookAhead) % this.trackPoints.length;
    const target = this.trackPoints[this.currentTargetIndex];

    const toTarget = target.position.subtract(carPos);
    toTarget.y = 0;
    const targetAngle = Math.atan2(toTarget.x, toTarget.z);

    let angleDiff = targetAngle - this.car.rotation;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    const targetSteer = Math.max(-1, Math.min(1, angleDiff * 2.5));
    this.smoothSteer += (targetSteer - this.smoothSteer) * AI.TURN_SMOOTHING * (deltaTime * 60);

    let throttle = this.speedMultiplier;
    let brake = 0;

    const upcomingTurnSharpness = this.calculateUpcomingTurn(index);
    if (upcomingTurnSharpness > 0.3 && this.car.getSpeed() > 40) {
      throttle *= (1 - upcomingTurnSharpness * 0.6);
      if (this.car.getSpeed() > 60 && upcomingTurnSharpness > 0.5) {
        brake = upcomingTurnSharpness * 0.4;
      }
    }

    for (const other of otherCars) {
      if (other === this.car) continue;
      const dist = Vector3.Distance(carPos, other.position);
      if (dist < AI.OVERTAKE_DISTANCE) {
        const toOther = other.position.subtract(carPos);
        const dot = Vector3.Dot(toOther.normalize(), this.car.direction);
        if (dot > 0.5) {
          const cross = Vector3.Cross(this.car.direction, toOther.normalize());
          this.smoothSteer -= cross.y * this.aggressiveness * 0.5;
          if (dist < 5) {
            brake = 0.3;
          }
        }
      }
    }

    const targetSpeed = CAR.MAX_SPEED * this.speedMultiplier;
    if (this.car.getSpeed() > targetSpeed) {
      throttle = 0;
      brake = 0.2;
    }

    this.cachedInput = {
      throttle: Math.max(0, Math.min(1, throttle)),
      brake: Math.max(0, Math.min(1, brake)),
      steer: Math.max(-1, Math.min(1, this.smoothSteer)),
    };

    return this.cachedInput;
  }

  private calculateUpcomingTurn(currentIndex: number): number {
    let maxAngleChange = 0;
    const lookAheadSegments = 15;

    for (let i = 1; i < lookAheadSegments; i++) {
      const idx1 = (currentIndex + i) % this.trackPoints.length;
      const idx2 = (currentIndex + i + 1) % this.trackPoints.length;

      const dir1 = this.trackPoints[idx1].direction;
      const dir2 = this.trackPoints[idx2].direction;

      const angle = Math.acos(
        Math.max(-1, Math.min(1, Vector3.Dot(dir1, dir2)))
      );
      maxAngleChange = Math.max(maxAngleChange, angle);
    }

    return Math.min(1, maxAngleChange * 5);
  }

  getName(): string {
    return this.name;
  }
}
