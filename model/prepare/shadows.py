from pathlib import Path

from PIL import Image, ImageFilter

# Use the contact shadow integrated over the hemisphere by ambient.cpp.
mask = Image.frombytes("L", (512, 512), Path(".build/ground.bin").read_bytes())
im = Image.new("RGBA", mask.size, (19, 20, 22, 0))
im.putalpha(mask.filter(ImageFilter.GaussianBlur(2.04)))
im.save("public/ground.png", optimize=True)
