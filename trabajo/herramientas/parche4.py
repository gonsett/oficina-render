import io
p='compositions/lienzo.js'; s=io.open(p,encoding='utf-8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
rep("float repisa=smoothstep(.62,.92,sin(m*.045+ancho*7.))*smoothstep(.34,.56,ll); nv=max(nv,repisa*.55);",
    "float repisa=smoothstep(.1,1.,sin(m*.022+ancho*13.+tono*3.))*smoothstep(.34,.60,ll)*smoothstep(.45,.75,ty.a); nv=max(nv,repisa*.4);")
rep("vec3 roca=vec3(.215,.228,.262)","vec3 roca=vec3(.255,.265,.295)")
rep("mix(vec3(.15,.20,.33),vec3(.25,.32,.49),gn.y*.5+.5)","mix(vec3(.18,.22,.33),vec3(.28,.34,.47),gn.y*.5+.5)")
rep("vec3(.91,.95,1.02)*dif*.68","vec3(.95,.97,1.0)*dif*.72")
io.open(p,'w',encoding='utf-8',newline='').write(s)
