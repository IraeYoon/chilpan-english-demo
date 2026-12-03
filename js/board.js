/*
 * 칠판 장면 (board.js)
 * 칠판, 분필, 분필 소리, 카메라를 맡는다.
 * 나중에 "선생님 장면"을 옆에 끼워 넣을 수 있도록 칠판을 장면 하나로 떼어 만들었다.
 *
 * 칠판 안의 좌표는 항상 가로 1600, 세로 900이다. 화면 크기가 달라도 수업 내용은 이 좌표로만 적는다.
 */
(function () {
  'use strict';

  var BW = 1600, BH = 900;   // 칠판 좌표
  var INK = 2;               // 가까이 잡아도 글씨가 흐려지지 않게 2배로 그려 둔다
  var FRAME = 26;            // 나무 테두리 두께

  // 느낌을 조절하는 손잡이 두 개. 1이 처음 만든 값이다.
  var WRITE_SPEED = 1.5;     // 판서 속도. 키우면 빨라진다
  var CHALK_VOLUME = 0.4;    // 분필 소리 크기. 줄이면 작아진다
  // 휴대폰 스피커는 작아서 같은 크기로는 거의 안 들린다. 손가락으로 쓰는 기기에서는 키운다.
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) CHALK_VOLUME = 1.2;

  var COLORS = { white: '#f4f2ea', yellow: '#f7dc6f', pink: '#f5a9bc', sky: '#a5d8f5' };

  function Board(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');

    this.bg = document.createElement('canvas');
    this.bg.width = BW; this.bg.height = BH;
    this.ink = document.createElement('canvas');
    this.ink.width = BW * INK; this.ink.height = BH * INK;
    this.inkCtx = this.ink.getContext('2d');
    this.inkCtx.scale(INK, INK);

    this.items = {};                                   // 칠판에 쓴 글 (이름으로 찾는다)
    this.log = [];                                     // 다 쓴 획의 기록 (칠판을 되돌릴 때 쓴다)
    this.cam = { x: BW / 2, y: BH / 2, w: BW, h: BH };  // 카메라가 잡고 있는 네모
    this.tip = null;                                   // 분필 끝의 위치
    this.task = null;                                  // 지금 하고 있는 움직임
    this.runId = 0;                                    // 멈춤 신호용 번호
    this.muted = false;
    this.audio = null;

    this.paintBackground();
    var self = this;
    window.addEventListener('resize', function () { self.resize(); });
    this.resize();
    this.last = performance.now();
    requestAnimationFrame(function loop(now) {
      // 느린 기기에서도 수업 속도가 느려지지 않게, 밀린 시간을 잘게 나눠 따라잡는다.
      var left = Math.min(0.3, (now - self.last) / 1000);
      self.last = now;
      while (left > 0) {
        var dt = Math.min(0.04, left);
        left -= dt;
        if (self.task) self.task(dt);
      }
      self.render();
      requestAnimationFrame(loop);
    });
  }

  Board.W = BW; Board.H = BH;

  // ---------- 칠판 바탕 ----------
  Board.prototype.paintBackground = function () {
    var c = this.bg.getContext('2d');
    // 나무 테두리
    c.fillStyle = '#5d4027';
    c.fillRect(0, 0, BW, BH);
    c.fillStyle = 'rgba(255,255,255,0.06)';
    c.fillRect(0, 0, BW, 5);
    // 초록 판
    var gr = c.createLinearGradient(0, 0, BW, BH);
    gr.addColorStop(0, '#2f6149');
    gr.addColorStop(0.5, '#2a5843');
    gr.addColorStop(1, '#25503c');
    c.fillStyle = gr;
    c.fillRect(FRAME, FRAME, BW - FRAME * 2, BH - FRAME * 2);
    // 깔끔한 칠판 (지우개 자국은 2026-12-04 이래님 의견으로 뺐다)
    c.save();
    // 가장자리를 아주 살짝만 어둡게
    var vg = c.createRadialGradient(BW / 2, BH / 2, BH * 0.35, BW / 2, BH / 2, BW * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.14)');
    c.fillStyle = vg;
    c.fillRect(FRAME, FRAME, BW - FRAME * 2, BH - FRAME * 2);
    c.restore();
    // 테두리 안쪽 그림자
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineWidth = 3;
    c.strokeRect(FRAME, FRAME, BW - FRAME * 2, BH - FRAME * 2);
  };

  Board.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.round(this.cv.clientWidth * dpr);
    this.cv.height = Math.round(this.cv.clientHeight * dpr);
  };

  // ---------- 화면에 그리기 (카메라) ----------
  Board.prototype.render = function () {
    var c = this.ctx, vw = this.cv.width, vh = this.cv.height;
    if (!vw || !vh) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#171a19';
    c.fillRect(0, 0, vw, vh);
    var s = Math.min(vw / this.cam.w, vh / this.cam.h);
    var visW = vw / s, visH = vh / s;
    // 카메라가 칠판 밖을 비추지 않게 한다
    var cx = visW >= BW ? BW / 2 : Math.max(visW / 2, Math.min(BW - visW / 2, this.cam.x));
    var cy = visH >= BH ? BH / 2 : Math.max(visH / 2, Math.min(BH - visH / 2, this.cam.y));
    c.setTransform(s, 0, 0, s, vw / 2 - cx * s, vh / 2 - cy * s);
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.bg, 0, 0, BW, BH);
    c.drawImage(this.ink, 0, 0, BW, BH);
    if (this.tip) {
      // 분필 한 토막
      c.save();
      c.translate(this.tip.x, this.tip.y);
      c.rotate(-0.95);
      c.shadowColor = 'rgba(0,0,0,0.45)';
      c.shadowBlur = 8; c.shadowOffsetX = 3; c.shadowOffsetY = 5;
      c.fillStyle = this.tip.color;
      var L = this.tip.len, T = this.tip.thick;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(T * 0.6, -T / 2);
      c.lineTo(L, -T / 2);
      c.lineTo(L, T / 2);
      c.lineTo(T * 0.6, T / 2);
      c.closePath();
      c.fill();
      c.restore();
    }
  };

  // ---------- 움직임 한 가지를 끝날 때까지 돌리기 ----------
  // step(dt)가 true를 돌려주면 끝난 것이다. stop()을 부르면 바로 끝난다.
  Board.prototype.run = function (step) {
    var self = this, my = this.runId;
    return new Promise(function (resolve) {
      self.task = function (dt) {
        if (my !== self.runId || step(dt)) {
          self.task = null;
          resolve(my === self.runId);
        }
      };
    });
  };

  Board.prototype.wait = function (ms) {
    var left = ms / 1000;
    return this.run(function (dt) { left -= dt; return left <= 0; });
  };

  // 하던 것을 모두 멈춘다. (다음 단계의 "끼어들기"에서 쓴다)
  Board.prototype.stop = function () {
    this.runId++;
    if (this.task) this.task(0);
    this.sound(false);
    this.tip = null;
  };

  Board.prototype.clear = function () {
    this.inkCtx.clearRect(0, 0, BW, BH);
    this.items = {};
    this.log = [];
    this.tip = null;
  };

  // ---------- 칠판 되돌리기 ----------
  // 사진을 찍어 두듯 지금 칠판의 상태를 기억해 둔다. (끼어들기 뒤에 수업으로 돌아올 때 쓴다)
  Board.prototype.snapshot = function () {
    var items = {};
    for (var k in this.items) items[k] = this.items[k];
    return { ops: this.log.slice(), items: items };
  };

  // 기억해 둔 상태로 칠판을 한 번에 되돌린다. 분필이 움직이지 않고 바로 써진다.
  Board.prototype.restore = function (snap) {
    this.clear();
    for (var k in snap.items) this.items[k] = snap.items[k];
    this.log = snap.ops.slice();
    for (var i = 0; i < this.log.length; i++) {
      var op = this.log[i];
      var color = COLORS[op.color] || COLORS.white;
      var lw = Math.max(2.6, op.size * 0.062);
      for (var s = 0; s < op.strokes.length; s++) {
        var pts = op.strokes[s];
        for (var p = 0; p < pts.length; p++) this.dab(pts[p][0], pts[p][1], lw, color);
      }
    }
  };

  // ---------- 카메라 ----------
  // rect = {x0, y0, x1, y1}. 'wide'는 칠판 전체.
  Board.prototype.shot = function (rect, ms) {
    var to;
    if (rect === 'wide') to = { x: BW / 2, y: BH / 2, w: BW, h: BH };
    else {
      var w = Math.max(rect.x1 - rect.x0, 420), h = Math.max(rect.y1 - rect.y0, 200);
      to = { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2, w: Math.min(w, BW), h: Math.min(h, BH) };
    }
    var from = { x: this.cam.x, y: this.cam.y, w: this.cam.w, h: this.cam.h };
    var cam = this.cam, t = 0, dur = (ms === undefined ? 1100 : ms) / 1000;
    if (dur <= 0) { cam.x = to.x; cam.y = to.y; cam.w = to.w; cam.h = to.h; return Promise.resolve(true); }
    return this.run(function (dt) {
      t = Math.min(1, t + dt / dur);
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // 부드럽게 출발하고 부드럽게 멈춘다
      cam.x = from.x + (to.x - from.x) * e;
      cam.y = from.y + (to.y - from.y) * e;
      cam.w = from.w + (to.w - from.w) * e;
      cam.h = from.h + (to.h - from.h) * e;
      return t >= 1;
    });
  };

  // ---------- 분필 자국 ----------
  Board.prototype.dab = function (x, y, lw, color) {
    var c = this.inkCtx;
    if (Math.random() < 0.05) return; // 가끔 건너뛰어 분필의 거친 느낌을 낸다
    c.fillStyle = color;
    c.globalAlpha = 0.3 + Math.random() * 0.3;
    c.beginPath();
    c.arc(x + (Math.random() - 0.5) * lw * 0.25, y + (Math.random() - 0.5) * lw * 0.25, lw * (0.4 + Math.random() * 0.14), 0, 6.3);
    c.fill();
    for (var i = 0; i < 2; i++) {
      c.globalAlpha = 0.2 + Math.random() * 0.4;
      var g = lw * 0.24;
      c.fillRect(x + (Math.random() - 0.5) * lw * 1.15, y + (Math.random() - 0.5) * lw * 1.15, g, g);
    }
    c.globalAlpha = 1;
  };

  // 획 여러 개를 순서대로 쓴다. 분필 끝이 길을 따라가며 자국을 남긴다.
  Board.prototype.trace = function (strokes, size, colorName) {
    var self = this;
    var color = COLORS[colorName] || COLORS.white;
    var lw = Math.max(2.6, size * 0.062);
    var speed = Math.max(260, Math.min(760, size * 7.5)) * WRITE_SPEED; // 1초에 가는 거리
    var si = 0, pi = 0, lift = null, pause = 0;
    if (!strokes.length) return Promise.resolve(true);
    var tipBase = { color: color, len: Math.max(34, size * 0.55), thick: Math.max(9, size * 0.13) };

    function startLift(to) {
      var from = self.tip ? [self.tip.x, self.tip.y] : [to[0] - 30, to[1] - 40];
      var d = Math.hypot(to[0] - from[0], to[1] - from[1]);
      lift = { from: from, to: to, t: 0, dur: 0.07 / WRITE_SPEED + d / (speed * 3.2) };
      self.sound(false);
    }
    startLift(strokes[0][0]);

    return this.run(function (dt) {
      if (pause > 0) { pause -= dt; return false; }
      if (lift) {
        // 분필을 떼고 다음 획의 시작점으로 옮긴다
        lift.t = Math.min(1, lift.t + dt / lift.dur);
        self.tip = { x: lift.from[0] + (lift.to[0] - lift.from[0]) * lift.t, y: lift.from[1] + (lift.to[1] - lift.from[1]) * lift.t, color: tipBase.color, len: tipBase.len, thick: tipBase.thick };
        if (lift.t >= 1) { lift = null; self.sound(true); }
        return false;
      }
      var pts = strokes[si];
      var n = speed * (0.85 + Math.random() * 0.3) * dt / 1.5; // 점 간격이 1.5
      var end = Math.min(pts.length - 1, pi + n);
      for (var k = Math.ceil(pi); k <= Math.floor(end); k++) self.dab(pts[k][0], pts[k][1], lw, color);
      pi = end;
      var p = pts[Math.floor(pi)];
      self.tip = { x: p[0], y: p[1], color: tipBase.color, len: tipBase.len, thick: tipBase.thick };
      if (pi >= pts.length - 1) {
        si++; pi = 0;
        if (si >= strokes.length) {
          self.sound(false);
          self.log.push({ strokes: strokes, size: size, color: colorName });
          return true;
        }
        startLift(strokes[si][0]);
      }
      return false;
    });
  };

  // ---------- 글쓰기 ----------
  // 먼저 자리를 잡아 두고(plan), 그다음에 쓴다(draw). 자리를 먼저 알아야 카메라가 미리 가 있을 수 있다.
  Board.prototype.plan = function (id, text, x, y, size, color) {
    var it = window.Chalk.layout(text, x, y, size);
    it.color = color || 'white';
    this.items[id] = it;
    return it;
  };

  Board.prototype.draw = function (id) {
    var it = this.items[id];
    return this.trace(it.strokes, it.size, it.color);
  };

  // 글의 일부분이 칠판 어디에 있는지 알려 준다. part를 안 주면 글 전체.
  Board.prototype.rangeOf = function (id, part) {
    var it = this.items[id];
    if (!it) return null;
    var a = 0, b = it.text.length;
    if (part) {
      a = it.text.indexOf(part);
      if (a < 0) return null;
      b = a + part.length;
    }
    return { x0: it.chars[a].x0, x1: it.chars[b - 1].x1, y0: it.y0, y1: it.y1, size: it.size };
  };

  Board.prototype.underline = function (id, part, color) {
    var r = this.rangeOf(id, part);
    if (!r) return Promise.resolve(true);
    var y = r.y0 + r.size * 1.08;
    var pts = window.Chalk.pen([[r.x0 + 2, y], [r.x1 - 4, y + (Math.random() - 0.5) * 6]], r.size);
    return this.trace([pts], r.size, color);
  };

  Board.prototype.box = function (id, part, color) {
    var r = this.rangeOf(id, part);
    if (!r) return Promise.resolve(true);
    var p = r.size * 0.16;
    var x0 = r.x0 - p, x1 = r.x1 + p * 0.4, y0 = r.y0 - p * 0.2, y1 = r.y0 + r.size * 1.08 + p * 0.4;
    var pts = window.Chalk.pen([[x0, y0], [x1, y0 + 3], [x1 + 2, y1], [x0 - 2, y1 - 3], [x0, y0 - 4]], r.size);
    return this.trace([pts], r.size, color);
  };

  // ---------- 분필 소리 ----------
  // 녹음 파일 없이 "쉬이익" 하는 잡음을 만들어 분필이 닿아 있는 동안만 들려준다.
  Board.prototype.initSound = function () {
    if (this.audio) { if (this.audio.ac.state === 'suspended') this.audio.ac.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ac = new AC();
    var buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource();
    src.buffer = buf; src.loop = true;
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 0.7;
    var hp = ac.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 1500;
    var gain = ac.createGain();
    gain.gain.value = 0;
    src.connect(bp); bp.connect(hp); hp.connect(gain); gain.connect(ac.destination);
    src.start();
    if (ac.state === 'suspended') ac.resume(); // 휴대폰은 멈춘 채로 만들어지기도 한다
    this.audio = { ac: ac, gain: gain, bp: bp, on: false };
  };

  Board.prototype.sound = function (on) {
    var a = this.audio;
    if (!a || a.on === on) return;
    a.on = on;
    var t = a.ac.currentTime;
    a.gain.gain.cancelScheduledValues(t);
    if (on && !this.muted) {
      a.bp.frequency.setValueAtTime(2900 + Math.random() * 1200, t);
      a.gain.gain.setTargetAtTime(0.2 * CHALK_VOLUME, t, 0.004);                                   // 분필이 닿는 "톡"
      a.gain.gain.setTargetAtTime((0.07 + Math.random() * 0.04) * CHALK_VOLUME, t + 0.03, 0.03); // 긋는 소리
    } else {
      a.gain.gain.setTargetAtTime(0, t, 0.015);
    }
  };

  // 소리 장치를 잠깐 쉬게 하거나 다시 깨운다. (마이크로 듣는 동안 쓴다)
  Board.prototype.pauseSound = function (pause) {
    if (!this.audio) return;
    try { if (pause) this.audio.ac.suspend(); else this.audio.ac.resume(); } catch (e) {}
  };

  Board.prototype.setMuted = function (m) {
    this.muted = m;
    if (m && this.audio) { this.audio.on = true; this.sound(false); }
  };

  window.Board = Board;
})();
