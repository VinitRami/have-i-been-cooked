import sys
from PIL import Image, ImageFilter
src, dst = sys.argv[1:3]
for a, b in {'toasted_tl': 'cookie-toasted-tl', 'toasted_tr': 'cookie-toasted-tr', 'toasted_br': 'cookie-toasted-br', 'toasted_bl': 'cookie-toasted-bl', 'raw_tl': 'cookie-raw', 'cooked_tl': 'cookie-cooked'}.items():
    im = Image.open(f'{src}/{a}.png').convert('RGBA'); al = im.getchannel('A').point(lambda v: 0 if v < 4 else v)   # drop invisible shadow dust so no box edge shows
    rgb = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.2, 45, 2)); out = Image.merge('RGBA', (*rgb.split(), al))
    out.save(f'{dst}/{b}.webp', quality=84, alpha_quality=90, method=6)
    sm = out.convert('RGBa').resize((600, 600), Image.LANCZOS).convert('RGBA'); sm.save(f'{dst}/{b}-600.webp', quality=84, alpha_quality=90, method=6)
