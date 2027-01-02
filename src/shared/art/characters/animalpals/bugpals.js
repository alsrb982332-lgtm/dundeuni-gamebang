/* 곤충·연못 친구들 (Bug Pals) 2판 - 든든이 게임방용 오리지널 곤충 14마리 + 연못 친구 4마리
 * 풀밭 7(run·jump) · 연못 6(swim) · 하늘 5(fly). 동물 친구 30마리와 같은 점토 그림체·같은 얼굴·같은 쓰는 법.
 * animalpals.js 가 불러 쓴다 →
 *   AnimalPals.svg('ant') · mount · sheet · <AnimalPal id="ant"> · <PalPic id="ant"> 그대로.
 * 모두 오른쪽을 본다. 바닥 y=258. 곤충은 다리가 여섯 개 (애벌레는 앞다리 여섯 개 + 배다리).
 */
export function addBugs(Z) {
  'use strict';
  var A = Z.A, POSE = Z.POSE, SLOW = Z.SLOW, INK = Z.INK, part = Z.part, C = Z.C, clip = Z.clip, ci = Z.ci, ov = Z.ov, ro = Z.ro, rr = Z.rr, p = Z.p, ln = Z.ln, at = Z.at, shine = Z.shine, eyes = Z.eyes, smile = Z.smile, mix = Z.mix;
  var PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, abs = Math.abs;
  var dk = function (c, k) { return mix(c, '#4b3560', k === undefined ? .28 : k); };

  // ---- 조각
  // 꺾인 다리 하나. (x,y) = 몸에 붙는 곳, dx = 발이 나가는 쪽
  function leg(n, x, y, dx, c, w, foot) { return part(n, x, y, ln('M' + x + ' ' + y + 'L' + (x + dx * .72) + ' ' + (y + 12) + 'L' + (x + dx) + ' 250', c, w || 9) + ov(x + dx + 4, 251, 9, 6, C(foot || c))); }
  // 여섯 다리: 먼 쪽 셋(F)은 몸 뒤, 가까운 쪽 셋(N)은 몸 앞. xs = 뒤·가운데·앞
  function legs(side, xs, y, c, w, foot) { var f = side === 'F', k = f ? dk(c) : c; return [[-24, 0], [-5, 1], [20, 2]].map(function (q) { return leg(side + q[1], xs[q[1]] + (f ? 13 : 0), y - (f ? 4 : 0), q[0], k, w, f ? dk(foot || c) : foot); }).join(''); }
  // 더듬이. 끝에 동그란 공
  function feeler(n, x, y, d, ex, ey, c, r, tip) { return part(n, x, y, ln('M' + x + ' ' + y + d, c, 6) + (r ? ci(ex, ey, r, C(tip || c)) : '')); }
  // 속이 비치는 날개. a = 기울기
  function glass(n, x, y, L, w, a, o) {
    o = o || {}; var d = 'M0 0C' + (-w) + ' ' + (-L * .3) + ' ' + (-w * 1.05) + ' ' + (-L) + ' ' + (-w * .1) + ' ' + (-L) + 'C' + w + ' ' + (-L) + ' ' + w * .75 + ' ' + (-L * .3) + ' 0 0Z';
    return part(n, x, y, '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + p(d, o.c || '#dff4ff', { opacity: o.o || .88, stroke: o.s || '#a3cfea', 'stroke-width': 4, 'stroke-linejoin': 'round' }) + ln('M0 -10L' + (-w * .1) + ' ' + (-L * .84) + 'M0 ' + (-L * .36) + 'L' + (-w * .5) + ' ' + (-L * .68) + 'M0 ' + (-L * .36) + 'L' + w * .44 + ' ' + (-L * .66), o.s || '#a3cfea', 2.6, { opacity: .8 }) + ro(-w * .36, -L * .74, w * .13, L * .13, 8, '#fff', { opacity: .9 }) + (o.spot ? ro(w * .16, -L * .88, w * .2, 5, -8, o.spot) : '') + '</g>');
  }
  function head(x, y, s) { return part('head', x - 30, y + 24, at(x, y, s)); }

  // ---- 곤충 14마리 + 연못 친구 4마리
  // === 풀밭
  A.ant = { c: '#c0583c', draw: function () { var c = '#c0583c';
    return legs('F', [108, 124, 140], 202, c, 8) + part('tail', 100, 194, ro(62, 182, 44, 35, -10, C(c)) + clip(ro(62, 182, 44, 35, -10, '#000'), ln('M44 140Q32 184 50 224M68 140Q58 184 76 224', dk(c, .22), 5)) + shine(54, 158, 15, 5, -14)) +
      ci(104, 194, 11, C(c)) + part('body', 128, 192, ov(132, 190, 27, 22, C(c)) + shine(126, 177, 9, 4)) + legs('N', [112, 128, 146], 204, c, 9) +
      head(190, 138, feeler('aF', 18, -36, 'Q24 -66 40 -60L54 -48', 54, -48, dk(c, .1), 7) + feeler('aN', -8, -38, 'Q-8 -72 12 -70L28 -60', 28, -60, c, 7.5) + ov(0, 0, 48, 44, C('#cd6747')) + shine(-14, -28, 13, 5) + eyes(8, -2, 1) + smile(10, 21, 1)); } };

  A.mantis = { c: '#86cf52', draw: function () { var c = '#86cf52', g = '#5fae3e', arm = function (n, x, y, f) { var k = f ? dk(c, .2) : c, e = f ? dk(g, .2) : g; // 낫 앞다리: 기도하듯 접힘
      return part(n, x, y, ln('M' + x + ' ' + y + 'L' + (x + 42) + ' ' + (y + 30), k, 15) + part(n + 's', x + 42, y + 30, p('M' + (x + 36) + ' ' + (y + 36) + 'Q' + (x + 62) + ' ' + (y + 20) + ' ' + (x + 62) + ' ' + (y - 24) + 'Q' + (x + 62) + ' ' + (y - 36) + ' ' + (x + 50) + ' ' + (y - 34) + 'Q' + (x + 50) + ' ' + (y + 4) + ' ' + (x + 32) + ' ' + (y + 24) + 'Z', C(e)) + ln('M' + (x + 47) + ' ' + (y - 14) + 'l-8 -2M' + (x + 44) + ' ' + (y) + 'l-8 -3M' + (x + 39) + ' ' + (y + 12) + 'l-7 -5', e, 4))); };
    var F = dk(c);
    return leg('F0', 92, 198, -26, F, 8) + leg('F1', 122, 198, 14, F, 8) + arm('armF', 164, 152, 1) + part('tail', 122, 186, p('M132 166Q84 158 18 204Q8 216 24 220Q92 226 136 204Z', C(c)) + p('M126 164Q78 152 22 186Q12 194 26 200Q84 200 128 190Z', C(g)) + ln('M108 172Q70 172 36 190', '#fff', 4, { opacity: .35 })) +
      part('body', 130, 192, p('M112 192Q122 150 146 108L172 116Q164 168 146 204Q118 214 112 192Z', C(c)) + shine(140, 146, 5, 18, 22)) + leg('N0', 104, 200, -26, c, 9) + leg('N1', 134, 200, 18, c, 9) + arm('armN', 150, 160, 0) +
      head(174, 88, feeler('aF', 12, -28, 'Q20 -56 42 -60', 42, -60, g, 0) + feeler('aN', -6, -28, 'Q-4 -60 16 -70', 16, -70, g, 0) + p('M-52 -24Q-50 -44 -28 -38Q4 -46 40 -38Q62 -42 60 -20Q54 10 24 32Q8 42 -10 32Q-44 8 -52 -24Z', C('#97db62')) + shine(-8, -30, 15, 5, -6) + eyes(6, -6, 1, { gap: 24 }) + smile(8, 19, .9)); } };

  A.stagbeetle = { c: '#7a4a33', draw: function () { var c = '#7a4a33', d = '#4d2f2a', jaw = function (n, k, m) { // 사슴뿔 같은 큰 턱: 둥글게 벌어졌다가 끝이 안으로. 안쪽에 가지 둘
      var q = function (a, b) { return (m * a) + ' ' + b; };
      return part(n, m * 15, -26, p('M' + q(6, -24) + 'Q' + q(16, -46) + ' ' + q(38, -62) + 'Q' + q(58, -82) + ' ' + q(46, -106) + 'Q' + q(38, -122) + ' ' + q(18, -122) + 'Q' + q(10, -118) + ' ' + q(17, -112) + 'Q' + q(31, -106) + ' ' + q(32, -95) + 'L' + q(16, -97) + 'Q' + q(9, -93) + ' ' + q(15, -87) + 'L' + q(31, -80) + 'Q' + q(26, -71) + ' ' + q(15, -64) + 'L' + q(5, -69) + 'Q' + q(-3, -67) + ' ' + q(1, -59) + 'L' + q(4, -54) + 'Q' + q(-10, -40) + ' ' + q(-10, -24) + 'Z', C(k)) + ln('M' + q(30, -62) + 'Q' + q(48, -80) + ' ' + q(40, -102), '#fff', 4, { opacity: .28 })); };
    return legs('F', [66, 100, 134], 210, d, 9) + part('tail', 104, 190, p('M22 198Q16 146 88 142Q140 142 142 196Q138 220 86 222Q32 222 22 198Z', C(c)) + ln('M30 178Q82 168 142 180', d, 4.5) + shine(74, 157, 24, 5.5, -8)) + part('body', 142, 190, p('M116 196Q114 144 146 142Q176 144 176 196Q172 220 146 220Q120 218 116 196Z', C(mix(c, '#4b3560', .2)))) + legs('N', [78, 114, 148], 214, d, 10) +
      head(184, 160, '<g transform="rotate(9)">' + jaw('jawF', dk(d, .1), 1) + jaw('jawN', d, -1) + '</g>' + ov(0, 0, 47, 41, C('#8d583d')) + shine(-16, -25, 11, 5) + eyes(9, -1, 1) + smile(11, 22, 1)); } };

  A.beetle = { c: '#e8963e', draw: function () { var c = '#e8963e', d = '#6b3526';
    return legs('F', [62, 94, 126], 206, d, 9) + part('tail', 100, 180, p('M18 190Q14 112 88 106Q140 106 142 188Q140 216 88 218Q30 218 18 190Z', C(c)) + ln('M26 162Q78 148 138 162', '#c06f2c', 4.5) + shine(72, 127, 25, 7, -12)) +
      part('body', 134, 180, p('M118 128Q124 92 156 84Q168 84 162 94Q150 102 152 128Z', C(d)) + p('M106 188Q102 110 142 106Q174 110 172 190Q168 214 138 214Q110 212 106 188Z', C('#d47f34'))) + legs('N', [74, 108, 140], 212, d, 10) +
      // 뿔: 얼굴 아래 앞쪽에서 나와 앞으로 휘어 위로 솟고, 끝이 두 갈래
      head(168, 148, ov(0, 0, 46, 42, C('#f0a650')) + shine(-16, -26, 12, 5) + eyes(4, -6, .96) + smile(-3, 16, .9) + part('horn', 24, 26, p('M18 25Q32 42 52 30Q82 8 88 -32L109 -48Q116 -57 104 -59Q95 -58 88 -51Q88 -62 82 -71Q75 -79 70 -69Q72 -52 70 -36Q62 -8 36 6Q22 10 18 25Z', C(d)) + ln('M44 22Q68 4 77 -30', '#fff', 4, { opacity: .3 }))); } };

  A.grasshopper = { c: '#b5d645', draw: function () { var c = '#b5d645', g = '#7fae35', hind = function (n, x, k) { return part(n, x, 196, p('M' + (x - 10) + ' 206Q' + (x - 46) + ' 176 ' + (x - 54) + ' 132Q' + (x - 48) + ' 116 ' + (x - 34) + ' 126Q' + (x - 2) + ' 156 ' + (x + 16) + ' 198Q' + (x + 6) + ' 214 ' + (x - 10) + ' 206Z', C(k)) + part(n + 's', x - 46, 128, ln('M' + (x - 46) + ' 130L' + (x - 62) + ' 244', dk(k, .12), 9) + ln('M' + (x - 62) + ' 250H' + (x - 42), dk(k, .12), 10))); };
    return hind('HF', 104, dk(c, .24)) + leg('F1', 138, 208, 4, dk(c), 8) + leg('F2', 160, 206, 20, dk(c), 8) + part('tail', 120, 190, p('M150 158Q84 146 26 184Q14 196 28 206Q88 224 150 214Z', C(c)) + p('M146 158Q80 144 20 172Q14 182 26 188Q92 192 146 184Z', C(g)) + ln('M120 166Q76 162 40 176', '#fff', 4, { opacity: .35 })) +
      part('body', 142, 190, ov(144, 186, 30, 31, C(mix(c, g, .35)))) + leg('N1', 130, 212, -4, c, 9) + leg('N2', 154, 210, 20, c, 9) + hind('HN', 92, c) +
      head(188, 140, feeler('aF', 16, -36, 'Q30 -60 52 -62', 52, -62, g, 5) + feeler('aN', -2, -38, 'Q6 -70 28 -76', 28, -76, g, 5.5) + p('M-44 -2Q-42 -44 2 -44Q46 -42 47 2Q46 40 14 46Q-40 48 -44 -2Z', C('#c3e057')) + shine(-12, -28, 13, 5) + eyes(9, -4, 1) + smile(13, 21, .95)); } };

  A.cricket = { c: '#9a6a4c', draw: function () { var c = '#9a6a4c', d = '#6b4438', hind = function (n, x, k) { return part(n, x, 198, p('M' + (x - 8) + ' 210Q' + (x - 42) + ' 188 ' + (x - 48) + ' 150Q' + (x - 42) + ' 134 ' + (x - 28) + ' 142Q' + (x + 2) + ' 164 ' + (x + 18) + ' 200Q' + (x + 8) + ' 218 ' + (x - 8) + ' 210Z', C(k)) + part(n + 's', x - 40, 146, ln('M' + (x - 40) + ' 148L' + (x - 54) + ' 244', dk(k, .12), 9) + ln('M' + (x - 54) + ' 250H' + (x - 34), dk(k, .12), 10))); };
    return ln('M48 190Q24 180 8 164M48 198Q24 196 4 190', d, 5) + hind('HF', 106, dk(c, .3)) + leg('F1', 138, 208, 4, dk(d), 8) + leg('F2', 160, 206, 20, dk(d), 8) + part('tail', 120, 190, ov(92, 190, 56, 31, C(c))) + part('body', 142, 188, ov(142, 186, 30, 31, C(d))) + part('wN', 130, 164, p('M136 160Q90 140 40 166Q32 176 44 182Q96 192 138 182Z', C('#d9a86c')) + ln('M124 166Q86 156 54 170M118 176Q88 170 64 176', '#b07c48', 3.5)) + leg('N1', 130, 212, -4, d, 9) + leg('N2', 154, 210, 20, d, 9) + hind('HN', 94, c) +
      head(188, 142, feeler('aF', 14, -36, 'Q22 -84 -30 -92', -30, -92, d, 0) + feeler('aN', 0, -36, 'Q0 -74 -56 -72', -56, -72, d, 0) + ci(0, 0, 46, C('#a97654')) + shine(-14, -28, 13, 5) + eyes(9, -3, 1, { ring: '#f3dcc0' }) + smile(11, 22, 1)); } };

  A.caterpillar = { c: '#8fd35a', draw: function () { var c = '#8fd35a', seg = function (i, x, r) { var k = i % 2 ? '#a6e06c' : c; return part('s' + i, x, 250, ln('M' + (x - 9) + ' 236V250M' + (x + 9) + ' 236V250', i > 2 ? '#e8743f' : '#5fa83f', 11) + ci(x, 210, r, C(k)) + ci(x - 2, 200, 7.5, '#ffd84d') + ci(x - 2, 200, 3.6, '#ff8a4a') + ln('M' + (x - 8) + ' ' + (212 - r) + 'l-3 -10M' + (x + 6) + ' ' + (211 - r) + 'l3 -10', '#5fa83f', 4)); };
    return seg(0, 32, 26) + seg(1, 64, 30) + seg(2, 98, 33) + seg(3, 132, 35) + seg(4, 164, 34) +
      head(196, 156, feeler('aF', 18, -38, 'Q24 -60 38 -66', 38, -66, '#5fa83f', 7.5, '#ff8a4a') + feeler('aN', -12, -40, 'Q-14 -62 -2 -72', -2, -72, '#5fa83f', 8, '#ff8a4a') + ci(0, 0, 49, C('#a3de66')) + shine(-14, -30, 14, 5) + eyes(8, -3, 1.04) + smile(10, 22, 1.05)); } };

  // === 연못
  A.divingbeetle = { c: '#3f8573', draw: function () { var c = '#3f8573', oar = function (n, x, y, k) { return part(n, x, y, ln('M' + x + ' ' + y + 'L' + (x - 26) + ' ' + (y + 30), k, 11) + ln('M' + (x - 34) + ' ' + (y + 34) + 'l-16 2M' + (x - 42) + ' ' + (y + 42) + 'l-16 5M' + (x - 48) + ' ' + (y + 52) + 'l-15 8', '#f3c95a', 5) + ln('M' + (x - 26) + ' ' + (y + 30) + 'Q' + (x - 40) + ' ' + (y + 42) + ' ' + (x - 48) + ' ' + (y + 62), k, 13)); };
    var b = 'M26 170Q44 108 124 106Q186 108 200 168Q184 214 118 216Q50 214 26 170Z';
    return oar('oF', 126, 190, '#a97a35') + leg6('lF', 170, 196, '#a97a35') + part('bub', 22, 168, ci(20, 166, 14, '#dff6ff', { opacity: .85, stroke: '#9ad6ee', 'stroke-width': 3.5 }) + ci(16, 161, 4, '#fff') + ci(-4, 146, 7, '#dff6ff', { opacity: .8, stroke: '#9ad6ee', 'stroke-width': 3 })) +
      part('body', 120, 164, p(b, C(c)) + clip(p(b, '#000'), ln('M28 176Q108 226 200 176', '#f3c95a', 15) + ln('M36 152Q92 136 150 150', dk(c, .2), 4.5) + ln('M150 104Q138 160 156 216', '#f3c95a', 5)) + shine(92, 126, 25, 6, -10)) +
      head(196, 152, feeler('aF', 20, -30, 'Q38 -46 52 -42', 52, -42, '#c8953f', 0) + feeler('aN', 4, -36, 'Q16 -60 34 -62', 34, -62, '#c8953f', 0) + ov(0, 0, 46, 42, C('#4d9883')) + shine(-12, -26, 12, 5) + eyes(8, -2, 1) + smile(10, 21, 1)) + oar('oN', 106, 198, '#c8953f') + leg6('lN', 158, 204, '#c8953f'); } };
  function leg6(n, x, y, c) { return part(n, x, y, ln('M' + x + ' ' + y + 'L' + (x + 4) + ' ' + (y + 24) + 'M' + (x - 22) + ' ' + (y + 4) + 'L' + (x - 24) + ' ' + (y + 28), c, 8)); }

  A.waterstrider = { c: '#7d8fc4', draw: function () { var c = '#7d8fc4', d = '#55639a', L = function (n, x, y, fx, k, w) { return part(n, x, y, ln('M' + x + ' ' + y + 'Q' + (x + (fx - x) * .5) + ' ' + (y - 46) + ' ' + (x + (fx - x) * .78) + ' ' + (y + 8) + 'L' + fx + ' 238', k, w)); }, ring = function (n, x, y, a) { return part(n, x, y, ov(x, y, a, a * .24, 'none', { stroke: '#ffffff', 'stroke-width': 5, opacity: .9 }) + ov(x, y, a * .55, a * .13, 'none', { stroke: '#a9dcf2', 'stroke-width': 4 })); };
    // 물 위에 서는 벌레: 긴 다리 끝마다 동그란 물결
    return ring('r0', 20, 240, 26) + ring('r1', 84, 250, 24) + ring('r2', 196, 252, 24) + ring('r3', 262, 240, 24) + L('F0', 112, 184, 44, dk(d, .2), 6) + L('F1', 142, 184, 240, dk(d, .2), 6) +
      part('body', 120, 182, p('M28 184Q34 172 76 168Q134 158 168 172Q176 190 160 200Q96 208 44 196Q28 194 28 184Z', C(c)) + ln('M46 186Q96 194 156 186', '#e9eefb', 6, { opacity: .8 }) + shine(108, 172, 22, 4, -5)) + L('N0', 104, 190, 16, d, 7) + L('N1', 134, 192, 262, d, 7) + part('arm', 164, 190, ln('M160 190Q166 214 186 216M172 190Q182 208 204 206', d, 7)) +
      head(184, 142, feeler('aF', 18, -32, 'Q34 -56 56 -54', 56, -54, d, 5) + feeler('aN', 0, -36, 'Q8 -66 32 -70', 32, -70, d, 5.5) + ov(0, 0, 44, 41, C('#8c9dd0')) + shine(-12, -25, 12, 5) + eyes(8, -2, 1) + smile(10, 20, 1)); } };

  // === 하늘
  A.ladybug = { c: '#f0493e', draw: function () { var c = '#f0493e', k = '#4a4058', shell = function (n, x, y, f) { var s = 'M' + x + ' ' + y + 'Q' + (x - 30) + ' ' + (y - 62) + ' ' + (x - 86) + ' ' + (y - 42) + 'Q' + (x - 128) + ' ' + (y - 18) + ' ' + (x - 114) + ' ' + (y + 22) + 'Q' + (x - 106) + ' ' + (y + 42) + ' ' + (x - 78) + ' ' + (y + 40) + 'Q' + (x - 34) + ' ' + (y + 34) + ' ' + x + ' ' + y + 'Z'; return part(n, x, y, p(s, C(f ? dk(c, .24) : c)) + clip(p(s, '#000'), [[-40, -22, 11], [-76, -26, 12], [-60, 10, 13], [-98, 8, 12]].map(function (q) { return ci(x + q[0], y + q[1], q[2], k); }).join('')) + (f ? '' : shine(x - 62, y - 42, 15, 5, -6))); };
    return shell('shF', 158, 146, 1) + glass('wF', 140, 150, 92, 24, -64) + part('body', 112, 178, ro(106, 182, 56, 33, -8, C(k))) + part('fN', 118, 204, ln('M84 208V224M108 210V226M132 206V222', k, 7)) + glass('wN', 126, 154, 96, 26, -78) + shell('shN', 148, 158, 0) +
      head(182, 148, feeler('aF', 18, -34, 'Q24 -58 42 -62', 42, -62, k, 7) + feeler('aN', -4, -38, 'Q-4 -64 14 -72', 14, -72, k, 7.5) + ci(0, 0, 46, C('#5a4f6c')) + ov(8, 8, 37, 33, '#ffe3d2') + shine(-20, -28, 10, 5) + eyes(9, 2, .94) + smile(10, 23, .95)); } };

  A.dragonfly = { c: '#3fa9d6', draw: function () { var c = '#3fa9d6', t = '';
    for (var i = 0; i < 6; i++) t += ov(104 - i * 18.5, 182 + i * 2.6, 15, 13.5 - i * 1.1, C(i % 2 ? '#7fd3ee' : c));
    return glass('wF', 142, 158, 112, 23, 2, { spot: '#ff8f5a' }) + glass('wF2', 126, 160, 104, 23, -34, { spot: '#ff8f5a' }) + part('tail', 112, 182, t) + part('body', 132, 178, ov(134, 178, 33, 27, C(c)) + ln('M118 168L126 188M134 164L142 188', '#bfeaf7', 5)) + part('fN', 140, 196, ln('M122 200L114 218M138 202L134 222M152 200L156 218', '#2c6f93', 6)) +
      head(184, 148, ci(-20, -16, 31, C('#ff9a5c')) + ci(34, -16, 27, C('#f2834a')) + ov(6, 8, 42, 36, C('#6cc6e6')) + shine(-28, -32, 9, 5) + eyes(8, 1, 1.02, { gap: 18 }) + smile(10, 24, 1)) + glass('wN', 134, 164, 120, 27, -14, { o: .9, spot: '#ff8f5a' }) + glass('wN2', 118, 166, 110, 26, -58, { o: .9, spot: '#ff8f5a' }); } };

  A.fly = { c: '#7f8fb5', draw: function () { var c = '#7f8fb5', d = '#4f5a80';
    return glass('wF', 126, 152, 92, 25, -40) + part('tail', 96, 182, ro(88, 184, 48, 37, -8, C(c)) + clip(ro(88, 184, 48, 37, -8, '#000'), ln('M66 140Q56 184 72 226M90 140Q80 184 96 226', d, 6)) + shine(78, 160, 15, 5, -10)) + part('body', 132, 176, ov(132, 176, 30, 29, C(d))) + part('fN', 112, 206, ln('M84 214L76 230M106 216L102 234M126 208L126 228', d, 7)) +
      head(184, 142, ln('M2 -40L-4 -58M14 -40L24 -56', d, 5) + ro(-24, -6, 29, 35, 8, C('#f0604f')) + ro(42, -6, 23, 33, -8, C('#dd4d44')) + ov(9, 4, 36, 40, C('#9aa8c9')) + shine(-34, -26, 8, 5) + eyes(9, -1, 1, { gap: 15 }) + smile(10, 22, .95)) + glass('wN', 112, 160, 100, 28, -62) +
      part('hands', 166, 196, part('h1', 156, 196, ln('M152 196Q172 220 200 206', d, 7.5)) + part('h2', 160, 200, ln('M146 202Q170 230 200 214', d, 7.5))); } };

  A.mosquito = { c: '#9a86b8', draw: function () { var c = '#9a86b8', d = '#5d4d7c', thin = function (n, x, y, dx, h) { return part(n, x, y, ln('M' + x + ' ' + y + 'L' + (x + dx) + ' ' + (y - 14) + 'L' + (x + dx * 1.7) + ' ' + (y + h), d, 5) + ln('M' + (x + dx * 1.25) + ' ' + (y + h * .2) + 'L' + (x + dx * 1.4) + ' ' + (y + h * .45), '#fff', 5)); };
    return glass('wF', 134, 150, 88, 17, -28) + thin('l0', 110, 190, -26, 56) + thin('l1', 124, 192, -4, 62) + thin('l2', 142, 190, 18, 54) + part('tail', 118, 178, p('M130 166Q72 164 22 200Q16 212 28 212Q88 210 132 194Z', C(c)) + ln('M100 172L104 200M78 177L82 206M56 187L60 209', '#efe8fa', 6) ) + part('body', 132, 174, ov(134, 174, 25, 23, C(d))) +
      head(178, 140, feeler('aF', 18, -30, 'Q36 -50 56 -46', 56, -46, d, 0) + feeler('aN', 2, -34, 'Q14 -62 38 -64', 38, -64, d, 0) + ln('M30 -44l8 -10M42 -47l8 -8M16 -54l4 -12M26 -60l6 -10', d, 3.5) + ci(0, 0, 42, C('#a994c6')) + shine(-12, -25, 12, 5) + eyes(6, -7, .96, { blush: 0, gap: 18 }) + ov(-21, 9, 7, 5, '#ff7f93', { opacity: .45 }) + smile(-2, 22, .8) + /* 얼굴 한가운데 동그란 코, 거기서 침이 앞으로 */ part('nose', 7, 8, p('M6 3L86 34Q90 37 85 38L2 15Z', C(d)) + ln('M16 9L48 21', '#c9badf', 2.6) + ci(7, 8, 9.5, C('#7f6a9e')) + ci(4, 5, 2.8, '#fff', { opacity: .7 }))) + glass('wN', 120, 156, 96, 19, -48); } };

  A.firefly = { c: '#5a5f86', draw: function () { var c = '#5a5f86', g = '#d9f24a';
    return part('glow', 62, 186, ci(62, 186, 62, '#f4ff8a', { opacity: .28 }) + ci(62, 186, 47, '#f4ff8a', { opacity: .4 })) + glass('wF', 132, 154, 88, 22, -46) + part('body', 110, 180, ro(108, 180, 50, 31, -8, C(c)) ) + part('tail', 74, 186, ro(62, 186, 33, 29, -8, C(g)) + clip(ro(62, 186, 33, 29, -8, '#000'), ln('M66 150Q58 186 70 222', '#b7d832', 5)) + shine(54, 168, 10, 4.5)) + part('fN', 118, 204, ln('M92 208V224M114 210V226M136 204V220', '#3d4166', 7)) +
      part('shN', 148, 156, p('M150 156Q108 126 62 148Q52 158 62 166Q108 180 150 172Z', C('#454a72')) + ln('M128 152Q100 142 76 152', '#fff', 4, { opacity: .3 })) + ov(146, 162, 23, 27, C('#ff7d5c')) +
      head(184, 146, feeler('aF', 18, -36, 'Q26 -60 46 -62', 46, -62, '#3d4166', 6, g) + feeler('aN', -4, -38, 'Q-2 -68 18 -74', 18, -74, '#3d4166', 6.5, g) + ci(0, 0, 45, C('#6e749c')) + ov(9, 8, 35, 32, '#fff0d8') + shine(-20, -28, 10, 5) + eyes(9, 1, .94) + smile(10, 23, .95)) + glass('wN', 122, 158, 94, 25, -66); } };

  // === 연못 친구 (곤충은 아님: 개구리·두꺼비·도롱뇽·우파루파)
  function croaker(c, o) { var k = dk(c, .2), hind = function (n, x, f) { var q = f ? k : c; return part(n, x, 196, ro(x - 10, 198, 33, 21, -28, C(q)) + part(n + 's', x - 30, 210, ln('M' + (x - 30) + ' 212Q' + (x - 12) + ' 232 ' + (x - 22) + ' 242', q, 13) + p('M' + (x - 30) + ' 238L' + (x + 8) + ' 242Q' + (x + 14) + ' 246 ' + (x + 8) + ' 250L' + (x + 12) + ' 256Q' + (x - 20) + ' 262 ' + (x - 34) + ' 250Z', C(f ? dk(o.foot, .2) : o.foot)))); }, arm = function (n, x, f) { var q = f ? k : c; return part(n, x, 204, ln('M' + x + ' 204Q' + (x + 12) + ' 224 ' + (x + 4) + ' 240', q, 14) + p('M' + (x - 8) + ' 240L' + (x + 24) + ' 240Q' + (x + 28) + ' 250 ' + (x + 18) + ' 252H' + (x - 6) + 'Q' + (x - 14) + ' 246 ' + (x - 8) + ' 240Z', C(f ? dk(o.foot, .2) : o.foot))); };
    return hind('HF', 100, 1) + arm('armF', 164, 1) + part('body', 118, 190, ro(114, 188, o.rx, o.ry, -14, C(c)) + clip(ro(114, 188, o.rx, o.ry, -14, '#000'), ro(146, 218, 52, 26, -16, o.belly)) + (o.back || '') + shine(92, 156, 18, 5.5, -18)) + hind('HN', 88) + arm('armN', 146) +
      head(178, 146, ci(-19, -30, 22, C(c)) + ci(37, -30, 20, C(c)) + ov(6, 2, 55, 38, C(mix(c, '#ffffff', .1))) + ov(10, 20, 40, 17, o.belly, { opacity: .8 }) + (o.top || '') + eyes(9, -27, 1, { gap: 27, ring: o.ring || '#ffffff', blush: 0 }) + ov(-28, 8, 9, 6, '#ff7f93', { opacity: .45 }) + ov(48, 8, 8, 6, '#ff7f93', { opacity: .45 }) + smile(12, 10, 1.5)); }
  A.frog = { c: '#63c24d', draw: function () { return croaker('#63c24d', { rx: 56, ry: 37, belly: '#f3f9c8', foot: '#4aa63d', back: ln('M78 168Q104 152 134 158', '#a5e36f', 7) }); } };
  A.toad = { c: '#b58a58', draw: function () { var w = function (l) { return l.map(function (q) { return ci(q[0], q[1], q[2], C('#93683f')); }).join(''); }; return croaker('#b58a58', { rx: 62, ry: 43, belly: '#f2dfb8', foot: '#93683f', ring: '#ffd27a', back: w([[74, 176, 8], [90, 160, 6.5], [98, 184, 7], [114, 166, 8], [70, 198, 6], [122, 188, 5.5]]), top: w([[-34, -6, 5], [8, -22, 4.5], [-2, -14, 3.6]]) }); } };
  // 긴 꼬리로 헤엄치는 둘. o.gill = 우파루파 아가미
  function swimmer(c, o) { var k = dk(c, .22), lg = function (n, x, f) { var q = f ? k : c; return part(n, x, 204, ln('M' + x + ' 204L' + (x - 8) + ' 226', q, 13) + [-9, 0, 9].map(function (a) { return ln('M' + (x - 8) + ' 228L' + (x - 8 + a) + ' 237', q, 7); }).join('')); };
    return part('tail', 78, 190, p('M88 168Q40 158 -6 186Q-16 196 -2 202Q42 222 90 212Z', C(o.fin)) + p('M92 176Q44 172 4 194Q44 208 92 206Z', C(c)) + (o.tailDots || '')) + lg('HF', 96, 1) + lg('FF', 156, 1) + part('body', 118, 190, ro(118, 190, 54, 29, -3, C(c)) + clip(ro(118, 190, 54, 29, -3, '#000'), ov(126, 216, 50, 17, o.belly, { opacity: .85 })) + (o.dots || '') + shine(104, 170, 20, 5, -5)) + lg('HN', 86) + lg('FN', 146) +
      head(186, 152, (o.gill || '') + ov(0, 0, 52, 41, C(mix(c, '#ffffff', .12))) + shine(-14, -26, 13, 5) + (o.face || '') + eyes(10, -4, 1, { gap: 22 }) + smile(13, 18, 1.35)); }
  A.salamander = { c: '#5f6fa8', draw: function () { var y = '#ffd24a', s = function (l) { return l.map(function (q) { return ro(q[0], q[1], q[2], q[3], q[4] || 0, y); }).join(''); }; return swimmer('#5f6fa8', { fin: '#4d5b90', belly: '#cfd8f2', dots: s([[86, 180, 9, 6.5, -10], [110, 174, 8, 6], [134, 180, 9, 6.5, 12], [98, 196, 6, 4.5]]), tailDots: s([[58, 186, 8, 5.5], [32, 191, 6, 4.5]]), face: s([[-32, -14, 7, 5, -30], [-22, -28, 5, 4]]) }); } };
  A.axolotl = { c: '#ffb0c8', draw: function () { var g = '#f0618f', fr = function (n, x, y, a, l) { var t = ''; for (var i = 0; i < 4; i++) { var d = l * (.28 + i * .24), w = 9 - i * 1.6; t += ci(-w, -d, 7.5 - i * .6, C(g)) + ci(w, -d, 7.5 - i * .6, C(g)); } return part(n, x, y, '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + t + ci(0, -l * 1.12, 6, C(g)) + ln('M0 -2V' + (-l), '#ff9dbd', 6) + '</g>'); }; return swimmer('#ffb0c8', { fin: '#ff8fb2', belly: '#fff0f4', gill: fr('g0', -34, -18, -28, 42) + fr('g1', -44, -4, -66, 44) + fr('g2', -42, 12, -104, 38) + fr('g3', 36, -22, 24, 36) + fr('g4', 46, -8, 60, 34) }); } };

  // ---- 이름표. easy: 혼자 불러도 되는 쉬운 영어. 아니면 듣기만
  [['ant', 'land', 'ant', '개미', 1, 'run'], ['mantis', 'land', 'mantis', '사마귀', 1, 'run'], ['caterpillar', 'land', 'caterpillar', '애벌레', 1, 'run'], ['grasshopper', 'land', 'grasshopper', '메뚜기', 1, 'jump'], ['cricket', 'land', 'cricket', '귀뚜라미', 1, 'jump'], ['stagbeetle', 'land', 'stag beetle', '사슴벌레', 0, 'run'], ['beetle', 'land', 'beetle', '장수풍뎅이', 1, 'run'],
    ['divingbeetle', 'sea', 'diving beetle', '물방개', 0, 'swim'], ['waterstrider', 'sea', 'water strider', '소금쟁이', 0, 'swim'], ['frog', 'sea', 'frog', '개구리', 1, 'swim'], ['toad', 'sea', 'toad', '두꺼비', 1, 'swim'], ['salamander', 'sea', 'salamander', '도롱뇽', 0, 'swim'], ['axolotl', 'sea', 'axolotl', '우파루파', 0, 'swim'],
    ['ladybug', 'sky', 'ladybug', '무당벌레', 1, 'fly'], ['dragonfly', 'sky', 'dragonfly', '잠자리', 1, 'fly'], ['fly', 'sky', 'fly', '파리', 1, 'fly'], ['mosquito', 'sky', 'mosquito', '모기', 1, 'fly'], ['firefly', 'sky', 'firefly', '반딧불이', 1, 'fly']
  ].forEach(function (a) { var b = { id: a[0], home: a[1], en: a[2], ko: a[3], easy: !!a[4], verb: a[5], color: A[a[0]].c, bug: !/^(frog|toad|salamander|axolotl)$/.test(a[0]), pond: a[1] === 'sea' }; Z.list.push(b); Z.byId[b.id] = b; });

  // ---- 움직임
  function base(m, f) { var j = abs(sin(f)); return m === 'cheer' ? { all: { y: -26 * j, sy: 1 + .05 * j - .07 * (1 - j), sx: 1 - .03 * j + .05 * (1 - j), r: 4 * sin(f) }, shadow: { sx: 1 - .3 * j } } : { all: {} }; }
  function feel(o, f, k) { o.aN = { r: k * sin(f) }; o.aF = { r: k * sin(f + .8) }; return o; }
  // 세 다리씩 번갈아 (진짜 곤충 걸음)
  function walk(R, B) { return function (m, f) {
    var go = m === 'go', o = feel(base(m, f), go ? f * 2 : f, go ? 9 : 5), S = sin(f), v = go ? 1 : m === 'cheer' ? .5 : 0;
    [['N0', 0], ['N1', 3.14], ['N2', 0], ['F0', 3.14], ['F1', 0], ['F2', 3.14]].forEach(function (q) { var a = f + q[1]; o[q[0]] = { r: R * v * sin(a), y: -7 * v * max(0, cos(a)) }; });
    if (go) o.all = { y: -B * (.5 + .5 * cos(f * 2)), r: 1.8 * S };
    o.tail = { r: (go ? 3 : 1) * sin(f * (go ? 2 : 1) + 1), sy: 1 + .012 * S }; o.head = { y: (go ? 2.5 : 1.6) * sin(f * (go ? 2 : 1) + 2), r: go ? 2 * S : 0 }; o.shadow = o.shadow || { sx: .95 + .03 * S }; return o; }; }
  // 톡톡 뛰기
  function hop(H) { return function (m, f) {
    var go = m === 'go', o = feel(base(m, f), f, go ? 10 : 5), S = sin(f), u = max(0, S), g = max(0, -S);
    if (go) { o.all = { y: -H * u + 5 * g, r: -9 * cos(f) * (S > 0 ? 1 : .3) }; ['HN', 'HF'].forEach(function (n) { o[n] = { r: 20 * u - 6 * g }; o[n + 's'] = { r: 34 * u }; }); ['N1', 'N2', 'F1', 'F2'].forEach(function (n, i) { o[n] = { r: 26 * u * (i % 2 ? -1 : 1) }; }); o.tail = { r: 5 * u }; o.head = { r: -4 * u + 3 * g }; o.wN = { r: 14 * u }; o.shadow = { sx: .9 - .3 * u }; }
    else { o.head = { y: 1.6 * S }; o.tail = { sy: 1 + .012 * S }; } return o; }; }
  function flap(k, amp, y) { return function (m, f) { // k = 한 바퀴에 날갯짓 몇 번
    var fl = m !== 'idle', z = fl ? 1 : .4, o = feel(base(m, f), f, 5), q = f * k;
    o.wN = { sy: 1 - amp * z * (.5 + .5 * sin(q)), r: 17 * z * sin(q) }; o.wF = { sy: 1 - amp * z * (.5 + .5 * sin(q + .7)), r: 17 * z * sin(q + .7) }; o.wN2 = { sy: 1 - amp * z * (.5 + .5 * sin(q + 1.6)), r: 15 * z * sin(q + 1.6) }; o.wF2 = { sy: 1 - amp * z * (.5 + .5 * sin(q + 2.3)), r: 15 * z * sin(q + 2.3) };
    if (m !== 'cheer') o.all = { y: y * z * sin(f), r: 3.5 * z * cos(f) }; o.head = { r: 2 * sin(f) }; o.tail = { r: 5 * z * sin(f + 1) }; o.fN = { r: 12 * z * cos(f) }; o.shadow = o.shadow || { sx: .7 - .06 * cos(f) }; return o; }; }

  POSE.ant = walk(17, 5); POSE.stagbeetle = function (m, f) { var o = walk(13, 4)(m, f), g = m === 'idle' ? 4 : 12; o.jawN = { r: -g * .5 * (1 + sin(f)) }; o.jawF = { r: g * .5 * (1 + sin(f)) }; return o; };
  POSE.beetle = function (m, f) { var o = walk(13, 4)(m, f); o.horn = { r: 3 * sin(f) }; if (m === 'cheer') o.head = { r: -10 * abs(sin(f)) }; return o; };
  POSE.mantis = function (m, f) { var o = walk(16, 5)(m, f), g = m === 'idle' ? 5 : m === 'go' ? 14 : 26; o.armN = { r: -g * .6 + g * sin(f) }; o.armF = { r: -g * .6 - g * sin(f) }; o.armNs = { r: g * .7 * max(0, sin(f)) }; o.armFs = { r: g * .7 * max(0, -sin(f)) }; o.body = { r: 1.5 * sin(f) }; o.head = { r: 6 * sin(f) }; return o; };
  POSE.grasshopper = hop(54); POSE.cricket = function (m, f) { var o = hop(44)(m, f); if (m !== 'go') o.wN = { r: 3 + 4 * sin(f * 5) * (sin(f) > 0 ? 1 : 0), y: -2 }; return o; };
  POSE.caterpillar = function (m, f) { var o = feel(base(m, f), f, 7), v = m === 'go' ? 1 : .22; for (var i = 0; i < 5; i++) o['s' + i] = { y: -17 * v * max(0, sin(f - i * .95)), x: 6 * v * cos(f - i * .95) }; o.head = { y: -11 * v * max(0, sin(f - 4.6)), x: 6 * v * cos(f - 4.6), r: 3 * v * sin(f) }; return o; };
  POSE.divingbeetle = function (m, f) { var o = feel(base(m, f), f, 6), v = m === 'idle' ? .35 : 1; if (m !== 'cheer') o.all = { y: 6 * v * sin(f), x: 8 * v * sin(f - 1), r: 2 * cos(f) }; o.oN = { r: 42 * v * sin(f) }; o.oF = { r: 38 * v * sin(f + .3) }; o.lN = { r: 12 * v * sin(f + 2) }; o.lF = { r: 12 * v * sin(f + 3) }; o.bub = { y: -4 * sin(f * 2), sx: 1 + .08 * sin(f) }; o.head = { r: 2 * sin(f) }; return o; };
  POSE.waterstrider = function (m, f) { var o = feel(base(m, f), f, 5), v = m === 'idle' ? .2 : 1; if (m !== 'cheer') o.all = { x: 14 * v * sin(f - .8), y: 3 * v * sin(f) }; o.N0 = { r: -9 * v * sin(f) }; o.F0 = { r: -7 * v * sin(f + .3) }; o.N1 = { r: 9 * v * sin(f) }; o.F1 = { r: 7 * v * sin(f + .3) }; o.arm = { r: 8 * v * sin(f * 2) }; for (var i = 0; i < 4; i++) { var k = .8 + .28 * (.5 + .5 * sin(f + i * 1.4)); o['r' + i] = { sx: k, sy: k }; } o.head = { y: 1.5 * sin(f) }; return o; };
  // 딱지날개를 열고 속날개로 난다. 쉴 때는 닫음
  POSE.ladybug = function (m, f) { var o = flap(3, .5, 8)(m, f), op = m === 'idle' ? 0 : 1; o.shN = { r: op * (34 + 5 * sin(f)) }; o.shF = { r: op * (54 + 5 * sin(f)) }; if (!op) { o.wN = o.wF = { sx: .01, sy: .01 }; } return o; };
  POSE.dragonfly = flap(3, .35, 9); POSE.fly = function (m, f) { var o = flap(3, .45, 9)(m, f), q = m === 'idle' ? f * 5 : f * 2; o.h1 = { r: 9 * sin(q) }; o.h2 = { r: -9 * sin(q) }; return o; };
  POSE.mosquito = function (m, f) { var o = flap(4, .5, 11)(m, f); [0, 1, 2].forEach(function (i) { o['l' + i] = { r: 8 * sin(f + i) }; }); o.nose = { r: 3 * sin(f) }; return o; };
  POSE.firefly = function (m, f) { var o = flap(2, .5, 9)(m, f), k = .82 + .24 * (.5 + .5 * sin(f)); o.glow = { sx: k, sy: k }; o.shN = { r: m === 'idle' ? 0 : 20 }; if (m === 'idle') o.wN = o.wF = { sx: .01, sy: .01 }; return o; };
  // 개구리·두꺼비: 뒷다리를 쭉 펴며 물장구
  function kick(H) { return function (m, f) { var o = base(m, f), v = m === 'go' ? 1 : m === 'cheer' ? .45 : .08, u = .5 - .5 * cos(f); if (m !== 'cheer') o.all = { y: -H * v * sin(f - .9) * (m === 'go' ? 1 : 2), x: 7 * v * sin(f - .6), r: -5 * v * cos(f) }; o.HN = { r: 34 * v * u }; o.HF = { r: 30 * v * u }; o.HNs = { r: 50 * v * u }; o.HFs = { r: 46 * v * u }; o.armN = { r: 34 * v * sin(f) }; o.armF = { r: -28 * v * sin(f) }; o.body = { sx: 1 + .03 * v * u, sy: 1 + .016 * sin(f) }; o.head = { y: 1.6 * sin(f) }; return o; }; }
  POSE.frog = kick(20); POSE.toad = kick(11);
  // 도롱뇽·우파루파: 꼬리를 살랑, 네 다리를 번갈아
  function swish(R) { return function (m, f) { var o = base(m, f), v = m === 'idle' ? .35 : 1; if (m !== 'cheer') o.all = { y: 6 * v * sin(f), r: 2.5 * v * cos(f) }; o.tail = { r: R * v * sin(f), sx: 1 - .1 * v * abs(cos(f)) }; [['HN', 0], ['FN', 3.14], ['HF', 3.14], ['FF', 0]].forEach(function (q) { o[q[0]] = { r: 10 * v + 26 * v * sin(f + q[1]) }; }); o.body = { r: -2 * v * sin(f) }; o.head = { r: 2.5 * v * sin(f + 1) }; for (var i = 0; i < 5; i++) o['g' + i] = { r: (m === 'idle' ? 5 : 11) * sin(f + i * .7) }; return o; }; }
  POSE.salamander = swish(17); POSE.axolotl = swish(13);
  var ms = { ant: 420, mantis: 700, stagbeetle: 640, beetle: 660, grasshopper: 640, cricket: 540, caterpillar: 900, divingbeetle: 760, waterstrider: 800, ladybug: 560, dragonfly: 560, fly: 480, mosquito: 560, firefly: 820, frog: 820, toad: 980, salamander: 860, axolotl: 900 };
  for (var n in ms) SLOW[n] = ms[n];
}
