// Shared header and footer, inserted on every public page.
// Hospital contact details live here: change them in one place.
const HOSPITAL = {
  name: 'Cure Bliss',
  subtitle: 'Nursing Home',
  tagline: 'Rooted in care, growing in trust',
  phone: '80971 17366',
  phoneLink: '+918097117366',
  whatsapp: '918097117366',
  email: 'curebliss.nursinghome@gmail.com',
  addressLines: [
    'Office no. 1 to 6, Building no. 51,',
    'Shramik Co-op Housing Society Ltd,',
    'Tagore Nagar, Vikhroli (East),',
    'Mumbai - 400083',
  ],
  shortAddress: 'Tagore Nagar, Vikhroli (East), Mumbai - 400083',
  maps: 'https://maps.app.goo.gl/2zyhubT4MDZvCswi9',
  instagram: 'https://www.instagram.com/cureblissnursing/',
};
window.HOSPITAL = HOSPITAL;

const links = [
  ['index.html', 'Home'],
  ['departments.html', 'Departments'],
  ['doctors.html', 'Doctors'],
  ['contact.html', 'Contact'],
];

const current = location.pathname.split('/').pop() || 'index.html';
const tel = `<a href="tel:${HOSPITAL.phoneLink}">${HOSPITAL.phone}</a>`;

document.body.insertAdjacentHTML(
  'afterbegin',
  `
  <div class="topbar"><div class="container">
    <a class="icon-link" href="${HOSPITAL.maps}" target="_blank" rel="noopener"><img class="maps-icon" src="/images/google-maps.png" alt="" width="16" height="20"> ${HOSPITAL.shortAddress}</a>
    <span>🆘 24x7 Emergency: <strong class="emergency"><a href="tel:${HOSPITAL.phoneLink}">${HOSPITAL.phone}</a></strong></span>
  </div></div>
  <header class="site-header"><div class="container">
    <a class="logo" href="index.html">
      <img src="/images/logo.png" alt="${HOSPITAL.name} ${HOSPITAL.subtitle} logo" width="58" height="58">
      <span class="logo-text">${HOSPITAL.name}<small>${HOSPITAL.subtitle}</small></span>
    </a>
    <button class="menu-toggle" aria-label="Open menu" aria-expanded="false">☰</button>
    <nav class="nav">
      ${links.map(([href, text]) => `<a href="${href}" class="${href === current ? 'active' : ''}">${text}</a>`).join('')}
      <a href="appointment.html" class="btn">Book Appointment</a>
    </nav>
  </div></header>`
);

document.body.insertAdjacentHTML(
  'beforeend',
  `
  <footer class="site-footer">
    <svg class="footer-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V30C180 0 360 0 540 22s360 38 540 14S1320 0 1440 20v40z" fill="currentColor"/></svg>
    <div class="container">
    <div class="big-tagline">Rooted in <em>care</em>,<br>growing in <em>trust</em>.</div>
    <div class="cols">
      <div>
        <div class="footer-brand">
          <img src="/images/logo.png" alt="" width="64" height="64">
          <div><h4>${HOSPITAL.name} ${HOSPITAL.subtitle}</h4><em>${HOSPITAL.tagline}</em></div>
        </div>
        <p>Compassionate healthcare for every family, with caring hands and loving hearts.</p>
        <span class="trust-badge">✔ A Registered Hospital</span>
      </div>
      <div>
        <h4>Quick Links</h4>
        ${links.map(([href, text]) => `<a href="${href}">${text}</a>`).join('')}
        <a href="appointment.html">Book Appointment</a>
      </div>
      <div>
        <h4>Hours</h4>
        <p>OPD: as per <a href="doctors.html" style="display:inline">doctor timings</a><br>Emergency: 24x7<br>Normal delivery &amp; C-section: 24x7</p>
      </div>
      <div>
        <h4>Contact</h4>
        <p>${HOSPITAL.addressLines.join('<br>')}</p>
        <p>☎ ${tel}<br>✉ <a href="mailto:${HOSPITAL.email}" style="display:inline">${HOSPITAL.email}</a></p>
        <a class="icon-link" href="${HOSPITAL.maps}" target="_blank" rel="noopener"><img class="maps-icon" src="/images/google-maps.png" alt="" width="19" height="24"> Get directions</a>
        <a class="icon-link" href="${HOSPITAL.instagram}" target="_blank" rel="noopener"><img class="social-icon" src="/images/instagram.png" alt="" width="20" height="20"> Instagram</a>
        <a href="admin.html">Staff login</a>
      </div>
    </div>
    <div class="copy">© ${new Date().getFullYear()} ${HOSPITAL.name} ${HOSPITAL.subtitle}. All rights reserved.</div>
  </div></footer>
  <a class="whatsapp-btn" href="https://wa.me/${HOSPITAL.whatsapp}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.2-.5-.2-.7.1l-1 1.2c-.2.2-.4.3-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6 0-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.1 1.3 3.3c.2.2 2.3 3.5 5.6 4.9 2.1.9 2.9 1 3.9.8.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5l-.6-.4z"/></svg>
  </a>`
);

// Header gets a shadow once the page is scrolled.
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Fade-and-rise animation for anything with class="reveal".
// Pages call reveal() again after they add content.
document.documentElement.classList.add('js');
const revealObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); revealObserver.unobserve(e.target); }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
  : null;
window.reveal = () => {
  document.querySelectorAll('.reveal:not(.in)').forEach((el, i) => {
    if (!revealObserver) return el.classList.add('in');
    if (!el.style.transitionDelay) el.style.transitionDelay = `${(i % 4) * 80}ms`;
    revealObserver.observe(el);
  });
};
document.addEventListener('DOMContentLoaded', reveal);

// Phone / tablet menu: opens with ☰, closes on a link tap, a tap outside, Escape,
// or when the screen gets wide enough for the full menu (e.g. iPad turned sideways).
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  toggle.textContent = open ? '✕' : '☰';
};
toggle.addEventListener('click', (e) => { e.stopPropagation(); setMenu(!nav.classList.contains('open')); });
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('click', (e) => { if (nav.classList.contains('open') && !nav.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
window.matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// Small helpers used by the page scripts.
window.esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// "Dr. Parvati R. Falegaonkar" -> "PF"
window.initials = (name) => {
  const parts = name.replace(/^Dr\.?\s*/, '').split(/\s+/).filter((p) => p.length > 2 || !p.endsWith('.'));
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

// "18:30" -> "6:30 PM"
window.fmtTime = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

// [["10:00","14:00"],["20:00","22:00"]] -> "10:00 AM - 2:00 PM, 8:00 PM - 10:00 PM"
window.scheduleText = (schedule) =>
  schedule.length ? schedule.map(([a, b]) => `${fmtTime(a)} - ${fmtTime(b)}`).join(', ') : 'On call';

window.showNotice = (el, type, msgs) => {
  el.className = `notice show ${type}`;
  el.innerHTML = Array.isArray(msgs) && msgs.length > 1
    ? `<ul>${msgs.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`
    : esc(Array.isArray(msgs) ? msgs[0] : msgs);
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

// The same validation rules the server uses, for instant feedback in forms.
window.rulesReady = import('/js/rules.js').then((m) => (window.RULES = m));

// Show each field's error under it ({ fieldName: message }); clears old errors first.
// Returns true when there were no errors.
window.showFieldErrors = (form, fields = {}) => {
  form.querySelectorAll('.field-error').forEach((el) => el.remove());
  form.querySelectorAll('.invalid').forEach(clearFieldError);
  let first = null;
  for (const [name, msg] of Object.entries(fields)) {
    const input = form.elements[name];
    if (!msg || !input || !input.closest('.field')) continue;
    const err = document.createElement('small');
    err.className = 'field-error';
    err.id = `${name}-error`;
    err.textContent = msg;
    input.closest('.field').append(err);
    input.classList.add('invalid');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', err.id);
    first ||= input;
  }
  first?.focus();
  return !first;
};
function clearFieldError(input) {
  if (!input.classList?.contains('invalid')) return;
  input.classList.remove('invalid');
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  input.closest('.field')?.querySelector('.field-error')?.remove();
}

// Clear a field's error as soon as it is edited, and add "120 / 500" counters to long text boxes.
window.enhanceForm = (form) => {
  form.addEventListener('input', (e) => clearFieldError(e.target));
  form.addEventListener('change', (e) => clearFieldError(e.target));
  form.querySelectorAll('textarea[maxlength]').forEach((ta) => {
    const counter = document.createElement('small');
    counter.className = 'counter';
    const update = () => {
      counter.textContent = `${ta.value.length} / ${ta.maxLength}`;
      counter.classList.toggle('near', ta.value.length > ta.maxLength * 0.9);
    };
    ta.addEventListener('input', update);
    form.addEventListener('reset', () => setTimeout(update));
    ta.after(counter);
    update();
  });
};

window.postJSON = async (url, data) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
};
