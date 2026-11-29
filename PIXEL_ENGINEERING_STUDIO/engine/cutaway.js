// cutaway.js — real sections: clipping planes on the outer parts + SOLID CAPS on the cut faces (stencil technique).
// Every cuttable part is a closed mesh (shells are modelled with wall thickness, so the cap shows the wall). The
// interior parts always exist; opening the section only moves the plane. Caps are drawn with a hatched "cut material"
// (engineering drawing convention) in the part's own colour, so the section reads from any angle.
import * as THREE from 'three';

// a cap material: flat colour + 45° hatching in screen space (pixel-sized at art resolution)
export function capMaterial(color, hatch = '#000000', k = .3, period = 9) {
  return new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, h: { value: new THREE.Color(hatch) }, k: { value: k }, per: { value: period } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    // 45° hatching in WORLD units on the cut plane (never swims when the camera moves): stripes every `per` cm
    fragmentShader: `uniform vec3 c, h; uniform float k, per; varying vec3 vW; void main(){ float s = fract((vW.x + vW.y + vW.z) / (per * .01)); gl_FragColor = vec4(s < .22 ? mix(c, h, k) : c, 1.); }`,
    side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp });
}

// make a set of closed meshes cuttable by `plane`; returns the cap mesh (move/rotate it with the plane via update())
export function makeCut(scene, plane, parts, { size = 60, order = 10 } = {}) {
  const groups = [];
  parts.forEach(({ mesh, cap }, i) => {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach(m => { m.clippingPlanes = [...(m.clippingPlanes || []), plane]; m.clipShadows = true; });
    // stencil passes: back faces +1, front faces −1 (inside the solid the count stays ≠ 0)
    const base = { depthWrite: false, depthTest: false, colorWrite: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, clippingPlanes: [plane] };
    const back = new THREE.MeshBasicMaterial({ ...base, side: THREE.BackSide, stencilFail: THREE.IncrementWrapStencilOp, stencilZFail: THREE.IncrementWrapStencilOp, stencilZPass: THREE.IncrementWrapStencilOp });
    const front = new THREE.MeshBasicMaterial({ ...base, side: THREE.FrontSide, stencilFail: THREE.DecrementWrapStencilOp, stencilZFail: THREE.DecrementWrapStencilOp, stencilZPass: THREE.DecrementWrapStencilOp });
    const r = order + i * 3;
    const mb = new THREE.Mesh(mesh.geometry, back), mf = new THREE.Mesh(mesh.geometry, front); mb.renderOrder = r; mf.renderOrder = r;
    mesh.add(mb, mf); mb.userData.helper = mf.userData.helper = true;
    const capM = capMaterial(cap || '#888888');
    const capMesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), capM); capMesh.renderOrder = r + 1; capMesh.userData.helper = true;
    capMesh.onAfterRender = rr => rr.clearStencil();
    scene.add(capMesh); groups.push({ mesh, capMesh, mb, mf });
  });
  const tmp = new THREE.Vector3(), wp = new THREE.Vector3();
  function update() {   // keep every cap coplanar with the plane, centred on its own part (the part may travel far from the origin), hide caps of invisible parts
    for (const g of groups) { g.mesh.geometry.boundingSphere || g.mesh.geometry.computeBoundingSphere(); wp.copy(g.mesh.geometry.boundingSphere.center).applyMatrix4(g.mesh.matrixWorld);
      plane.projectPoint(wp, tmp); g.capMesh.position.copy(tmp); g.capMesh.lookAt(tmp.clone().sub(plane.normal)); g.capMesh.visible = g.mesh.visible && isVisibleChain(g.mesh); g.mb.visible = g.mf.visible = g.capMesh.visible; }
  }
  return { update, groups };
}
const isVisibleChain = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
