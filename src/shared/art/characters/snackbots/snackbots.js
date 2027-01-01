/* 원본: 추가 개발 앱/26_간식로봇.js (2027-01-01 복사) — 그림은 그대로. 바꾼 것:
 *   - 모듈로 내보내기 · data-raw(그림체 변환에서 뺌) · 동작 줄이기(표정만) · destroy 때 남은 타이머 지움
 *   - 버디와 나란히 서게: 머리 HS 배, 몸 둘레 가는 선, 변신 1.0초(버디 0.65초), 바퀴 한 바퀴 0.45초(버디와 같음)
 * 간식 로봇단 (Snack Bots) 2판 - 든든이 게임방용 오리지널 변신 탈것 로봇 10대
 * 외부 라이브러리 없음. SVG.
 *   const a = SnackBots.mount(el, 'mango', {form:'bot'})
 *   await a.transform()          로봇 <-> 탈것 변신 (1.5초). transform('ride') 처럼 정해도 됨
 *   await a.act('special')       탈것의 특기 (기차 연기, 헬리콥터 날기, 굴착기 파기 ...)
 *   await a.act('drive')         달리기.  로봇일 때: hello throw catch kick cheer nod think
 *   a.face('joy')  a.form('ride') 바로 바꾸기   a.destroy()
 *   SnackBots.svg(id,{form,face})  멈춘 그림    SnackBots.ball({color,text})  공
 */
/* eslint-disable */
  var INK = '#3a3550', GR = '#77708f', DK = '#4a4560', SIL = '#dcd9e8', GL = '#bfe9ff', LAMP = '#fff3b0';
  var list = [
    { id: 'mango',   name: 'Mango',   ko: '망고',     ride: 'train',        rideKo: '꼬마 기차',  verb: 'roll',    say: 'Roll!',    special: 'Choo-choo!',  specialKo: '연기 뿜기',   main: '#ffa63d', dark: '#e07d14', light: '#ffd08a', sub: '#4fae5b' },
    { id: 'kiwi',    name: 'Kiwi',    ko: '키위',     ride: 'helicopter',   rideKo: '헬리콥터',   verb: 'throw',   say: 'Throw!',   special: 'Fly up!',     specialKo: '날아오르기',  main: '#8cc63f', dark: '#5f9422', light: '#c9ea8f', sub: '#8a5a33' },
    { id: 'berry',   name: 'Berry',   ko: '베리',     ride: 'submarine',    rideKo: '잠수함',     verb: 'catch',   say: 'Catch!',   special: 'Dive!',       specialKo: '잠수하기',    main: '#4f7fe0', dark: '#2f57ad', light: '#9dbcf8', sub: '#ffd34d' },
    { id: 'waffle',  name: 'Waffle',  ko: '와플',     ride: 'digger',       rideKo: '굴착기',     verb: 'pick up', say: 'Pick up!', special: 'Dig, dig!',   specialKo: '땅 파기',     main: '#e3ad62', dark: '#b87a30', light: '#f8d7a0', sub: '#fff0a0' },
    { id: 'cherry',  name: 'Cherry',  ko: '체리',     ride: 'ladder truck', rideKo: '사다리차',   verb: 'reach',   say: 'Reach!',   special: 'Ladder up!',  specialKo: '사다리 올리기', main: '#ee4f86', dark: '#b92a60', light: '#ffa9c6', sub: '#5cb85f' },
    { id: 'cookie',  name: 'Cookie',  ko: '쿠키',     ride: 'mixer truck',  rideKo: '믹서차',     verb: 'spin',    say: 'Spin!',    special: 'Mix, mix!',   specialKo: '통 돌리기',   main: '#a9714a', dark: '#77472a', light: '#d8a983', sub: '#fff3df' },
    { id: 'melon',   name: 'Melon',   ko: '멜론',     ride: 'tractor',      rideKo: '트랙터',     verb: 'kick',    say: 'Kick!',    special: 'Big wheels!', specialKo: '앞바퀴 들기', main: '#a9d98a', dark: '#6ba24e', light: '#e0f5d0', sub: '#ff9f6b' },
    { id: 'grape',   name: 'Grape',   ko: '그레이프', ride: 'rocket',       rideKo: '로켓',       verb: 'jump',    say: 'Jump!',    special: 'Blast off!',  specialKo: '발사하기',    main: '#9265d6', dark: '#6238a6', light: '#c9adf3', sub: '#7fd06c' },
    { id: 'mint',    name: 'Mint',    ko: '민트',     ride: 'sweeper',      rideKo: '청소차',     verb: 'push',    say: 'Push!',    special: 'Sweep, sweep!', specialKo: '쓱쓱 쓸기', main: '#55cdb9', dark: '#279684', light: '#b0f0e4', sub: '#ffffff' },
    { id: 'pudding', name: 'Pudding', ko: '푸딩',     ride: 'camper',       rideKo: '캠핑카',     verb: 'bounce',  say: 'Bounce!',  special: 'Camp time!',  specialKo: '천막 펴기',   main: '#ffd978', dark: '#d9a02f', light: '#fff2c4', sub: '#a95f2b' }
  ];
  var byId = {}; list.forEach(function (b) { byId[b.id] = b; });
  var COLORS = { red: '#f0524f', orange: '#ff9838', yellow: '#ffd43b', green: '#4fb95a', blue: '#4a86e8', purple: '#9561d8', pink: '#ff8fb8', white: '#ffffff' };
  var seq = 0, HS = .88, MORPH_MS = 1000;
  var still = function () { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // ---- 그리기 도우미
  function el(t, a, inner) { var s = '<' + t; for (var k in a) s += ' ' + k + '="' + a[k] + '"'; return s + (inner === undefined ? '/>' : '>' + inner + '</' + t + '>'); }
  function mix(a, o) { for (var k in o) a[k] = o[k]; return a; }
  function rr(x, y, w, h, r, f, o) { return el('rect', mix({ x: x, y: y, width: w, height: h, rx: r, fill: f }, o)); }
  function ci(x, y, r, f, o) { return el('circle', mix({ cx: x, cy: y, r: r, fill: f }, o)); }
  function ov(x, y, a, b, f, o) { return el('ellipse', mix({ cx: x, cy: y, rx: a, ry: b, fill: f }, o)); }
  function p(d, f, o) { return el('path', mix({ d: d, fill: f }, o)); }
  function ln(d, c, w) { return p(d, 'none', { stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); }
  function at(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ')">' + s + '</g>'; }
  // 움직이는 조각: (x,y)가 회전과 크기의 중심. 그림은 전체 좌표로 그림
  function part(n, x, y, s, hide) { return at(x, y, '<g data-p="' + n + '"' + (hide ? ' style="opacity:0"' : '') + '>' + at(-x, -y, s) + '</g>'); }
  function shine(x, y, a, b) { return ov(x, y, a, b, '#fff', { opacity: .45, transform: 'rotate(-24 ' + x + ' ' + y + ')' }); }
  function leaf(x, y, s, c, r) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')">' + p('M0 0C6 -16 24 -20 38 -12C32 4 14 10 0 0Z', c) + ln('M4 -2C14 -8 22 -10 30 -10', 'rgba(255,255,255,.6)', 2.5) + '</g>'; }
  function wheel(x, y, r, c) { var s = ''; for (var i = 0; i < 5; i++) { var t = i * 1.2566; s += ci(x + Math.cos(t) * r * .36, y + Math.sin(t) * r * .36, r * .1, DK); } return ci(x, y, r, DK) + ci(x, y, r * .62, c) + s + ci(x, y, r * .17, '#fff'); }
  function lamp(x, y, r) { return ci(x, y, r + 3, SIL) + ci(x, y, r, LAMP) + ci(x - r * .3, y - r * .3, r * .32, '#fff'); }
  function glass(d) { return p(d, GL, { stroke: INK, 'stroke-opacity': .35, 'stroke-width': 3, 'stroke-linejoin': 'round' }); }
  function plate(x, y, b) { return rr(x - 13, y - 8, 26, 16, 5, '#fff') + '<text x="' + x + '" y="' + (y + .5) + '" text-anchor="middle" dominant-baseline="central" font-family="Jua,sans-serif" font-weight="bold" font-size="14" fill="' + INK + '">' + b.name[0] + '</text>'; }

  function face(kind, x, y, s) {
    var eye = function (e) {
      if (kind === 'joy') return ln('M' + (e - 9) + ' 3Q' + e + ' -11 ' + (e + 9) + ' 3', INK, 5);
      if (kind === 'sleep') return ln('M' + (e - 9) + ' -2Q' + e + ' 8 ' + (e + 9) + ' -2', INK, 5);
      var d = kind === 'think' ? 3 : 0, r = kind === 'wow' ? 12 : 10.5;
      return ov(e, 0, r, r + 2, INK) + ci(e - 3.5 + d, -4.5 - d, 4, '#fff') + ci(e + 4 + d, 4 - d, 2, '#fff');
    };
    var mouth = { happy: ln('M-8 14Q0 23 8 14', INK, 4), joy: p('M-11 12H11Q9 27 0 27T-11 12Z', INK) + ov(0, 24, 5.5, 3, '#ff8d9b'), wow: ov(0, 20, 5.5, 7, INK), think: ln('M-5 18Q2 14 8 18', INK, 4), sleep: ov(0, 17, 4, 3, INK) }[kind] || '';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + ov(-32, 13, 7, 5, '#ff7f93', { opacity: .5 }) + ov(32, 13, 7, 5, '#ff7f93', { opacity: .5 }) + '<g data-p="eyes">' + eye(-18) + eye(18) + '</g><g data-p="mouth">' + mouth + '</g></g>';
  }

  // ---- 로봇 모습. 머리 가운데 (140,86), 몸 (140,172), 바닥 262
  function carChest(b, M, grille) { return rr(94, 136, 92, 70, 18, M) + glass('M110 142H170L177 164H103Z') + p('M116 145H132L124 161H110Z', '#fff', { opacity: .6 }) + rr(122, 170, 36, 14, 5, grille || b.dark) + ln('M128 177H152', '#fff', 2.5) + lamp(107, 178, 8) + lamp(173, 178, 8) + rr(90, 191, 100, 16, 8, SIL) + plate(140, 199, b); }
  function visor(c) { return rr(98, 62, 84, 58, 26, '#fff8ec', { stroke: c, 'stroke-width': 4 }); }
  function mirrors(c) { return rr(74, 76, 13, 30, 6, c) + rr(193, 76, 13, 30, 6, c); }
  function helmet(M) { return rr(86, 42, 108, 88, 30, M) + shine(106, 54, 11, 5); }
  function boot(x, b, M, wx) { return wheel(wx, 243, 14, b.sub) + rr(x - 19, 226, 38, 34, 12, M) + rr(x - 21, 246, 42, 14, 7, SIL) + ci(x, 236, 4.5, LAMP); }

  var BOT = {
    mango: { top: function (b) { return rr(124, 18, 32, 28, 5, DK) + rr(117, 11, 46, 12, 6, GR) + leaf(158, 40, .8, b.sub, 0); },
      head: function (b, M) { return mirrors(b.sub) + helmet(M) + rr(84, 46, 112, 10, 5, b.sub); },
      chest: function (b, M) { return rr(94, 134, 92, 72, 30, M) + ci(140, 164, 29, DK) + ci(140, 164, 23, b.light) + ln('M140 145V183M121 164H159', b.dark, 4) + lamp(140, 164, 9) + p('M98 190H182L192 212H88Z', b.sub) + ln('M112 193L106 209M130 193L127 209M150 193L153 209M168 193L174 209', '#fff', 3.5); },
      shoulder: 'wheel' },
    kiwi: { top: function () { return rr(135, 22, 10, 24, 4, GR) + part('rotorB', 140, 20, rr(62, 14, 156, 12, 6, GR) + rr(62, 14, 26, 12, 6, '#ffd34d') + rr(192, 14, 26, 12, 6, '#ffd34d')); },
      head: function (b, M) { var s = ''; for (var i = 0; i < 7; i++) s += ov(104 + i * 12, 53 - Math.sin(i / 6 * Math.PI) * 4, 1.8, 3.4, INK); return mirrors(b.sub) + helmet(M) + s; },
      chest: function (b, M) { return rr(96, 134, 88, 74, 34, b.sub) + glass('M106 170Q106 142 140 142T174 170Q174 182 140 182T106 170Z') + p('M116 166Q116 150 130 148L122 176Q116 174 116 166Z', '#fff', { opacity: .6 }) + lamp(112, 192, 5) + lamp(168, 192, 5) + plate(140, 195, b); },
      shoulder: 'hub', feet: function (b, M, L) { var x = L ? 118 : 162; return ln('M' + x + ' 212V244', GR, 9) + rr(x - 24, 242, 48, 15, 7.5, b.sub) + rr(x - 12, 222, 24, 20, 8, M); } },
    berry: { top: function (b) { return ln('M140 46V20H164', b.sub, 12) + ci(168, 20, 10, b.sub) + ci(171, 20, 5.5, GL); },
      head: function (b, M) { return mirrors(b.sub) + p('M84 100C84 60 108 38 140 38S196 60 196 100C196 124 176 130 140 130S84 124 84 100Z', M) + p('M116 44L128 34L133 46L140 33L147 46L152 34L164 44Q140 58 116 44Z', b.dark) + shine(104, 64, 10, 5); },
      chest: function (b, M) { var s = ''; [[-31, 0], [31, 0], [-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(function (q) { s += ci(140 + q[0], 168 + q[1], 3, b.light); }); return rr(92, 134, 96, 72, 34, M) + s + ci(140, 168, 24, b.sub) + ci(140, 168, 18, GL) + shine(134, 161, 7, 4) + plate(140, 201, b); },
      shoulder: 'prop', feet: function (b, M, L) { var x = L ? 118 : 162; return rr(x - 9, 206, 18, 32, 8, GR) + rr(x - 15, 222, 30, 24, 10, M) + p('M' + (x - 24) + ' 260Q' + (x - 22) + ' 236 ' + x + ' 236T' + (x + 24) + ' 260Z', b.sub); } },
    waffle: { top: function (b) { return p('M122 30H164Q170 30 169 38L166 50Q176 62 165 62Q160 54 152 54H122Q116 54 116 42Q116 30 122 30Z', b.sub); },
      head: function (b, M) { return mirrors(DK) + rr(86, 42, 108, 88, 18, M) + ln('M104 44V58M176 44V58M88 90H96M184 90H192', b.dark, 5) + p('M98 128H182', 'none'); },
      chest: function (b, M) { return carChest(b, M, DK) + rr(90, 191, 30, 16, 7, '#ffd34d') + rr(160, 191, 30, 16, 7, '#ffd34d') + ln('M100 204L107 194M168 204L175 194', DK, 5); },
      shoulder: 'track', hand: 'bucket', feet: function (b, M, L) { var x = L ? 114 : 166; return rr(x - 9, 206, 18, 26, 8, GR) + rr(x - 26, 228, 52, 32, 16, DK) + ci(x - 12, 244, 8, b.sub) + ci(x + 12, 244, 8, b.sub); } },
    cherry: { top: function (b) { return ln('M128 44Q128 22 146 16Q160 24 158 44', b.sub, 6) + leaf(146, 18, .8, b.sub, 8) + rr(98, 34, 22, 14, 7, '#6cc8ff') + rr(166, 34, 22, 14, 7, '#6cc8ff'); },
      head: function (b, M) { return mirrors(b.dark) + helmet(M) + rr(86, 50, 108, 8, 0, '#fff'); },
      chest: function (b, M) { return carChest(b, M) + rr(94, 166, 92, 5, 0, '#fff'); }, shoulder: 'wheel',
      back: function () { var s = ''; for (var i = 0; i < 6; i++) s += ln('M196 ' + (72 + i * 24) + 'H224', SIL, 6); return '<g transform="rotate(8 210 130)">' + ln('M194 54V206M226 54V206', '#b9b4cf', 8) + s + '</g>'; } },
    cookie: { top: function (b) { return rr(110, 30, 60, 16, 8, b.sub) + ln('M126 31L134 45M146 31L154 45', b.dark, 5); },
      head: function (b, M) { return mirrors(b.sub) + helmet(M) + [[100, 58, 5], [122, 51, 4], [160, 52, 5], [184, 66, 4], [92, 110, 4], [187, 112, 5]].map(function (c) { return ci(c[0], c[1], c[2], '#55301b'); }).join(''); },
      chest: function (b, M) { return carChest(b, M, '#55301b'); }, shoulder: 'wheel',
      back: function (b) { return ov(140, 160, 82, 46, b.sub, { stroke: b.dark, 'stroke-width': 4 }) + ln('M76 148L98 186M182 126L206 176', b.dark, 9); } },
    melon: { top: function (b) { return rr(80, 30, 120, 18, 9, b.sub) + ln('M140 30V18M130 17H150', b.dark, 7); },
      head: function (b, M) { return mirrors(DK) + helmet(M) + ln('M94 72Q104 62 98 52M186 72Q176 62 182 52M92 112Q102 112 106 126M188 112Q178 112 174 126', '#fbfff6', 3.5); },
      chest: function (b, M) { return carChest(b, M, b.sub); }, shoulder: 'big',
      back: function () { return rr(182, 102, 12, 54, 5, GR) + rr(178, 96, 20, 11, 5, DK); } },
    grape: { top: function (b) { return p('M112 48Q116 14 140 2Q164 14 168 48Z', b.sub); },
      head: function (b, M) { return p('M70 112Q72 76 92 70V116Z', b.sub) + p('M210 112Q208 76 188 70V116Z', b.sub) + helmet(M) + [[100, 54], [116, 48], [164, 48], [180, 54]].map(function (c) { return ci(c[0], c[1], 7, b.light); }).join(''); },
      chest: function (b, M) { return p('M98 150Q100 134 140 134T182 150Q190 184 174 208H106Q90 184 98 150Z', M) + ci(140, 166, 23, SIL) + ci(140, 166, 17, GL) + shine(134, 159, 6, 4) + plate(140, 200, b); },
      shoulder: 'fin', feet: function (b, M, L) { var x = L ? 118 : 162; return part('flame' + (L ? 'L' : 'R'), x, 246, p('M' + (x - 11) + ' 246Q' + (x - 8) + ' 262 ' + x + ' 266Q' + (x + 8) + ' 262 ' + (x + 11) + ' 246Z', '#ffb13d')) + rr(x - 9, 206, 18, 26, 8, GR) + p('M' + (x - 14) + ' 222H' + (x + 14) + 'L' + (x + 20) + ' 250H' + (x - 20) + 'Z', M) + rr(x - 21, 245, 42, 9, 4.5, SIL); } },
    mint: { top: function (b) { return rr(122, 30, 36, 16, 8, '#ffb13d') + leaf(104, 46, 1, b.dark, -112) + leaf(168, 42, 1, b.dark, -18); },
      head: function (b, M) { return mirrors('#ffb13d') + helmet(M); },
      chest: function (b, M) { return carChest(b, M) + ln('M100 168H112M168 168H180', '#fff', 5); }, shoulder: 'wheel',
      feet: function (b, M, L) { var x = L ? 114 : 166; return rr(x - 9, 206, 18, 22, 8, GR) + [-15, -5, 5, 15].map(function (d, i) { return ln('M' + (x + d) + ' 240L' + (x + d * 1.35) + ' 256', i % 2 ? '#ffd34d' : '#ff9f6b', 10); }).join('') + rr(x - 23, 222, 46, 21, 9, M); } },
    pudding: { top: function () { return p('M118 46Q116 30 134 30Q130 14 146 14Q160 28 156 36Q164 46 156 48H122Z', '#fff', { stroke: '#f0dcc0', 'stroke-width': 3 }); },
      head: function (b, M) { return mirrors(b.sub) + p('M104 42H176Q186 42 188 54L198 116Q200 130 186 130H94Q80 130 82 116L92 54Q94 42 104 42Z', M) + p('M104 42H176Q186 42 188 54L191 70Q182 80 174 68H106Q96 80 89 70L92 54Q94 42 104 42Z', b.sub); },
      chest: function (b, M) { return carChest(b, M, b.sub) + p('M90 132H190L184 146Q176 152 168 146Q160 152 152 146Q146 152 140 146Q134 152 128 146Q120 152 112 146Q104 152 96 146Z', '#ff9f6b') + p('M110 132H130L128 146Q120 152 112 146ZM150 132H170L168 146Q160 152 152 146Z', '#fff'); }, shoulder: 'wheel' }
  };
  function shoulder(kind, x, b, L) {
    var y = 152, d = L ? -1 : 1;
    if (kind === 'big') return wheel(x + d * 8, 168, 36, b.sub);
    if (kind === 'hub') return ci(x, y, 17, b.sub) + ci(x, y, 9, b.light);
    if (kind === 'prop') return ov(x, y - 13, 7, 13, b.sub) + ov(x, y + 13, 7, 13, b.sub) + ci(x, y, 9, GR);
    if (kind === 'fin') return p('M' + x + ' 132L' + (x + d * 34) + ' 120L' + (x + d * 22) + ' 166L' + x + ' 170Z', b.sub);
    if (kind === 'track') return rr(x - 17, 134, 34, 36, 15, DK) + ci(x, 145, 6, b.sub) + ci(x, 160, 6, b.sub);
    return wheel(x, y, 19, b.sub);
  }
  function arm(L, b, M, s) {
    var x = L ? 88 : 192, hx = L ? 66 : 214;
    var hand = !L && s.hand === 'bucket' ? p('M192 200H240Q240 234 216 236Q192 232 192 200Z', GR) + ln('M199 200V192M216 200V190M233 200V192', GR, 7) : ci(hx, 210, 14, SIL) + ci(hx + (L ? 10 : -10), 203, 6, SIL);
    return part(L ? 'armL' : 'armR', x, 152, ln('M' + x + ' 154L' + hx + ' 182', GR, 12) + hand + rr(hx - 14, 172, 28, 30, 10, M) + shoulder(s.shoulder, x, b, L));
  }
  function botArt(b, M, f) {
    var s = BOT[b.id], leg = function (L) { var x = L ? 118 : 162; return part(L ? 'legL' : 'legR', x, 206, s.feet ? s.feet(b, M, L) : rr(x - 9, 200, 18, 34, 8, GR) + boot(x, b, M, L ? 96 : 184)); };
    return part('bot', 140, 262, (s.back ? part('back', 140, 160, s.back(b, M)) : '') + leg(true) + leg(false) + rr(124, 124, 32, 18, 6, GR) + arm(true, b, M, s) + arm(false, b, M, s) + part('chest', 140, 172, s.chest(b, M)) + part('head', 140, 128, '<g transform="translate(140 128) scale(' + HS + ') translate(-140 -128)">' + s.top(b) + s.head(b, M) + visor(b.dark) + face(f, 140, 86, .95) + '</g>'));
  }

  // ---- 탈것 모습. 왼쪽이 앞, 바닥 262. shell 몸 / gear [중심x, 중심y, 그림] / wheels [x, 반지름] / face [x, y, 크기]
  function bumper(x, y, w) { return rr(x, y, w, 15, 7.5, SIL); }
  function door(x, y, w, h, c) { return p('M' + x + ' ' + y + 'V' + (y + h) + 'H' + (x + w) + 'V' + y, 'none', { stroke: c, 'stroke-width': 3, 'stroke-linejoin': 'round' }) + rr(x + w - 15, y + h * .45, 10, 4, 2, c); }
  function puff(n, x, y, r, c) { return part(n, x, y, ci(x, y, r, c || '#fff', { stroke: '#c9d6ea', 'stroke-width': 2 }), true); }
  var RIDE = {
    mango: function (b, M) { return { shell: rr(166, 92, 86, 130, 14, M) + rr(156, 82, 106, 17, 8, b.sub) + glass('M182 110H238V146H182Z') + door(184, 154, 48, 54, b.dark) + rr(34, 122, 148, 92, 42, M) + ln('M132 124V212M150 124V212', b.sub, 6) + ov(112, 122, 20, 12, b.dark) + p('M22 214H76V238H8Z', b.sub) + ln('M30 218L22 234M46 218L42 234M62 218V234', '#fff', 4) + rr(60, 212, 196, 14, 7, DK), front: lamp(36, 142, 9), gear: [72, 126, rr(56, 78, 32, 50, 6, DK) + rr(48, 68, 48, 15, 7, GR) + leaf(90, 74, .8, b.sub, 0)], wheels: [[98, 21], [148, 21], [216, 28]], face: [84, 166, .92], fx: puff('fx0', 72, 56, 15) + puff('fx1', 84, 40, 19) + puff('fx2', 100, 22, 14) }; },
    kiwi: function (b, M) { return { shell: p('M150 130L254 118V140L150 176Z', b.sub) + p('M240 88L262 84V142H244Z', M) + ci(104, 158, 68, b.sub) + ci(104, 158, 60, M) + glass('M46 146Q52 104 100 102V146Z') + p('M60 138Q66 116 82 110L74 138Z', '#fff', { opacity: .6 }) + door(122, 120, 34, 66, b.dark) + ln('M78 222V246M134 222V246', GR, 9) + ln('M34 236Q36 250 52 250H172', b.sub, 13), front: lamp(50, 190, 7), gear: [104, 74, rr(98, 66, 12, 30, 5, GR) + part('rotor', 104, 64, rr(8, 57, 192, 14, 7, GR) + rr(8, 57, 30, 14, 7, '#ffd34d') + rr(170, 57, 30, 14, 7, '#ffd34d'))], wheels: [], prop: [251, 104, rr(247, 78, 8, 52, 4, b.light) + rr(225, 100, 52, 8, 4, b.light)], face: [88, 172, .82] }; },
    berry: function (b, M) { return { shell: p('M214 116L252 92V140L214 156Z', b.dark) + p('M214 220L252 236V190L214 180Z', b.dark) + rr(104, 84, 74, 50, 18, b.dark) + glass('M118 96H164V114H118Z') + rr(18, 112, 220, 116, 58, M) + ln('M40 212Q130 232 216 212', b.sub, 8) + [[150, 168], [194, 168]].map(function (q) { return ci(q[0], q[1], 18, b.sub) + ci(q[0], q[1], 12, GL); }).join('') + shine(66, 130, 18, 6), front: lamp(30, 188, 9), gear: [146, 88, ln('M146 88V46H116', b.sub, 13) + ci(112, 46, 10, b.sub) + ci(109, 46, 5.5, GL)], wheels: [], prop: [252, 168, ov(252, 144, 10, 24, b.sub) + ov(252, 192, 10, 24, b.sub) + ci(252, 168, 9, GR)], face: [84, 166, .95], fx: puff('fx0', 226, 100, 9, GL) + puff('fx1', 204, 76, 12, GL) + puff('fx2', 232, 54, 8, GL) }; },
    waffle: function (b, M) { return { shell: rr(92, 108, 158, 100, 16, M) + ln('M184 112V204M216 112V204M172 140H248M172 176H248', b.dark, 5) + glass('M104 118H160V140H104Z') + p('M128 92H188Q196 92 193 114Q186 104 178 106H124Q118 92 128 92Z', b.sub) + rr(224, 88, 13, 26, 5, GR) + rr(66, 204, 196, 58, 29, DK) + [96, 130, 164, 198, 232].map(function (x) { return ci(x, 233, 13, b.sub) + ci(x, 233, 5, GR); }).join(''), front: lamp(97, 196, 6), gear: [104, 150, ln('M104 150L62 84', b.dark, 20) + ln('M62 84L30 140', '#ffd34d', 15) + ci(62, 84, 9, GR) + p('M6 138H54Q54 176 30 178Q6 174 6 138Z', GR) + ln('M12 176L10 184M28 179V187', GR, 6)], wheels: [], face: [134, 165, .76] }; },
    cherry: function (b, M) { return { shell: rr(112, 128, 148, 92, 12, M) + p('M20 214V146Q20 108 56 108H122V220H26Q20 220 20 214Z', M) + glass('M34 140Q36 120 58 120H74V140Z') + glass('M84 120H112V140H84Z') + rr(112, 164, 148, 13, 0, '#fff') + [132, 174, 216].map(function (x) { return rr(x, 184, 34, 28, 5, b.dark) + ln('M' + (x + 8) + ' 198H' + (x + 26), SIL, 4); }).join('') + bumper(12, 212, 250) + ln('M66 108Q66 90 80 86Q92 92 92 108', b.sub, 5) + leaf(80, 88, .7, b.sub, 0) + rr(40, 96, 24, 14, 7, '#6cc8ff'), front: lamp(28, 196, 8), gear: [236, 124, ln('M84 104H244M84 124H244', '#b9b4cf', 8) + [96, 118, 140, 162, 184, 206, 228].map(function (x) { return ln('M' + x + ' 104V124', SIL, 6); }).join('') + ci(236, 124, 10, GR)], wheels: [[70, 25], [168, 25], [224, 25]], face: [76, 170, .82] }; },
    cookie: function (b, M) { return { shell: p('M20 214V138Q20 104 54 104H116V220H26Q20 220 20 214Z', M) + glass('M34 136Q36 116 58 116H70V136Z') + glass('M80 116H106V136H80Z') + [[30, 152, 4], [108, 150, 5], [110, 198, 4]].map(function (c) { return ci(c[0], c[1], c[2], '#55301b'); }).join('') + rr(20, 208, 240, 20, 10, b.dark) + p('M238 208L256 176H264V208Z', GR) + bumper(12, 212, 54), front: lamp(28, 196, 8), gear: [184, 154, '<g transform="rotate(-14 184 154)">' + ov(184, 154, 72, 52, b.sub, { stroke: b.dark, 'stroke-width': 5 }) + ln('M142 124L162 188M178 108L198 200M218 122L232 172', b.dark, 10) + '</g>'], wheels: [[68, 24], [164, 24], [218, 24]], face: [72, 168, .8] }; },
    melon: function (b, M) { return { shell: rr(140, 76, 104, 16, 8, b.sub) + ln('M152 92V140M232 92V150', b.dark, 9) + glass('M156 94H228V142H156Z') + rr(136, 138, 108, 78, 18, M) + rr(22, 130, 160, 84, 30, M) + ln('M42 138Q54 148 52 132M104 132Q112 146 130 132M150 212Q154 196 170 204', '#fbfff6', 4) + rr(132, 160, 32, 30, 6, b.sub) + ln('M138 168H158M138 176H158M138 184H158', '#fff', 3) + rr(30, 208, 150, 14, 7, DK), front: lamp(28, 150, 8), gear: [124, 132, rr(118, 80, 13, 56, 5, GR) + rr(113, 72, 23, 13, 5, DK)], wheels: [[62, 25], [200, 52]], face: [84, 170, .85], fx: puff('fx0', 124, 58, 10) + puff('fx1', 136, 40, 13) + puff('fx2', 150, 22, 9) }; },
    grape: function (b, M) { return { shell: p('M182 124Q200 74 236 72L222 140Z', b.sub) + p('M182 206Q200 256 236 258L222 190Z', b.sub) + p('M224 116Q134 84 72 112Q28 134 12 165Q28 196 72 218Q134 246 224 214Z', M) + p('M50 124Q26 142 12 165Q26 188 50 206Q36 165 50 124Z', b.sub) + rr(216, 120, 18, 90, 8, SIL) + [[150, 140], [186, 140]].map(function (q) { return ci(q[0], q[1], 14, SIL) + ci(q[0], q[1], 9.5, GL); }).join('') + ln('M134 196H206', b.light, 8) + [[112, 108], [130, 105], [148, 105]].map(function (q) { return ci(q[0], q[1], 7, b.light); }).join(''), front: '', gear: [234, 165, p('M234 136Q268 146 276 165Q268 184 234 194Z', '#ffb13d') + p('M234 148Q254 154 260 165Q254 176 234 182Z', '#fff0a0')], wheels: [], face: [92, 160, .95] }; },
    mint: function (b, M) { return { shell: p('M22 210V146Q22 104 62 104H122V216H28Q22 216 22 210Z', M) + rr(112, 88, 144, 128, 26, M) + glass('M36 138Q38 116 64 116H74V138Z') + glass('M84 116H110V138H84Z') + ln('M140 116H232M140 136H232', '#fff', 8) + rr(138, 154, 98, 40, 10, b.dark) + leaf(162, 184, 1.1, b.light, 0) + bumper(14, 206, 244) + leaf(78, 104, .9, b.dark, -116) + leaf(94, 104, .9, b.dark, -30) + rr(40, 92, 24, 14, 7, '#ffb13d'), front: lamp(30, 192, 8), gear: [122, 220, [-34, -17, 0, 17, 34].map(function (d, i) { return ln('M' + (122 + d) + ' 228L' + (122 + d * 1.25) + ' 254', i % 2 ? '#ffd34d' : '#ff9f6b', 14); }).join('') + rr(78, 214, 88, 16, 8, b.dark)], wheels: [[52, 23], [208, 26]], face: [76, 168, .8], fx: [[84, 244], [66, 252], [170, 250]].map(function (q, i) { return part('fx' + i, q[0], q[1], p('M' + q[0] + ' ' + (q[1] - 9) + 'l3 6l6 3l-6 3l-3 6l-3 -6l-6 -3l6 -3Z', '#ffd43b'), true); }).join('') }; },
    pudding: function (b, M) { return { shell: p('M70 74H244Q256 74 257 88L264 218H20V160Q20 128 50 122L56 88Q58 74 70 74Z', M) + p('M70 74H244Q256 74 257 88L259 104Q246 116 234 102Q218 92 204 104Q190 118 174 102Q158 92 142 104Q128 118 112 102Q94 92 80 104Q66 116 53 104L56 88Q58 74 70 74Z', b.sub) + p('M128 74Q126 54 146 56Q142 36 160 36Q176 52 170 74Z', '#fff', { stroke: '#f0dcc0', 'stroke-width': 3 }) + glass('M34 144Q38 128 60 128H78V144Z') + door(126, 130, 32, 76, b.sub) + glass('M180 142H240V174H180Z') + rr(20, 190, 244, 8, 0, b.sub) + bumper(12, 210, 256), front: lamp(28, 186, 8), gear: [210, 132, p('M172 128H248L256 146Q248 154 240 146Q232 154 224 146Q217 154 210 146Q203 154 196 146Q188 154 180 146Q172 154 164 146Z', '#ff9f6b') + p('M187 128H202L196 146Q188 154 180 146ZM218 128H233L240 146Q232 154 224 146Z', '#fff')], wheels: [[72, 25], [212, 25]], face: [80, 168, .82] }; }
  };
  function rideArt(b, M, f) {
    var r = RIDE[b.id](b, M), under = b.id === 'mint' || b.id === 'grape' || b.id === 'melon' || b.id === 'mango', gear = part('gear', r.gear[0], r.gear[1], r.gear[2]);
    var w = r.wheels.map(function (q, i) { return part('w' + i, q[0], 262 - q[1], wheel(q[0], 262 - q[1], q[1], b.sub)); }).join('');
    return part('ride', 140, 262, (r.fx || '') + (r.prop ? part('prop', r.prop[0], r.prop[1], r.prop[2]) : '') + (under ? gear : '') + part('shell', 140, 180, r.shell + r.front) + (under ? '' : gear) + w + part('rface', r.face[0], r.face[1], rr(r.face[0] - 46 * r.face[2], r.face[1] - 24 * r.face[2], 92 * r.face[2], 58 * r.face[2], 26 * r.face[2], '#fff8ec', { stroke: b.dark, 'stroke-width': 3.5 }) + face(f, r.face[0], r.face[1], r.face[2])));
  }
  function svg(id, o) {
    o = o || {}; var b = o.gold ? goldOf(byId[id]) : byId[id]; if (!b) throw new Error('없는 로봇: ' + id);
    var g = 'sb' + (++seq), M = 'url(#' + g + ')', f = o.face || 'happy';
    return '<svg data-raw="" data-bot="' + id + '" data-form="' + (o.both ? 'both' : o.form || 'bot') + '" data-face="' + f + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280" style="overflow:visible" role="img" aria-label="' + b.name + '"><defs><radialGradient id="' + g + '" cx=".32" cy=".2" r=".98"><stop offset="0" stop-color="' + b.light + '"/><stop offset=".4" stop-color="' + b.main + '"/><stop offset="1" stop-color="' + b.dark + '"/></radialGradient></defs>' +
      (part('shadow', 140, 264, ov(140, 264, o.form === 'ride' ? 118 : 72, 9, INK, { opacity: .16 })) + part('all', 140, 262, (o.both ? botArt(b, M, f) + rideArt(b, M, f) : o.form === 'ride' ? rideArt(b, M, f) : botArt(b, M, f)))).split('fill="' + M + '"').join('fill="' + M + '" stroke="' + b.dark + '" stroke-width="1.8"') + '</svg>';
  }
  function ball(o) {
    o = o || {}; var c = COLORS[o.color] || o.color || COLORS.red, t = o.text == null ? '' : String(o.text).replace(/[&<>]/g, '');
    return '<svg data-raw="" data-ball="" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + ci(50, 50, 46, c) + p('M10 72A46 46 0 0 0 92 68A60 60 0 0 1 10 72Z', '#000', { opacity: .13 }) + shine(32, 26, 13, 7) + (t ? ci(50, 52, 29, '#fff', { opacity: .94 }) + '<text x="50" y="53" text-anchor="middle" dominant-baseline="central" font-family="Jua,sans-serif" font-size="' + (t.length > 3 ? 20 : t.length > 1 ? 30 : 42) + '" fill="' + INK + '">' + t + '</text>' : '') + '</svg>';
  }

  // ---- 움직임. 모두 끝이 있음
  var R = function (d) { return 'rotate(' + d + 'deg)'; }, T = function (x, y, e) { return 'translate(' + x + 'px,' + y + 'px)' + (e || ''); }, S = function (x, y) { return 'scale(' + x + ',' + (y === undefined ? x : y) + ')'; }, N = 'none';
  var PUFF = [0, 1, 2].map(function (i) { return ['fx' + i, [{ transform: S(.2), opacity: 0 }, { transform: S(1), opacity: 1, offset: .3 + i * .12 }, { transform: T(14, -18, S(1.4)), opacity: 0 }]]; });
  var ROLL = ['w0', 'w1', 'w2'].map(function (w) { return [w, [R(0), R(-960)]]; });
  var FAST = ['rotor', [S(1), S(.15, 1), S(1), S(.15, 1), S(1), S(.15, 1), S(1), S(.15, 1), S(1)]], PROP = ['prop', [R(0), R(1080)]];
  var ACTS = {
    hello: [900, [['armR', [R(0), R(-118), R(-88), R(-118), R(0)]], ['head', [R(0), R(5), R(-3), R(0)]]]],
    throw: [700, [['armR', [R(0), R(-125), R(-130), R(-30), R(0)]], ['bot', [R(0), R(7), R(7), R(-6), R(0)]]]],
    catch: [650, [['armL', [R(0), R(70), R(60), R(0)]], ['armR', [R(0), R(-70), R(-60), R(0)]], ['bot', [T(0, 0), T(0, -8), T(0, 2), T(0, 0)]]]],
    kick: [650, [['legR', [R(0), R(22), R(-48), R(0)]], ['bot', [R(0), R(-4), R(6), R(0)]]]],
    cheer: [1000, [['armL', [R(0), R(120), R(95), R(120), R(0)]], ['armR', [R(0), R(-120), R(-95), R(-120), R(0)]], ['bot', [T(0, 0), T(0, -14), T(0, 0), T(0, -14), T(0, 0)]]]],
    nod: [450, [['head', [T(0, 0), T(0, 7), T(0, 0)]]]],
    think: [800, [['head', [R(0), R(-9), R(-9), R(0)]]]],
    drive: [1200, ROLL.concat([FAST, PROP, ['all', [T(0, 0), T(10, 0), T(-26, -3), T(-22, 0), T(-26, -3), T(0, 0)]]])]
  };
  var SPECIAL = {
    mango: [1600, ROLL.concat(PUFF, [['all', [T(0, 0), T(-6, -2), T(0, 0), T(-6, -2), T(0, 0)]]])],
    kiwi: [1800, [['rotor', FAST[1].concat(FAST[1])], PROP, ['all', [T(0, 0), T(-4, -46, R(-5)), T(6, -50, R(3)), T(0, 0)]], ['shadow', [S(1), S(.6), S(.6), S(1)]]]],
    berry: [1800, [PROP].concat(PUFF, [['all', [T(0, 0), T(-8, 22, R(-8)), T(-12, 22), T(0, 0)]]])],
    waffle: [1500, [['gear', [R(0), R(16), R(-26), R(-22), R(0)]], ['all', [R(0), R(-1.5), R(1), R(0)]]]],
    cherry: [1700, [['gear', [R(0), R(36), R(36), R(36), R(0)]]]],
    cookie: [1600, [['gear', [R(0), R(360)]], ['all', [T(0, 0), T(0, -2), T(0, 0), T(0, -2), T(0, 0)]]]],
    melon: [1500, ROLL.concat(PUFF, [['all', [T(0, 0), T(6, 0, R(11)), T(4, 0, R(9)), T(0, 0)]]])],
    grape: [1900, [['gear', [S(1), S(1.5, 1.1), S(1.1, .9), S(1.6, 1.1), S(1.2, 1), S(1)]], ['all', [T(0, 0), T(8, 0), T(-22, -44, R(18)), T(-26, -48, R(18)), T(0, 0)]], ['shadow', [S(1), S(1), S(.6), S(.6), S(1)]]]],
    mint: [1500, ROLL.concat(PUFF, [['gear', [T(0, 0), T(-8, 0), T(8, 0), T(-8, 0), T(8, 0), T(0, 0)]]])],
    pudding: [1700, [['gear', [S(1), S(1.25, 1.9), S(1.2, 1.7), S(1.2, 1.7), S(1)]], ['all', [T(0, 0), T(0, -4), T(0, 0)]]]]
  };
  // 로봇 -> 탈것: 팔다리를 접고, 얼굴이 운전석으로 가고, 차 몸이 펴지고, 바퀴와 장비가 나옴. 거꾸로 돌리면 로봇
  function morph(b) {
    var r = RIDE[b.id](b, ''), dx = r.face[0] - 140, dy = r.face[1] - 86, k = r.face[2] / (.95 * HS), H = function (s, o, op) { return { transform: s, offset: o, opacity: op === undefined ? 1 : op }; };
    // 머리 조각의 중심은 (140,128), 얼굴은 42 위
    var hx = dx, hy = r.face[1] + 42 * HS * k - 128;
    var m = [
      ['armL', [H(N, 0), H(T(34, 14, R(-20) + ' ' + S(.55)), .3), H(T(44, 26, S(.3)), .5), H(T(44, 26, S(.1)), .7, 0), H(T(44, 26, S(.1)), 1, 0)]],
      ['armR', [H(N, 0), H(T(-34, 14, R(20) + ' ' + S(.55)), .3), H(T(-44, 26, S(.3)), .5), H(T(-44, 26, S(.1)), .7, 0), H(T(-44, 26, S(.1)), 1, 0)]],
      ['legL', [H(N, 0), H(T(8, -6, S(1, .45)), .3), H(T(14, -10, S(.4, .3)), .55), H(T(14, -10, S(.2)), .7, 0), H(T(14, -10, S(.2)), 1, 0)]],
      ['legR', [H(N, 0), H(T(-8, -6, S(1, .45)), .3), H(T(-14, -10, S(.4, .3)), .55), H(T(-14, -10, S(.2)), .7, 0), H(T(-14, -10, S(.2)), 1, 0)]],
      ['back', [H(N, 0), H(S(.7), .3), H(S(.3), .55), H(S(.2), .7, 0), H(S(.2), 1, 0)]],
      ['chest', [H(N, 0), H(T(0, 22), .3), H(T(0, 16, S(1.1, .9)), .5), H(T(0, 10, S(.6)), .72, 0), H(T(0, 10, S(.6)), 1, 0)]],
      ['head', [H(N, 0), H(T(0, 20), .3), H(T(hx, hy, S(k)), .68), H(T(hx, hy, S(k)), .76, 0), H(T(hx, hy, S(k)), 1, 0)]],
      ['shell', [H(S(.3, .3), 0, 0), H(S(.35, .3), .3, 0), H(S(.5, .45), .38), H(S(1.05, .96), .72), H(S(.98, 1.03), .84), H(N, 1)]],
      ['rface', [H(N, 0, 0), H(N, .66, 0), H(N, .74), H(N, 1)]],
      ['gear', [H(S(.1), 0, 0), H(S(.1), .68, 0), H(S(1.15), .88), H(N, 1)]],
      ['prop', [H(S(.1), 0, 0), H(S(.1), .68, 0), H(R(360), 1)]]
    ];
    r.wheels.forEach(function (q, i) { var c = T(140 - q[0], -40, S(.2)); m.push(['w' + i, [H(c, 0, 0), H(c, .42, 0), H(c, .46), H(T(0, 0, R(-300)), .78 + i * .05), H(T(0, 0, R(-360)), 1)]]); });
    return m;
  }
  function mount(host, id, o) {
    var b = byId[id], st = { form: (o && o.form) || 'bot', face: (o && o.face) || 'happy', gold: !!(o && o.gold) }, run = [], alive = true, timer, busy = false, tk = 0, waits = [];
    function draw() { stop(); host.innerHTML = svg(id, st); }
    function stop() { run.forEach(function (a) { a.cancel(); }); run = []; }
    function move(n, steps, ms, lin) {
      var e = host.querySelector('[data-p="' + n + '"]'); if (!e || !e.animate) return;
      run.push(e.animate(steps.map(function (s) { return typeof s === 'string' ? { transform: s } : s; }), { duration: ms, easing: lin ? 'linear' : 'ease-in-out', fill: 'both' }));
    }
    function wait(ms) { return new Promise(function (ok) { var w = { ok: ok, t: setTimeout(function () { waits = waits.filter(function (x) { return x !== w; }); ok(); }, ms) }; waits.push(w); }); }
    function act(n) {
      if (!alive || busy) return Promise.resolve();
      var ride = n === 'special' || n === 'drive', d = n === 'special' ? SPECIAL[id] : ACTS[n];
      if (!d || ride !== (st.form === 'ride')) return Promise.resolve();
      if (still()) return Promise.resolve();
      stop(); d[1].forEach(function (m) { move(m[0], m[1], d[0]); }); var me = ++tk;
      return wait(d[0]).then(function () { if (alive && me === tk && !busy) stop(); });
    }
    function transform(to) {
      to = to || (st.form === 'bot' ? 'ride' : 'bot'); if (!alive || busy || to === st.form) return Promise.resolve();
      stop(); busy = true; var back = to === 'bot', ms = MORPH_MS; if (still() || !host.firstChild || !host.firstChild.animate) { st.form = to; draw(); busy = false; return Promise.resolve(); }
      host.innerHTML = svg(id, { form: st.form, face: st.face, both: true, gold: st.gold });
      morph(b).forEach(function (m) { var k = m[1]; if (back) k = k.slice().reverse().map(function (s) { return { transform: s.transform, opacity: s.opacity, offset: 1 - s.offset }; }); move(m[0], k, ms, true); });
      return wait(ms).then(function () { if (!alive) return; st.form = to; busy = false; draw(); });
    }
    function blink() { timer = setTimeout(function () { if (!alive) return; if (st.face === 'happy' && !busy) { var e = host.querySelector('[data-p="eyes"]'); if (e && e.animate) e.animate([{ transform: S(1) }, { transform: S(1, .1) }, { transform: S(1) }], 160); } blink(); }, 2600 + Math.random() * 2600); }
    draw(); if (!(o && o.still)) blink();
    return { info: b, act: act, transform: transform, get now() { return st.form; }, face: function (f) { st.face = f; if (!busy) draw(); }, form: function (f) { if (busy) return; st.form = f; draw(); }, gold: function (v) { st.gold = !!v; if (!busy) draw(); }, destroy: function () { alive = false; clearTimeout(timer); waits.forEach(function (w) { clearTimeout(w.t); w.ok(); }); waits = []; stop(); host.innerHTML = ''; }, get timers() { return waits.length + (alive ? 1 : 0); }, get busy() { return busy; } };
  }
  // 31번 의뢰서(2027-01-02): 달리는 동작 + 황금색 (31_로봇달리기.js 를 그대로 더함)
  function goldOf(b) { var c = {}; for (var k in b) c[k] = b[k]; c.main = '#ffc933'; c.dark = '#d08a00'; c.light = '#fff3b0'; return c; }

  // 달리는 동작을 n장으로 구움 (AnimalPals.sheet 와 같은 모양 — scene.js 가 그대로 그림)
  function pose(id, t, go) {
    var w = Math.sin(t * Math.PI * 2), a = Math.abs(w), q = go
      ? { legL: 'translate(0 ' + -16 * Math.max(0, w) + ')', legR: 'translate(0 ' + -16 * Math.max(0, -w) + ')', armL: 'rotate(' + 28 * w + ')', armR: 'rotate(' + 28 * w + ')', all: 'translate(0 ' + -7 * a + ') rotate(' + 3 * w + ')', shadow: 'scale(0)' }
      : { all: 'translate(0 ' + -3 * a + ')', shadow: 'scale(0)' }, s = svg(id, { face: go ? 'joy' : 'happy' });
    for (var k in q) s = s.replace('data-p="' + k + '"', 'data-p="' + k + '" transform="' + q[k] + '"');
    return s;
  }
  function sheet(id, m, o) {
    o = o || {}; var n = o.n || 12, z = o.size || 200, cv = document.createElement('canvas'), x = cv.getContext('2d'), jobs = []; cv.width = z * n; cv.height = z;
    for (var i = 0; i < n; i++) (function (i) { jobs.push(new Promise(function (ok, no) {
      var im = new Image(); im.onload = function () { x.drawImage(im, i * z, 0, z, z); ok(); }; im.onerror = no;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pose(id, i / n, m === 'go').replace('viewBox="0 0 280 280"', 'viewBox="-60 -60 400 400" width="' + z + '" height="' + z + '"'));
    })); })(i);
    return Promise.all(jobs).then(function () { return { canvas: cv, n: n, size: z, ms: m === 'go' ? 520 : 1600, pad: 60 }; });
  }
  var api = { sheet: sheet, list: list, get: function (id) { return byId[id]; }, svg: svg, ball: ball, mount: mount, colors: COLORS, acts: Object.keys(ACTS).concat('special') };
  export default api;
