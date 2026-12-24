import sys
from PIL import Image,ImageDraw,ImageStat
out=sys.argv[1]; cols=int(sys.argv[2]); files=sys.argv[3:]
W,H=360,640
S=Image.new('RGB',(W*cols,H*((len(files)+cols-1)//cols)),(255,0,255))
for i,f in enumerate(files):
    im=Image.open(f).convert('RGB'); print(f, round(ImageStat.Stat(im.convert('L')).mean[0],2))
    t=im.resize((W,H)); ImageDraw.Draw(t).text((8,8),f.split('_')[-1][:-4],fill=(255,255,0))
    S.paste(t,((i%cols)*W,(i//cols)*H))
S.save(out)
