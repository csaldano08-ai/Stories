// Camera presets: perspective lenses and shot sizes for the series (never only isometric).
// aim(): orbit a target by azimuth / elevation; distance is solved from the shot height so framing is lens-independent.
import * as THREE from 'three';
const DEG = Math.PI / 180;

export const LENS = { wide: 32, normal: 26, portrait: 20, tele: 14 };   // vertical fov in degrees
// shot: how much world height (metres of character) fills the frame height
export const SHOT = { extremeWide: 9, wide: 4.2, full: 2.7, medium: 1.35, mediumClose: .95, close: .62, extremeClose: .34 };

export function aim(cam, { target = [0, 1, 0], az = 0, el = 5, height = SHOT.full, fov = LENS.normal, aspect, roll = 0 }) {
  cam.fov = fov; if (aspect) cam.aspect = aspect;
  const dist = height / 2 / Math.tan(fov * DEG / 2);
  const t = new THREE.Vector3(...target);
  cam.position.set(t.x + dist * Math.cos(el * DEG) * Math.sin(az * DEG), t.y + dist * Math.sin(el * DEG), t.z + dist * Math.cos(el * DEG) * Math.cos(az * DEG));
  cam.up.set(Math.sin(roll * DEG), Math.cos(roll * DEG), 0); cam.lookAt(t);
  cam.near = Math.max(.05, dist * .05); cam.far = dist * 20 + 50; cam.updateProjectionMatrix();
  return dist;
}
