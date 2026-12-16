/* ==========================================================================
   ZenyTrade, canvas candlestick chart
   Colours are read from the active theme, so light/dark just works.
   With the API connected, live() loads the server's price history and push()
   adds each new price; without it the chart runs its own random walk.
   ========================================================================== */
(function (global) {
  'use strict';

  var instances = [];
  var STEP_PX = 23;         /* width per candle on a wide chart: big, readable bars like ZenyTrade's */

  function themeColors(el) {
    var cs = getComputedStyle(el || document.documentElement);
    function v(name, fallback) {
      var out = cs.getPropertyValue(name).trim();
      return out || fallback;
    }
    return {
      grid: v('--chart-grid', '#EDEBE6'),
      axis: v('--chart-axis', '#93928C'),
      up:   v('--up', '#00A861'),
      down: v('--down', '#E0413F'),
      line: v('--chart-line', '#00994F'),
      fill: v('--chart-fill', 'rgba(28,28,28,.06)'),
      on:   v('--panel', '#FFFFFF')
    };
  }

  function rnd(seed) {
    var s = seed || 1;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  function generate(n, start, vol, seed) {
    var r = rnd(seed), out = [], price = start;
    for (var i = 0; i < n; i++) {
      var open = price;
      var close = Math.max(0.0001, open + (r() - 0.48) * vol);
      var wick = vol * (0.35 + r() * 0.9);
      out.push({ o: open, c: close, h: Math.max(open, close) + wick * r(), l: Math.min(open, close) - wick * r() });
      price = close;
    }
    return out;
  }

  function fmt(v) {
    if (v >= 1000) return v.toFixed(2);
    if (v >= 10)   return v.toFixed(3);
    return v.toFixed(5);
  }

  function Chart(canvas, opts) {
    opts = opts || {};
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.count = opts.count || 720;        /* candles kept in memory: enough to fill a wide monitor */
    this.defaultView = opts.view || 12;    /* candles drawn on a phone-sized chart */
    this.view = this.defaultView;          /* candles actually drawn */
    this.zoomK = 1;                        /* the user's zoom, relative to what fits the width */
    this.minView = 6;
    this.vol = opts.vol || 0.0018;
    this.data = generate(this.count, opts.start || 1.0865, this.vol, opts.seed || 7);
    this.barSec = opts.barSec || 5;
    this._simBarStartedAt = Date.now();
    this.onZoom = opts.onZoom || function () {};
    this.padR = opts.padR === undefined ? 58 : opts.padR;
    this.padB = opts.padB === undefined ? 22 : opts.padB;
    this.padT = 14;
    this.onPrice = opts.onPrice || function () {};
    this.C = themeColors(canvas);
    this.type = opts.type || 'candle';     /* 'candle' or 'line' */
    this.smas = [];                        /* moving-average overlays */

    this.resize();
    this._gestures();
    var self = this;
    this._ro = new ResizeObserver(function () { self.resize(); self.draw(); });
    this._ro.observe(canvas.parentElement || canvas);
    this.draw();
    this._ms = opts.interval || 1100;
    this.start(this._ms);
    instances.push(this);
  }

  Chart.prototype.retheme = function () { this.C = themeColors(this.cv); this.draw(); };

  Chart.prototype.visible = function () { return this.data.slice(-this.view); };

  Chart.prototype.setType = function (t) { this.type = t; this.draw(); };
  Chart.prototype.setSmas = function (list) { this.smas = list || []; this.draw(); };
  Chart.prototype.setBarSec = function (seconds) {
    seconds = Number(seconds);
    if (!isFinite(seconds) || seconds < 1) return;
    this.barSec = seconds;
    if (!this.liveMode) {
      var last = this.data[this.data.length - 1];
      if (last) {
        this.data.push({ o: last.c, c: last.c, h: last.c, l: last.c });
        if (this.data.length > this.count) this.data.shift();
      }
      this._simBarStartedAt = Date.now();
      this.draw();
    }
  };

  /* dir > 0 zooms in (fewer, wider candles), dir < 0 zooms out */
  Chart.prototype.zoom = function (dir) {
    this.setView(dir > 0 ? this.view * 0.75 : this.view / 0.75);
  };

  /* How many candles fit the width at the density a phone shows: a wider
     chart draws more candles instead of spreading the same 72 far apart. */
  Chart.prototype.fitView = function () {
    var plotW = (this.w || 0) - this.padR;
    return Math.max(this.defaultView, Math.round(plotW / STEP_PX));
  };

  Chart.prototype.setView = function (n) {
    var next = Math.max(this.minView, Math.min(this.data.length, Math.round(n)));
    if (next === this.view) return;
    this.view = next;
    this.zoomK = next / this.fitView();
    this.draw();
    this.onZoom(this.view, this.view <= this.minView, this.view >= this.data.length);
  };

  /* Pinching or scrolling on the chart zooms the chart, not the page: the
     browser's own zoom is stopped here and the gesture changes the number
     of candles drawn instead. One finger still scrolls the page (touch-action
     in styles.css lets panning through and keeps pinch for us). */
  Chart.prototype._gestures = function () {
    var self = this, cv = this.cv, wheel = 0, pinch = null;

    /* a mouse wheel, or a trackpad pinch, which browsers send as ctrl + wheel */
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      wheel += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;      /* lines to pixels */
      var step = e.ctrlKey ? 12 : 60;                             /* pinches arrive in small steps */
      if (Math.abs(wheel) < step) return;
      self.setView(self.view * Math.pow(1.12, wheel / step));     /* down/apart zooms out, up/together in */
      wheel = 0;
    }, { passive: false });

    function gap(ts) { return Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) || 1; }
    cv.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) pinch = { d: gap(e.touches), view: self.view };
    }, { passive: true });
    cv.addEventListener('touchmove', function (e) {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      self.setView(pinch.view * pinch.d / gap(e.touches));       /* fingers apart: fewer, wider candles */
    }, { passive: false });
    cv.addEventListener('touchend', function (e) { if (e.touches.length < 2) pinch = null; });
    cv.addEventListener('touchcancel', function () { pinch = null; });

    /* Safari's own pinch events, which would otherwise zoom the page */
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (k) {
      cv.addEventListener(k, function (e) { e.preventDefault(); }, { passive: false });
    });
  };

  Chart.prototype.resize = function () {
    var dpr = window.devicePixelRatio || 1;
    var r = this.cv.getBoundingClientRect();
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.round(r.width * dpr);
    this.cv.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var fit = Math.round(this.fitView() * this.zoomK);
    this.view = Math.max(this.minView, fit);
  };

  Chart.prototype.range = function () {
    var d = this.visible();
    var hi = -Infinity, lo = Infinity;
    for (var i = 0; i < d.length; i++) {
      if (d[i].h > hi) hi = d[i].h;
      if (d[i].l < lo) lo = d[i].l;
    }
    var pad = (hi - lo) * 0.12 || 0.001;
    return { hi: hi + pad, lo: lo - pad };
  };

  Chart.prototype.draw = function () {
    var ctx = this.ctx, w = this.w, h = this.h, C = this.C;
    if (!w || !h) return;
    var plotW = w - this.padR, plotH = h - this.padB - this.padT;
    var rg = this.range(), span = rg.hi - rg.lo;
    var self = this;
    var y = function (p) { return self.padT + (rg.hi - p) / span * plotH; };

    ctx.clearRect(0, 0, w, h);
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;

    for (var g = 0; g <= 5; g++) {
      var gy = this.padT + (plotH / 5) * g;
      ctx.strokeStyle = C.grid;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(gy) + 0.5);
      ctx.lineTo(plotW, Math.round(gy) + 0.5);
      ctx.stroke();
      ctx.fillStyle = C.axis;
      ctx.textAlign = 'left';
      ctx.fillText(fmt(rg.hi - (span / 5) * g), plotW + 9, gy);
    }

    var slots = 6, now = Date.now();
    ctx.textAlign = 'center';
    for (var v = 1; v < slots; v++) {
      var vx = Math.round((plotW / slots) * v) + 0.5;
      ctx.strokeStyle = C.grid;
      ctx.beginPath();
      ctx.moveTo(vx, this.padT);
      ctx.lineTo(vx, this.padT + plotH);
      ctx.stroke();
      var t = new Date(now - (slots - v) * 9 * 60000);
      ctx.fillStyle = C.axis;
      ctx.fillText(('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2), vx, h - this.padB / 2);
    }

    var series = this.visible();
    var step = plotW / series.length;
    var bw = Math.max(2, Math.min(40, step * 0.76));

    if (this.type === 'line') {
      /* one colour for the whole line, the way every real platform draws it.
         Red or green belongs to a single candle, not to a run of them. */
      var path = new Path2D();
      for (var li = 0; li < series.length; li++) {
        var lx = step * li + step / 2, lyy = y(series[li].c);
        li ? path.lineTo(lx, lyy) : path.moveTo(lx, lyy);
      }

      /* the area under it, a flat wash the skyline still shows through */
      var area = new Path2D(path);
      area.lineTo(step * (series.length - 1) + step / 2, this.padT + plotH);
      area.lineTo(step / 2, this.padT + plotH);
      area.closePath();
      ctx.fillStyle = C.fill;
      ctx.fill(area);

      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.stroke(path);
      ctx.lineWidth = 1;
    } else {
      for (var i = 0; i < series.length; i++) {
        var d = series[i];
        var cx = Math.round(step * i + step / 2);
        ctx.strokeStyle = ctx.fillStyle = d.c >= d.o ? C.up : C.down;
        ctx.beginPath();
        ctx.moveTo(cx + 0.5, y(d.h));
        ctx.lineTo(cx + 0.5, y(d.l));
        ctx.stroke();
        var top = y(Math.max(d.o, d.c));
        var bh = Math.max(1, Math.abs(y(d.o) - y(d.c)));
        ctx.fillRect(Math.round(cx - bw / 2), Math.round(top), Math.round(bw), Math.round(bh));
      }
    }

    /* moving averages ride over whichever mark type is showing */
    this.smas.forEach(function (sma) {
      var pts = [];
      for (var i = sma.period - 1; i < series.length; i++) {
        var sum = 0;
        for (var k = i + 1 - sma.period; k <= i; k++) sum += series[k].c;
        pts.push([step * i + step / 2, y(sum / sma.period)]);
      }
      if (pts.length < 2) return;
      ctx.strokeStyle = sma.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (var j = 0; j < pts.length; j++) {
        j ? ctx.lineTo(pts[j][0], pts[j][1]) : ctx.moveTo(pts[j][0], pts[j][1]);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    });

    var last = this.data[this.data.length - 1];
    var ly = Math.round(y(last.c)) + 0.5;
    var col = last.c >= last.o ? C.up : C.down;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(plotW, ly);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = col;
    ctx.fillRect(plotW + 4, ly - 10, this.padR - 6, 20);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(fmt(last.c), plotW + 9, ly);
  };

  Chart.prototype.tick = function () {
    var last = this.data[this.data.length - 1];
    last.c = Math.max(0.0001, last.c + (Math.random() - 0.5) * this.vol * 0.9);
    last.h = Math.max(last.h, last.c);
    last.l = Math.min(last.l, last.c);
    var barMs = this.barSec * 1000;
    var elapsedBars = Math.floor((Date.now() - this._simBarStartedAt) / barMs);
    for (var i = 0; i < elapsedBars; i++) {
      this.data.push({ o: last.c, c: last.c, h: last.c, l: last.c });
      if (this.data.length > this.count) this.data.shift();
    }
    if (elapsedBars > 0) this._simBarStartedAt += elapsedBars * barMs;
    this.draw();
    this.onPrice(last.c, last.c >= last.o);
  };

  Chart.prototype.start = function (ms) {
    var self = this;
    this.stop();
    this._t = setInterval(function () { self.tick(); }, ms);
  };
  Chart.prototype.stop = function () { clearInterval(this._t); };

  Chart.prototype.reseed = function (o) {
    this.liveMode = false;
    this.vol = o.vol || this.vol;
    this.data = generate(this.count, o.start, this.vol, o.seed || Math.random() * 999);
    this._simBarStartedAt = Date.now();
    this.start(this._ms);
    this.draw();
  };

  /* ------------------------------------------------------- live prices -- */
  /* points: [[epoch seconds, price], ...] from the server, oldest first.
     Each candle covers barSec seconds of them. */
  Chart.prototype.live = function (points, barSec) {
    this.stop();
    this.liveMode = true;
    this.barSec = barSec || 5;
    this.data = [];
    for (var i = 0; i < points.length; i++) this._add(points[i][0], points[i][1]);
    this.draw();
    var last = this.data[this.data.length - 1];
    if (last) this.onPrice(last.c, last.c >= last.o);
  };

  Chart.prototype._add = function (t, p) {
    var b = Math.floor(t / this.barSec), last = this.data[this.data.length - 1];
    if (last && last.b === b) {
      last.c = p; last.h = Math.max(last.h, p); last.l = Math.min(last.l, p);
    } else if (!last || b > last.b) {
      this.data.push({ b: b, o: last ? last.c : p, c: p, h: Math.max(p, last ? last.c : p), l: Math.min(p, last ? last.c : p) });
      if (this.data.length > this.count) this.data.shift();
    }
  };

  Chart.prototype.push = function (t, p) {
    if (!this.liveMode) return;
    this._add(t, p);
    this.draw();
    var last = this.data[this.data.length - 1];
    this.onPrice(last.c, last.c >= last.o);
  };

  /* --------------------------------------------------------- sparkline -- */
  function sparkline(canvas, seed, rising) {
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var r = canvas.getBoundingClientRect();
    var w = r.width || 78, h = r.height || 28;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var C = themeColors(canvas);
    var pts = generate(26, 100, 2.2, seed).map(function (d) { return d.c; });
    var hi = Math.max.apply(null, pts), lo = Math.min.apply(null, pts);
    var span = (hi - lo) || 1;
    ctx.strokeStyle = rising ? C.up : C.down;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var x = (w / (pts.length - 1)) * i;
      var yy = h - 3 - ((p - lo) / span) * (h - 6);
      i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    });
    ctx.stroke();
  }

  /* app.js calls this after a theme switch */
  global.orbisChartTheme = function () {
    instances.forEach(function (c) { c.retheme(); });
    if (global.OrbisData) global.OrbisData.drawSparklines();
  };

  global.OrbisChart = {
    create: function (canvas, opts) { return new Chart(canvas, opts); },
    sparkline: sparkline,
    generate: generate,
    fmt: fmt
  };
})(window);
