import sys,glob,os
from PIL import Image,ImageDraw
pref,cols=sys.argv[1],int(sys.argv[2])
d=os.path.dirname(os.path.abspath(__file__))
fs=sorted(glob.glob(os.path.join(d,pref+"_*.png")),key=lambda f:float(f.rsplit("_",1)[1][:-4].replace("-",".")))
w,h=360,640
S=Image.new("RGB",(cols*w,((len(fs)+cols-1)//cols)*h),"#555")
for i,f in enumerate(fs):
    im=Image.open(f).convert("RGB").resize((w,h),Image.LANCZOS)
    ImageDraw.Draw(im).text((8,h-16),f.rsplit("_",1)[1][:-4],fill=(255,255,0))
    S.paste(im,((i%cols)*w,(i//cols)*h))
S.save(os.path.join(d,"hoja_"+pref+".png"))
