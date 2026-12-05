  function drawSleeper(g, cx, cy, s, t, opts) {
    opts = opts || {};
    var alpha = typeof opts.alpha === 'number' ? opts.alpha : 1;
    if (alpha <= 0.01) return;
    var breathe = Math.sin(t * 0.95);
    var by = breathe * 1.5;
    var hairCol = '#191330';
    var skinLight = '#f8dcc8';
    var skinMid = '#eec7ae';
    var skinDeep = '#d29b84';

    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.scale(s, s);

    /* waking aura */
    g.save();
    g.globalCompositeOperation = 'lighter';
    softCircle(g, 0, -10, 310, '#8ea6ff', 0.12);
    softCircle(g, 26, 92, 240, '#ffd5a4', 0.09);
    g.restore();

    /* lunar wheel */
    g.save();
    g.translate(0, -26);
    var halo = g.createRadialGradient(0, 0, 70, 0, 0, 245);
    halo.addColorStop(0, 'rgba(255,241,206,.09)');
    halo.addColorStop(0.72, 'rgba(255,224,172,.045)');
    halo.addColorStop(1, 'rgba(255,224,172,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(0, 0, 245, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,236,198,.10)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, 214, 0, TAU); g.stroke();
    g.save();
    g.rotate(t * 0.04);
    for (var i = 0; i < 48; i++) {
      var a = i / 48 * TAU;
      var long = i % 4 === 0;
      g.strokeStyle = 'rgba(255,236,198,' + (long ? 0.2 : 0.075) + ')';
      g.lineWidth = long ? 1.4 : 1;
      g.beginPath();
      g.moveTo(Math.cos(a) * 220, Math.sin(a) * 220);
      g.lineTo(Math.cos(a) * (220 + (long ? 8 : 3)), Math.sin(a) * (220 + (long ? 8 : 3)));
      g.stroke();
    }
    g.restore();
    g.restore();

    /* clouds under the cradle */
    g.save();
    g.globalCompositeOperation = 'lighter';
    softEllipse(g, -150, 162, 120, 40, '#7f7fd0', 0.13);
    softEllipse(g, 8, 196, 190, 46, '#9a7fc0', 0.1);
    softEllipse(g, 158, 158, 110, 34, '#ffb98a', 0.1);
    g.restore();

    /* crescent — back glow */
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,206,140,.09)';
    g.lineWidth = 54;
    g.beginPath(); g.arc(0, 0, 195, Math.PI * 0.14, Math.PI * 0.86); g.stroke();

    var moonGrad = g.createLinearGradient(-195, 60, 195, 190);
    moonGrad.addColorStop(0, '#ffecc6');
    moonGrad.addColorStop(0.3, '#f1cd97');
    moonGrad.addColorStop(0.68, '#d4a36e');
    moonGrad.addColorStop(1, '#9c6c49');
    g.strokeStyle = moonGrad;
    g.lineWidth = 21;
    g.beginPath(); g.arc(0, 0, 195, Math.PI * 0.155, Math.PI * 0.845); g.stroke();

    /* inner shadow of the crescent */
    g.strokeStyle = 'rgba(94,58,42,.32)';
    g.lineWidth = 3;
    g.beginPath(); g.arc(0, 7, 187, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
    g.strokeStyle = 'rgba(255,251,234,.55)';
    g.lineWidth = 1.4;
    g.beginPath(); g.arc(0, -4, 205, Math.PI * 0.19, Math.PI * 0.81); g.stroke();

    /* shadow of the dreamer */
    g.save();
    g.fillStyle = 'rgba(40,26,48,.45)';
    g.beginPath(); g.ellipse(16, 142, 128, 18, 0, 0, TAU); g.fill();
    g.restore();

    /* curled body beneath the blanket */
    g.save();
    g.translate(0, by * 0.45);
    var bodyGrad = g.createLinearGradient(-60, -50, 100, 120);
    bodyGrad.addColorStop(0, '#423a78');
    bodyGrad.addColorStop(0.38, '#312a5c');
    bodyGrad.addColorStop(0.78, '#211b42');
    bodyGrad.addColorStop(1, '#141029');
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.moveTo(-108, 62);
    g.bezierCurveTo(-104, 4, -70, -34, -20, -42);
    g.bezierCurveTo(34, -50, 94, -16, 122, 32);
    g.bezierCurveTo(140, 64, 130, 94, 98, 110);
    g.bezierCurveTo(56, 130, -32, 126, -68, 106);
    g.bezierCurveTo(-96, 90, -112, 78, -108, 62);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(208,198,255,.26)';
    g.lineWidth = 1.7;
    g.stroke();

    /* shoulder, hip and knee read through the blanket */
    var kneeGrad = g.createLinearGradient(34, 4, 98, 92);
    kneeGrad.addColorStop(0, '#4b4383');
    kneeGrad.addColorStop(1, '#292250');
    g.fillStyle = kneeGrad;
    g.beginPath();
    g.ellipse(60, 42, 44, 33, -0.16, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(208,198,255,.16)';
    g.lineWidth = 1.2;
    g.stroke();

    g.fillStyle = '#3b3470';
    g.beginPath();
    g.ellipse(-52, -12, 34, 26, -0.25, 0, TAU);
    g.fill();

    /* feet */
    g.fillStyle = skinMid;
    g.beginPath(); g.ellipse(130, 72, 17, 11, 0.46, 0, TAU); g.fill();
    g.fillStyle = skinLight;
    g.beginPath(); g.ellipse(128, 66, 15, 9, 0.38, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,92,86,.4)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(136, 62); g.lineTo(140, 67); g.stroke();
    g.beginPath(); g.moveTo(132, 60); g.lineTo(135, 66); g.stroke();

    /* blanket folds */
    g.strokeStyle = 'rgba(255,255,255,.09)';
    g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-20, 26); g.bezierCurveTo(-12, 54, -18, 82, -34, 100); g.stroke();
    g.beginPath(); g.moveTo(34, 6); g.bezierCurveTo(40, 34, 44, 66, 28, 96); g.stroke();
    g.beginPath(); g.moveTo(92, 22); g.bezierCurveTo(98, 48, 104, 70, 94, 94); g.stroke();
    g.beginPath(); g.moveTo(102, 40); g.bezierCurveTo(116, 58, 118, 78, 108, 96); g.stroke();
    g.beginPath(); g.moveTo(-78, 36); g.bezierCurveTo(-70, 58, -72, 80, -84, 96); g.stroke();

    /* embroidered blanket edge */
    g.strokeStyle = 'rgba(226,218,255,.22)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-66, -18);
    g.bezierCurveTo(-24, -30, 32, -26, 78, 0);
    g.bezierCurveTo(98, 12, 110, 26, 116, 40);
    g.stroke();
    g.fillStyle = 'rgba(255,224,180,.5)';
    for (var st = 0; st < 5; st++) {
      var stx = -24 + st * 26;
      var sty = -22 + Math.sin(st * 1.4) * 4 + st * 2;
      drawStar(g, stx, sty, 4, 2.5, 1, 0.2);
      g.fill();
    }

    /* little sleeping verses on the blanket */
    g.strokeStyle = 'rgba(190,180,255,.14)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(6, 54); g.bezierCurveTo(24, 48, 40, 52, 54, 58); g.stroke();
    g.beginPath(); g.moveTo(44, 76); g.bezierCurveTo(62, 72, 76, 78, 84, 84); g.stroke();
    g.restore();

    /* neck */
    g.fillStyle = skinDeep;
    g.beginPath();
    g.moveTo(-84, -34);
    g.bezierCurveTo(-74, -26, -64, -18, -60, -8);
    g.lineTo(-44, -14);
    g.bezierCurveTo(-58, -30, -70, -40, -84, -44);
    g.closePath();
    g.fill();

    /* arm folded up to the cheek */
    g.save();
    g.translate(0, by);
    g.strokeStyle = skinMid;
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-40, -2);
    g.quadraticCurveTo(-28, 28, -52, 24);
    g.quadraticCurveTo(-74, 20, -77, -10);
    g.stroke();
    g.strokeStyle = 'rgba(255,228,206,.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-42, 0);
    g.quadraticCurveTo(-33, 21, -51, 19);
    g.stroke();
    /* hand beneath the chin */
    g.fillStyle = skinLight;
    g.beginPath(); g.ellipse(-76, -24, 11, 13, -0.35, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,94,88,.35)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-82, -28); g.lineTo(-82, -19); g.stroke();
    g.beginPath(); g.moveTo(-77, -30); g.lineTo(-77, -20); g.stroke();
    g.beginPath(); g.moveTo(-72, -29); g.lineTo(-72, -21); g.stroke();
    g.restore();

    /* head */
    g.save();
    g.translate(0, by * 1.5);

    /* hair mass */
    g.fillStyle = hairCol;
    g.beginPath();
    g.ellipse(-94, -62, 45, 39, -0.12, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-122, -56);
    g.bezierCurveTo(-152, -24, -150, 22, -172, 46);
    g.bezierCurveTo(-148, 40, -128, 46, -114, 24);
    g.bezierCurveTo(-122, 2, -118, -30, -110, -50);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-72, -90);
    g.bezierCurveTo(-50, -100, -32, -82, -38, -62);
    g.bezierCurveTo(-50, -74, -60, -78, -72, -76);
    g.closePath();
    g.fill();

    /* face */
    var faceGrad = g.createLinearGradient(-110, -84, -60, -16);
    faceGrad.addColorStop(0, skinLight);
    faceGrad.addColorStop(0.55, skinMid);
    faceGrad.addColorStop(1, skinDeep);
    g.fillStyle = faceGrad;
    g.beginPath();
    g.ellipse(-85, -57, 28, 32, 0.1, 0, TAU);
    g.fill();

    /* ear */
    g.fillStyle = '#e8b9a3';
    g.beginPath(); g.ellipse(-58, -52, 6, 9, 0.2, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,94,88,.4)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-58, -56); g.quadraticCurveTo(-54, -53, -57, -48); g.stroke();
    /* star earring */
    g.fillStyle = 'rgba(255,226,170,.9)';
    drawStar(g, -56, -41, 4, 3.4, 1.3, t * 0.4);
    g.fill();

    /* fringe */
    g.fillStyle = '#221a3e';
    g.beginPath();
    g.moveTo(-112, -70);
    g.bezierCurveTo(-108, -98, -76, -102, -54, -84);
    g.bezierCurveTo(-62, -88, -72, -82, -78, -74);
    g.bezierCurveTo(-88, -82, -100, -78, -106, -68);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-112, -72);
    g.bezierCurveTo(-118, -46, -112, -18, -104, -8);
    g.bezierCurveTo(-100, -30, -98, -50, -94, -64);
    g.closePath();
    g.fill();

    /* closed eyes */
    g.strokeStyle = 'rgba(84,52,64,.75)';
    g.lineWidth = 1.7;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(-101, -59); g.quadraticCurveTo(-96, -54, -90, -57); g.stroke();
    g.beginPath(); g.moveTo(-79, -63); g.quadraticCurveTo(-74, -58, -68, -61); g.stroke();
    g.strokeStyle = 'rgba(84,52,64,.4)';
    g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(-90, -57); g.lineTo(-88, -59); g.stroke();
    g.beginPath(); g.moveTo(-68, -61); g.lineTo(-66, -63); g.stroke();

    /* nose + smile */
    g.strokeStyle = 'rgba(158,102,96,.42)';
    g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(-84, -49); g.quadraticCurveTo(-80, -45, -78, -49); g.stroke();
    g.strokeStyle = 'rgba(178,98,108,.62)';
    g.lineWidth = 1.7;
    g.beginPath(); g.moveTo(-88, -39); g.quadraticCurveTo(-82, -36, -76, -41); g.stroke();

    /* blush */
    g.save();
    g.globalCompositeOperation = 'multiply';
    softCircle(g, -97, -46, 10, '#d98f8f', 0.28);
    softCircle(g, -71, -49, 8, '#d98f8f', 0.22);
    g.restore();

    /* hair highlights */
    g.strokeStyle = 'rgba(142,128,214,.32)';
    g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-108, -88); g.bezierCurveTo(-126, -62, -122, -20, -140, 14); g.stroke();
    g.beginPath(); g.moveTo(-92, -94); g.bezierCurveTo(-108, -66, -104, -28, -116, 4); g.stroke();
    g.beginPath(); g.moveTo(-62, -92); g.bezierCurveTo(-74, -82, -70, -72, -60, -68); g.stroke();
    g.beginPath(); g.moveTo(-124, 18); g.bezierCurveTo(-138, 30, -146, 34, -156, 34); g.stroke();

    /* moonlit rim on the brow */
    g.strokeStyle = 'rgba(255,244,222,.55)';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(-85, -57, 29, Math.PI * 0.95, Math.PI * 1.55); g.stroke();
    g.restore();

    /* front lip of the crescent, in front of the blanket */
    g.save();
    g.globalAlpha = 0.8;
    g.strokeStyle = 'rgba(255,232,188,.4)';
    g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, 195, Math.PI * 0.6, Math.PI * 0.84); g.stroke();
    g.restore();

    /* breathing sparks above the sleepers brow */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var m = 0; m < 6; m++) {
      var mt = (t * 0.1 + m * 0.17) % 1;
      var mx = -66 + Math.sin(t * 0.45 + m * 2.1) * 26 - m * 7;
      var my = -110 - mt * 92;
      var ma = Math.sin(mt * Math.PI) * (0.25 + 0.16 * Math.sin(t + m));
      softCircle(g, mx, my, 6 + m % 2, m % 2 ? '#ffd9a0' : '#a9c8ff', Math.max(0, ma));
    }
    g.restore();

    g.restore();
  }
