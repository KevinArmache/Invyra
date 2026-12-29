// ─── Réponse ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('rsvp-form');
  var success = document.getElementById('rsvp-success');
  var message = document.getElementById('rsvp-status-msg');
  var editBtn = document.getElementById('rsvp-edit-btn');
  var note = document.querySelector('[data-note]');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-rsvp]'));
  var MESSAGES = {
    confirmed: 'Merci ! Votre lumière est sur l\'eau, votre place vous attend.',
    maybe: 'C\'est noté. Nous gardons votre place encore un peu.',
    declined: 'Vous allez nous manquer. Merci de nous avoir prévenus.'
  };
  var data = window.GUEST_DATA || {};
  var current = data.rsvp_status || null;
  var submitting = false;

  if (note && data.notes) note.value = String(data.notes).slice(0, 500);

  function mark(status) {
    buttons.forEach(function (btn) {
      var on = btn.getAttribute('data-rsvp') === status;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function lock(locked) {
    buttons.forEach(function (btn) { btn.disabled = locked; });
  }
  function showSuccess(status) {
    current = status;
    mark(status);
    if (message) message.textContent = MESSAGES[status] || MESSAGES.maybe;
    if (form) form.hidden = true;
    if (success) success.hidden = false;
  }

  if (current && MESSAGES[current]) showSuccess(current);

  if (editBtn) {
    editBtn.addEventListener('click', function () {
      submitting = false;
      lock(false);
      if (form) form.hidden = false;
      if (success) success.hidden = true;
    });
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var status = btn.getAttribute('data-rsvp');
      if (submitting || !status) return;
      submitting = true;
      mark(status);
      lock(true);
      window.parent.postMessage({
        type: 'RSVP_SUBMIT',
        data: { rsvp_status: status, dietary_restrictions: '', plus_one: false, notes: note ? note.value.trim().slice(0, 500) : '' }
      }, '*');
      setTimeout(function () {
        submitting = false;
        showSuccess(status);
        if (status === 'confirmed' && window.ebaleParty) window.ebaleParty();
      }, 500);
    });
  });
});

// ─── Itinéraire et agenda ───────────────────────────────────────────────────
(function () {
  var place = document.querySelector('[data-place]');
  var address = place && !place.closest('[hidden]') ? place.textContent.replace(/\s+/g, ' ').trim() : '';
  var map = document.querySelector('[data-map]');
  // Sans adresse, le lien garde href="" et reste caché.
  if (map && address) map.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);

  var agenda = document.querySelector('[data-agenda]');
  var m = agenda && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(agenda.getAttribute('data-agenda') || '');
  if (!m) return;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var day = function (d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
  var stamp = function (d) { return day(d) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; };
  var start = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  // Heure inconnue : un événement sur la journée entière.
  var whole = m[4] === '00' && m[5] === '00';
  var end = new Date(start.getTime() + (whole ? 26 : 6) * 3600000);
  var names = document.querySelector('[data-names]');
  agenda.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
    encodeURIComponent(names ? names.getAttribute('aria-label') || names.textContent : '') +
    '&dates=' + (whole ? day(start) + '/' + day(end) : stamp(start) + '/' + stamp(end)) +
    (address ? '&location=' + encodeURIComponent(address) : '');
})();

// ─── Photos en grand ────────────────────────────────────────────────────────
(function () {
  if (!window.HTMLDialogElement) return;
  var dialog = document.createElement('dialog');
  dialog.className = 'eb-zoom';
  dialog.setAttribute('aria-label', 'Photo en grand');
  var big = document.createElement('img');
  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'eb-zoom-close';
  close.textContent = 'Fermer';
  dialog.appendChild(big);
  dialog.appendChild(close);
  document.body.appendChild(dialog);
  dialog.addEventListener('click', function () { dialog.close(); });
  Array.prototype.forEach.call(document.querySelectorAll('.eb-shot-photo'), function (photo) {
    if (!photo.getAttribute('src')) return;
    var print = photo.parentNode;
    print.setAttribute('role', 'button');
    print.setAttribute('tabindex', '0');
    print.setAttribute('aria-label', 'Agrandir : ' + (photo.alt || 'photo'));
    function open() {
      big.src = photo.src;
      big.alt = photo.alt;
      dialog.showModal();
    }
    print.addEventListener('click', open);
    print.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      open();
    });
  });
})();

// ─── Le voyage ──────────────────────────────────────────────────────────────
// Trois niveaux : « full » (la scène 3D), « light » (ses images fixes, sans
// code 3D téléchargé) et « calm » (images fixes, sans mouvement). La scène est
// un fichier du site (public/immersive/ebale) : ici, on choisit le niveau, on
// la lance et on prend le relais si elle ne peut pas tourner.
(function () {
  var root = document.documentElement;
  var main = document.querySelector('.eb');
  var stageBox = document.querySelector('[data-stage]');
  if (!main || !stageBox) return;
  var base = new URL(main.getAttribute('data-base'), document.baseURI).href;
  var one = function (query) { return document.querySelector(query); };
  var all = function (query) { return Array.prototype.slice.call(document.querySelectorAll(query)); };
  var scenes = all('[data-scene]');
  var switcher = one('[data-switch]');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var able = Boolean(window.WebGL2RenderingContext && window.DecompressionStream && window.createImageBitmap);
  var stage = null;
  var canvas = null;
  var turn = 0;
  var opened = false;
  var party = Boolean(window.GUEST_DATA && window.GUEST_DATA.rsvp_status === 'confirmed');

  function pick() {
    if (calm) return 'calm';
    var network = navigator.connection || {};
    var slow = network.saveData || /(^|-)(2g|3g)$/.test(network.effectiveType || '');
    var small = navigator.deviceMemory && navigator.deviceMemory < 4;
    var few = navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4;
    return !able || slow || small || few ? 'light' : 'full';
  }

  // ── Images fixes ─────────────────────────────────────────────────────────
  var stills = { names: one('[data-still="names"]') };
  var shown = 'names';
  function still(name) {
    if (stills[name] || !name) return stills[name];
    var wide = window.innerWidth >= window.innerHeight;
    var box = document.createElement('span');
    var img = document.createElement('img');
    box.className = 'eb-still';
    img.alt = '';
    img.src = base + name + (wide ? '-l' : '-p') + '.webp';
    box.appendChild(img);
    stageBox.insertBefore(box, canvas);
    stills[name] = box;
    return box;
  }
  function showStill() {
    if (stage) return;
    var middle = window.innerHeight * 0.55;
    var name = 'names';
    var next = null;
    for (var i = 0; i < scenes.length; i++) {
      if (scenes[i].getBoundingClientRect().top <= middle) name = scenes[i].getAttribute('data-scene');
      else { next = scenes[i].getAttribute('data-scene'); break; }
    }
    if (name !== shown || name === 'names') {
      var box = still(name);
      shown = name;
      var img = box.querySelector('img');
      var swap = function () {
        if (shown !== name) return;
        Object.keys(stills).forEach(function (key) { stills[key].classList.toggle('is-on', key === name); });
      };
      if (img.complete) requestAnimationFrame(swap); else img.addEventListener('load', swap, { once: true });
    }
    // L'image suivante se prépare, sauf quand la 3D est en route.
    if (next && root.getAttribute('data-level') !== 'full') still(next);
  }

  // ── Défilement ───────────────────────────────────────────────────────────
  var hero = one('[data-hero]');
  var skip = one('[data-skip]');
  var infos = one('[data-infos]');
  var says = all('[data-show]');
  var ticking = false;
  // Un texte n'est là que dans le ciel : il s'efface avant de croiser la
  // pirogue ou un ponton. (IntersectionObserver ignore ses marges dans une
  // iframe isolée, d'où la mesure à la main.)
  function showTexts() {
    var height = window.innerHeight;
    // Une image fixe ne bouge pas avec la page : le texte attend d'être plus haut.
    var low = root.getAttribute('data-level') === 'full' ? 0.34 : 0.23;
    var inside = says.map(function (el) {
      var box = el.getBoundingClientRect();
      return box.top < height * low && box.top > height * 0.03;
    });
    says.forEach(function (el, i) { el.classList.toggle('is-in', inside[i]); });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      showTexts();
      showStill();
      if (hero) hero.style.setProperty('--gone', Math.min(1, window.scrollY / (window.innerHeight * 0.55)).toFixed(3));
      if (skip && infos) skip.classList.toggle('is-off', infos.getBoundingClientRect().top < window.innerHeight * 0.9);
    });
  }
  if (skip && infos) {
    skip.addEventListener('click', function () {
      infos.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }

  // Garde l'invité devant le même bloc quand la mise en page change.
  function keepPlace(change) {
    var middle = window.innerHeight / 2;
    var here = null;
    var part = 0;
    scenes.concat(infos ? [infos] : []).forEach(function (el) {
      var box = el.getBoundingClientRect();
      if (box.top <= middle && box.height) { here = el; part = Math.min(1, (middle - box.top) / box.height); }
    });
    var atTop = window.scrollY < 4;
    change();
    if (!here || atTop) return;
    var now = here.getBoundingClientRect();
    window.scrollTo(0, Math.max(0, window.scrollY + now.top + part * now.height - middle));
  }

  // ── La scène 3D ──────────────────────────────────────────────────────────
  function colour(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  function launch() {
    var mine = ++turn;
    canvas = document.createElement('canvas');
    canvas.className = 'eb-canvas';
    stageBox.appendChild(canvas);
    var portrait = one('.eb-portrait-photo');
    var names = one('[data-names]');
    import(base + 'scene.js').then(function (scene) {
      if (mine !== turn) return null;
      return scene.start({
        canvas: canvas,
        base: base,
        photo: portrait && portrait.getAttribute('src') ? portrait.src : '',
        page: {
          names: Array.prototype.map.call(names.children, function (span) { return span.textContent; }),
          family: getComputedStyle(names).fontFamily,
          blocks: { names: one('[data-block="names"]'), sail: one('[data-block="sail"]'), stops: all('[data-stop]'), gallery: one('[data-block="gallery"]'), arrival: one('[data-block="arrival"]') }
        },
        palette: { night: colour('--c-background'), lantern: colour('--c-accent'), ivory: colour('--c-text'), sky: colour('--sky'), evening: colour('--evening'), horizon: colour('--horizon'), sun: colour('--sun') },
        onSlow: function () { setLevel('light'); },
        onLost: function () { able = false; setLevel('light'); }
      });
    }).then(function (started) {
      if (!started) return;
      if (mine !== turn) { started.destroy(); return; }
      stage = started;
      stage.play();
      if (opened) stage.rise();
      if (party) stage.celebrate();
      root.classList.toggle('eb-sailed', stage.hasPhoto);
      root.classList.add('eb-3d');
      // Une fois recouvertes, les images fixes n'ont plus à être dessinées.
      setTimeout(function () { if (stage === started) root.classList.add('eb-covered'); }, 1800);
    }).catch(function (error) {
      if (mine !== turn) return;
      console.warn('Scène 3D indisponible, images fixes affichées.', error);
      able = false;
      setLevel('light');
    });
  }

  function stop() {
    turn += 1;
    root.classList.remove('eb-3d', 'eb-sailed', 'eb-covered');
    if (stage) stage.destroy();
    stage = null;
    if (canvas) canvas.remove();
    canvas = null;
  }

  function setLevel(level) {
    keepPlace(function () {
      stop();
      root.setAttribute('data-level', level);
    });
    if (switcher) {
      switcher.hidden = !able;
      switcher.textContent = level === 'full' ? 'Voir en images, sans la 3D' : 'Voir le fleuve en 3D';
    }
    if (level === 'full') launch();
    shown = '';
    showStill();
  }
  if (switcher) {
    switcher.addEventListener('click', function () {
      setLevel(root.getAttribute('data-level') === 'full' ? (calm ? 'calm' : 'light') : 'full');
    });
  }

  // ── « Oui, je serai là » : des lumières partent sur l'eau ────────────────
  window.ebaleParty = function () {
    party = true;
    if (stage) { stage.celebrate(); return; }
    if (root.getAttribute('data-level') !== 'light' || one('.eb-lights')) return;
    var box = document.createElement('span');
    box.className = 'eb-lights';
    for (var i = 0; i < 18; i++) {
      var light = document.createElement('span');
      light.style.setProperty('--x', ((i * 0.618) % 1 * 100).toFixed(1) + '%');
      light.style.setProperty('--w', (6 + (i * 0.37 % 1) * 9).toFixed(1) + 'px');
      light.style.setProperty('--d', (i * 0.29).toFixed(2) + 's');
      light.style.setProperty('--y', (8 + (i * 0.754) % 1 * 30).toFixed(1) + '%');
      box.appendChild(light);
    }
    stageBox.appendChild(box);
  };

  if (says.length) root.classList.add('eb-fx');
  root.classList.add('eb-live');
  root.setAttribute('data-level', pick());
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  // L'aperçu de l'éditeur reconstruit la page à chaque frappe : la scène
  // attend un instant avant de se charger.
  setTimeout(function () { setLevel(root.getAttribute('data-level')); }, 500);

  window.whenOpened(function () {
    opened = true;
    if (stage) stage.rise();
    onScroll();
  });
})();
