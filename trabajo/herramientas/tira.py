import sys
from PIL import Image,ImageDraw
pref=sys.argv[1]; ts=sys.argv[2].split(','); c=int(sys.argv[3]); w=int(sys.argv[4]); h=w*16//9
S=Image.new('RGB',(c*w,((len(ts)+c-1)//c)*h),'#666')
for i,t in enumerate(ts):
    im=Image.open('herramientas/%s_%s.png'%(pref,t.replace('.','-'))).convert('RGB').resize((w,h),Image.LANCZOS); ImageDraw.Draw(im).text((8,h-16),t,fill=(255,255,0)); S.paste(im,((i%c)*w,(i//c)*h))
S.save('herramientas/k.png')
