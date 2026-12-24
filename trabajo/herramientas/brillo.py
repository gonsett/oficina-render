import sys,glob,os
from PIL import Image,ImageStat
for f in sorted(glob.glob('herramientas/'+sys.argv[1]+'_*.png'),key=lambda f:float(f.rsplit('_',1)[1][:-4].replace('-','.'))):
    r=Image.open(f).convert('RGB').crop((0,700,1080,1920)); s=ImageStat.Stat(r); m=s.mean
    print(f.rsplit('_',1)[1][:-4], round(ImageStat.Stat(r.convert('L')).mean[0],1), 'RGB',[round(x) for x in m])
