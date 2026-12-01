# check_glb.py — imports each delivered GLB into Blender 5.3 (bpy) and reports armatures, bones, skinned meshes,
# triangles, vertex groups, images; a quick interoperability check. usage: <bpy python> tools/check_glb.py <glb>...
import sys, json, bpy
out = {}
for f in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
    arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']; me = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    skinned = [o for o in me if any(m.type == 'ARMATURE' for m in o.modifiers)]
    out[f.split('/')[-1]] = {"armatures": len(arm), "bones_per_armature": [len(a.data.bones) for a in arm], "meshes": len(me), "skinned_meshes": len(skinned),
        "triangles": sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in me), "vertex_groups_max": max([len(o.vertex_groups) for o in me] or [0]),
        "images": [f"{i.name} {i.size[0]}x{i.size[1]}" for i in bpy.data.images if i.size[0]]}
print("RESULT " + json.dumps(out))
