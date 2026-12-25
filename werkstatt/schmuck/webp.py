"""python3 webp.py AUS   PNG aus backe.mjs nach ui/schmuck/*.webp"""
import sys, glob, os
from PIL import Image
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../ui/schmuck')
os.makedirs(ziel, exist_ok=True)
for f in glob.glob(sys.argv[1] + '/*.png'):
    n = os.path.basename(f)[:-4]
    Image.open(f).convert('RGBA').save(f'{ziel}/{n}.webp', quality=60 if 'licht' in n else 84, method=6)
