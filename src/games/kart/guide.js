import * as THREE from 'three';
import { speedProfile } from './ai.js';

/** Bake the road camber and slopes once, then draw only the next 40 m.
 * The cue is advisory. It never writes to the driver's controls. */
export function createDrivingLine(track, line) {
  const count = Math.ceil(line.length / 3.2);
  const spacing = line.length / count;
  const speeds = speedProfile(line);
  const pose = new THREE.Object3D();
  const markers = Array.from({ length: count }, (_, i) => {
    const s = i * spacing;
    const { position, pitch, roll, angle } = track.sample(s, line.laneAt(s));
    pose.position.copy(position);
    pose.position.y += 0.045;
    pose.rotation.set(pitch, angle, roll, 'YXZ');
    pose.updateMatrix();
    return { matrix: pose.matrix.clone(), speed: speeds.at(s) };
  });
  const shape = new THREE.Shape();
  shape.moveTo(-0.56, -0.5);
  shape.lineTo(0, 0.15); shape.lineTo(0.56, -0.5); shape.lineTo(0.56, -0.12);
  shape.lineTo(0, 0.54); shape.lineTo(-0.56, -0.12); shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, toneMapped: false
  });
  const mesh = new THREE.InstancedMesh(geometry, material, 12);
  mesh.name = 'racing-line';
  mesh.frustumCulled = false;
  mesh.visible = false;
  const clear = new THREE.Color(0x5ef7d0), lift = new THREE.Color(0xffcd5a), brake = new THREE.Color(0xff5140);
  function update(driver, enabled) {
    mesh.visible = enabled && !driver.reversing;
    if (!mesh.visible) return;
    const start = Math.floor(driver.distance / spacing) + 2;
    for (let i = 0; i < mesh.count; i++) {
      const marker = markers[((start + i) % count + count) % count];
      mesh.setMatrixAt(i, marker.matrix);
      const margin = marker.speed - driver.speed;
      mesh.setColorAt(i, margin < -0.25 ? brake : margin < 1.5 ? lift : clear);
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, update };
}
