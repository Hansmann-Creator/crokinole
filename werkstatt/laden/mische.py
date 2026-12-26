# python3 mische.py EIN   macht aus den Aufnahmen (aufnahme.js) die Bilder in ui/laden/ und druckt die Lage der Lämpchen für index.html.
import json, os, sys
from PIL import Image
ein, aus = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../ui/laden')
os.makedirs(aus, exist_ok=True)
for n, q in (('aus', 74), ('an', 76)):
    Image.open(f'{ein}/{n}.png').convert('RGB').save(f'{aus}/{n}.webp', quality=q, method=6)
for i in range(10):
    Image.open(f'{ein}/stein{i}.png').convert('RGBA').resize((200, 200), Image.LANCZOS).save(f'{aus}/stein{i}.webp', quality=82, method=6)
l = json.load(open(f'{ein}/lampen.json')); p = lambda v: [round(x * 100, 1) for x in v]
print('LAMPEN =', json.dumps([p(v) for v in l['lampen']]).replace(' ', '')); print('Loch', p(l['loch']), 'Stein', l['stein'], 'Start', p(l['start']))
