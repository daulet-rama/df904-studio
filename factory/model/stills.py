"""Render one high-resolution studio photograph per interactive group, using Blender Cycles."""

import os
from math import cos, sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

s = bpy.context.scene
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "OPTIX"
    if any(dev.use for dev in prefs.devices):
        s.cycles.device = "GPU"
except TypeError:
    s.cycles.device = "CPU"
s.cycles.samples = 24
s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.04
s.cycles.max_bounces = 6
s.render.resolution_x = 1840
s.render.resolution_y = 1380
s.render.resolution_percentage = 100
s.render.image_settings.file_format = "WEBP"
s.render.image_settings.quality = 94
s.render.use_persistent_data = True
cam = s.camera
cam.data.lens = 61
cam.data.clip_start = 0.003
cam.data.clip_end = 600
floor = s.objects["Floor"]
floor.scale = (10, 10, 10)
path = Path("public/stills")
path.mkdir(exist_ok=True)
subjects = {
    "overview": (-2.33, 0.135, None),
    "engine": (-.83, .205, None),
    "backView":(1.57,.091,None),
    "sideView":(-3.14,.035,None),
    "hitch":(1.24,.24,""),

    "motor": (-0.56, 0.32, "engine fan radiator cap hose cooler filter alternator"),
    "radiator": (-1.08, 0.32, "radiator cap hose cooler"),
    "cap": (-0.73, 0.54, "cap"),
    "hose": (-0.43, 0.38, "hose"),
    "cooler": (-1.09, 0.29, "cooler"),
    "fan": (-1.18, 0.27, "fan"),
    "alternator": (-0.92, 0.35, "alternator"),
    "filter": (-0.43, 0.4, "filter"),
    "air": (-0.72, 0.23, "air"),
    "exhaust": (-0.93, 0.46, "exhaust"),
    "hood": (-2.3, 0.19, "hood"),
    "front": (-0.73, 0.21, "frontLTire frontLRim frontLDisk frontLHub"),
    "rear": (-0.66, 0.23, "rearLTire rearLRim rearLDisk rearLHub"),
    "ballast": (-0.91, 0.35, " ".join(["weight" + str(j) for j in range(10)] + ["pin"])),
    "cab": (-0.95, 0.21, "cab roof steering seat"),
    "steering": (-0.72, 0.74, "steering"),
    "seat": (-0.87, 0.45, "seat"),
}
if True:
    import subprocess
    import json
    cfg=json.loads(subprocess.check_output(["node","--input-type=module","-e","import {parts} from './src/catalog.js';console.log(JSON.stringify(parts))"]))
    for key,spec in cfg.items():
        az,el,_=subjects.get(key,(spec["angle"],.32,None))
        subjects[key]=(az, .53 if key=="fastener" else el, " ".join(spec["nodes"]))
for key, (az, el, names) in subjects.items():
    if os.getenv("SUBJECT") and key not in os.getenv("SUBJECT").split():
        continue
    if key not in "overview engine backView sideView hitch motor radiator cooler fan filter alternator cab front rear hood compressor pump loom gearbox topPin seat steering doors controls clutch gears tank".split():
        continue
    cam.data.lens=145 if key in ("sideView","backView") else 61
    s.frame_set(60 if key == "engine" else 1)
    points = []
    for obj in s.objects:
        if obj == floor or obj.type != "MESH":
            continue
        obj.hide_render = (
            (obj.name not in names.split())
            if names
            else (obj.name.startswith(("weight", "tube")) or obj.name in {"pin","clutch","input","middle","output","rangeShaft","reverseShaft","pleats","filterDisk"})
        )
        if obj.hide_render:
            continue
        xyz = np.empty(len(obj.data.vertices) * 3, dtype=np.float32)
        obj.data.vertices.foreach_get("co", xyz)
        T = np.array(obj.matrix_world)
        points.append(xyz.reshape(-1, 3) @ T[:3, :3].T + T[:3, 3])
    xyz = np.concatenate(points)
    floor.location.z = xyz[:, 2].min() - 0.0001
    D = Vector((sin(az) * cos(el), -cos(az) * cos(el), sin(el)))
    quat = (-D).to_track_quat("-Z", "Y")
    axes = np.array(quat.to_matrix())
    view = xyz @ axes
    center = (view.min(0) + view.max(0)) * 0.5
    # Fit perspective to the actual silhouettes, including raised hoods and offset brackets.
    span = np.array([1, 0.75]) * (cam.data.sensor_width / (2 * cam.data.lens)) * 0.827
    for i in range(4):
        rel = view - center
        distance = (abs(rel[:, :2]) / span + rel[:, 2:3]).max()
        project = rel[:, :2] * distance / (distance - rel[:, 2:3])
        center[:2] += (project.min(0) + project.max(0)) * 0.5
    cam.location = Vector(axes @ center) + D * float(distance)
    cam.rotation_euler = quat.to_euler()
    s.render.filepath = str((path / (key + ".webp")).resolve())
    bpy.ops.render.render(write_still=True)
