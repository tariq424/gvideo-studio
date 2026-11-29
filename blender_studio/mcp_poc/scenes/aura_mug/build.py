"""AURA mug - 10 s commercial, built entirely in Blender with Python.

Run:  blender -b -P build.py            (build + render PNG frames)
      blender -b -P build.py -- --no-render   (build + save .blend only)

Storyboard (24 fps, 240 frames):
  S1   1- 96  Macro push-in: black ceramic mug emerges from darkness, cyan band ignites.
  S2  97-168  High orbit: holographic heat rings rise from the coffee.
  S3 169-240  Hero wide: mug left, "AURA" + tagline resolve on the right.
"""
import bpy, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
NO_RENDER = "--no-render" in sys.argv
FPS, FRAMES = 24, 240

# ---------------------------------------------------------------- reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.frame_start, scn.frame_end = 1, FRAMES
scn.render.fps = FPS


def mat(name, base=(0.02, 0.02, 0.02), rough=0.3, metal=0.0, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*base, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if coat:
        p.inputs["Coat Weight"].default_value = coat
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m


def key_emit(m, pairs):
    s = m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for f, v in pairs:
        s.default_value = v
        s.keyframe_insert("default_value", frame=f)


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


# ---------------------------------------------------------------- materials
CYAN = (0.05, 0.85, 1.0)
M_CERAMIC = mat("ceramic", base=(0.015, 0.016, 0.02), rough=0.35, coat=1.0)
M_BAND = mat("band", base=(0, 0, 0), emit=CYAN, strength=0.0)
M_COFFEE = mat("coffee", base=(0.05, 0.022, 0.01), rough=0.08)
M_FLOOR = mat("floor", base=(0.01, 0.012, 0.016), rough=0.18, metal=0.2)
M_RING = mat("holo", base=(0, 0, 0), emit=CYAN, strength=0.0)
M_TEXT = mat("text", base=(0.9, 0.95, 1.0), emit=(0.85, 0.95, 1.0), strength=0.0)
M_TAG = mat("tag", base=(0, 0, 0), emit=CYAN, strength=0.0)

# ---------------------------------------------------------------- mug
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.45, depth=1.0, location=(0, 0, 0.5))
mug = bpy.context.object
mug.name = "Mug"
# open the top: delete the upper cap face
top = max(mug.data.polygons, key=lambda p: p.center.z)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="DESELECT")
bpy.ops.object.mode_set(mode="OBJECT")
top.select = True
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.delete(type="FACE")
bpy.ops.object.mode_set(mode="OBJECT")
sol = mug.modifiers.new("wall", "SOLIDIFY"); sol.thickness = 0.05; sol.offset = -1
bev = mug.modifiers.new("bevel", "BEVEL"); bev.width = 0.015; bev.segments = 3
mug.modifiers.new("sub", "SUBSURF").levels = 1
smooth(mug); mug.data.materials.append(M_CERAMIC)

# handle: torus on its side, inner part hidden by the wall
bpy.ops.mesh.primitive_torus_add(major_radius=0.25, minor_radius=0.055, major_segments=64,
                                 minor_segments=24, location=(0.5, 0, 0.52),
                                 rotation=(math.radians(90), 0, 0))
handle = bpy.context.object; handle.name = "Handle"
handle.scale = (0.9, 1.15, 1)
smooth(handle); handle.data.materials.append(M_CERAMIC)

# glowing smart band
bpy.ops.mesh.primitive_torus_add(major_radius=0.452, minor_radius=0.012, major_segments=128,
                                 minor_segments=12, location=(0, 0, 0.32))
band = bpy.context.object; band.name = "Band"
smooth(band); band.data.materials.append(M_BAND)
key_emit(M_BAND, [(1, 0), (40, 0), (70, 25), (96, 12), (240, 14)])

# coffee surface
bpy.ops.mesh.primitive_circle_add(vertices=128, radius=0.40, fill_type="NGON", location=(0, 0, 0.88))
coffee = bpy.context.object; coffee.name = "Coffee"
coffee.data.materials.append(M_COFFEE)

# holographic heat rings
for i in range(3):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.006, major_segments=96,
                                     minor_segments=8, location=(0, 0, 0.9))
    r = bpy.context.object; r.name = f"HoloRing{i}"
    m = M_RING.copy(); r.data.materials.append(m)
    f0 = 100 + i * 18
    for f, z, s, e in [(f0, 0.92, 0.6, 0), (f0 + 10, 1.05, 1.0, 18), (f0 + 40, 1.55, 1.4, 6), (f0 + 60, 1.9, 1.6, 0)]:
        r.location.z = z; r.scale = (s, s, s)
        r.keyframe_insert("location", frame=f); r.keyframe_insert("scale", frame=f)
    key_emit(m, [(1, 0), (f0, 0), (f0 + 10, 18), (f0 + 40, 6), (f0 + 60, 0)])

# floor
bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 0, 0))
floor = bpy.context.object; floor.name = "Floor"
floor.data.materials.append(M_FLOOR)

# ---------------------------------------------------------------- text (shot 3)
def text(body, size, loc, m, extrude=0.0):
    bpy.ops.object.text_add(location=loc, rotation=(math.radians(90), 0, 0))
    t = bpy.context.object
    t.data.body = body; t.data.size = size; t.data.extrude = extrude
    t.data.align_x = "LEFT"; t.data.materials.append(m)
    return t

title = text("AURA", 0.55, (1.15, 0, 0.75), M_TEXT, extrude=0.03)
tag = text("Coffee at the temperature of tomorrow.", 0.085, (1.17, 0, 0.55), M_TAG)
for t, f0 in [(title, 180), (tag, 196)]:
    t.scale = (0.001,) * 3; t.keyframe_insert("scale", frame=f0)
    t.scale = (1,) * 3; t.keyframe_insert("scale", frame=f0 + 14)
key_emit(M_TEXT, [(1, 0), (180, 0), (194, 3.0)])
key_emit(M_TAG, [(1, 0), (196, 0), (210, 6.0)])

# ---------------------------------------------------------------- world + lights
world = bpy.data.worlds.new("World"); scn.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.004, 0.005, 0.009, 1)


def light(name, kind, loc, energy, color=(1, 1, 1), size=1.0, aim=(0, 0, 0.5)):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
    if kind == "AREA":
        d.size = size
    o = bpy.data.objects.new(name, d); scn.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o

key = light("Key", "AREA", (-2.5, -2.5, 3.0), 0, size=2.5)
for f, e in [(1, 0), (30, 260), (240, 260)]:          # fade up from black
    key.data.energy = e; key.data.keyframe_insert("energy", frame=f)
light("RimCyan", "AREA", (2.2, 2.0, 1.6), 300, color=CYAN, size=1.2)
light("RimMagenta", "AREA", (-2.4, 2.2, 1.2), 160, color=(1.0, 0.15, 0.6), size=1.2)
light("Top", "AREA", (0, 0, 4), 80, size=3)

# ---------------------------------------------------------------- cameras + cuts
def camera(name, lens, keys, target, fstop=2.8):
    d = bpy.data.cameras.new(name); d.lens = lens
    d.dof.use_dof = True; d.dof.aperture_fstop = fstop
    o = bpy.data.objects.new(name, d); scn.collection.objects.link(o)
    tgt = bpy.data.objects.new(name + "_aim", None); scn.collection.objects.link(tgt)
    tgt.location = target
    c = o.constraints.new("TRACK_TO"); c.target = tgt
    c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    d.dof.focus_object = tgt
    for f, loc in keys:
        o.location = loc; o.keyframe_insert("location", frame=f)
    return o

cam1 = camera("Cam_S1_macro", 85, [(1, (-1.6, -3.6, 0.55)), (96, (-0.9, -2.2, 0.62))], (0, 0, 0.42), 2.0)
orbit = [(97 + i * 9, (2.2 * math.cos(math.radians(-110 + i * 12)),
                       2.2 * math.sin(math.radians(-110 + i * 12)), 2.4 - i * 0.05)) for i in range(9)]
cam2 = camera("Cam_S2_orbit", 50, orbit, (0, 0, 1.05), 4.0)
cam3 = camera("Cam_S3_hero", 40, [(169, (0.6, -5.2, 0.9)), (240, (0.75, -4.7, 0.85))], (0.95, 0, 0.6), 5.6)

for f, c in [(1, cam1), (97, cam2), (169, cam3)]:
    scn.timeline_markers.new(c.name, frame=f).camera = c
scn.camera = cam1

# ---------------------------------------------------------------- render settings
r = scn.render
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        r.engine = eng; break
    except TypeError:
        pass
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, 100
r.image_settings.file_format = "PNG"
r.filepath = os.path.join(HERE, "frames", "f_")
scn.eevee.taa_render_samples = 24
for attr, val in (("use_raytracing", True), ("use_shadows", True)):
    if hasattr(scn.eevee, attr):
        setattr(scn.eevee, attr, val)
scn.view_settings.view_transform = "AgX"
scn.view_settings.look = "AgX - Punchy" if "AgX - Punchy" in [
    i.identifier for i in scn.view_settings.bl_rna.properties["look"].enum_items] else "None"

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "aura_mug.blend"))
print("BUILD_OK", r.engine, scn.frame_start, scn.frame_end)

if not NO_RENDER:
    bpy.ops.render.render(animation=True)
    print("RENDER_OK")
