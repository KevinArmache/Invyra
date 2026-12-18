(function () {
  var el = document.querySelector('[data-opening]');
  var staff = el && el.querySelector('[data-knock]');
  if (!staff) return;
  var lamps = el.querySelectorAll('.gto-lamps span');
  var dust = el.querySelector('.gto-dust');
  var hint = el.querySelector('[data-hint]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HINTS = ['Encore deux coups', 'Encore un coup', 'Le rideau se lève'];
  var LABELS = ['Frapper le deuxième coup sur trois', 'Frapper le troisième coup sur trois', 'Le rideau se lève'];
  var count = 0;
  var last = 0;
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
  function noise(a, seconds) {
    var length = Math.floor(a.sampleRate * seconds);
    var buffer = a.createBuffer(1, length, a.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    var source = a.createBufferSource();
    source.buffer = buffer;
    return source;
  }
  // Un coup de bâton sur le plancher : un choc sourd et le bois qui claque.
  function thump(a, strength) {
    try {
      var now = a.currentTime;
      var osc = a.createOscillator();
      var gain = a.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.7 * strength, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      var wood = noise(a, 0.06);
      var filter = a.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      var woodGain = a.createGain();
      woodGain.gain.setValueAtTime(0.4 * strength, now);
      woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      wood.connect(filter);
      filter.connect(woodGain);
      woodGain.connect(a.destination);
      wood.start(now);
    } catch (e) {}
  }
  // Le rideau qui glisse : un souffle qui monte.
  function whoosh(a) {
    try {
      var now = a.currentTime;
      var src = noise(a, 1.6);
      var band = a.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 0.8;
      band.frequency.setValueAtTime(300, now);
      band.frequency.exponentialRampToValueAtTime(1800, now + 1.4);
      var gain = a.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      src.connect(band);
      band.connect(gain);
      gain.connect(a.destination);
      src.start(now);
      if (window.gtChime) {
        [392, 493.88, 587.33, 783.99].forEach(function (f, k) { window.gtChime(a, now + 0.5 + k * 0.12, f, 0.07); });
      }
    } catch (e) {}
  }

  function nudgeLater() {
    clearTimeout(idle);
    if (done || reduce) return;
    idle = setTimeout(function () {
      if (done) return;
      staff.classList.remove('is-nudge');
      void staff.offsetWidth;
      staff.classList.add('is-nudge');
      nudgeLater();
    }, 5000);
  }

  function knock() {
    if (done) return;
    var now = Date.now();
    if (now - last < 260) return;
    last = now;
    nudgeLater();
    var a = sound();
    if (a) thump(a, count === 2 ? 1.25 : 1);
    if (lamps[count]) lamps[count].classList.add('is-lit');
    if (hint) hint.textContent = HINTS[count];
    staff.setAttribute('aria-label', LABELS[count]);
    if (!reduce) {
      staff.classList.remove('is-knock', 'is-nudge');
      void staff.offsetWidth;
      staff.classList.add('is-knock');
      setTimeout(function () {
        el.classList.remove('is-shake');
        void el.offsetWidth;
        el.classList.add('is-shake');
        if (dust) {
          dust.classList.remove('is-dust');
          void dust.offsetWidth;
          dust.classList.add('is-dust');
        }
      }, 170);
    }
    count++;
    if (count < 3) return;
    done = true;
    clearTimeout(idle);
    el.classList.add('is-done');
    staff.disabled = true;
    setTimeout(function () {
      if (a) whoosh(a);
      if (window.openInvitation) window.openInvitation();
    }, reduce ? 100 : 750);
  }

  staff.addEventListener('click', knock);
  // Un toucher n'importe où sur le rideau compte aussi comme un coup.
  el.addEventListener('click', function (e) {
    if (e.target.closest('[data-knock]')) return;
    knock();
  });
  nudgeLater();
})();
