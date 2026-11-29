// kinematics.js — planar mechanism solver for reciprocating steam engines (side view, x = forward, y = up, metres).
// ONE driving parameter: the wheel angle θ (rad), derived from the distance travelled: θ = s / R_wheel.
// Every link has a constant length by construction (positions are solved from circle intersections / slider
// constraints); verify() measures them back so QA can prove nothing stretches.
const hyp = (dx, dy) => Math.hypot(dx, dy);

// crank pin on a wheel: axle (ax, ay), radius r, phase φ; positive θ = the wheel rolling forward (+x travel)
// (rolling forward along +x means the wheel turns clockwise seen from the +z side: angle decreases)
export const pin = (ax, ay, r, th, ph = 0) => [ax + r * Math.cos(-th + ph), ay + r * Math.sin(-th + ph)];

// slider–crank: crank pin P, rod length L, slide axis y = yc, crosshead on the +x side (cylinder ahead of the axle)
export function crosshead(P, L, yc) { const dy = P[1] - yc; return [P[0] + Math.sqrt(Math.max(0, L * L - dy * dy)), yc]; }

// intersection of circle (A, ra) and (B, rb); pick = +1 / −1 chooses the solution on the left/right of A→B
export function circles(A, ra, B, rb, pick = 1) {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = hyp(dx, dy);
  const a = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - a * a));
  const mx = A[0] + dx * a / d, my = A[1] + dy * a / d;
  return [mx - pick * h * dy / d, my + pick * h * dx / d];
}

// —— Walschaerts valve gear (outside admission simplified to a planar linkage) ——
// G = geometry: { axle:[x,y], rc (crank), re (return-crank radius), eAng (return crank lead, rad), Le (eccentric rod),
//   link:[x,y] (expansion-link trunnion), rt (trunnion→tail pin), die (signed die offset along the link: >0 forward gear),
//   Lr (radius rod), valveY, aUp (lever: top → valve pin), aDn (valve pin → bottom), Lu (union link), lug:[dx,dy] (crosshead
//   arm offset), L (main rod), yc (piston axis) }
export function walschaerts(G, th) {
  const P = pin(G.axle[0], G.axle[1], G.rc, th, G.phase || 0);
  const X = crosshead(P, G.L, G.yc);
  const E = pin(G.axle[0], G.axle[1], G.re, th, (G.phase || 0) + G.eAng);          // return crank pin
  const T = circles(E, G.Le, G.link, G.rt, -1);                                     // link tail pin (below the trunnion)
  const u = [(T[0] - G.link[0]) / G.rt, (T[1] - G.link[1]) / G.rt];                // link axis (trunnion → tail)
  const D = [G.link[0] - u[0] * G.die, G.link[1] - u[1] * G.die];                  // die block (above the trunnion = forward gear)
  const Xl = [X[0] + G.lug[0], X[1] + G.lug[1]];                                     // crosshead arm (union link pin)
  let beta = 0, Cv = [0, G.valveY], Ct, Cb;
  for (let i = 0; i < 8; i++) {   // solve the combination lever: top on the radius rod, bottom on the union link, valve pin on the valve axis
    const s = Math.sin(beta), c = Math.cos(beta);
    const ty = G.valveY + G.aUp * c, by = G.valveY - G.aDn * c;
    const ctx = D[0] + Math.sqrt(Math.max(0, G.Lr * G.Lr - (ty - D[1]) ** 2));
    const cbx = Xl[0] + Math.sqrt(Math.max(0, G.Lu * G.Lu - (by - Xl[1]) ** 2));
    beta = Math.asin(Math.max(-1, Math.min(1, (ctx - cbx) / (G.aUp + G.aDn))));
    Cv = [ctx - G.aUp * Math.sin(beta), G.valveY]; Ct = [ctx, ty]; Cb = [cbx, by];
  }
  return { P, X, E, T, D, Xl, Ct, Cv, Cb, beta, linkAng: Math.atan2(u[1], u[0]) };
}

// lengths that must stay constant (for QA)
export function verify(G, s) {
  const d = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
  return { mainRod: d(s.P, s.X) - G.L, eccRod: d(s.E, s.T) - G.Le, linkTail: d(s.T, G.link) - G.rt, radiusRod: d(s.D, s.Ct) - G.Lr, unionLink: d(s.Xl, s.Cb) - G.Lu,
    lever: d(s.Ct, s.Cb) - (G.aUp + G.aDn), crankR: d(s.P, G.axle) - G.rc, valveAxis: s.Cv[1] - G.valveY };
}

// piston: crosshead x minus the constant rod length (piston rod) → piston centre; stroke = 2·rc
export const pistonX = (G, X) => X[0] + G.pistonRod;

// steam admission (illustrative, consistent with the piston motion): steam enters behind the piston for the first
// `cutoff` part of each stroke, then expands; the other side exhausts. Returns { front, back } ∈ {'steam','expand','exhaust'}
export function cylinderState(G, th) {
  const a = (((-th + (G.phase || 0)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);   // crank angle
  // crank at a = 0 → front dead centre; the wheel turns clockwise (a decreases): a ∈ (π, 2π) = back stroke (piston moving
  // toward the axle, steam acting on its FRONT face), a ∈ (0, π) = forward stroke (steam on the BACK face)
  const backStroke = a > Math.PI, f = backStroke ? (2 * Math.PI - a) / Math.PI : (Math.PI - a) / Math.PI;
  const adm = f < (G.cutoff || .65) ? 'steam' : 'expand';
  return backStroke ? { front: adm, back: 'exhaust', f, dir: -1 } : { front: 'exhaust', back: adm, f, dir: 1 };
}
