/*
 * 수업 진행 (main.js)
 * 대본(lesson.js)과 질문 답(questions.js)을 한 장면씩 읽어서 칠판(board.js)에게 시킨다.
 * 학생이 끼어들면 하던 것을 멈추고, 질문의 답을 보여 준 뒤, 끊긴 장면으로 돌아온다.
 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var board = new window.Board($('board'));
  var caption = $('caption');
  var captionText = $('captionText');
  var startScreen = $('start');
  var replayBtn = $('replayBtn');
  var backBtn = $('backBtn');
  var askBtn = $('askBtn');
  var muteBtn = $('muteBtn');
  var voiceBtn = $('voiceBtn');
  var panel = $('panel');
  var chips = $('chips');
  var askForm = $('askForm');
  var askInput = $('askInput');
  var panelMsg = $('panelMsg');

  var session = 0;       // 멈춤 신호용 번호. 바뀌면 예전에 하던 진행은 스스로 그만둔다.
  var cur = null;        // 지금 하고 있는 것: { kind, steps, i, snap }
  var lessonMark = null; // 수업에서 끊긴 자리: { i, snap }
  var EMPTY = { ops: [], items: {} };

  // ---------- 선생님 목소리 (임시) ----------
  // 지금은 브라우저에 들어 있는 무료 읽기 목소리를 쓴다. 돈이 들지 않지만 기기마다 목소리가 다르다.
  // 자연스러운 전용 목소리는 공정표 단계 7에서 이래님 확인 후 붙인다.
  var synth = window.speechSynthesis;
  var voiceOn = true;
  var voice = null;
  var speaking = null; // 지금 하는 말이 끝나면 풀리는 약속

  function pickVoice() {
    if (!synth) return;
    var list = synth.getVoices().filter(function (v) { return /^ko/i.test(v.lang); });
    if (!list.length) return;
    // 이름에 Natural이나 Online이 들어간 목소리가 훨씬 자연스럽다 (엣지 브라우저에 있다).
    function score(v) { return (/natural/i.test(v.name) ? 4 : 0) + (/online/i.test(v.name) ? 2 : 0) + (/google/i.test(v.name) ? 1 : 0); }
    list.sort(function (a, b) { return score(b) - score(a); });
    voice = list[0];
  }
  if (synth) {
    pickVoice();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
  }

  function hush() {
    if (synth) synth.cancel();
    speaking = null;
  }

  function speak(text) {
    if (!synth || !voiceOn || !text) { speaking = null; return; }
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text);
    // 휴대폰은 목소리 목록을 늦게 주거나 아예 안 주기도 한다. 그럴 때는 "한국어로 읽어 줘"라고만 부탁한다.
    if (!voice) pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'ko-KR'; u.rate = 1.05; u.pitch = 1;
    speaking = new Promise(function (resolve) {
      var done = false;
      function end() { if (!done) { done = true; resolve(); } }
      u.onend = end; u.onerror = end;
      setTimeout(end, 4000 + text.length * 260); // 끝났다는 신호가 안 오는 기기를 위한 안전장치
    });
    synth.speak(u);
  }

  function say(text) {
    if (!text) { caption.classList.remove('show'); return; }
    captionText.textContent = text;
    caption.classList.add('show');
    speak(text);
  }

  function union(a, b) {
    if (!a) return b;
    if (!b) return a;
    return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
  }

  // ---------- 장면 하나 ----------
  // my는 이 진행이 시작될 때의 번호다. 중간에 끼어들기가 생기면 번호가 달라지고, 그 즉시 그만둔다.
  async function playStep(step, my) {
    function dead() { return my !== session; }
    var rect = null;
    // 1. 이번 장면에서 쓸 글의 자리를 먼저 잡는다.
    step.do.forEach(function (a) {
      if (a.write) {
        var w = a.write, x = w.x;
        if (w.under) { var r = board.rangeOf(w.under.of, w.under.part); if (r) x = r.x0; }
        rect = union(rect, board.plan(w.id, w.text, x, w.y, w.size, w.color));
      } else {
        var t = a.underline || a.box;
        rect = union(rect, board.rangeOf(t.of, t.part));
      }
    });
    (step.look || []).forEach(function (id) { rect = union(rect, board.rangeOf(id)); });

    // 2. 선생님 말을 띄우고 카메라를 옮긴다.
    say(step.say);
    if (step.shot === 'wide' || !rect) await board.shot('wide');
    else await board.shot({ x0: rect.x0 - 90, y0: rect.y0 - 80, x1: rect.x1 + 90, y1: rect.y1 + 90 });
    if (dead()) return;

    // 3. 칠판에 쓴다.
    for (var i = 0; i < step.do.length; i++) {
      var a = step.do[i];
      if (a.write) await board.draw(a.write.id);
      else if (a.underline) await board.underline(a.underline.of, a.underline.part, a.underline.color);
      else if (a.box) await board.box(a.box.of, a.box.part, a.box.color);
      if (dead()) return;
      await board.wait(300);
      if (dead()) return;
    }
    board.tip = null;

    // 4. 목소리가 있으면 말이 끝날 때까지, 없으면 자막을 읽을 만큼 기다린다.
    if (speaking) {
      await speaking;
      if (dead()) return;
      await board.wait(450);
    } else {
      await board.wait(step.hold !== undefined ? step.hold : 900 + step.say.length * 55);
    }
  }

  // ---------- 장면 여러 개를 이어서 ----------
  // kind는 'lesson'(수업) 또는 'answer'(질문의 답). snap은 시작할 때 칠판의 모습.
  async function playSeq(kind, steps, start, snap) {
    var my = ++session;
    hush();
    board.stop();
    replayBtn.hidden = true;
    backBtn.hidden = true;
    board.restore(snap);
    for (var i = start; i < steps.length; i++) {
      cur = { kind: kind, steps: steps, i: i, snap: board.snapshot() };
      if (kind === 'lesson') lessonMark = { i: i, snap: cur.snap };
      await playStep(steps[i], my);
      if (my !== session) return;
    }
    // 끝까지 갔다
    cur = { kind: kind, steps: steps, i: steps.length, snap: board.snapshot() };
    if (kind === 'lesson') lessonMark = { i: steps.length, snap: cur.snap };
    say('');
    await board.shot('wide'); // 마지막에는 칠판 전체를 보여 준다
    if (my !== session) return;
    if (kind === 'lesson') replayBtn.hidden = false;
    else backBtn.hidden = false;
  }

  function startLesson() {
    lessonMark = null;
    $('heard').hidden = true;
    board.shot('wide', 0);
    playSeq('lesson', window.LESSON, 0, EMPTY);
  }

  // ---------- 끼어들기 ----------
  // 하던 설명과 판서를 그 자리에서 멈춘다.
  function interrupt() {
    session++;
    hush();
    board.stop();
  }

  function openPanel() {
    interrupt();
    panelMsg.textContent = '';
    askInput.value = '';
    refreshMic();
    panel.hidden = false;
  }

  // 질문 없이 닫으면, 끊긴 장면의 처음부터 다시 이어 간다.
  function resume() {
    stopListening();
    panel.hidden = true;
    if (cur) playSeq(cur.kind, cur.steps, cur.i, cur.snap);
  }

  // asked는 학생이 직접 쓰거나 말한 문장. 버튼으로 골랐으면 없다.
  function answer(q, asked) {
    stopListening();
    panel.hidden = true;
    heard.hidden = !asked;
    if (asked) heard.textContent = '내 질문: ' + asked;
    playSeq('answer', q.steps, 0, EMPTY);
  }

  function backToLesson() {
    heard.hidden = true;
    if (lessonMark) playSeq('lesson', window.LESSON, lessonMark.i, lessonMark.snap);
  }

  // 글이나 말로 들어온 질문을 처리한다. texts는 후보 문장들(말은 여러 가지로 들릴 수 있다).
  function handleAsked(texts, byVoice) {
    for (var i = 0; i < texts.length; i++) {
      var q = findQuestion(texts[i]);
      if (q) { answer(q, texts[i]); return; }
    }
    // 문장은 받았지만 맞는 설명을 못 찾은 경우. 받아쓴 문장을 남겨서 고쳐 보낼 수 있게 한다.
    askInput.value = texts[0];
    panelMsg.textContent = byVoice
      ? '"' + texts[0] + '"라고 들었어. 아직 준비가 안 된 질문이야. 잘못 들었으면 위 칸에서 고쳐서 보내 줘.'
      : '"' + texts[0] + '"는 아직 준비가 안 된 질문이야. 위에서 가장 비슷한 걸 골라 볼래?';
  }

  // ---------- 말로 질문 ----------
  // 받아쓰기는 두 가지 길이 있다.
  //   1. claude.ai 링크 안: 그곳이 주는 받아쓰기(dictation)
  //   2. 그 밖(내 컴퓨터에서 연 파일, 나중에 올릴 진짜 사이트): 브라우저에 들어 있는 받아쓰기
  // 둘 다 없으면 "말로 물어보기" 버튼을 숨기고 글과 버튼으로만 묻는다.
  var micRow = $('micRow'), micBtn = $('micBtn'), micState = $('micState'), heard = $('heard');
  var dict = null;       // 1번 길
  var rec = null;        // 2번 길에서 지금 듣고 있는 것
  var listening = false;
  var gotWords = false;  // 이번에 문장을 받았는지
  var micBlocked = false;
  var listenTimer = null;
  var NO_SOUND = '소리를 못 들었어. 다시 눌러서 말해 줄래? 글로 써도 돼.';

  function BrowserSR() { return window.SpeechRecognition || window.webkitSpeechRecognition; }
  function micAvailable() { return !micBlocked && !!(dict || BrowserSR()); }

  // 말로 묻기를 쓸 수 없으면 버튼을 숨기지 않고, 왜 안 되는지 말해 준다.
  function refreshMic() {
    var ok = micAvailable();
    micRow.hidden = false;
    micBtn.disabled = !ok;
    micState.textContent = ok ? '' : '이 브라우저는 말로 묻기가 안 돼. 크롬으로 열거나, 글로 써 줘.';
    showDiag();
  }

  // ---------- 진단 ----------
  // 안 될 때 원인을 찾으려고, 무슨 일이 있었는지 창 맨 아래에 작게 적어 둔다.
  var trace = [];
  function note(what) { trace.push(what); if (trace.length > 12) trace.shift(); showDiag(); }
  function showDiag() {
    var ua = navigator.userAgent, b = '기타';
    if (/KAKAOTALK/i.test(ua)) b = '카카오톡 안';
    else if (/NAVER/i.test(ua)) b = '네이버 앱 안';
    else if (/SamsungBrowser/i.test(ua)) b = '삼성 인터넷';
    else if (/Whale/i.test(ua)) b = '웨일';
    else if (/Edg/i.test(ua)) b = '엣지';
    else if (/Chrome/i.test(ua)) b = '크롬';
    else if (/Safari/i.test(ua)) b = '사파리';
    var voices = synth ? synth.getVoices() : [];
    var ko = voices.filter(function (v) { return /^ko/i.test(v.lang); }).length;
    $('diag').textContent = '진단: ' + b
      + ' / 받아쓰기 ' + (dict ? '링크' : BrowserSR() ? '있음' : '없음')
      + ' / 목소리 ' + (synth ? voices.length + '개(한국어 ' + ko + ')' : '없음')
      + ' / 소리 ' + (board.audio ? board.audio.ac.state : '없음')
      + (trace.length ? ' / ' + trace.join(' > ') : '');
  }

  function setListening(on) {
    listening = on;
    board.pauseSound(on); // 듣는 동안에는 분필 소리 장치를 쉬게 해서 마이크와 부딪히지 않게 한다
    micBtn.classList.toggle('on', on);
    micBtn.textContent = on ? '듣는 중 (누르면 멈춤)' : '말로 물어보기';
    clearTimeout(listenTimer);
    if (on) listenTimer = setTimeout(stopListening, 10000); // 10초 동안 말이 없으면 멈춘다
  }

  function stopListening() {
    if (!listening) return;
    if (dict) { try { dict.stop().catch(function () {}); } catch (e) {} }
    if (rec) { try { rec.stop(); } catch (e) {} }
    if (!gotWords) micState.textContent = NO_SOUND;
    setListening(false);
  }

  function onWords(texts) {
    gotWords = true;
    setListening(false);
    micState.textContent = '';
    handleAsked(texts, true);
  }

  function micProblem(code) {
    note('오류:' + (code || '알 수 없음'));
    gotWords = true; // 아래 안내가 "못 들었어"로 덮이지 않게
    setListening(false);
    if (code === 'no-speech') micState.textContent = NO_SOUND;
    else if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'not_granted') {
      micState.textContent = '마이크를 쓸 수 없어. 글로 써 줘.';
      micBlocked = (code === 'not_granted');
    }
    else if (code === 'audio-capture') micState.textContent = '마이크를 찾지 못했어. 글로 써 줘.';
    else if (code === 'network') micState.textContent = '받아쓰기에 연결하지 못했어. 글로 써 줘.';
    else micState.textContent = '지금은 말을 알아듣지 못했어. 다시 해 보거나 글로 써 줘.';
  }

  function startBrowserSR() {
    var R = BrowserSR();
    rec = new R();
    rec.lang = 'ko-KR';
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.onaudiostart = function () { note('마이크켜짐'); };
    rec.onspeechstart = function () { note('말소리감지'); };
    rec.onnomatch = function () { note('못알아들음'); };
    rec.onresult = function (e) {
      var res = e.results[e.results.length - 1], texts = [];
      for (var i = 0; i < res.length; i++) texts.push(String(res[i].transcript || '').trim());
      note(res.isFinal ? '문장받음' : '받아쓰는중');
      if (!texts[0]) return;
      if (res.isFinal) onWords(texts);
      else micState.textContent = '듣는 중: ' + texts[0];
    };
    rec.onerror = function (e) { micProblem(e.error); };
    rec.onend = function () {
      note('끝');
      if (listening) { if (!gotWords) micState.textContent = NO_SOUND; setListening(false); }
      rec = null;
    };
    rec.start();
  }

  if (window.claude && window.claude.use) {
    window.claude.use('dictation').then(function (d) {
      if (!d) return;
      dict = d;
      d.onPartial(function (m) { if (listening) micState.textContent = '듣는 중: ' + m.text; });
      d.onFinal(function (m) {
        if (!listening || !m.text || !m.text.trim()) return;
        var text = m.text.trim();
        d.stop().catch(function () {});
        onWords([text]);
      });
      d.onState(function (m) {
        if (m.state === 'idle' && listening) { if (!gotWords) micState.textContent = NO_SOUND; setListening(false); }
      });
      if (!panel.hidden) refreshMic();
    }).catch(function () {});
  }

  micBtn.addEventListener('click', function () {
    if (listening) { stopListening(); return; }
    gotWords = false;
    trace = [];
    note('시작');
    panelMsg.textContent = '';
    micState.textContent = '듣고 있어. 말해 봐.';
    setListening(true);
    try {
      if (dict) dict.start().catch(function (e) { micProblem(e && e.code); }); // 누른 그 순간에 바로 시작해야 한다
      else startBrowserSR();
    } catch (e) { micProblem('시작실패 ' + (e && e.name)); }
  });

  // 학생이 글로 쓴 질문이 준비된 질문 가운데 어느 것인지 찾는다.
  function findQuestion(text) {
    var t = text.toLowerCase().replace(/\s+/g, '');
    for (var i = 0; i < window.QUESTIONS.length; i++) {
      var q = window.QUESTIONS[i];
      for (var k = 0; k < q.keywords.length; k++) {
        if (t.indexOf(q.keywords[k].toLowerCase().replace(/\s+/g, '')) >= 0) return q;
      }
    }
    return null;
  }

  // 질문 버튼 만들기
  window.QUESTIONS.forEach(function (q) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = q.label;
    b.addEventListener('click', function () { answer(q); });
    chips.appendChild(b);
  });

  askForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = askInput.value.trim();
    if (!text) return;
    handleAsked([text], false);
  });

  // ---------- 버튼들 ----------
  $('startBtn').addEventListener('click', function () {
    board.initSound(); // 소리는 사람이 화면을 누른 뒤에만 켤 수 있다 (브라우저 규칙)
    startScreen.hidden = true;
    askBtn.hidden = false;
    startLesson();
  });
  replayBtn.addEventListener('click', startLesson);
  backBtn.addEventListener('click', backToLesson);
  askBtn.addEventListener('click', openPanel);
  $('resumeBtn').addEventListener('click', resume);
  muteBtn.addEventListener('click', function () {
    var m = !board.muted;
    board.setMuted(m);
    muteBtn.textContent = m ? '분필 소리 켜기' : '분필 소리 끄기';
  });
  voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn;
    if (!voiceOn) hush();
    voiceBtn.textContent = voiceOn ? '목소리 끄기' : '목소리 켜기';
  });

  // 확인용: 주소 뒤에 #auto를 붙이면 버튼 없이 바로 시작한다.
  if (location.hash === '#auto') { startScreen.hidden = true; askBtn.hidden = false; startLesson(); }

  window.__board = board;
})();
