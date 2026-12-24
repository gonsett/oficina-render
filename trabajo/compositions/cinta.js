// Motor de la cinta: raso renderizado en el shader (hilos a escala de pixel, brillo anisótropo largo y suave,
// pliegues con volumen) sobre superficies 3D, con sombra de contacto cálida y difusa. Determinista.
(function () {
  var W = 1080, H = 1920, F = 2600, SS = 2; // SS: supermuestreo
  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec3 t;attribute vec4 q;attribute float e;varying float ve;varying vec3 vn;varying vec3 vt;varying vec4 vq;uniform vec2 off;' +
    'void main(){float k=' + F + '.0/(' + F + '.0-p.z);vec2 s=vec2(540.0,960.0)+(p.xy-vec2(540.0,960.0))*k+off;' +
    'gl_Position=vec4(s.x/540.0-1.0,1.0-s.y/960.0,-p.z/1800.0,1.0);vn=n;vt=t;vq=q;ve=e;}';
  // q = (distancia a lo largo, v a lo ancho, ancho local en px, oclusión); e = distancia al filo cortado
  var FS = 'precision highp float;varying vec3 vn;varying vec3 vt;varying vec4 vq;varying float ve;uniform sampler2D tex;' +
    'uniform float w0,al,br,gl,uo,hilo,sil;' +
    'float h(vec2 p){p=fract(p*vec2(0.1031,0.1137));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}' +
    'float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'vec3 rampa(float l){vec3 c=mix(vec3(0.13,0.075,0.022),vec3(0.43,0.27,0.065),smoothstep(0.0,0.30,l));' +
    'c=mix(c,vec3(0.66,0.47,0.13),smoothstep(0.28,0.50,l));c=mix(c,vec3(0.84,0.645,0.275),smoothstep(0.48,0.70,l));' +
    'c=mix(c,vec3(0.93,0.775,0.43),smoothstep(0.68,0.92,l));c=mix(c,vec3(0.975,0.885,0.63),smoothstep(0.90,1.25,l));return c;}' +
    'void main(){float d=vq.x,v=vq.y,wd=vq.z,ao=vq.w;float ac=(v-0.5)*w0;float a=1.0;' +
    'vec4 tx=texture2D(tex,vec2(d/512.0+uo*3.1,ac/256.0+uo*1.7));float det=tx.r-0.5;' +
    'vec3 Lg=normalize(vec3(-0.40,-0.60,0.70));vec3 Hv=normalize(Lg+vec3(0.0,0.0,1.0));' +
    'vec3 N=normalize(vn);float atras=1.0;if(N.z<0.0){N=-N;atras=0.55;}' +
    // fibra: misma luz que la tela en su raíz, con volumen de cilindro
    'if(hilo>0.0){if(sil>0.0)discard;vec3 T=normalize(vt);float c=1.0-abs(v-0.5)*2.0;float dif=max(dot(N,Lg),0.0);' +
    'float sp=sqrt(max(0.0,1.0-pow(dot(T,Hv),2.0)));float l=0.16+0.42*dif+0.20*pow(max(dot(N,Hv),0.0),6.0)+0.14*c+0.14*pow(sp,12.0);' +
    'a=al*ao*clamp(c*2.6,0.0,1.0);gl_FragColor=vec4(rampa(l*br*atras)*a,a);return;}' +
    'a*=clamp(min(v,1.0-v)*wd/1.1+0.35,0.0,1.0);' +
    // junto al corte la trama se abre: quedan los hilos separados
    'if(ve<7.0)a*=mix(1.0,smoothstep(0.22,0.55,tx.a),smoothstep(7.0,0.0,ve));' +
    'if(a<0.03)discard;if(sil>0.0){gl_FragColor=vec4(0.0,0.0,0.0,a*al);return;}' +
    'vec3 T=normalize(vt-N*dot(vt,N));vec3 S=normalize(cross(N,T));' +
    'float l;' +
    // pliegues suaves (inclinan la normal a lo largo) + comba a lo ancho
    'float u=d/max(w0,230.0)+uo*13.0;float pl=(no(vec2(u*0.85+(v-0.5)*0.55,uo*9.0+v*0.35))-0.5)*0.95+(no(vec2(u*2.3-(v-0.5)*1.1,v*0.9+4.0))-0.5)*0.30;' +
    'float ov=min(v,1.0-v);float orillo=1.0-smoothstep(0.052,0.062,ov);' +
    'vec3 n2=normalize(N+T*pl+S*((v-0.5)*0.42+det*0.05+(orillo>0.5?0.0:0.16*exp(-pow((ov-0.072)/0.012,2.0))*sign(0.5-v))));' +
    'float dif=max(dot(n2,Lg),0.0);vec3 T2=normalize(T-n2*dot(T,n2));vec3 S2=cross(n2,T2);' +
    'float ht=dot(Hv,T2),hs=dot(Hv,S2),hn=max(dot(Hv,n2),0.15);' +
    'float largo=exp(-(ht*ht/0.040+hs*hs/0.55)/(hn*hn));float ancho=exp(-(ht*ht/0.22+hs*hs/0.9)/(hn*hn));' +
    'float g=exp(-pow((d-gl)/(w0*1.0),2.0));' +
    'l=0.10+0.40*dif+0.36*largo+0.16*ancho+0.20*g;' +
    'l*=1.0+det*0.36;l+=det*0.10*largo;' +
    'if(orillo>0.5){float cord=sin((d*0.9+ac*1.4)*0.75);l=l*0.93+0.035*cord+0.035*sin(ov*w0*1.2);}' +
    'l-=0.11*exp(-pow((ov-0.063)/0.007,2.0));l+=0.09*exp(-pow(ov*wd/3.0-1.0,2.0))*(v<0.5?1.0:0.3);' +
    'l*=atras*ao*br;a*=al;gl_FragColor=vec4(rampa(l)*a,a);}';
  var SV = 'attribute vec2 c;varying vec2 u;void main(){u=c*0.5+0.5;gl_Position=vec4(c,0.0,1.0);}';
  var SF = 'precision highp float;varying vec2 u;uniform sampler2D tx;uniform vec2 off;uniform float R,f;' +
    'void main(){float s=0.0;vec2 b=u-vec2(off.x/1080.0,-off.y/1920.0);for(int i=0;i<40;i++){float k=float(i);float r=sqrt((k+0.5)/40.0)*R;float a=k*2.39996;' +
    's+=texture2D(tx,b+vec2(cos(a)*r/1080.0,sin(a)*r/1920.0)).a;}float a=s/40.0*f;gl_FragColor=vec4(vec3(0.169,0.125,0.086)*a,a);}';

  // la sombra es difusa: se calcula a 540x960 y se amplía con filtro lineal (en la nube no hay GPU y a tamaño completo no llega)
  var SC = 'precision highp float;varying vec2 u;uniform sampler2D tx;void main(){gl_FragColor=texture2D(tx,u);}';

  window.Cinta = function (canvas) {
    canvas.width = W; canvas.height = H; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    var T = window.RASO_TEX, bin = atob(T.b), px = new Uint8Array(bin.length); for (var bi = 0; bi < bin.length; bi++) px[bi] = bin.charCodeAt(bi);
    var trama = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, trama); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, T.w, T.h, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    var aniso = gl.getExtension('EXT_texture_filter_anisotropic'); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function prog(v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; }
    var pr = prog(VS, FS), ps = prog(SV, SF), pc = prog(SV, SC);
    var loc = {}; ['p', 'n', 't', 'q', 'e'].forEach(function (a) { loc[a] = gl.getAttribLocation(pr, a); });
    var U = {}; ['off', 'tex', 'w0', 'al', 'br', 'gl', 'uo', 'hilo', 'sil'].forEach(function (u) { U[u] = gl.getUniformLocation(pr, u); });
    var sc = gl.getAttribLocation(ps, 'c'), SO = gl.getUniformLocation(ps, 'off'), SR = gl.getUniformLocation(ps, 'R'), Sf = gl.getUniformLocation(ps, 'f');
    var buf = gl.createBuffer(), quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    function lienzoChico() {
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 540, 960, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); });
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); });
    var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tx: tx, fb: fb };
    }
    // el cuadro se dibuja a SS x y se reduce acá mismo (promedio exacto de 2x2): el navegador compone 1080x1920
    var grande = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, grande);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W * SS, H * SS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); });
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); });
    var prof = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, prof); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, W * SS, H * SS);
    var escena = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, escena);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, grande, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, prof);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('cinta: framebuffer incompleto');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    var silueta = lienzoChico(), difusa = lienzoChico(), cc = gl.getAttribLocation(pc, 'c');
    // rectángulo en pantalla (px de 1080x1920) que ocupa la malla, para no tocar el resto del cuadro
    function caja(arrs) {
      var b = [1e9, 1e9, -1e9, -1e9];
      arrs.forEach(function (d) {
        if (d) for (var i = 0; i < d.length; i += PASO) {
          var k = F / (F - d[i + 2]), x = 540 + (d[i] - 540) * k, y = 960 + (d[i + 1] - 960) * k;
          if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y;
        }
      });
      return b;
    }
    function recorte(b, mg, esc) {
      var x0 = Math.max(0, Math.floor(b[0] - mg)), x1 = Math.min(W, Math.ceil(b[2] + mg)), y0 = Math.max(0, Math.floor(b[1] - mg)), y1 = Math.min(H, Math.ceil(b[3] + mg));
      x0 -= x0 % 2; x1 += x1 % 2; y0 -= y0 % 2; y1 += y1 % 2;
      gl.scissor(x0 * esc, (H - y1) * esc, Math.max(0, x1 - x0) * esc, Math.max(0, y1 - y0) * esc);
    }
    function cuadro(p, at, t) {
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      ['p', 'n', 't', 'q', 'e'].forEach(function (a) { if (loc[a] !== at) gl.disableVertexAttribArray(loc[a]); });
      gl.bindTexture(gl.TEXTURE_2D, t);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // cinta descrita por su eje (f), torsión (tw) y ancho (w), o superficie libre surf(s, v)
    function eje(r) {
      var N = r.N || 220, P = [], i;
      for (i = 0; i <= N; i++) P.push(r.f(i / N));
      var C = [];
      for (i = 0; i <= N; i++) {
        var a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)];
        var tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        var sx = -ty, sy = tx, sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl;
        var cx = -tz * sy, cy = tz * sx, cz = tx * sy - ty * sx;
        var s = i / N, th = r.tw ? r.tw(s) : 0, co = Math.cos(th), si = Math.sin(th);
        C.push([sx * co + cx * si, sy * co + cy * si, cz * si, ty * cz * co - tz * (sy * co + cy * si), tz * (sx * co + cx * si) - tx * cz * co, tx * (sy * co + cy * si) - ty * (sx * co + cx * si)]);
      }
      return function (s, v) {
        var x = Math.max(0, Math.min(N, s * N)), i = Math.min(N - 1, Math.floor(x)), m = x - i, c = C[i], e = C[i + 1], p = P[i], q = P[i + 1];
        var wd = typeof r.w === 'function' ? r.w(s) : r.w, k = (v - 0.5) * wd, cup = Math.sin(v * Math.PI) * wd * 0.05;
        return [p[0] + (q[0] - p[0]) * m + (c[0] + (e[0] - c[0]) * m) * k, p[1] + (q[1] - p[1]) * m + (c[1] + (e[1] - c[1]) * m) * k, p[2] + (q[2] - p[2]) * m + (c[2] + (e[2] - c[2]) * m) * k + cup];
      };
    }
    // filo cortado: profundidad irregular a lo ancho (px), más la cola de golondrina
    function filo(r, amp, w0, sem) {
      return function (v) {
        var y = v * w0;
        return (r.cola && sem > 1 ? r.cola * w0 * (1 - 2 * Math.abs(v - .5)) : 0) + amp * (.55 * ruido(y / (9 + amp * .5) + sem * 17) + .3 * ruido(y / 6.5 + sem * 5) + .15 * ruido(y / 2.2 + sem));
      };
    }
    // triángulos de una grilla N x M (cada vértice se calcula una sola vez)
    var guardados = {};
    function indices(N, M) {
      var k = N + 'x' + M; if (guardados[k]) return guardados[k];
      if ((N + 1) * (M + 1) > 65535) throw new Error('cinta: malla demasiado fina ' + k);
      var a = new Uint16Array(N * M * 6), o = 0, F1 = M + 1;
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) { var q = i * F1 + j; a[o++] = q; a[o++] = q + F1; a[o++] = q + 1; a[o++] = q + 1; a[o++] = q + F1; a[o++] = q + F1 + 1; }
      var b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW);
      return guardados[k] = b;
    }
    function malla(r) {
      var N = r.N || 220, f = r.surf || eje(r), G = [], i, j;
      var w0 = r.w0 || (typeof r.w === 'number' ? r.w : 100), fr = Math.min(26, w0 * 0.08);
      var f0 = r.hilo ? 0 : r.fr0 === true ? fr : (r.fr0 || 0), f1 = r.fr1 === true ? fr : (r.fr1 || 0);
      var M = r.M || 14; if (f0 || f1) M = Math.max(M, Math.min(130, Math.ceil(w0 / 2.6)));
      var D = [0], ant = f(0, .5);
      for (i = 1; i <= N; i++) { var p = f(i / N, .5); D.push(D[i - 1] + Math.hypot(p[0] - ant[0], p[1] - ant[1], p[2] - ant[2])); ant = p; }
      var L = D[N] || 1, c0 = f0 ? filo(r, f0, w0, 1.3) : null, c1 = f1 ? filo(r, f1, w0, 2.6) : null;
      var s0 = [], s1 = [];
      for (j = 0; j <= M; j++) { s0.push(c0 ? Math.min(.45, c0(j / M) / L) : 0); s1.push(c1 ? 1 - Math.min(.45, c1(j / M) / L) : 1); }
      var S = [];
      for (i = 0; i <= N; i++) { G.push([]); S.push([]); for (j = 0; j <= M; j++) { var ss = s0[j] + (s1[j] - s0[j]) * i / N; S[i].push(ss); G[i].push(f(ss, j / M)); } }
      var out = new Float32Array((N + 1) * (M + 1) * PASO), o = 0;
      for (i = 0; i <= N; i++) {
        var wl = Math.hypot(G[i][M][0] - G[i][0][0], G[i][M][1] - G[i][0][1], G[i][M][2] - G[i][0][2]) || 1;
        for (j = 0; j <= M; j++) {
          var a = G[Math.max(0, i - 1)][j], b = G[Math.min(N, i + 1)][j], c = G[i][Math.max(0, j - 1)], e = G[i][Math.min(M, j + 1)];
          var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - c[0], vy = e[1] - c[1], vz = e[2] - c[2];
          var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
          var P = G[i][j], x = S[i][j] * N, k = Math.min(N - 1, Math.floor(x)), d = D[k] + (D[k + 1] - D[k]) * (x - k);
          var ve = Math.min(c0 ? (S[i][j] - s0[j]) * L : 99, c1 ? (s1[j] - S[i][j]) * L : 99);
          out[o] = P[0]; out[o + 1] = P[1]; out[o + 2] = P[2]; out[o + 3] = nx / nl; out[o + 4] = ny / nl; out[o + 5] = nz / nl; out[o + 6] = ux; out[o + 7] = uy; out[o + 8] = uz;
          out[o + 9] = d; out[o + 10] = j / M; out[o + 11] = wl; out[o + 12] = r.ao ? r.ao(S[i][j], j / M) : 1; out[o + 13] = ve; o += PASO;
        }
      }
      var F2 = [];
      if (c0) fibrasDe(F2, r, f, L, w0, f0, c0, 0);
      if (c1) fibrasDe(F2, r, f, L, w0, f1, c1, 1);
      return { data: out, ind: indices(N, M), n: N * M * 6, L: L, w0: w0, fib: F2.length ? new Float32Array(F2) : null };
    }
    // cada fibra nace dentro de la trama, sigue la urdimbre sobre la tela y recién después cae
    function fibrasDe(F2, r, f, L, w0, amp, corte, fin) {
      var o = r.fib || {}, n = Math.round(w0 / 2.6 * (o.n || 1)), largo = o.len || amp * 1.7, caida = o.caida == null ? .3 : o.caida;
      for (var i = 0; i < n; i++) {
        var id = i * 7.13 + fin * 311 + (r.uo || 0) * 97, a = azar(id), b = azar(id + .37), c = azar(id + .71), d = azar(id + .13);
        var v = .012 + .976 * (i + a) / n;
        var len = largo * (.12 + .88 * Math.pow(b, 2.4)) * (d > .94 ? (o.larga || 1.7) : 1), dentro = (o.dentro || 9) * (.6 + c);
        var sc = corte(v) / L, se = fin ? 1 - sc : sc, sg = fin ? 1 : -1;
        var R = f(se, v), B = f(se - sg * Math.min(.2, 14 / L), v), A = f(se, Math.min(1, v + .02)), Z = f(se, Math.max(0, v - .02));
        var tx = R[0] - B[0], ty = R[1] - B[1], tz = R[2] - B[2], tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        var vx = A[0] - Z[0], vy = A[1] - Z[1], vz = A[2] - Z[2];
        var nx = ty * vz - tz * vy, ny = tz * vx - tx * vz, nz = tx * vy - ty * vx, nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        var lat = (c - .5) * len * (o.abre == null ? .34 : o.abre), onda = (d > .7 ? len * .07 : len * .015), fase = a * 9;
        var ancho = (o.grosor || 1.7) * (.45 + 1.1 * d * d), luz = .84 + .34 * azar(id + .53);
        var pts = [], K = len > 90 || o.enredo ? 30 : 12, k;
        for (k = -3; k < 0; k++) { var p = f(se + sg * dentro * (k / 3) / L, v); pts.push([p[0], p[1], p[2] + 1.2]); }
        for (k = 0; k <= K; k++) {
          var q = k / K, x = q * len, w = lat * q * q + onda * Math.sin(q * (5 + 6 * a) + fase) * q;
          if (o.enredo && azar(id + .91) > .8) w += o.enredo * len * q * Math.sin(q * (6 + 5 * b) + fase * 2);
          pts.push([R[0] + tx * x - ty * w, R[1] + ty * x + tx * w + caida * len * q * q, R[2] + tz * x + 1.2 + 6 * q * (a - .5)]);
        }
        cordon(F2, pts, ancho, [nx, ny, nz], luz, 3);
      }
    }
    function atributos() {
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      [['p', 3, 0], ['n', 3, 12], ['t', 3, 24], ['q', 4, 36], ['e', 1, 52]].forEach(function (a) { gl.enableVertexAttribArray(loc[a[0]]); gl.vertexAttribPointer(loc[a[0]], a[1], gl.FLOAT, false, PASO * 4, a[2]); });
    }
    function pintar(m, r, sil) {
      atributos();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trama); gl.uniform1i(U.tex, 1); gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(U.off, 0, 0); gl.uniform1f(U.w0, m.w0);
      gl.uniform1f(U.al, r.a == null ? 1 : r.a); gl.uniform1f(U.br, r.br == null ? 1 : r.br);
      gl.uniform1f(U.gl, r.gl == null ? -9999 : r.gl * m.L); gl.uniform1f(U.uo, r.uo || 0);
      gl.uniform1f(U.hilo, r.hilo ? 1 : 0); gl.uniform1f(U.sil, sil);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ind); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
      if (m.fib && !sil) {
        gl.bufferData(gl.ARRAY_BUFFER, m.fib, gl.DYNAMIC_DRAW); gl.uniform1f(U.hilo, 1);
        gl.drawArrays(gl.TRIANGLES, 0, m.fib.length / PASO);
      }
    }
    var sucia = [0, 0, W, H];
    function sumar(b, mg) { sucia = [Math.min(sucia[0], b[0] - mg), Math.min(sucia[1], b[1] - mg), Math.max(sucia[2], b[2] + mg), Math.max(sucia[3], b[3] + mg)]; }
    return function (lista) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, escena); gl.viewport(0, 0, W * SS, H * SS);
      gl.enable(gl.SCISSOR_TEST); recorte(sucia, 2, SS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
      sucia = [1e9, 1e9, -1e9, -1e9];
      lista.forEach(function (r) {
        if (r.a != null && r.a <= 0.001) return;
        if (r.sueltas) {
          if (!r.sueltas.length) return;
          var bf = caja([r.sueltas]); sumar(bf, 6); gl.enable(gl.SCISSOR_TEST); recorte(bf, 6, SS);
          atributos(); gl.bufferData(gl.ARRAY_BUFFER, r.sueltas, gl.DYNAMIC_DRAW); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.uniform2f(U.off, 0, 0); gl.uniform1f(U.hilo, 1); gl.uniform1f(U.sil, 0); gl.uniform1f(U.al, 1); gl.uniform1f(U.br, 1);
          gl.drawArrays(gl.TRIANGLES, 0, r.sueltas.length / PASO); gl.disable(gl.SCISSOR_TEST); return;
        }
        var m = malla(r), s = r.sh == null ? 1 : r.sh;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.DYNAMIC_DRAW);
        var bs = caja([m.data]);
        gl.enable(gl.SCISSOR_TEST);
        if (s > 0) {
          gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, 540, 960); recorte(bs, 140, .5);
          gl.bindFramebuffer(gl.FRAMEBUFFER, silueta.fb); gl.clear(gl.COLOR_BUFFER_BIT);
          pintar(m, r, 1);
          recorte(bs, 72, .5); gl.bindFramebuffer(gl.FRAMEBUFFER, difusa.fb); gl.disable(gl.BLEND);
          cuadro(ps, sc, silueta.tx);
          gl.uniform2f(SO, Math.min(14, 3 + m.w0 * 0.035), Math.min(30, 5 + m.w0 * 0.08));
          gl.uniform1f(SR, Math.min(32, 7 + m.w0 * 0.1)); gl.uniform1f(Sf, Math.min(0.72, 0.62 * s));
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, escena); gl.viewport(0, 0, W * SS, H * SS); recorte(bs, 68, SS);
          cuadro(pc, cc, difusa.tx); gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        var bt = caja([m.data, m.fib]); sumar(bt, 6); if (s > 0) sumar(bs, 68);
        recorte(bt, 6, SS);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
        pintar(m, r, 0);
        gl.disable(gl.SCISSOR_TEST);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT);
      if (sucia[2] > sucia[0]) { gl.enable(gl.SCISSOR_TEST); recorte(sucia, 2, 1); cuadro(pc, cc, grande); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disable(gl.SCISSOR_TEST); }
      gl.enable(gl.BLEND);
    };
  };

  // utilidades compartidas
  var C = window.CINTA_U = {};
  C.clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  C.p = function (t, a, b) { return C.clamp((t - a) / (b - a)); };
  C.out = function (x) { return 1 - Math.pow(1 - x, 4); };
  C.io = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  C.lerp = function (a, b, x) { return a + (b - a) * x; };
  function suave(a, b, x) { x = C.clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function azar(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function ruido(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return azar(i) * (1 - f) + azar(i + 1) * f; }
  // cordón: polilínea convertida en cinta fina que se afina hacia la punta (vértices con el formato de la malla)
  var PASO = 14;
  function cordon(out, pts, ancho, nrm, luz, raiz) {
    var n = pts.length, V = [];
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i];
      var tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty) || 1, punta = Math.max(0, (i - raiz) / (n - 1 - raiz));
      var w = ancho * (1 - .72 * punta) * (raiz && i < raiz ? .2 + .8 * i / raiz : 1) / 2, sx = -ty / l * w, sy = tx / l * w;
      V.push([[p[0] - sx, p[1] - sy, p[2]], [p[0] + sx, p[1] + sy, p[2]], [tx, ty, tz], luz]);
    }
    function v(k, lado) { var q = V[k], P = q[lado]; out.push(P[0], P[1], P[2], nrm[0], nrm[1], nrm[2], q[2][0], q[2][1], q[2][2], 0, lado, 1, q[3], 99); }
    for (i = 0; i < n - 1; i++) { v(i, 0); v(i + 1, 0); v(i, 1); v(i, 1); v(i + 1, 0); v(i + 1, 1); }
  }
  // pocas fibras que saltan en el instante del tijeretazo y desaparecen (u = segundos desde el corte)
  C.sueltas = function (x, y, u) {
    var out = [], q = u / .6;
    if (q >= 1) return { sueltas: new Float32Array(0) };
    for (var i = 0; i < 16; i++) {
      var a = azar(i + 5), b = azar(i + 5.37), c = azar(i + 5.71), pts = [];
      var ang = a * Math.PI * 2, r = 30 + 190 * b * (1 - Math.pow(1 - q, 3));
      var px = x + Math.cos(ang) * r * .7, py = y + (c - .5) * 200 + Math.sin(ang) * r * .5 + 260 * q * q, gi = a * 6 + q * 5 * (c - .5), len = 10 + 34 * b * b;
      for (var k = 0; k <= 8; k++) { var s = k / 8 - .5; pts.push([px + Math.cos(gi + s * (c - .5) * 2) * len * s, py + Math.sin(gi + s * (c - .5) * 2) * len * s, 40]); }
      cordon(out, pts, (.8 + 1.6 * c) * (1 - q * q), [-.2, -.3, .93], 1.05, 0);
    }
    return { sueltas: new Float32Array(out) };
  };

  function pl(x, c, a) { return Math.exp(-(x - c) * (x - c) / (a * a)); }
  function arrugas(v, a, q, d) {
    var t = v + .035 * Math.sin(a * 2 + d) * q;
    var r = pl(t, .2, .06) - 1.15 * pl(t, .34, .05) + .95 * pl(t, .52, .07) - pl(t, .68, .05) + .8 * pl(t, .83, .06);
    return r * (1 - suave(.22, .86, q)) * (.55 + .45 * suave(0, .12, q));
  }
  // moño: una banda continua, dos puntas largas, dos lazos abiertos (se ve la cara interna) y el nudo que los envuelve.
  // e = escala, g = cuánto está armado (0..1), banda = cuánto cruzó la banda.
  C.mono = function (cx, cy, e, g, banda, t, opt) {
    var o = opt || {}, L = [], PI = Math.PI, resp = Math.sin(t * 1.7) * .012, Wd = 150 * e;
    if (banda > 0) {
      var x1 = -90 + 1260 * banda;
      L.push({ w: 112 * e, w0: 112 * e, uo: .31, gl: o.gl, sh: 1, fr1: banda < 1 ? true : 0,
        f: function (s) { var x = -90 + (x1 + 90) * s; return [x, cy + Math.sin(x / 1080 * PI * 2) * 7 + 4, -40]; },
        tw: function (s) { return .1 * Math.sin(s * 9 + 1); } });
    }
    if (g <= 0) return L;
    // el moño crece entero, con su forma ya abierta: nada se aplasta ni se atraviesa mientras se arma
    var k0 = .12 + .88 * g; e *= k0; Wd *= k0;
    // puntas
    [-1, 1].forEach(function (d) {
      var largo = (d < 0 ? 470 : 430) * e * (o.cola || 1), sep = (d < 0 ? 215 : 235) * e;
      var f = function (s) { return [cx + d * (26 * e + sep * Math.pow(s, 1.15) + Math.sin(s * PI * 2.1) * 30 * e * s), cy + 30 * e + largo * s, -10 + 3 * d + 55 * e * Math.sin(s * PI * 1.5) * (1 - s * .4)]; };
      L.push({ w0: Wd * .92, N: 150, uo: d < 0 ? .17 : .63, gl: o.gl, sh: 1, fr1: true, cola: d * 0 + .42,
        w: function (s) { return Wd * .92 * (.34 + .66 * suave(0, .42, s)); },
        f: f, tw: function (s) { return -d * (.16 + .5 * Math.sin(s * PI * 1.25 + resp * 8) * s); },
        ao: function (s) { return .5 + .5 * suave(.02, .3, s); } });
    });
    // lazos: anillo de cinta inclinado; el tramo de adelante muestra el derecho y el de atrás el revés, en sombra
    var al = 58 * PI / 180, ca = Math.cos(al), sa = Math.sin(al);
    [-1, 1].forEach(function (d) {
      var Rx = (d < 0 ? 345 : 330) * e, Ry = 172 * e, gm = (d < 0 ? 13 : 16) * PI / 180 + resp;
      var X = [d * Math.cos(gm), -Math.sin(gm), 0];
      L.push({ w0: Wd, N: 220, M: 90, uo: d < 0 ? .45 : .86, gl: o.gl, sh: 1,
        surf: function (s, v) {
          if (d < 0) v = 1 - v;
          var a = s * 2 * PI, q = (1 - Math.cos(a)) / 2, x = q * Rx;
          var h = Ry * Math.sin(a) * (.14 + .86 * Math.pow(q, .62)) * (Math.sin(a) > 0 ? 1.04 : .96);
          var w = Wd * (.27 + .73 * suave(0, .42, q));
          var cerca = Math.exp(-q / .2), k = (v - .5) * w;
          // cuatro pliegues que nacen del nudo y se abren con el ancho del lazo
          var pliegue = Wd * (.13 * arrugas(v, a, q, d) + .045 * Math.sin(v * PI * 6) * cerca + .018 * Math.sin(a * 5 + v * 4 + d) * suave(.4, .9, q));
          var comba = Math.sin(v * PI) * w * .11 * Math.sin(a * .5 + .3);
          var m = pliegue + comba;
          // normal aproximada del anillo para abultar los pliegues
          var ny = -ca * Math.sin(a), nz = sa * Math.sin(a);
          return [cx + d * 12 * e + X[0] * x + d * m * .35 * Math.cos(a), cy - 8 * e + X[1] * x - ca * h + sa * k + ny * m, 34 * e + sa * h + ca * k + nz * m + 40 * e * q];
        },
        ao: function (s, v) { if (d < 0) v = 1 - v; var a = s * 2 * PI, q = (1 - Math.cos(a)) / 2; return (.46 + .54 * suave(0, .34, q)) * (Math.sin(a) < 0 ? .9 : 1) * (1 + Math.max(-.4, Math.min(.12, .36 * arrugas(v, a, q, d)))); } });
    });
    // nudo: almohadón de tela envuelta; costados y extremos se meten por detrás, sin esquinas a la vista
    var Rk = 70 * e;
    if (Rk > 1) L.push({ w0: Wd * .86, N: 90, M: 80, uo: .72, gl: o.gl, sh: 1,
      surf: function (s, v) {
        var ph = (s - .5) * PI * 1.5, th = (.5 - v) * PI * 1.3, sp = Math.sin(ph), cp = Math.cos(ph);
        var u = v - .5 + .07 * sp;
        var arr = -pl(u, -.2, .06) + .7 * pl(u, -.07, .075) - .9 * pl(u, .1, .055) + .6 * pl(u, .22, .07);
        var ancho = Rk * (.8 + .22 * sp * sp) * (1 - .34 * Math.pow(Math.abs(sp), 4));
        var hondo = Rk * (1.0 + .27 * arr * Math.max(0, cp));
        var st = Math.sin(th), redondo = 1 - .3 * st * st * st * st;
        var x = ancho * st * .98 * (1 + .012 * arr), y = Rk * 1.02 * sp * redondo + st * Rk * .1 + .012 * Rk * arr * sp;
        return [cx + x, cy - 2 * e + y, 92 * e + Math.cos(th) * cp * hondo];
      },
      ao: function (s, v) {
        var ph = (s - .5) * PI * 1.5, th = (.5 - v) * PI * 1.3, u = v - .5 + .07 * Math.sin(ph);
        var valle = pl(u, -.2, .045) + .9 * pl(u, .1, .045);
        return (.5 + .5 * suave(-.1, .75, Math.cos(th) * Math.cos(ph))) * (1 - .42 * valle);
      } });
    return L;
  };
})();
