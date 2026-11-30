"""prep_map.py — vector cartography for the 3D map system (crisp at every zoom, no blurry texture).
Natural Earth (public domain): 10m land + 10m minor islands clipped to the case's region and simplified (hi),
50m land for the whole globe (lo). Output: engine/data/<name>.json  {hi: [[ [lon,lat], ... ], ...], lo: [...], bbox, src}
Usage: tools/.venv-geo/bin/python -I tools/prep_map.py <ne_dir> <name> <lon0> <lat0> <lon1> <lat1> [tol_deg=0.01]
"""
import sys, json, os
from shapely.geometry import shape, box, Polygon, MultiPolygon
from shapely.ops import unary_union
ne, name, lon0, lat0, lon1, lat1 = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7])
tol = float(sys.argv[7]) if len(sys.argv) > 7 else .01
def polys(fn):
    for f in json.load(open(os.path.join(ne, fn)))['features']:
        g = shape(f['geometry'])
        if g.is_empty: continue
        yield from (g.geoms if isinstance(g, MultiPolygon) else [g])
def rings(geoms, t):
    out = []
    for g in geoms:
        g = g.simplify(t, preserve_topology=True)
        for p in (g.geoms if isinstance(g, MultiPolygon) else [g]):
            if isinstance(p, Polygon) and not p.is_empty and len(p.exterior.coords) >= 4:
                out.append([[round(x, 4), round(y, 4)] for x, y in p.exterior.coords])
    return out
B = box(lon0, lat0, lon1, lat1)
hi_src = [p.intersection(B) for p in list(polys('ne_10m_land.geojson')) + list(polys('ne_10m_minor_islands.geojson')) if p.intersects(B)]
hi_src = [g for g in hi_src if not g.is_empty]
hi = rings(hi_src, tol)
lo = rings(list(polys('ne_50m_land.geojson')), .08)
out = {'hi': hi, 'lo': lo, 'bbox': [lon0, lat0, lon1, lat1], 'src': 'Natural Earth 10m land + minor islands (hi, clipped), 50m land (lo) — public domain, naturalearthdata.com'}
dst = os.path.join(os.path.dirname(__file__), '..', 'engine', 'data', name + '.json')
json.dump(out, open(dst, 'w'), separators=(',', ':'))
print(name, 'hi rings', len(hi), 'points', sum(len(r) for r in hi), '| lo rings', len(lo), 'points', sum(len(r) for r in lo), '|', os.path.getsize(dst) // 1024, 'KB')
