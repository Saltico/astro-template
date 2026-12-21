/*!
 * booking-widget — widget de reservas embebible (sin dependencias).
 * Copia canónica: astro-template/modules/booking/booking-widget.js (booking-service sirve la misma).
 * Modo live (API de booking-service):
 *   <div data-booking-widget data-tenant="mi-negocio" data-api="https://citas.dominio.cl"></div>
 * Modo preview (demos, sin servidor; nada se guarda):
 *   <div data-booking-widget data-mode="preview" data-preview='{"services":[…],"hours":{…}}'></div>
 *   services: [{ id, name, durationMinutes, price? }]
 *   hours: { mon: [["10:00","19:00"]], …, sun: [] }  (opcional; por defecto lun–sáb 10:00–19:00)
 * Theming: hereda la fuente del sitio y lee variables CSS opcionales en el contenedor:
 *   --bw-accent, --bw-accent-ink, --bw-ink, --bw-muted, --bw-surface, --bw-line, --bw-radius
 */
(function () {
  'use strict';

  var CSS = [
    '.bw{--_accent:var(--bw-accent,#9f2a2a);--_accent-ink:var(--bw-accent-ink,#fff);--_ink:var(--bw-ink,#1c1917);--_muted:var(--bw-muted,#57534e);',
    '--_surface:var(--bw-surface,#fff);--_line:var(--bw-line,#ded5c4);--_r:var(--bw-radius,.375rem);color:var(--_ink);font:inherit;scroll-margin-top:var(--bw-scroll-offset,6rem)}',
    '.bw *{box-sizing:border-box}',
    '.bw__step{margin:0 0 1.75rem}',
    '.bw__label{display:flex;align-items:center;gap:.6rem;font-weight:700;font-size:.8rem;letter-spacing:.12em;text-transform:uppercase;color:var(--_muted);margin:0 0 .75rem}',
    '.bw__label span{display:inline-grid;place-items:center;width:1.6rem;height:1.6rem;border-radius:50%;background:var(--_ink);color:var(--_surface);font-size:.75rem;letter-spacing:0}',
    '.bw__grid{display:grid;gap:.6rem}',
    '.bw__services{grid-template-columns:repeat(auto-fill,minmax(min(100%,9.5rem),1fr))}',
    '.bw__days{display:flex;gap:.5rem;overflow-x:auto;padding-bottom:.4rem;scroll-snap-type:x proximity}',
    '.bw__slots{grid-template-columns:repeat(auto-fill,minmax(5rem,1fr))}',
    '.bw__opt{font:inherit;color:inherit;text-align:left;background:var(--_surface);border:1px solid var(--_line);border-radius:var(--_r);padding:.85rem 1rem;cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s}',
    '.bw__opt:hover:not(:disabled){border-color:var(--_ink)}',
    '.bw__opt:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}',
    '.bw__opt[aria-pressed=true]{background:var(--_ink);color:var(--_surface);border-color:var(--_ink)}',
    '.bw__opt:disabled{opacity:.38;cursor:not-allowed}',
    '.bw__svc-name{display:block;font-weight:700}',
    '.bw__svc-meta{display:block;font-size:.875rem;opacity:.75;margin-top:.15rem}',
    '.bw__day{flex:0 0 auto;width:4.5rem;text-align:center;padding:.6rem .25rem;scroll-snap-align:start}',
    '.bw__day small{display:block;font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;opacity:.7}',
    '.bw__day b{display:block;font-size:1.35rem;line-height:1.2}',
    '.bw__slot{text-align:center;padding:.6rem .25rem;font-variant-numeric:tabular-nums;font-weight:600}',
    '.bw__note{color:var(--_muted);font-size:.95rem;margin:.25rem 0 0}',
    '.bw__form{display:grid;gap:.85rem;max-width:32rem}',
    '.bw__field{display:grid;gap:.3rem;font-size:.9rem;font-weight:600}',
    '.bw__field input,.bw__field textarea{font:inherit;font-weight:400;color:var(--_ink);background:var(--_surface);border:1px solid var(--_line);border-radius:var(--_r);padding:.7rem .85rem}',
    '.bw__field input:focus,.bw__field textarea:focus{outline:2px solid var(--_accent);outline-offset:1px;border-color:transparent}',
    '.bw__hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}',
    '.bw__summary{background:var(--_surface);border:1px solid var(--_line);border-left:4px solid var(--_accent);border-radius:var(--_r);padding:.85rem 1rem;margin:0}',
    '.bw__btn{font:inherit;font-weight:700;background:var(--_accent);color:var(--_accent-ink);border:0;border-radius:var(--_r);padding:.9rem 1.5rem;cursor:pointer;justify-self:start}',
    '.bw__btn:disabled{opacity:.6;cursor:progress}',
    '.bw__btn--dark{background:var(--_ink);color:var(--_surface);text-decoration:none;display:inline-block}',
    '.bw__cal{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1.25rem;margin:1rem 0}',
    '.bw__link{font:inherit;background:none;border:0;padding:0;color:var(--_accent);text-decoration:underline;cursor:pointer}',
    '.bw__error{color:#b91c1c;font-weight:600;margin:0}',
    '.bw__done{background:var(--_surface);border:1px solid var(--_line);border-radius:var(--_r);padding:1.75rem}',
    '.bw__done h3{margin:0 0 .5rem}',
    '.bw__skeleton{height:3rem;border-radius:var(--_r);background:linear-gradient(90deg,var(--_line),transparent,var(--_line));background-size:200% 100%;animation:bw-sh 1.2s infinite;opacity:.5}',
    '@keyframes bw-sh{to{background-position:-200% 0}}',
    '@media (prefers-reduced-motion:reduce){.bw__skeleton{animation:none}.bw__opt{transition:none}}',
  ].join('');

  function injectCss() {
    if (document.getElementById('bw-css')) return;
    var s = document.createElement('style');
    s.id = 'bw-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    [].concat(children || []).forEach(function (c) {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }

  function downloadIcs(b) {
    var stamp = function (iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//booking-widget//ES', 'BEGIN:VEVENT',
      'UID:' + b.id + '@booking-service', 'DTSTAMP:' + stamp(new Date().toISOString()),
      'DTSTART:' + stamp(b.start), 'DTEND:' + stamp(b.end),
      'SUMMARY:' + String(b.service).replace(/[\\;,]/g, function (c) { return '\\' + c; }),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = h('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'reserva.ics' });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function fmtDay(dateStr, opts) {
    var p = dateStr.split('-');
    return new Intl.DateTimeFormat('es-CL', Object.assign({ timeZone: 'UTC' }, opts)).format(new Date(Date.UTC(+p[0], p[1] - 1, +p[2])));
  }

  // ── Modo preview: genera agenda de muestra en el navegador ──
  var DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var DEFAULT_HOURS = { mon: [['10:00', '19:00']], tue: [['10:00', '19:00']], wed: [['10:00', '19:00']], thu: [['10:00', '19:00']], fri: [['10:00', '19:00']], sat: [['10:00', '19:00']], sun: [] };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function toMin(hhmm) { var p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function hash(str) { var x = 0; for (var i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) | 0; return Math.abs(x); }

  function Preview(cfg) {
    this.services = (cfg.services || []).map(function (s, i) {
      return { id: s.id || 'svc-' + i, name: s.name, durationMinutes: s.durationMinutes || 30, price: s.price };
    });
    this.hours = cfg.hours || DEFAULT_HOURS;
    this.step = cfg.slotStepMinutes || 30;
    this.daysAhead = cfg.maxDaysAhead || 14;
  }
  Preview.prototype.handle = function (path, opts) {
    var self = this;
    if (path === '/config') {
      var days = [], d = new Date();
      for (var i = 0; i < this.daysAhead; i++) {
        var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
        days.push({ date: ymd(day), open: (this.hours[DOW[day.getDay()]] || []).length > 0 });
      }
      return { services: this.services, days: days };
    }
    if (path.indexOf('/slots') === 0) {
      var q = new URLSearchParams(path.split('?')[1]);
      var date = q.get('date'), svc = this.services.find(function (s) { return s.id === q.get('service'); });
      var p = date.split('-'), day0 = new Date(+p[0], p[1] - 1, +p[2]);
      var now = new Date(), slots = [];
      (this.hours[DOW[day0.getDay()]] || []).forEach(function (r) {
        for (var m = toMin(r[0]); m + svc.durationMinutes <= toMin(r[1]); m += self.step) {
          var start = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate(), Math.floor(m / 60), m % 60);
          if (start - now < 60 * 60000) continue;
          if (hash(date + svc.id + m) % 3 === 0) continue; // algunas horas "tomadas", para que se vea real
          slots.push({ start: start.toISOString(), label: pad(Math.floor(m / 60)) + ':' + pad(m % 60) });
        }
      });
      return { slots: slots };
    }
    if (path === '/bookings') {
      var body = JSON.parse(opts.body), s = this.services.find(function (x) { return x.id === body.service; });
      var st = new Date(body.start), en = new Date(st.getTime() + s.durationMinutes * 60000);
      var when = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(st);
      return { booking: { id: 'demo-' + Date.now(), service: s.name, when: when, start: st.toISOString(), end: en.toISOString() } };
    }
    throw new Error('Ruta desconocida');
  };

  function Widget(root) {
    this.root = root;
    this.api = (root.getAttribute('data-api') || '').replace(/\/$/, '');
    this.tenant = root.getAttribute('data-tenant');
    if (root.getAttribute('data-mode') === 'preview') {
      var cfg = {};
      try { cfg = JSON.parse(root.getAttribute('data-preview') || '{}'); } catch (e) { /* config vacía */ }
      this.preview = new Preview(cfg);
    }
    this.state = { config: null, service: null, date: null, slots: null, slot: null, loadingSlots: false, sending: false, error: '', done: null };
    root.classList.add('bw');
    this.live = h('div', { class: 'bw__hp', 'aria-live': 'polite' });
    this.view = h('div');
    root.replaceChildren(this.view, this.live);
    this.load();
  }

  Widget.prototype.url = function (path) {
    return this.api + '/api/' + encodeURIComponent(this.tenant) + path;
  };

  Widget.prototype.request = function (path, opts) {
    if (this.preview) {
      var p = this.preview;
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(p.handle(path, opts)); } catch (e) { reject(e); }
        }, 250);
      });
    }
    return fetch(this.url(path), opts).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok) throw Object.assign(new Error(data.error || 'Error'), { status: r.status });
        return data;
      });
    });
  };

  Widget.prototype.set = function (patch, announce) {
    Object.assign(this.state, patch);
    if (announce) this.live.textContent = announce;
    this.render();
  };

  Widget.prototype.load = function () {
    var self = this;
    this.view.replaceChildren(h('div', { class: 'bw__skeleton' }));
    this.request('/config')
      .then(function (config) {
        var first = config.days.find(function (d) { return d.open; });
        self.set({ config: config, date: first ? first.date : null });
      })
      .catch(function () {
        self.view.replaceChildren(h('p', { class: 'bw__error', text: 'No pudimos cargar la agenda. Intenta más tarde.' }));
      });
  };

  Widget.prototype.loadSlots = function () {
    var s = this.state, self = this;
    if (!s.service || !s.date) return;
    var key = s.service.id + '|' + s.date;
    this.slotKey = key;
    this.set({ slots: null, slot: null, loadingSlots: true, error: '' });
    this.request('/slots?date=' + s.date + '&service=' + encodeURIComponent(s.service.id))
      .then(function (data) {
        if (self.slotKey !== key) return;
        self.set({ slots: data.slots, loadingSlots: false }, data.slots.length + ' horarios disponibles');
      })
      .catch(function () {
        if (self.slotKey !== key) return;
        self.set({ slots: [], loadingSlots: false, error: 'No pudimos cargar los horarios.' });
      });
  };

  Widget.prototype.submit = function (ev) {
    ev.preventDefault();
    var s = this.state, self = this, f = ev.target;
    this.set({ sending: true, error: '' });
    this.request('/bookings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        service: s.service.id,
        start: s.slot.start,
        name: f.name.value,
        email: f.email.value,
        phone: f.phone.value,
        notes: f.notes.value,
        website: f.website.value,
      }),
    })
      .then(function (data) {
        self.set({ sending: false, done: data.booking }, 'Reserva confirmada');
        self.root.dispatchEvent(new CustomEvent('booking:confirmed', { bubbles: true, detail: data.booking }));
        self.root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (err) {
        if (err.status === 409) {
          self.set({ sending: false, error: err.message });
          self.loadSlots();
        } else {
          self.set({ sending: false, error: err.message || 'No se pudo completar la reserva.' });
        }
      });
  };

  Widget.prototype.step = function (n, label, body) {
    return h('div', { class: 'bw__step' }, [h('p', { class: 'bw__label' }, [h('span', { text: String(n) }), label])].concat(body));
  };

  Widget.prototype.render = function () {
    var s = this.state, self = this, c = s.config;
    if (s.done) {
      this.view.replaceChildren(
        h('div', { class: 'bw__done', role: 'status' }, [
          h('h3', { text: '¡Listo! Tu hora quedó reservada' }),
          h('p', { class: 'bw__summary' }, [h('strong', { text: s.done.service }), h('br'), s.done.when]),
          h('div', { class: 'bw__cal' }, [
            s.done.addToCalendarUrl
              ? h('a', { class: 'bw__btn bw__btn--dark', href: s.done.addToCalendarUrl, target: '_blank', rel: 'noopener', text: 'Agregar a Google Calendar' })
              : null,
            h('button', { class: 'bw__link', type: 'button', text: 'Otro calendario (.ics)', onclick: function () { downloadIcs(s.done); } }),
          ]),
          h('p', { class: 'bw__note', text: this.preview
            ? 'Esta es una demostración: no se guardó ninguna reserva. En el sitio real la hora queda en tu calendario y te llega la confirmación por correo.'
            : 'Te enviamos la confirmación por correo, con un enlace por si necesitas cancelar.' }),
          h('p', {}, [h('button', { class: 'bw__link', type: 'button', text: 'Hacer otra reserva', onclick: function () {
            self.set({ done: null, slot: null, service: null, slots: null });
          } })]),
        ]),
      );
      return;
    }

    var services = h('div', { class: 'bw__grid bw__services', role: 'group', 'aria-label': 'Servicio' }, c.services.map(function (svc) {
      return h('button', {
        type: 'button', class: 'bw__opt', 'aria-pressed': String(s.service && s.service.id === svc.id),
        onclick: function () { self.state.service = svc; self.loadSlots(); },
      }, [h('span', { class: 'bw__svc-name', text: svc.name }), h('span', { class: 'bw__svc-meta', text: svc.durationMinutes + ' min' + (svc.price ? ' · ' + svc.price : '') })]);
    }));

    var parts = [this.step(1, 'Elige el servicio', services)];

    if (s.service) {
      var days = h('div', { class: 'bw__days', role: 'group', 'aria-label': 'Día' }, c.days.map(function (d) {
        return h('button', {
          type: 'button', class: 'bw__opt bw__day', disabled: !d.open, 'aria-pressed': String(s.date === d.date),
          'aria-label': fmtDay(d.date, { weekday: 'long', day: 'numeric', month: 'long' }) + (d.open ? '' : ', cerrado'),
          onclick: function () { self.state.date = d.date; self.loadSlots(); },
        }, [h('small', { text: fmtDay(d.date, { weekday: 'short' }).replace('.', '') }), h('b', { text: fmtDay(d.date, { day: 'numeric' }) }), h('small', { text: fmtDay(d.date, { month: 'short' }).replace('.', '') })]);
      }));

      var slotsBody;
      if (s.loadingSlots || !s.slots) slotsBody = h('div', { class: 'bw__skeleton' });
      else if (!s.slots.length) slotsBody = h('p', { class: 'bw__note', text: 'No quedan horas libres este día. Prueba con otro.' });
      else slotsBody = h('div', { class: 'bw__grid bw__slots', role: 'group', 'aria-label': 'Hora' }, s.slots.map(function (sl) {
        return h('button', {
          type: 'button', class: 'bw__opt bw__slot', 'aria-pressed': String(s.slot && s.slot.start === sl.start), text: sl.label,
          onclick: function () { self.set({ slot: sl, error: '' }); },
        });
      }));

      parts.push(this.step(2, 'Elige día y hora', [days, h('div', { style: 'margin-top:.9rem' }, slotsBody)]));
    }

    if (s.slot) {
      var form = h('form', { class: 'bw__form', onsubmit: function (e) { self.submit(e); } }, [
        h('p', { class: 'bw__summary' }, [h('strong', { text: s.service.name }), h('br'), fmtDay(s.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + s.slot.label]),
        h('label', { class: 'bw__field' }, ['Nombre', h('input', { name: 'name', required: true, minlength: '2', maxlength: '80', autocomplete: 'name' })]),
        h('label', { class: 'bw__field' }, ['Email', h('input', { name: 'email', type: 'email', required: true, maxlength: '120', autocomplete: 'email' })]),
        h('label', { class: 'bw__field' }, ['Teléfono (opcional)', h('input', { name: 'phone', type: 'tel', maxlength: '25', autocomplete: 'tel' })]),
        h('label', { class: 'bw__field' }, ['Comentario (opcional)', h('textarea', { name: 'notes', rows: '2', maxlength: '300' })]),
        h('label', { class: 'bw__hp', 'aria-hidden': 'true' }, ['No completar', h('input', { name: 'website', tabindex: '-1', autocomplete: 'off' })]),
        s.error ? h('p', { class: 'bw__error', role: 'alert', text: s.error }) : null,
        h('button', { class: 'bw__btn', type: 'submit', disabled: s.sending, text: s.sending ? 'Reservando…' : 'Confirmar reserva' }),
      ]);
      parts.push(this.step(3, 'Tus datos', form));
    } else if (s.error) {
      parts.push(h('p', { class: 'bw__error', role: 'alert', text: s.error }));
    }

    // Conserva el foco del elemento activo entre renders.
    var active = document.activeElement, focusKey = active && this.view.contains(active) ? (active.name || active.textContent) : null;
    var formValues = {};
    var oldForm = this.view.querySelector('form');
    if (oldForm) [].forEach.call(oldForm.elements, function (el) { if (el.name) formValues[el.name] = el.value; });

    this.view.replaceChildren.apply(this.view, parts);

    var newForm = this.view.querySelector('form');
    if (newForm) [].forEach.call(newForm.elements, function (el) { if (el.name && formValues[el.name]) el.value = formValues[el.name]; });
    if (focusKey) {
      var match = [].find.call(this.view.querySelectorAll('button,input,textarea'), function (el) { return (el.name || el.textContent) === focusKey; });
      if (match) match.focus({ preventScroll: true });
    }
  };

  function init() {
    injectCss();
    document.querySelectorAll('[data-booking-widget]:not([data-bw-ready])').forEach(function (el) {
      el.setAttribute('data-bw-ready', '');
      new Widget(el);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
