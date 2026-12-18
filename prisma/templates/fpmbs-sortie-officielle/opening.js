(function () {
  var el = document.querySelector('[data-opening]');
  var stage = el && el.querySelector('[data-stage]');
  if (!stage) return;
  var ribbon = el.querySelector('[data-ribbon]');
  var scissors = el.querySelector('[data-scissors]');
  var hint = el.querySelector('[data-hint]');
  var canvas = el.querySelector('[data-confetti]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var done = false;
  var idle = null;
  var audio = null;

  // Le son ne démarre que sur un geste de l'invité, jamais par-dessus la musique.
  function sound() {
    if (audio || document.querySelector('[data-invitation-music]')) return audio;
    try {
      var Context = window.AudioContext || window.webkitAudioContext;
      if (Context) audio = new Context();
    } catch (e) {}
    return audio;
  }
  // Le « clac » des ciseaux : un bruit bref et aigu.
  function snipSound(a, at) {
    try {
      var length = Math.floor(a.sampleRate * 0.06);
      var buffer = a.createBuffer(1, length, a.sampleRate);
      var channel = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) channel[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
      var source = a.createBufferSource();
      source.buffer = buffer;
      var filter = a.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 2600;
      var gain = a.createGain();
      gain.gain.value = 0.5;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(a.destination);
      source.start(at);
    } catch (e) {}
  }

  function nudgeLater() {
    clearTimeout(idle);
    if (done || reduce) return;
    idle = setTimeout(function () {
      if (done) return;
      scissors.classList.remove('is-nudge');
      void scissors.offsetWidth;
      scissors.classList.add('is-nudge');
      nudgeLater();
    }, 5000);
  }

  // Confettis aux couleurs du drapeau, depuis le point de coupe.
  function burst(x, y) {
    if (!canvas || !canvas.getContext || reduce) return;
    var ratio = Math.min(2, window.devicePixelRatio || 1);
    var w = el.clientWidth;
    var h = el.clientHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    var ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    var COLORS = ['#ffd21f', '#39b4ff', '#e3242b', '#ffffff', '#f2c23b'];
    var bits = [];
    for (var i = 0; i < 150; i++) {
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      var speed = 5 + Math.random() * 9;
      bits.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: 5 + Math.random() * 7, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
        color: COLORS[i % COLORS.length], round: i % 4 === 0, wobble: Math.random() * 6.28
      });
    }
    var startedAt = performance.now();
    (function frame(now) {
      if (!canvas.isConnected) return;
      var t = now - startedAt;
      ctx.clearRect(0, 0, w, h);
      bits.forEach(function (b) {
        b.vx *= 0.985;
        b.vy = b.vy * 0.985 + 0.28;
        b.x += b.vx + Math.sin(b.wobble += 0.12) * 0.6;
        b.y += b.vy;
        b.rot += b.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 1700) / 700);
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        if (b.round) {
          ctx.beginPath();
          ctx.arc(0, 0, b.size / 2.4, 0, 6.28);
          ctx.fill();
        } else {
          ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2 * (0.4 + Math.abs(Math.cos(b.rot * 2))));
        }
        ctx.restore();
      });
      if (t < 2400) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    })(startedAt);
  }

  function cut() {
    if (done) return;
    done = true;
    clearTimeout(idle);
    var a = sound();
    if (hint) hint.textContent = 'Le ruban est coupé : bienvenue !';
    if (reduce) {
      if (window.openInvitation) window.openInvitation();
      return;
    }
    // Les ciseaux montent jusqu'au repère, lames ouvertes.
    var mark = ribbon.querySelector('.soo-mark').getBoundingClientRect();
    var box = ribbon.getBoundingClientRect();
    var sc = scissors.getBoundingClientRect();
    var targetX = mark.left;
    var targetY = box.top + box.height / 2;
    // Les lames se croisent au quart supérieur du dessin.
    var bladeY = sc.top + sc.height * 0.3;
    el.style.setProperty('--to-x', Math.round(targetX - (sc.left + sc.width / 2)) + 'px');
    el.style.setProperty('--to-y', Math.round(targetY - bladeY) + 'px');
    el.classList.add('is-cutting');
    setTimeout(function () {
      el.classList.add('is-snip');
      if (a) {
        snipSound(a, a.currentTime);
        snipSound(a, a.currentTime + 0.08);
      }
      setTimeout(function () {
        el.classList.add('is-cut');
        burst(targetX - el.getBoundingClientRect().left, targetY - el.getBoundingClientRect().top);
        if (a && window.soChime) {
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, k) {
            window.soChime(a, a.currentTime + 0.1 + k * 0.11, f, 0.1);
          });
        }
      }, 110);
    }, 520);
    setTimeout(function () {
      if (window.openInvitation) window.openInvitation();
    }, 1900);
  }

  scissors.addEventListener('click', cut);
  ribbon.addEventListener('click', cut);

  // On peut aussi « trancher » le ruban d'un geste du doigt, de haut en bas.
  var lastY = null;
  el.addEventListener('pointerdown', function (e) { lastY = e.clientY; });
  el.addEventListener('pointerup', function () { lastY = null; });
  el.addEventListener('pointercancel', function () { lastY = null; });
  el.addEventListener('pointermove', function (e) {
    if (lastY === null || done) return;
    var box = ribbon.getBoundingClientRect();
    var mid = box.top + box.height / 2;
    var crossed = (lastY - mid) * (e.clientY - mid) < 0;
    lastY = e.clientY;
    if (crossed && e.clientX >= box.left && e.clientX <= box.right) cut();
  });

  nudgeLater();
})();
