import json, math, heapq, sys
d = json.load(open('_trabajo/osm/o.json', encoding='utf-8'))
N = {e['id']:(e['lon'],e['lat']) for e in d['elements'] if e['type']=='node'}
W = [e for e in d['elements'] if e['type']=='way']
lon0, lat0 = -58.4815, -34.5840   # Parque Chas
kx = 111320*math.cos(math.radians(lat0)); S = 660/820.0
def P(i): lo,la = N[i]; return ((lo-lon0)*kx*S+330, -(la-lat0)*111320*S+190)
def dent(p, m=60): return -m < p[0] < 660+m and -m < p[1] < 380+m
def D(pts): return 'M' + 'L'.join('%d %d'%(round(x),round(y)) for x,y in pts)
calles, aven, verde, G = [], [], [], {}
for w in W:
    t = w.get('tags',{}); h = t.get('highway'); ids=[i for i in w['nodes'] if i in N]; pts=[P(i) for i in ids]
    if len(pts)<2 or not any(dent(p) for p in pts): continue
    if t.get('leisure') in ('park','garden'): verde.append(D(pts)+'Z'); continue
    if h in ('residential','tertiary','secondary','primary','living_street','unclassified','pedestrian'):
        (aven if h in ('primary','secondary','tertiary') else calles).append(D(pts))
        for a,b in zip(ids,ids[1:]):
            l=math.dist(P(a),P(b)); G.setdefault(a,[]).append((b,l)); G.setdefault(b,[]).append((a,l))
def cerca(x,y): return min(G, key=lambda i: math.dist(P(i),(x,y)))
def camino(a,b):
    q=[(0,a,[a])]; v=set()
    while q:
        c,n,pa=heapq.heappop(q)
        if n==b: return pa
        if n in v: continue
        v.add(n)
        for m,l in G[n]:
            if m not in v: heapq.heappush(q,(c+l,m,pa+[m]))
    raise SystemExit('sin camino')
way=[(60,330),(190,285),(250,185),(345,120),(430,205),(530,170),(600,95)]
ids=[cerca(*p) for p in way]; ruta=[ids[0]]
for a,b in zip(ids,ids[1:]): ruta+=camino(a,b)[1:]
sin=[]
for n in ruta:
    if n in sin: del sin[sin.index(n)+1:]
    else: sin.append(n)
r=[P(i) for i in sin]
open('compositions/img/mapa.js','w',encoding='utf-8').write('// Trazado real: © colaboradores de OpenStreetMap (ODbL), barrio Parque Chas.\nwindow.MAPA = '+json.dumps({'calles':''.join(calles),'aven':''.join(aven),'verde':''.join(verde),'ruta':D(r),'ini':[round(v) for v in r[0]],'fin':[round(v) for v in r[-1]]})+';\n')
print(len(calles),len(aven),len(verde),r[0],r[-1])
