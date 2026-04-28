import { Scene } from '@babylonjs/core/scene';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3, Color3, Color4 } from '@babylonjs/core/Maths/math';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { TRACK, COLORS } from '../utils/Constants';

export interface TrackPoint {
  position: Vector3;
  direction: Vector3;
  normal: Vector3;
  width: number;
}

export class Track {
  private scene: Scene;
  private trackPoints: TrackPoint[] = [];
  private trackMesh: Mesh | null = null;
  private barrierMeshes: Mesh[] = [];
  private checkpoints: Vector3[] = [];
  private startPositions: Vector3[] = [];
  private startDirection: Vector3 = Vector3.Forward();

  constructor(scene: Scene) {
    this.scene = scene;
  }

  build(): void {
    this.generateTrackPath();
    this.createTrackSurface();
    this.createBarriers();
    this.createEnvironment();
    this.createStartFinishLine();
    this.calculateStartPositions();
  }

  private generateTrackPath(): void {
    const controlPoints: Vector3[] = [
      new Vector3(0, 0, 0),
      new Vector3(80, 0, 20),
      new Vector3(120, 0, 80),
      new Vector3(100, 0, 150),
      new Vector3(40, 0, 180),
      new Vector3(-30, 0, 160),
      new Vector3(-70, 0, 100),
      new Vector3(-80, 0, 40),
      new Vector3(-50, 0, -10),
      new Vector3(-10, 0, -20),
    ];

    const totalSegments = 200;
    const n = controlPoints.length;

    for (let i = 0; i < totalSegments; i++) {
      const t = i / totalSegments;
      const pos = this.catmullRomSpline(controlPoints, t, n);
      const nextT = (i + 1) / totalSegments;
      const nextPos = this.catmullRomSpline(controlPoints, nextT, n);

      const direction = nextPos.subtract(pos).normalize();
      const normal = Vector3.Up();
      const width = TRACK.WIDTH;

      this.trackPoints.push({ position: pos, direction, normal, width });
    }

    const step = Math.floor(totalSegments / TRACK.CHECKPOINT_COUNT);
    for (let i = 0; i < TRACK.CHECKPOINT_COUNT; i++) {
      this.checkpoints.push(this.trackPoints[i * step].position.clone());
    }
  }

  private catmullRomSpline(points: Vector3[], t: number, n: number): Vector3 {
    const p = t * n;
    const intPoint = Math.floor(p);
    const weight = p - intPoint;

    const p0 = points[((intPoint - 1) % n + n) % n];
    const p1 = points[intPoint % n];
    const p2 = points[(intPoint + 1) % n];
    const p3 = points[(intPoint + 2) % n];

    const w2 = weight * weight;
    const w3 = w2 * weight;

    const x = 0.5 * (
      (2 * p1.x) +
      (-p0.x + p2.x) * weight +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * w2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * w3
    );
    const z = 0.5 * (
      (2 * p1.z) +
      (-p0.z + p2.z) * weight +
      (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * w2 +
      (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * w3
    );

    return new Vector3(x, 0, z);
  }

  private createTrackSurface(): void {
    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];

    const numPoints = this.trackPoints.length;

    for (let i = 0; i < numPoints; i++) {
      const tp = this.trackPoints[i];
      const right = Vector3.Cross(tp.direction, tp.normal).normalize();
      const halfWidth = tp.width / 2;

      const left = tp.position.add(right.scale(-halfWidth));
      const rightPos = tp.position.add(right.scale(halfWidth));

      positions.push(left.x, 0.01, left.z);
      positions.push(rightPos.x, 0.01, rightPos.z);

      normals.push(0, 1, 0);
      normals.push(0, 1, 0);

      const v = i / numPoints;
      uvs.push(0, v * 20);
      uvs.push(1, v * 20);

      if (i < numPoints - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const lastBase = (numPoints - 1) * 2;
    indices.push(lastBase, lastBase + 1, 0);
    indices.push(lastBase + 1, 1, 0);

    const trackMesh = new Mesh('track', this.scene);
    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;
    vertexData.uvs = uvs;
    vertexData.applyToMesh(trackMesh);

    const material = new StandardMaterial('trackMat', this.scene);
    material.diffuseColor = Color3.FromHexString(COLORS.TRACK_ASPHALT);
    material.specularColor = new Color3(0.1, 0.1, 0.1);

    const roadTexture = this.createRoadTexture();
    material.diffuseTexture = roadTexture;

    trackMesh.material = material;
    trackMesh.receiveShadows = true;
    this.trackMesh = trackMesh;
  }

  private createRoadTexture(): DynamicTexture {
    const texture = new DynamicTexture('roadTex', { width: 512, height: 512 }, this.scene);
    const ctx = texture.getContext();

    ctx.fillStyle = COLORS.TRACK_ASPHALT;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([30, 30]);
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(10, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(502, 0);
    ctx.lineTo(502, 512);
    ctx.stroke();

    for (let i = 0; i < 200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const gray = 40 + Math.random() * 30;
      ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
      ctx.fillRect(x, y, 2, 2);
    }

    texture.update();
    texture.uScale = 1;
    texture.vScale = 1;
    return texture;
  }

  private createBarriers(): void {
    const numPoints = this.trackPoints.length;

    for (let side = 0; side < 2; side++) {
      const positions: number[] = [];
      const indices: number[] = [];
      const normals: number[] = [];
      const uvs: number[] = [];

      for (let i = 0; i < numPoints; i++) {
        const tp = this.trackPoints[i];
        const right = Vector3.Cross(tp.direction, tp.normal).normalize();
        const halfWidth = tp.width / 2 + 0.5;
        const offset = side === 0 ? -halfWidth : halfWidth;
        const barrierPos = tp.position.add(right.scale(offset));

        positions.push(barrierPos.x, 0, barrierPos.z);
        positions.push(barrierPos.x, TRACK.BARRIER_HEIGHT, barrierPos.z);

        const n = side === 0 ? right : right.scale(-1);
        normals.push(n.x, n.y, n.z);
        normals.push(n.x, n.y, n.z);

        const u = i / numPoints * 40;
        uvs.push(u, 0);
        uvs.push(u, 1);

        if (i < numPoints - 1) {
          const base = i * 2;
          if (side === 0) {
            indices.push(base, base + 2, base + 1);
            indices.push(base + 1, base + 2, base + 3);
          } else {
            indices.push(base, base + 1, base + 2);
            indices.push(base + 1, base + 3, base + 2);
          }
        }
      }

      const lastBase = (numPoints - 1) * 2;
      if (side === 0) {
        indices.push(lastBase, 0, lastBase + 1);
        indices.push(lastBase + 1, 0, 1);
      } else {
        indices.push(lastBase, lastBase + 1, 0);
        indices.push(lastBase + 1, 1, 0);
      }

      const barrier = new Mesh(`barrier_${side}`, this.scene);
      const vertexData = new VertexData();
      vertexData.positions = positions;
      vertexData.indices = indices;
      vertexData.normals = normals;
      vertexData.uvs = uvs;
      vertexData.applyToMesh(barrier);

      const mat = new StandardMaterial(`barrierMat_${side}`, this.scene);
      mat.diffuseColor = Color3.FromHexString(COLORS.BARRIER);
      mat.specularColor = new Color3(0.3, 0.3, 0.3);
      const barrierTex = this.createBarrierTexture();
      mat.diffuseTexture = barrierTex;
      barrier.material = mat;
      this.barrierMeshes.push(barrier);
    }
  }

  private createBarrierTexture(): DynamicTexture {
    const texture = new DynamicTexture('barrierTex', { width: 256, height: 128 }, this.scene);
    const ctx = texture.getContext();

    const stripeWidth = 32;
    for (let x = 0; x < 256; x += stripeWidth * 2) {
      ctx.fillStyle = '#ff3333';
      ctx.fillRect(x, 0, stripeWidth, 128);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + stripeWidth, 0, stripeWidth, 128);
    }

    texture.update();
    return texture;
  }

  private createEnvironment(): void {
    const ground = MeshBuilder.CreateGround('ground', { width: 500, height: 500 }, this.scene);
    ground.position.y = -0.05;
    const groundMat = new StandardMaterial('groundMat', this.scene);
    groundMat.diffuseColor = Color3.FromHexString(COLORS.GRASS);
    groundMat.specularColor = new Color3(0, 0, 0);
    ground.material = groundMat;
    ground.receiveShadows = true;

    this.createTreesAndBuildings();
  }

  private createTreesAndBuildings(): void {
    const treePositions: Vector3[] = [];

    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 150;
      const x = Math.cos(angle) * dist + 30;
      const z = Math.sin(angle) * dist + 80;

      let tooClose = false;
      for (const tp of this.trackPoints) {
        if (Vector3.Distance(new Vector3(x, 0, z), tp.position) < TRACK.WIDTH + 5) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        treePositions.push(new Vector3(x, 0, z));
      }
    }

    for (const pos of treePositions) {
      const height = 4 + Math.random() * 6;
      const trunk = MeshBuilder.CreateCylinder(
        'trunk',
        { height: height * 0.4, diameter: 0.6, tessellation: 6 },
        this.scene
      );
      trunk.position = pos.clone();
      trunk.position.y = height * 0.2;
      const trunkMat = new StandardMaterial('trunkMat', this.scene);
      trunkMat.diffuseColor = new Color3(0.35, 0.2, 0.1);
      trunk.material = trunkMat;

      const foliage = MeshBuilder.CreateSphere(
        'foliage',
        { diameter: height * 0.5, segments: 6 },
        this.scene
      );
      foliage.position = pos.clone();
      foliage.position.y = height * 0.55;
      foliage.scaling = new Vector3(1, 1.3, 1);
      const foliageMat = new StandardMaterial('foliageMat', this.scene);
      const greenVariance = 0.15 + Math.random() * 0.25;
      foliageMat.diffuseColor = new Color3(0.1, greenVariance, 0.05);
      foliageMat.specularColor = new Color3(0, 0, 0);
      foliage.material = foliageMat;
    }

    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 120;
      const x = Math.cos(angle) * dist + 30;
      const z = Math.sin(angle) * dist + 80;

      let tooClose = false;
      for (const tp of this.trackPoints) {
        if (Vector3.Distance(new Vector3(x, 0, z), tp.position) < TRACK.WIDTH + 10) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const bWidth = 5 + Math.random() * 10;
      const bHeight = 8 + Math.random() * 20;
      const bDepth = 5 + Math.random() * 10;

      const building = MeshBuilder.CreateBox(
        'building',
        { width: bWidth, height: bHeight, depth: bDepth },
        this.scene
      );
      building.position = new Vector3(x, bHeight / 2, z);
      const bMat = new StandardMaterial('buildingMat', this.scene);
      const gray = 0.3 + Math.random() * 0.3;
      bMat.diffuseColor = new Color3(gray, gray, gray + 0.05);
      bMat.specularColor = new Color3(0.2, 0.2, 0.2);
      building.material = bMat;
    }
  }

  private createStartFinishLine(): void {
    if (this.trackPoints.length === 0) return;

    const tp = this.trackPoints[0];
    const right = Vector3.Cross(tp.direction, tp.normal).normalize();

    const line = MeshBuilder.CreateGround(
      'startLine',
      { width: TRACK.WIDTH, height: 2 },
      this.scene
    );
    line.position = tp.position.clone();
    line.position.y = 0.02;

    const angle = Math.atan2(tp.direction.x, tp.direction.z);
    line.rotation.y = angle;

    const mat = new StandardMaterial('startLineMat', this.scene);
    const tex = new DynamicTexture('startTex', { width: 256, height: 64 }, this.scene);
    const ctx = tex.getContext();

    const squareSize = 16;
    for (let x = 0; x < 256; x += squareSize) {
      for (let y = 0; y < 64; y += squareSize) {
        ctx.fillStyle = ((x + y) / squareSize) % 2 === 0 ? '#000000' : '#ffffff';
        ctx.fillRect(x, y, squareSize, squareSize);
      }
    }
    tex.update();
    mat.diffuseTexture = tex;
    mat.specularColor = new Color3(0, 0, 0);
    line.material = mat;
  }

  private calculateStartPositions(): void {
    const tp = this.trackPoints[0];
    const right = Vector3.Cross(tp.direction, tp.normal).normalize();
    this.startDirection = tp.direction.clone();

    for (let i = 0; i < 6; i++) {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const lateralOffset = (col - 0.5) * 4;
      const forwardOffset = -row * 6 - 5;

      const pos = tp.position
        .add(tp.direction.scale(forwardOffset))
        .add(right.scale(lateralOffset));
      pos.y = 0.5;
      this.startPositions.push(pos);
    }
  }

  getTrackPoints(): TrackPoint[] {
    return this.trackPoints;
  }

  getCheckpoints(): Vector3[] {
    return this.checkpoints;
  }

  getStartPositions(): Vector3[] {
    return this.startPositions;
  }

  getStartDirection(): Vector3 {
    return this.startDirection;
  }

  getClosestTrackPoint(position: Vector3): { point: TrackPoint; index: number } {
    let closestDist = Infinity;
    let closestIdx = 0;

    for (let i = 0; i < this.trackPoints.length; i++) {
      const dist = Vector3.Distance(position, this.trackPoints[i].position);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    return { point: this.trackPoints[closestIdx], index: closestIdx };
  }

  isOnTrack(position: Vector3): boolean {
    const { point } = this.getClosestTrackPoint(position);
    const dist = Vector3.Distance(
      new Vector3(position.x, 0, position.z),
      new Vector3(point.position.x, 0, point.position.z)
    );
    return dist < point.width / 2;
  }
}
