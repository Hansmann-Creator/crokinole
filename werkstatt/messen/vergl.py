import sys,glob,os
from PIL import Image,ImageChops
import numpy as np
a,b=sys.argv[1:3]
for f in sorted(glob.glob(a+'/*.png')):
    x=Image.open(f).convert('RGB');y=Image.open(b+'/'+os.path.basename(f)).convert('RGB');d=np.asarray(ImageChops.difference(x,y)).max(2)
    ys,xs=np.where(d>12);print(os.path.basename(f),x.size,'max',d.max(),'mittel %.3f'%d.mean(),'>12: %.3f%%'%(100*(d>12).mean()),(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else '')
