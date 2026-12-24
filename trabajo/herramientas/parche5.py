import io
p='compositions/reel.js'; s=io.open(p,encoding='utf-8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
a=s.index("  var estela = [];"); b=s.index("\n",a)
s=s[:a]+"""  // estela corta: una sola forma que se afina y se desvanece (desenfoque de movimiento, sin cuentas)
  var grad = mk('linearGradient', { id: 'gest', gradientUnits: 'userSpaceOnUse' });
  [[0, .75], [1, 0]].forEach(function (g) { var st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', g[0]); st.setAttribute('stop-color', '#ff3b1f'); st.setAttribute('stop-opacity', g[1]); grad.appendChild(st); });
  var estela = mk('path', { fill: 'url(#gest)', opacity: 0 }); estela.style.filter = 'blur(2.5px)';"""+s[b:]
a=s.index("    estela.forEach(function (l, i) {"); b=s.index("    pto.setAttribute('cx'",a)
s=s[:a]+"""    var izq = [], der = [], cola = c;
    for (var i = 0; i <= 16; i++) {
      var tt = t - i * .0038, a = viaje(tt), a2 = viaje(tt - .002), dx = a[0] - a2[0], dy = a[1] - a2[1], n = Math.hypot(dx, dy) || 1, an = 11 * (1 - i / 16);
      izq.push((a[0] - dy / n * an).toFixed(1) + ' ' + (a[1] + dx / n * an).toFixed(1)); der.unshift((a[0] + dy / n * an).toFixed(1) + ' ' + (a[1] - dx / n * an).toFixed(1)); cola = a;
    }
    var largo = Math.hypot(c[0] - cola[0], c[1] - cola[1]);
    estela.setAttribute('d', 'M' + izq.concat(der).join('L') + 'Z'); grad.setAttribute('x1', c[0]); grad.setAttribute('y1', c[1]); grad.setAttribute('x2', cola[0]); grad.setAttribute('y2', cola[1]);
    estela.style.opacity = t > VA && largo > 4 ? 1 : 0;
"""+s[b:]
rep("anillo.setAttribute('r', 25 + golpe * 22)","anillo.setAttribute('r', 25 + golpe * 6)")
rep("halo.setAttribute('r', 50 + 16 * sm(LL - .1, LL, t) + golpe * 60","halo.setAttribute('r', 36 + 30 * sm(LL - .1, LL, t) + golpe * 40")
io.open(p,'w',encoding='utf-8',newline='').write(s)
