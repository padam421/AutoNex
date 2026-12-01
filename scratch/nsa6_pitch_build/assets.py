from PIL import Image, ImageOps
from pathlib import Path
work = Path("scratch/nsa6_pitch_build")
def save(source, name, size, box=None, anchor=(.5, .5)):
    img = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    if box:
        img = img.crop(box)
    ImageOps.fit(img, size, Image.Resampling.LANCZOS, centering=anchor).save(work / name, quality=91, optimize=True)
save("frontend/src/assets/images/train_hero.jpg", "hero.jpg", (1020, 1080), anchor=(.55, .52))
save(work/"map.jpg", "map-crop.jpg", (1140, 515), (297, 543, 1060, 888))
save(work/"delay.jpg", "delay-crop.jpg", (1200, 531), (282, 374, 1477, 910))
save("scratch/hc_new_esp_pins.png", "esp.jpg", (610, 564))
save("scratch/remaining_sensor_inspect.png", "sensor.jpg", (610, 564))
