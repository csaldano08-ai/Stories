// geo.js — one continuous metric world (kilometres) centred on the story's place.
// The local frame's origin is a point on the Earth's surface (lon0, lat0): x = east, y = up, z = south.
// The Earth is a sphere of radius R centred at (0, −R, 0), so the globe, the region and a 5 km island are the same
// place at different camera heights (no handoff between maps, no float precision problems near the origin).
import * as THREE from 'three';
export const R = 6371;
const D2R = Math.PI / 180;
export function makeFrame(lon0, lat0) {
  const l0 = lon0 * D2R, p0 = lat0 * D2R;
  const E = new THREE.Vector3(-Math.sin(l0), Math.cos(l0), 0);
  const N = new THREE.Vector3(-Math.sin(p0) * Math.cos(l0), -Math.sin(p0) * Math.sin(l0), Math.cos(p0));
  const U = new THREE.Vector3(Math.cos(p0) * Math.cos(l0), Math.cos(p0) * Math.sin(l0), Math.sin(p0));
  const center = new THREE.Vector3(0, -R, 0);
  // ECEF (km, origin at the Earth's centre) → local
  const ecefToLocal = (x, y, z, out = new THREE.Vector3()) => {
    const v = new THREE.Vector3(x, y, z);
    return out.set(v.dot(E), v.dot(U) - R, -v.dot(N));
  };
  const toLocal = (lon, lat, alt = 0, out) => {
    const l = lon * D2R, p = lat * D2R, r = R + alt;
    return ecefToLocal(r * Math.cos(p) * Math.cos(l), r * Math.cos(p) * Math.sin(l), r * Math.sin(p), out);
  };
  // local direction → ECEF direction (used by the globe shader to get lon/lat from a normal)
  const basis = new THREE.Matrix3().set(E.x, U.x, -N.x, E.y, U.y, -N.y, E.z, U.z, -N.z);   // columns: local x,y,z in ECEF
  const toLonLat = (v) => {   // local point → lon/lat (deg) + altitude (km)
    const w = v.clone().sub(center).applyMatrix3(basis);
    const r = w.length();
    return { lon: Math.atan2(w.y, w.x) / D2R, lat: Math.asin(w.z / r) / D2R, alt: r - R };
  };
  // east/north/up at a lon/lat, in local coordinates
  const enu = (lon, lat) => {
    const up = toLocal(lon, lat, 0).sub(center).normalize();
    const n0 = toLocal(lon, Math.min(89.9, lat + 0.01), 0).sub(toLocal(lon, lat, 0));
    const north = n0.sub(up.clone().multiplyScalar(n0.dot(up))).normalize();
    const east = new THREE.Vector3().crossVectors(north, up).normalize();
    return { up, north, east };
  };
  return { lon0, lat0, center, toLocal, toLonLat, enu, basis, ecefToLocal };
}
// small-area metric offset (km) around (lon0, lat0) — matches tools/prep_geo.py
export function localKm(lon, lat, lon0, lat0) {
  return [(lon - lon0) * D2R * R * Math.cos(lat0 * D2R), -(lat - lat0) * D2R * R];
}
// The geographic camera: a target on the ground, a distance, a tilt from straight down and a heading (0 = north up).
// Keys interpolate lon/lat linearly, distance in log space, angles linearly; all with monotone cubic easing per segment.
export function geoCamera(F, cam, { lon, lat, d, tilt = 0, heading = 0, alt = 0, roll = 0, dx = 0, dy = 0 }) {
  const T = F.toLocal(lon, lat, alt);
  const { up, north, east } = F.enu(lon, lat);
  const h = heading * D2R, ti = tilt * D2R;
  const fwdH = north.clone().multiplyScalar(Math.cos(h)).add(east.clone().multiplyScalar(Math.sin(h)));   // ground direction the camera faces
  const right = new THREE.Vector3().crossVectors(fwdH, up).normalize();
  // screen offsets move the target (so the subject can sit off-centre without changing the view direction)
  const off = right.clone().multiplyScalar(dx * d).add(fwdH.clone().multiplyScalar(dy * d));
  T.add(off);
  const pos = T.clone().add(up.clone().multiplyScalar(Math.cos(ti) * d)).add(fwdH.clone().multiplyScalar(-Math.sin(ti) * d));
  cam.position.copy(pos);
  const camUp = fwdH.clone().multiplyScalar(Math.cos(ti)).add(up.clone().multiplyScalar(Math.sin(ti)));
  if (roll) camUp.applyAxisAngle(pos.clone().sub(T).normalize(), roll * D2R);
  cam.up.copy(camUp);
  cam.lookAt(T);
  return { target: T, pos };
}
