"""Camera-visible softboxes and diffuse bounce recorded in a scene-linear environment."""

from math import pi
from pathlib import Path

import bpy

scene = bpy.context.scene
cam = scene.camera
cam.location = (0, 0, 1.29)
cam.rotation_euler = (pi / 2, 0, -pi / 2)
cam.data.type = "PANO"
cam.data.panorama_type = "EQUIRECTANGULAR"
for o in list(scene.objects):
    if o.type == "MESH" and o.name != "Floor":
        o.hide_render = True
    if o.type == "LIGHT":
        bpy.ops.mesh.primitive_circle_add(
            vertices=96,
            radius=o.data.size / 2,
            fill_type="NGON",
            location=o.location,
            rotation=o.rotation_euler,
        )
        obj = bpy.context.object
        obj.visible_diffuse = False
        obj.visible_shadow = False
        m = bpy.data.materials.new(o.name + " Panel")
        m.use_nodes = True
        n = m.node_tree.nodes
        e = n.new("ShaderNodeEmission")
        e.inputs["Strength"].default_value = o.data.energy / (pi * pi * (o.data.size * 0.5) ** 2)
        m.node_tree.links.new(e.outputs[0], n.get("Material Output").inputs[0])
        obj.data.materials.append(m)
w = scene.world.node_tree
w.links.new(w.nodes.get("Background").outputs[0], w.nodes.get("World Output").inputs["Surface"])
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 2
scene.view_settings.view_transform = "Raw"
scene.view_settings.look = "None"
scene.render.resolution_x = 1024
scene.render.resolution_y = 512
scene.render.image_settings.file_format = "HDR"
scene.render.filepath = str(Path("public/softboxes.hdr").resolve())
bpy.ops.render.render(write_still=True)
