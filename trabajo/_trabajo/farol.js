/* =============== EL ÚLTIMO FAROL (33,25–38) =============== */
  var calle = new T.Scene(), obj = new T.Scene(); // obj = lo que se refleja en el piso
  var camF = new T.PerspectiveCamera(30, W / H, .5, 400); camF.position.set(0, 6, 28); camF.lookAt(0, 6, 0); camF.setViewOffset(W, H, 0, 278, W, H);
  var rtR = new T.WebGLRenderTarget(W, H, { samples: 4 });
  var farol = new T.Group(); obj.add(farol);
  var hierro = new T.MeshStandardMaterial({ color: 0x262c3a, metalness: .55, roughness: .38, transparent: true, side: T.DoubleSide });
  function torno(perfil, seg, estrias) {
    var g = new T.LatheGeometry(perfil.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 48);
    if (estrias) { var p = g.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i); if (y > .75 && y < 1.62) { var a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 - .11 * Math.pow(Math.abs(Math.sin(a * 6)), .5); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } g.computeVertexNormals(); }
    var m = new T.Mesh(g, hierro); farol.add(m); return m;
  }
  torno([[0, 0], [.78, 0], [.8, .2], [.66, .28], [.68, .44], [.5, .56], [.47, .7], [.46, .76], [.34, 1.6], [.43, 1.68], [.43, 1.78], [.27, 1.9], [.32, 2.05], [.3, 2.14], [.16, 2.3], [.14, 2.5], [.105, 5.9], [.2, 5.98], [.2, 6.08], [.12, 6.16], [.3, 6.34], [.3, 6.42], [.11, 6.52], [.14, 6.78], [.42, 6.9], [.6, 6.96], [0, 6.98]], 72, true);
  torno([[.98, 8.44], [1.0, 8.52], [.72, 8.62], [.5, 8.86], [.34, 9.0], [0, 9.0]], 6);
  torno([[0, 9.0], [.36, 9.0], [.36, 9.07], [.18, 9.12], [.22, 9.18], [.08, 9.24], [.14, 9.34], [.1, 9.42], [0, 9.6]], 32);
  torno([[0, 8.38], [.86, 8.38], [.86, 8.46], [0, 8.46]], 6);
  var vidrio = new T.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false });
  var cristal = new T.Mesh(new T.CylinderGeometry(.76, .55, 1.42, 6, 1, true), vidrio); cristal.position.y = 7.67; farol.add(cristal);
  for (var i6 = 0; i6 < 6; i6++) {
    var an = i6 / 6 * Math.PI * 2, A = V(Math.sin(an) * .56, 6.96, Math.cos(an) * .56), B = V(Math.sin(an) * .78, 8.4, Math.cos(an) * .78);
    var bar = new T.Mesh(new T.CylinderGeometry(.045, .045, A.distanceTo(B), 8), hierro); bar.position.copy(A).add(B).multiplyScalar(.5); bar.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); farol.add(bar);
  }
  [[.57, 6.98], [.79, 8.38]].forEach(function (q) { var a = new T.Mesh(new T.TorusGeometry(q[0], .055, 8, 6), hierro); a.rotation.x = Math.PI / 2; a.rotation.z = Math.PI / 2; a.position.y = q[1]; farol.add(a); });
  var vela = new T.Mesh(new T.CylinderGeometry(.1, .15, .48, 16), hierro); vela.position.y = 7.25; farol.add(vela);
  var llamaM = new T.MeshBasicMaterial({ color: 0xfff1cc, transparent: true });
  var llama = new T.Mesh(new T.LatheGeometry([[0, 0], [.12, .06], [.17, .2], [.13, .36], [.05, .54], [0, .72]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 32), llamaM); llama.position.y = 7.48; farol.add(llama);
  var gl1 = sprite(0xffb050, 3.2, 1), gl2 = sprite(0xff8a30, 7.5, .38); gl1.position.set(0, 7.8, .3); gl2.position.set(0, 7.75, 0); farol.add(gl1, gl2);
  var cono = new T.Mesh(new T.CylinderGeometry(.55, 3.9, 6.95, 64, 1, true), new T.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying float y; varying vec3 n; varying vec3 e; void main(){ y=position.y/6.95+.5; n=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); e=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float y; varying vec3 n; varying vec3 e; uniform float k; void main(){ float c=pow(abs(dot(normalize(n),normalize(e))),2.2); gl_FragColor=vec4(vec3(1.,.62,.28)*c*k*(.04+.24*y*y)*smoothstep(0.,.18,y),1.); }' }));
  cono.position.y = 3.48; farol.add(cono);
  var lF = new T.PointLight(0xffa850, 2.2, 14, 1.6); lF.position.set(0, 7.75, 1.1);
  var hF = new T.HemisphereLight(0x7f9ae0, 0x1a1420, .8), rimF = new T.DirectionalLight(0x8fb0ff, 1.1); rimF.position.set(-6, 8, -5);
  var rimW = new T.DirectionalLight(0xff9a66, .7); rimW.position.set(7, 4, 3); obj.add(lF, hF, rimF, rimW);
  // la línea roja sobre los adoquines, hasta el pie del farol
  var zL = function (x) { return 1.15 + 1.9 * Math.pow(Math.sin(cl(-x / 12) * Math.PI), 2) + (x < -12 ? (-12 - x) * .2 : 0); };
  var ptsF = []; for (var xf = -16; xf <= .01; xf += .4) ptsF.push(V(xf, .1, zL(xf)));
  var lineaF = tubo(ptsF, .085, 0xff3b1f, 1), brilloF = tubo(ptsF, .28, 0xff3b1f, .24, true), puntaF = sprite(0xff5a35, 2.2), punta3 = sprite(0xffe2d8, .6);
  obj.add(lineaF, brilloF, puntaF, punta3);
  // fondo: cielo de alba y la calle de casas con ventanas
  var fondoF = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthWrite: false, depthTest: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'void main(){ float y=1.-gl_FragCoord.y/1920.; float h=682./1920.; float k=clamp(y/h,0.,1.); vec3 c=mix(vec3(.028,.04,.095),vec3(.10,.13,.27),smoothstep(0.,.65,k)); c=mix(c,vec3(.52,.25,.22),pow(k,4.)); gl_FragColor=vec4(c,1.);}' }));
  fondoF.frustumCulled = false; fondoF.renderOrder = -2; calle.add(fondoF);
  (function () { var r = azar(91); for (var f = 0; f < 2; f++) for (var x = -34; x < 34; x += 3.4 + r() * 2) { var w = 3 + r() * 2.6, h = 2.6 + r() * 4.5 + f * 1.5 + Math.abs(x) * .16, q = new T.Mesh(cubo, matEdif); q.position.set(x, 0, -44 - f * -12 - r() * 3); q.scale.set(w, h * (f ? .7 : 1.15), 2); calle.add(q); } })();
  var piso = new T.ShaderMaterial({ uniforms: { ref: { value: rtR.texture }, on: { value: 1 }, lin: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: [
      'varying vec3 w; uniform sampler2D ref; uniform float on,lin;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'void main(){ vec2 p=w.xz; vec2 g=p/vec2(.92,.66); float fila=floor(g.y); g.x+=mod(fila,2.)*.5+h(vec2(fila,3.))*.3; vec2 id=floor(g), f=fract(g)-.5;',
      ' vec2 a=abs(f)*2.; float d=pow(pow(a.x,5.)+pow(a.y,5.),.2); float piedra=1.-smoothstep(.82,.98,d);',
      ' vec3 N=normalize(vec3(f.x*pow(a.x,3.)*1.6+(n(p*7.)-.5)*.35,1.,f.y*pow(a.y,3.)*1.6+(n(p*7.+9.)-.5)*.35));',
      ' float charco=smoothstep(.50,.62,n(p*.33+vec2(4.2,1.3))*.75+n(p*1.1)*.25); charco=max(charco,1.-smoothstep(1.2,2.6,length((p-vec2(-1.6,3.6))*vec2(.55,1.))));',
      ' vec3 alb=mix(vec3(.018,.02,.03),vec3(.115,.12,.165)*(.6+.8*h(id))+n(p*14.)*.035,piedra);',
      ' N=normalize(mix(N,vec3(0.,1.,0.),charco));',
      ' vec3 L=vec3(0.,7.75,0.)-w; float dl=length(L); L/=dl; vec3 E=normalize(cameraPosition-w); float dp=length(p); float pozo=exp(-dp*dp/22.);',
      ' vec3 c=alb*(vec3(.55,.66,1.)*.85+vec3(1.,.62,.28)*on*(max(dot(N,L),0.)*7.*pozo+.15));',
      ' float sp=pow(max(dot(N,normalize(L+E)),0.),40.); c+=vec3(1.,.66,.32)*sp*on*(.5*piedra*(1.-charco))*exp(-dp*.09);',
      ' c+=vec3(.20,.26,.46)*pow(max(dot(N,normalize(normalize(vec3(-.2,.25,-1.))+E)),0.),18.)*piedra*.45;',
      ' float x=min(p.x,0.); float zl=1.15+1.9*pow(sin(clamp(-x/12.,0.,1.)*3.14159),2.)+max(0.,-12.-x)*.2; float dr=length(vec2(p.x-x,p.y-zl));',
      ' c+=vec3(1.,.20,.10)*lin*(exp(-dr*2.4)*(.10+alb*3.+sp*.5));',
      ' vec2 uv=gl_FragCoord.xy/vec2(1080.,1920.); vec2 dis=N.xz*.022*(1.-charco)+vec2(n(p*2.3)-.5,n(p*2.3+5.)-.5)*.004;',
      ' vec3 r=texture2D(ref,uv+dis).rgb; r+=texture2D(ref,uv+dis+vec2(0.,.006)).rgb+texture2D(ref,uv+dis-vec2(0.,.006)).rgb; r=mix(r/3.,texture2D(ref,uv+dis).rgb,charco);',
      ' vec3 cielo=mix(vec3(.07,.09,.19),vec3(.36,.19,.19),smoothstep(6.,40.,-p.y+10.));',
      ' c=mix(c,c*.3+cielo*.5,charco); c+=r*mix(.16*piedra,.72,charco);',
      ' c=mix(c,vec3(.34,.18,.19),smoothstep(12.,44.,-p.y));',
      ' gl_FragColor=vec4(c,1.); }'].join('\n') });
  var suelo3 = new T.Mesh(new T.PlaneGeometry(120, 66), piso); suelo3.rotation.x = -Math.PI / 2; suelo3.position.z = -11; calle.add(suelo3);
  function farolFrame(t) {
    var on = 1 - sm(34.95, 35.03, t), va = 1 - sm(35.15, 35.7, t), pulso = 1 + .03 * Math.sin(t * 23) * Math.sin(t * 7.3);
    lF.intensity = 2.2 * on * pulso; llamaM.opacity = on; llama.scale.set(1, pulso * pulso, 1);
    gl1.material.opacity = on * va; gl2.material.opacity = .38 * on * va * pulso; vidrio.opacity = (.04 + .3 * on) * va; cono.material.uniforms.k.value = on * va;
    hierro.opacity = va; farol.visible = va > .001;
    var k = .62 + .38 * sm(33.25, 34.1, t), fin = sm(35, 35.9, t);
    lineaF.userData.corta(k); brilloF.userData.corta(k);
    var p = ptsF[Math.min(ptsF.length - 1, Math.floor(k * (ptsF.length - 1)))]; puntaF.position.copy(p); punta3.position.copy(p); puntaF.material.opacity = punta3.material.opacity = 1 - fin;
    piso.uniforms.on.value = on; piso.uniforms.lin.value = 1;
    var z = 28 - .9 * sm(33.25, 35.2, t); camF.position.z = 28; camF.zoom = 1 + .012 * sm(33.25, 35, t) - .012 * sm(35, 35.4, t); camF.updateProjectionMatrix();
    // reflejo: la misma escena dada vuelta sobre el piso
    obj.scale.y = -1; obj.updateMatrixWorld(true);
    R.setRenderTarget(rtR); R.setClearColor(0x000000, 1); R.clear(); R.render(obj, camF);
    obj.scale.y = 1; obj.updateMatrixWorld(true);
    R.setClearColor(0x0a0a0b, 1);
    return [calle, camF, obj];
  }
