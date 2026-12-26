import sys,glob
from PIL import Image
naam,*pat=sys.argv[1:]
f=sorted(sum((glob.glob('.shots/'+p) for p in pat),[])); n=len(f); h=(n+1)//2
im=Image.new('RGB',(1600,450*h))
for i,x in enumerate(f): im.paste(Image.open(x).resize((800,450)),((i%2)*800,i//2*450))
im.save(f'.shots/{naam}.jpg',quality=88); print([x[6:] for x in f])
