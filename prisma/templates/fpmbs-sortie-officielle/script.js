// ─── Petits sons (partagés avec l'ouverture) ────────────────────────────────
// Un carillon clair, synthétisé : aucune ressource à charger.
window.soChime = function (audio, at, freq, volume) {
  if (!audio) return;
  try {
    var now = at || audio.currentTime;
    var osc = audio.createOscillator();
    var over = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    over.type = 'sine';
    over.frequency.value = freq * 2;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    osc.connect(gain);
    over.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    over.start(now);
    osc.stop(now + 1.2);
    over.stop(now + 1.2);
  } catch (e) {}
};

// ─── Réponse ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('rsvp-form');
  var success = document.getElementById('rsvp-success');
  var message = document.getElementById('rsvp-status-msg');
  var editBtn = document.getElementById('rsvp-edit-btn');
  var note = document.querySelector('[data-note]');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-rsvp]'));
  var MESSAGES = {
    confirmed: 'Merci\u00a0! Votre présence est confirmée. À très bientôt.',
    maybe: 'C\'est noté. Nous espérons vous compter parmi nous.',
    declined: 'Merci de nous avoir prévenus. Vous nous manquerez.'
  };
  var data = window.GUEST_DATA || {};
  var current = data.rsvp_status || null;
  var submitting = false;

  if (note && data.notes) note.value = String(data.notes).slice(0, 500);

  function setActive(status) {
    buttons.forEach(function (btn) { btn.classList.toggle('active', btn.getAttribute('data-rsvp') === status); });
  }
  function setDisabled(disabled) {
    buttons.forEach(function (btn) { btn.disabled = disabled; });
  }
  function showSuccess(status) {
    current = status;
    setActive(status);
    if (message) message.textContent = MESSAGES[status] || MESSAGES.maybe;
    if (form) form.hidden = true;
    if (success) success.hidden = false;
  }
  function showForm() {
    if (form) form.hidden = false;
    if (success) success.hidden = true;
    setActive(current);
    setDisabled(false);
  }

  if (current) showSuccess(current);

  if (editBtn) {
    editBtn.addEventListener('click', function (e) {
      e.preventDefault();
      submitting = false;
      showForm();
    });
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (submitting) return;
      var status = btn.getAttribute('data-rsvp');
      if (!status) return;
      submitting = true;
      setActive(status);
      setDisabled(true);
      window.parent.postMessage({
        type: 'RSVP_SUBMIT',
        data: {
          rsvp_status: status,
          dietary_restrictions: '',
          plus_one: false,
          notes: note ? note.value.trim().slice(0, 500) : ''
        }
      }, '*');
      setTimeout(function () {
        showSuccess(status);
        submitting = false;
      }, 550);
    });
  });
});

(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var shownText = function (el) {
    return el && !el.closest('[hidden]') ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  };
  var COLORS = ['#ffd21f', '#39b4ff', '#e3242b', '#ffffff', '#0c4ed0'];

  // ── Numéros : appel et WhatsApp, en format international ─────────────────
  function digitsOf(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (/^00/.test(digits)) digits = digits.slice(2);
    // Numéro congolais écrit sans indicatif : 0817 115 023 ou 817 115 023.
    else if (String(raw).trim().charAt(0) !== '+') {
      if (/^0\d{9}$/.test(digits)) digits = '243' + digits.slice(1);
      else if (/^\d{9}$/.test(digits)) digits = '243' + digits;
    }
    return digits;
  }
  var seen = {};
  each(document.querySelectorAll('[data-phones] > li'), function (item) {
    var number = item.querySelector('[data-number]');
    var digits = digitsOf(number && number.textContent);
    // Le numéro de l'événement ne s'ajoute pas s'il est déjà dans la liste.
    if (item.hasAttribute('data-extra-phone') && seen[digits]) { item.hidden = true; return; }
    if (digits.length < 8) return;
    seen[digits] = true;
    each(item.querySelectorAll('[data-tel]'), function (link) { link.href = 'tel:+' + digits; });
    each(item.querySelectorAll('[data-wa]'), function (link) { link.href = 'https://wa.me/' + digits; });
  });

  // ── Itinéraire tiré de l'adresse affichée ────────────────────────────────
  var place = shownText(document.querySelector('[data-place]'));
  each(document.querySelectorAll('[data-map]'), function (link) {
    if (place) link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place);
  });

  // ── Ajouter à mon agenda : Google Agenda, à l'heure locale ──────────────
  (function () {
    var link = document.querySelector('[data-agenda]');
    var cal = document.querySelector('[data-calendar]');
    if (!link || !cal || cal.closest('[hidden]')) return;
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(cal.getAttribute('data-calendar') || '');
    if (!m) return;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var day = function (d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
    var stamp = function (d) { return day(d) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; };
    var start = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
    var dates;
    if (m[4] === '00' && m[5] === '00') {
      var next = new Date(start.getTime());
      next.setDate(next.getDate() + 1);
      dates = day(start) + '/' + day(next);
    } else {
      dates = stamp(start) + '/' + stamp(new Date(start.getTime() + 4 * 3600000));
    }
    var title = (link.getAttribute('data-agenda-title') || '').trim() || 'Sortie officielle de la FPMBS';
    var url = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + dates;
    if (place) url += '&location=' + encodeURIComponent(place);
    link.href = url;
  })();

  // ── « Confirmer ma présence » : défilement doux jusqu'à la réponse ───────
  each(document.querySelectorAll('[data-to-rsvp]'), function (btn) {
    btn.addEventListener('click', function () {
      var target = document.querySelector('[data-rsvp-section]');
      if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // ── Boutons de réponse : onde au toucher ─────────────────────────────────
  each(document.querySelectorAll('.rsvp-btn'), function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      if (reduce || btn.disabled) return;
      var box = btn.getBoundingClientRect();
      var ripple = document.createElement('span');
      ripple.className = 'so-ripple';
      ripple.style.left = e.clientX - box.left + 'px';
      ripple.style.top = e.clientY - box.top + 'px';
      btn.appendChild(ripple);
      setTimeout(function () { ripple.remove(); }, 800);
    });
  });

  // ── « Je serai présent(e) » : confettis aux couleurs du pays ─────────────
  var confirm = document.querySelector('[data-rsvp="confirmed"]');
  if (confirm && !reduce && confirm.animate) {
    confirm.addEventListener('click', function () {
      var audio = null;
      try {
        var Context = window.AudioContext || window.webkitAudioContext;
        if (Context && !document.querySelector('[data-invitation-music]')) audio = new Context();
      } catch (e) {}
      var box = confirm.getBoundingClientRect();
      var x0 = box.left + box.width / 2;
      var y0 = box.top + box.height / 2;
      for (var i = 0; i < 46; i++) {
        var bit = document.createElement('span');
        bit.className = 'so-confetti';
        bit.style.setProperty('--t', COLORS[i % COLORS.length]);
        if (i % 3 === 0) { bit.style.width = '9px'; bit.style.height = '9px'; bit.style.borderRadius = '50%'; }
        document.body.appendChild(bit);
        var angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
        var force = 140 + Math.random() * 220;
        var dx = Math.cos(angle) * force;
        var dy = Math.sin(angle) * force;
        var spin = (Math.random() - 0.5) * 900;
        var fall = innerHeight - y0 + 60;
        var anim = bit.animate([
          { transform: 'translate(' + x0 + 'px,' + y0 + 'px) rotate(0deg) scale(.4)', opacity: 1, easing: 'cubic-bezier(.2,.7,.4,1)' },
          { transform: 'translate(' + (x0 + dx) + 'px,' + (y0 + dy) + 'px) rotate(' + spin / 2 + 'deg) scale(1)', opacity: 1, offset: 0.35, easing: 'cubic-bezier(.5,0,1,.6)' },
          { transform: 'translate(' + (x0 + dx * 1.3) + 'px,' + (y0 + fall) + 'px) rotate(' + spin + 'deg) scale(1)', opacity: 0 }
        ], { duration: 1500 + Math.random() * 700, delay: Math.random() * 120, fill: 'both' });
        anim.onfinish = (function (el) { return function () { el.remove(); }; })(bit);
      }
      if (audio) {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, k) {
          window.soChime(audio, audio.currentTime + 0.05 + k * 0.1, f, 0.09);
        });
        setTimeout(function () { try { audio.close(); } catch (e) {} }, 2500);
      }
    });
  }

  if (reduce || !('IntersectionObserver' in window)) return;

  root.classList.add('fx');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });

  // ── Le fil du programme se remplit avec le défilement ────────────────────
  var steps = document.querySelector('[data-steps]');
  var ticking = false;
  function progress() {
    ticking = false;
    if (!steps) return;
    var box = steps.getBoundingClientRect();
    var wide = innerWidth >= 1000;
    var mid = innerHeight * (wide ? 0.75 : 0.6);
    var value = (mid - box.top) / Math.max(1, box.height);
    steps.style.setProperty('--progress', Math.min(1, Math.max(0, value)).toFixed(3));
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(progress);
  }

  function start() {
    root.classList.add('is-live');
    each(document.querySelectorAll('[data-reveal]'), function (el) { io.observe(el); });
    if (steps) {
      progress();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    }
  }
  if (window.whenOpened) window.whenOpened(start); else start();
})();
