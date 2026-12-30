import * as THREE from 'three';

function sightArrows(radius) {
  const arrows = [];
  for (let i = 0; i < 4; i++) {
    const ticks = new THREE.Shape(); arrows.push(ticks);
    const a = i * Math.PI / 2;
    const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
    ticks.moveTo(x * 0.43, y * 0.43);
    ticks.lineTo(x * 1.26 - y * 0.16, y * 1.26 + x * 0.16);
    ticks.lineTo(x * 1.26 + y * 0.16, y * 1.26 - x * 0.16);
    ticks.closePath();
  }
  return new THREE.ShapeGeometry(arrows);
}

/** A dark keyline keeps the ground sight visible on both gravel and grass.
 * Geometry lives with the event props. Only colours change while aiming. */
export function landingGuide(parent, radius) {
  const shape = new THREE.RingGeometry(radius * 0.66, radius, 48);
  const border = new THREE.MeshBasicMaterial({ color: 0x112925, toneMapped: false });
  const ink = new THREE.MeshBasicMaterial({ color: 0xfff1b3, toneMapped: false });
  for (const material of [border, ink]) {
    material.userData.transient = true;
    material.userData.fieldTransient = true;
  }
  const guide = new THREE.Mesh(shape, border);
  guide.rotation.x = -Math.PI / 2;
  guide.position.y = 0.089;
  parent.add(guide);
  const line = new THREE.Mesh(new THREE.RingGeometry(radius * 0.76, radius * 0.92, 48), ink);
  line.position.z = 0.006;
  guide.add(line);
  const marks = new THREE.Mesh(sightArrows(radius), ink);
  marks.position.z = 0.012;
  guide.add(marks);
  return Object.assign(guide, {
    aim(x, z, hit, danger = false) {
      guide.position.x = x; guide.position.z = z;
      ink.color.setHex(danger ? 0xff6945 : hit ? 0x65ffb6 : 0xfff1b3);
      marks.visible = hit || danger;
    },
    disposeInk() { border.dispose(); ink.dispose(); }
  });
}
