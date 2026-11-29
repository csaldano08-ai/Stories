// globe.js — the Earth in the local metric frame: Blue Marble imagery sampled from the surface normal (no UV seams, no
// orientation guesswork), a soft terminator, a thin atmosphere rim, country borders as cased screen-width lines that fade
// with height, and a star field. Everything fades by the camera's altitude so the regional and island layers take over.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { R } from './geo.js';

export function makeGlobe(F, { tex, borders, sunEcef, bbox = [-180, 180, -90, 90], res = [1080, 1920] }) {
  const g = new THREE.Group();
  const toEcef = new THREE.Matrix3().copy(F.basis);
  const sun = new THREE.Vector3(...sunEcef).normalize();
  // ECEF sun → local direction
  const sunLocal = F.ecefToLocal(sun.x * R, sun.y * R, sun.z * R).sub(F.center).normalize();
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.wrapS = THREE.RepeatWrapping;
  const earthMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, toEcef: { value: toEcef }, center: { value: F.center }, sun: { value: sunLocal },
      fade: { value: 1 }, grade: { value: new THREE.Vector3(1.0, 1.0, 1.0) }, night: { value: 0.18 }, desat: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(w.xyz - vec3(0.,${(-R).toFixed(1)},0.));
        gl_Position = projectionMatrix*viewMatrix*w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform mat3 toEcef; uniform vec3 sun; uniform float fade; uniform vec3 grade; uniform float night; uniform float desat;
      varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        vec3 e = normalize(toEcef*vN);
        // the param seam is put on the Greenwich meridian (lon2 = lon + 180°), far from the Pacific shots
        float lon2 = atan(-e.y, -e.x), lat = asin(clamp(e.z,-1.,1.));
        vec2 uv = vec2(lon2/(2.*PI), lat/PI+.5);
        vec3 c = texture2D(map, uv).rgb;
        c = pow(c, vec3(1.0)); c *= grade;
        float l = dot(c, vec3(.299,.587,.114)); c = mix(c, vec3(l), desat);
        float nd = dot(normalize(vN), sun);
        float lit = smoothstep(-.12, .25, nd);
        c = c*(night + (1.-night)*lit);
        // subtle limb darkening so the sphere reads as a sphere
        vec3 V = normalize(cameraPosition - vW); float mu = max(dot(normalize(vN), V), 0.);
        c *= .72 + .28*pow(mu, .35);
        gl_FragColor = vec4(c, fade);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: true,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R - 0.6, 256, 128), earthMat);
  earth.position.copy(F.center); earth.renderOrder = -1; g.add(earth);
  // atmosphere rim (back faces of a slightly larger sphere, additive, Fresnel)
  const atmMat = new THREE.ShaderMaterial({
    uniforms: { sun: { value: sunLocal }, k: { value: 1 }, col: { value: new THREE.Color(0x8ec5ff) } },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(w.xyz-vec3(0.,${(-R).toFixed(1)},0.)); gl_Position=projectionMatrix*viewMatrix*w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `uniform vec3 sun; uniform float k; uniform vec3 col; varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        vec3 V = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), V));
        float a = pow(f, 3.5) * (.35 + .65*smoothstep(-.3, .4, dot(normalize(vN), sun)));
        gl_FragColor = vec4(col*a*k, a*k);
      }`,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.018, 128, 64), atmMat);
  atm.position.copy(F.center); g.add(atm);
  // borders: only rings that touch the bbox (the region the film visits)
  const pos = [];
  const [x0, x1, y0, y1] = bbox; const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const unwrap = l => (l < x0 - 1 ? l + 360 : l);
  for (const r of borders.rings) {
    const p = r.p; let hit = false;
    for (let i = 0; i < p.length; i += 2) { const lo = unwrap(p[i]), la = p[i + 1]; if (lo >= x0 && lo <= x1 && la >= y0 && la <= y1) { hit = true; break; } }
    if (!hit) continue;
    for (let i = 0; i + 3 < p.length; i += 2) {
      F.toLocal(p[i], p[i + 1], 2, tmp); F.toLocal(p[i + 2], p[i + 3], 2, tmp2);
      pos.push(tmp.x, tmp.y, tmp.z, tmp2.x, tmp2.y, tmp2.z);
    }
  }
  const lg = new LineSegmentsGeometry(); lg.setPositions(pos);
  const mkLine = (color, width, opacity) => new LineMaterial({ color, linewidth: width, transparent: true, opacity, resolution: new THREE.Vector2(...res), depthTest: true });
  const casing = new LineSegments2(lg, mkLine(0x0b1a26, 3.2, .55)), line = new LineSegments2(lg, mkLine(0xf2e6c8, 1.4, .8));
  casing.renderOrder = 2; line.renderOrder = 3; g.add(casing, line);
  // stars: a fixed shell far away
  const sp = []; let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2500; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u); sp.push(rr * Math.cos(a) * 4e5, u * 4e5 - R, rr * Math.sin(a) * 4e5); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfd8e8, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .7, depthWrite: false }));
  g.add(stars);
  return {
    group: g, earth, atm, stars, sunLocal,
    // altitude-driven fades: borders vanish below ~600 km (they would sit on the island), the atmosphere rim thins
    update(cam, { borders = 1 } = {}) {
      const alt = cam.position.distanceTo(F.center) - R;
      const b = borders * THREE.MathUtils.smoothstep(alt, 400, 1500);
      casing.material.opacity = .55 * b; line.material.opacity = .8 * b; casing.visible = line.visible = b > .01;
      atmMat.uniforms.k.value = THREE.MathUtils.smoothstep(alt, 150, 2000);
      stars.material.opacity = .7 * THREE.MathUtils.smoothstep(alt, 2500, 9000);
      return alt;
    },
    setGrade(desat = 0) { earthMat.uniforms.desat.value = desat; },
  };
}
