# blender_bench.py — renders the exported benchmark scene (GLB) with Blender 5.3 (bpy module) and records import time,
# render time, peak RAM and errors. ONE ENGINE PER PROCESS: Eevee/Workbench need an OpenGL/Vulkan context and, with no
# GPU, Blender can abort the whole process (SIGABRT) instead of raising — so the driver runs each engine separately and
# merges what each process managed to write.
#   driver:  /root/venvs/bpy53/bin/python tools/blender_bench.py <scene.glb> <out_dir> [samples=32]
#   (worker: ... <scene.glb> <out_dir> <samples> --engine CYCLES|EEVEE|WORKBENCH)
# The glTF carries geometry, UVs, the atlas textures and PBR base colours; it does NOT carry the three.js toon shaders,
# hemisphere light or post-processing, so a neutral light rig equivalent to the three.js one is added here
# (world = hemisphere ambient, sun = key light). The frame shows what each engine costs, not the final CRIME TRACE look.
import sys, os, time, json, resource, subprocess

def worker(glb, out, samples, engine):
    import bpy
    R = {"engine": engine, "blender": bpy.app.version_string}
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb); R["import_s"] = round(time.time() - t0, 2)
    sc = bpy.context.scene; cams = [o for o in sc.objects if o.type == 'CAMERA']; sc.camera = cams[-1] if cams else None
    R["objects"] = len(sc.objects); R["triangles"] = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH')
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 720, 1280, 100
    # light rig ≈ three.js: hemisphere (sky #c9d3d6) → world colour; key DirectionalLight (#fff1de) → sun
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (0.58, 0.64, 0.66, 1); bg.inputs[1].default_value = 0.9
    sun = bpy.data.lights.new("key", 'SUN'); sun.energy = 3.0; sun.color = (1.0, 0.94, 0.87); so = bpy.data.objects.new("key", sun); sc.collection.objects.link(so); so.rotation_euler = (0.75, 0.25, 0.6)
    sc.view_settings.view_transform = 'AgX'
    t = time.time()
    if engine == 'CYCLES':
        sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    elif engine == 'EEVEE':
        sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
        sc.eevee.taa_render_samples = 16
    else:
        sc.render.engine = 'BLENDER_WORKBENCH'
    sc.render.filepath = os.path.join(out, f"blender_{engine.lower()}.png"); R["engine_id"] = sc.render.engine
    try:
        bpy.ops.render.render(write_still=True); R.update(ok=True, render_s=round(time.time() - t, 2))
    except Exception as e:
        R.update(ok=False, error=str(e).splitlines()[0][:300], after_s=round(time.time() - t, 2))
    R["peak_rss_MB"] = round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1)
    json.dump(R, open(os.path.join(out, f"bench_{engine.lower()}.json"), "w"), indent=1)

if "--engine" in sys.argv:
    a = sys.argv; worker(a[1], a[2], int(a[3]), a[a.index("--engine") + 1]); sys.exit(0)

glb, out = sys.argv[1], sys.argv[2]; samples = sys.argv[3] if len(sys.argv) > 3 else "32"
os.makedirs(out, exist_ok=True); ALL = {"file": os.path.basename(glb), "size": "720x1280", "cpu": os.cpu_count(), "runs": {}}
for eng in ("CYCLES", "EEVEE", "WORKBENCH"):
    js = os.path.join(out, f"bench_{eng.lower()}.json")
    if os.path.exists(js): os.remove(js)
    t = time.time(); p = subprocess.run([sys.executable, __file__, glb, out, samples, "--engine", eng], capture_output=True, text=True)
    log = (p.stdout + p.stderr).splitlines(); open(os.path.join(out, f"run_{eng.lower()}.log"), "w").write("\n".join(log))
    if os.path.exists(js): r = json.load(open(js))
    else: r = {"engine": eng, "ok": False, "error": f"process ended with code {p.returncode} before finishing", "last_log": [l for l in log if "INFO" not in l][-4:]}
    r["process_wall_s"] = round(time.time() - t, 2); ALL["runs"][eng] = r; print(json.dumps(r), flush=True)
json.dump(ALL, open(os.path.join(out, "blender_bench.json"), "w"), indent=1)
