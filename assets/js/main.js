(function () {
  'use strict';
  var d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };

  /* メニュー */
  var btn = $('.menu'), nav = d.getElementById('nav');
  function menu(open) {
    nav.classList.toggle('is-open', open); d.body.classList.toggle('is-menu', open);
    btn.setAttribute('aria-expanded', String(open)); btn.querySelector('span').textContent = open ? 'とじる' : 'メニュー';
  }
  btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') || e.target === nav) menu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* プレイ動画：大きな再生ボタン */
  var film = $('.film .hole');
  if (film) {
    var mv = film.querySelector('video'); mv.controls = false;
    film.querySelector('.play').addEventListener('click', function () { mv.play(); });
    mv.addEventListener('play', function () { film.classList.add('is-played'); mv.controls = true; });
  }

  /* 見えたら「ふわっ」と出る。背景の動画は、見えている間だけ動かす */
  var pops = $$('.pop'), loops = $$('video[data-src]');
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); seen.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    pops.forEach(function (p) { seen.observe(p); });
    if (!reduce) {
      var run = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.muted = true; var p = v.play(); if (p) p.catch(function () {}); } else if (v.src) v.pause();
        });
      }, { rootMargin: '20% 0px' });
      loops.forEach(function (v) { run.observe(v); });
    }
  } else pops.forEach(function (p) { p.classList.add('on'); });

  /* さかい目などの紙の絵は、ページが開いたあとに先に読んでおく（あとから急に出ないように） */
  addEventListener('load', function () { $$('img[src*="/paper/"], img[src*="/title/"]').forEach(function (i) { i.loading = 'eager'; }); });

  /* 絵を大きく見る */
  var viewer = d.getElementById('viewer'), big = viewer && viewer.querySelector('img');
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.zoom'); if (!b || !viewer || !viewer.showModal) return;
    big.src = b.dataset.full; big.alt = b.querySelector('img').alt; viewer.showModal();
  });
  if (viewer) viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.closest('button')) viewer.close(); });

  /* キービジュアル：マウスにあわせて、紙の層が少しずれる */
  var kv = $('.kv'), hero = $('.hero');
  if (kv && !reduce && matchMedia('(hover: hover)').matches) {
    var wait = false;
    hero.addEventListener('pointermove', function (e) {
      if (wait) return; wait = true;
      requestAnimationFrame(function () { wait = false; kv.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); kv.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3)); });
    }, { passive: true });
  }
  if (hero) {
    var move = function () { d.body.classList.toggle('is-down', hero.getBoundingClientRect().bottom < 90); };
    addEventListener('scroll', move, { passive: true }); addEventListener('resize', move); move();
  } else d.body.classList.add('is-down');

  /* 水面：光の網を2枚ずらして重ねる。さわると波紋がひろがる。動かせないときは CSS の絵のまま */
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = 'precision highp float;uniform sampler2D t;uniform vec2 r;uniform float k,T;uniform vec3 A,B,C;uniform vec3 R[6];' +
    'void main(){vec2 p=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/k;float h=r.y/k;vec2 q=p;float s=0.;' +
    'for(int i=0;i<6;i++){float a=T-R[i].z;if(a>0.&&a<3.5){vec2 v=p-R[i].xy;float l=length(v)+.01;float f=a*170.;float w=sin((l-f)*.13)*smoothstep(70.,0.,abs(l-f+45.))*exp(-a*1.1);q+=v/l*w*9.;s+=w;}}' +
    'vec2 w=vec2(sin(q.y*.010+T*.55)+.5*sin(q.x*.017-T*.4),cos(q.x*.009+T*.5)+.5*sin(q.y*.019+T*.35))*9.;' +
    'float a=texture2D(t,(q+w)/760.+vec2(T*.0055,T*.0040)).r;float b=texture2D(t,(q-w*.8)/900.+vec2(-T*.0045,T*.0060)).g;' +
    'float c=a*.36+min(a*1.15,b*1.3)*.75;float y=clamp(p.y/h,0.,1.);vec3 z=y<.5?mix(A,B,y*2.):mix(B,C,y*2.-1.);' +
    'gl_FragColor=vec4(mix(z,vec3(1.),clamp(c*(.80-.16*y)+s*.22,0.,1.)),1.);}';
  function sea(cv) {
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    function sh(k, s) { var o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var g = gl.createProgram(); gl.attachShader(g, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(g);
    if (!gl.getProgramParameter(g, gl.LINK_STATUS)) return;
    gl.useProgram(g); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(g, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(g, 'a'), 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['r', 'k', 'T', 'A', 'B', 'C', 'R'].forEach(function (n) { U[n] = gl.getUniformLocation(g, n); });
    var box = cv.parentNode, st = getComputedStyle(box), rs = new Float32Array(18), n = 0, on = false, last = 0, t0 = performance.now(), k = 1, ready = false;
    for (var i = 0; i < 6; i++) rs[i * 3 + 2] = -99;
    function col(v) { var s = st.getPropertyValue(v).trim(); return [1, 3, 5].map(function (j) { return parseInt(s.substr(j, 2), 16) / 255; }); }
    gl.uniform3fv(U.A, col('--s1')); gl.uniform3fv(U.B, col('--s2')); gl.uniform3fv(U.C, col('--s3'));
    function size() {
      var w = box.clientWidth, h = box.clientHeight; k = Math.min(1, Math.sqrt(1500000 / (w * h)), 4000 / h);
      cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.k, k); if (ready) draw();
    }
    function now() { return (performance.now() - t0) / 1000 + 20; }
    function draw() { gl.uniform1f(U.T, now()); gl.uniform3fv(U.R, rs); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function tick(t) { if (!on) return; if (t - last > 30) { last = t; draw(); } requestAnimationFrame(tick); }
    function drop(x, y) { rs[n * 3] = x; rs[n * 3 + 1] = y; rs[n * 3 + 2] = now(); n = (n + 1) % 6; }
    var im = new Image();
    im.onload = function () {
      try { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch (e) { return; }
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      ready = true; size(); cv.classList.add('on');
      if (window.ResizeObserver) new ResizeObserver(size).observe(box); else addEventListener('resize', size);
      if (reduce) return;
      new IntersectionObserver(function (e) { var v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(tick); } on = v; }).observe(box);
      var lx = 0, ly = 0;
      box.addEventListener('pointerdown', function (e) { var b = box.getBoundingClientRect(); drop(e.clientX - b.left, e.clientY - b.top); }, { passive: true });
      box.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - lx, e.clientY - ly) < 170) return; lx = e.clientX; ly = e.clientY; var b = box.getBoundingClientRect(); drop(lx - b.left, ly - b.top); }, { passive: true });
    };
    cv.addEventListener('webglcontextlost', function () { on = false; cv.classList.remove('on'); });
    im.src = 'assets/img/paper/light.webp';
  }
  $$('.sea').forEach(sea);
})();
