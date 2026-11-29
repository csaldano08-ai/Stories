#!/usr/bin/env python3
"""Prepare the reusable geodata for the studio engine (stdlib + Pillow only).
In:  data/raw/ (Natural Earth 50m admin-0 GeoJSON, geoBoundaries NRU ADM0/ADM1 (OSM, ODbL), NASA Blue Marble via three-globe)
Out: engine/data/world_borders.json  — every country ring, lon/lat rounded to 0.01°, plus label points and names
     engine/data/nauru.json           — Nauru coastline and district lines in a local metric frame (km, x east, z south)
     engine/data/earth_*.jpg          — textures
Usage: python3 tools/prep_geo.py [lon0 lat0]   (the local frame's origin; default Nauru's centroid)"""
import json, math, os, sys, shutil
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAW = os.path.join(H, 'data/raw'); OUT = os.path.join(H, 'engine/data')
R = 6371.0
def rings(g):
    if g['type'] == 'Polygon': return g['coordinates']
    if g['type'] == 'MultiPolygon': return [r for p in g['coordinates'] for r in p]
    return []
# world borders
ne = json.load(open(os.path.join(RAW, 'ne_50m_admin_0_countries.geojson')))
W = {'rings': [], 'labels': []}
for f in ne['features']:
    p = f['properties']; a3 = p['ADM0_A3']
    for r in rings(f['geometry']):
        pts = []; last = None
        for lon, lat in r:
            q = (round(lon, 2), round(lat, 2))
            if q != last: pts += list(q); last = q
        if len(pts) >= 8: W['rings'].append({'c': a3, 'p': pts})
    W['labels'].append({'c': a3, 'name': p['NAME'], 'lon': p['LABEL_X'], 'lat': p['LABEL_Y'], 'rank': p['LABELRANK'], 'pop': p['POP_EST']})
json.dump(W, open(os.path.join(OUT, 'world_borders.json'), 'w'), separators=(',', ':'))
# Nauru local frame
adm0 = json.load(open(os.path.join(RAW, 'geoBoundaries-NRU-ADM0.geojson')))
coast = rings(adm0['features'][0]['geometry'])[0]
lon0 = sum(c[0] for c in coast) / len(coast); lat0 = sum(c[1] for c in coast) / len(coast)
if len(sys.argv) > 2: lon0, lat0 = float(sys.argv[1]), float(sys.argv[2])
def loc(lon, lat):   # small-area equirectangular about the origin (error < 1 m over 10 km)
    return [round(math.radians(lon - lon0) * R * math.cos(math.radians(lat0)), 4), round(-math.radians(lat - lat0) * R, 4)]
area = 0; C = [loc(*c) for c in coast]
for i in range(len(C) - 1): area += C[i][0] * C[i + 1][1] - C[i + 1][0] * C[i][1]
adm1 = json.load(open(os.path.join(RAW, 'geoBoundaries-NRU-ADM1.geojson')))
D = [{'name': f['properties']['shapeName'], 'ring': [loc(*c) for c in rings(f['geometry'])[0]]} for f in adm1['features']]
xs = [c[0] for c in C]; zs = [c[1] for c in C]
N = {'origin': {'lon': lon0, 'lat': lat0}, 'coast': C, 'districts': D, 'area_km2_polygon': round(abs(area) / 2, 2),
     'extent_km': [round(max(xs) - min(xs), 2), round(max(zs) - min(zs), 2)],
     'source': 'geoBoundaries gbOpen NRU ADM0 (OpenStreetMap, ODbL 1.0, (c) OpenStreetMap contributors), ADM1 (public domain)'}
json.dump(N, open(os.path.join(OUT, 'nauru.json'), 'w'), separators=(',', ':'))
for s, d in [('earth-blue-marble.jpg', 'earth_bluemarble_4k.jpg'), ('earth-topology.png', 'earth_topology_2k.png'), ('earth-water.png', 'earth_water.png')]:
    shutil.copy(os.path.join(RAW, s), os.path.join(OUT, d))
print('rings', len(W['rings']), 'origin', lon0, lat0, 'area', N['area_km2_polygon'], 'extent', N['extent_km'], 'pts', len(C))
