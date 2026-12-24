import math,io,json,base64,sys,urllib.request,os
import numpy as np
from PIL import Image
d=sys.argv[1]; out=sys.argv[2]
LON0,LAT0=11.836,46.516
KM=26.0; N=1024
kx=111.320*math.cos(math.radians(LAT0)); ky=111.13
Z=12; n=2**Z
def tx(lon): return (lon+180)/360*n
def ty(lat): r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*n
lon_a,lon_b=LON0-KM/2/kx,LON0+KM/2/kx; lat_a,lat_b=LAT0-KM/2/ky,LAT0+KM/2/ky
x0,x1=int(tx(lon_a)),int(tx(lon_b)); y0,y1=int(ty(lat_b)),int(ty(lat_a))
M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for x in range(x0,x1+1):
    for y in range(y0,y1+1):
        f=os.path.join(d,f"{x}_{y}.png")
        if not os.path.exists(f):
            urllib.request.urlretrieve(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",f)
        a=np.asarray(Image.open(f).convert("RGB"),np.float32)
        M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# filas: norte -> sur ; columnas: oeste -> este
lons=np.linspace(lon_a,lon_b,N); lats=np.linspace(lat_b,lat_a,N)
px=np.array([(tx(l)-x0)*256-.5 for l in lons]); py=np.array([(ty(l)-y0)*256-.5 for l in lats])
ix=px.astype(int); iy=py.astype(int); fx=px-ix; fy=(py-iy)[:,None]
a=M[np.ix_(iy,ix)];b=M[np.ix_(iy,ix+1)];c=M[np.ix_(iy+1,ix)];e=M[np.ix_(iy+1,ix+1)]
H=(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+e*fx)*fy
print("alturas",H.min(),H.max())
r=json.load(open(os.path.join(d,"ruta.json")))["routes"][0]
ruta=[[round((lo-LON0)*kx,4),round(-(la-LAT0)*ky,4)] for lo,la in r["geometry"]["coordinates"]]
pasos={}
for nom,lo,la in [("gardena",11.8083,46.5500),("sella",11.7578,46.5085),("pordoi",11.8120,46.4876),("campolongo",11.8745,46.5195)]:
    pasos[nom]=[round((lo-LON0)*kx,3),round(-(la-LAT0)*ky,3)]
pueblos=[[round((lo-LON0)*kx,3),round(-(la-LAT0)*ky,3)] for lo,la in [(11.8736,46.5497),(11.759,46.555),(11.875,46.497),(11.770,46.4765),(11.897,46.569),(11.734,46.5745)]]
b64=base64.b64encode(np.round(H).astype("<i2").tobytes()).decode()
open(out,"w").write("window.TERRENO="+json.dumps({"n":N,"km":KM,"h":b64,"ruta":ruta,"pasos":pasos,"pueblos":pueblos,"largo":round(r["distance"]/1000,2)})+";")
print(os.path.getsize(out))
