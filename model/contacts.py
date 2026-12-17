"""Bake compact, soft contact shadows in the coordinate system of each product assembly."""

import json
import os
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from pygltflib import GLTF2

out = Path(".build")
source = Path("model/ambient.cpp").read_text()
source = (
    source[: source.index(" #pragma omp parallel for schedule(dynamic,256)")]
    + source[source.index(" const int size=512;") :]
)
source = (
    source.replace("size=512", "size=224")
    .replace("*6,-.012f", "*6,-.003f")
    .replace("k<96", "k<64")
    .replace("/96", "/64")
    .replace("1.94f", "1.54f")
    .replace("1+h*.25f", "1+h*.47f")
    .replace("r*cosf(t)-.15f", "r*cosf(t)-.09f")
    .replace("r*sinf(t)+.23f", "r*sinf(t)-.09f")
)
(out / "contacts.cpp").write_text(source)
subprocess.run(
    ["g++", "-O3", "-ffast-math", "-fopenmp", ".build/contacts.cpp", "-o", ".build/contacts"],
    check=True,
)
glb = GLTF2().load(str(out / "real.glb"))
data = glb.binary_blob()


def get(k, cols):
    a = glb.accessors[k]
    b = glb.bufferViews[a.bufferView]
    dtype = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a.componentType]
    offset = (b.byteOffset or 0) + (a.byteOffset or 0)
    if a.type == "SCALAR":
        return np.frombuffer(data, dtype=dtype, count=a.count, offset=offset).reshape(-1, cols)
    return np.ndarray(
        (a.count, cols),
        dtype=dtype,
        buffer=data,
        offset=offset,
        strides=(b.byteStride or 4 * cols, 4),
    )


groups = json.loads(subprocess.check_output(["node", "model/atlas-groups.js"]))
ultra = os.getenv("ULTRA") == "1"
cols = 6 if ultra else 5
assert len(groups) <= cols**2
sheet = Image.new("L", (cols * 224, cols * 224))
metrics = {}
for i, (key, names) in enumerate(groups.items()):
    verts = []
    faces = []
    offset = 0
    for node in glb.nodes:
        if node.name not in names:
            continue
        for p in glb.meshes[node.mesh].primitives:
            v = get(p.attributes.POSITION, 3)
            f = get(p.indices, 3).astype(np.uint32)
            assert f.max() < len(v) and np.isfinite(v).all() and np.max(abs(v)) < 5
            verts.append(v + np.array(names[node.name], np.float32))
            faces.append(f + offset)
            offset += len(v)
    v = np.concatenate(verts)
    f = np.concatenate(faces).astype("<u4")
    lo, hi = v.min(axis=0), v.max(axis=0)
    center = (lo + hi) * 0.5
    center[1] = lo[1]
    size = max((hi - lo) * np.array([1, 0.71, 1])) * 1.97
    v = ((v - center) * (6 / size)).astype("<f4")
    raw = (
        np.array([len(v), len(f)], "<u4").tobytes()
        + v.tobytes()
        + np.zeros_like(v).tobytes()
        + f.tobytes()
    )
    subprocess.run([".build/contacts"], input=raw, check=True)
    mask = Image.frombytes("L", (224, 224), (out / "ground.bin").read_bytes())
    fine = mask.filter(ImageFilter.GaussianBlur(1.44))
    soft = mask.filter(ImageFilter.GaussianBlur(4.3))
    mask = Image.blend(fine, soft, 0.29)
    sheet.paste(mask, (i % cols * 224, i // cols * 224))
    metrics[key] = [i, *[round(float(a), 6) for a in center], round(float(size), 6)]
sheet.save("public/ultra/contacts.png" if ultra else "public/contacts.png", optimize=True)
Path("src/contact-ultra.json" if ultra else "src/contact-data.json").write_text(json.dumps(metrics, indent=2) + "\n")
