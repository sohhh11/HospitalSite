// Shared header and footer, inserted on every public page.
const HOSPITAL = {
  name: 'CityCare Hospital',
  phone: '+91 20 1234 5678',
  emergency: '108',
  email: 'info@citycare.example',
  address: '123 Health Avenue, Pune, Maharashtra 411001',
};

const links = [
  ['index.html', 'Home'],
  ['departments.html', 'Departments'],
  ['doctors.html', 'Doctors'],
  ['contact.html', 'Contact'],
];

const current = location.pathname.split('/').pop() || 'index.html';

document.body.insertAdjacentHTML(
  'afterbegin',
  `
  <div class="topbar"><div class="container">
    <span>📍 ${HOSPITAL.address}</span>
    <span>🚑 Emergency: <strong>${HOSPITAL.emergency}</strong> &nbsp;|&nbsp; ☎ ${HOSPITAL.phone}</span>
  </div></div>
  <header class="site-header"><div class="container">
    <a class="logo" href="index.html"><span class="logo-mark">+</span>${HOSPITAL.name}</a>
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
  <footer class="site-footer"><div class="container">
    <div class="cols">
      <div>
        <h4>${HOSPITAL.name}</h4>
        <p>Compassionate, modern healthcare for every family. Open 24 hours, 7 days a week for emergencies.</p>
      </div>
      <div>
        <h4>Quick Links</h4>
        ${links.map(([href, text]) => `<a href="${href}">${text}</a>`).join('')}
        <a href="appointment.html">Book Appointment</a>
      </div>
      <div>
        <h4>Hours</h4>
        <p>OPD: Mon-Sat<br>9:00 AM - 6:00 PM<br>Emergency: 24/7</p>
      </div>
      <div>
        <h4>Contact</h4>
        <p>${HOSPITAL.address}<br>☎ ${HOSPITAL.phone}<br>✉ ${HOSPITAL.email}</p>
        <a href="admin.html">Staff login</a>
      </div>
    </div>
    <div class="copy">© ${new Date().getFullYear()} ${HOSPITAL.name}. All rights reserved.</div>
  </div></footer>`
);

const toggle = document.querySelector('.menu-toggle');
toggle.addEventListener('click', () => {
  const nav = document.querySelector('.nav');
  nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', nav.classList.contains('open'));
});

// Small helpers used by the page scripts.
window.esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

window.initials = (name) =>
  name.replace(/^Dr\.?\s*/, '').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

window.showNotice = (el, type, msgs) => {
  el.className = `notice show ${type}`;
  el.innerHTML = Array.isArray(msgs) && msgs.length > 1
    ? `<ul>${msgs.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`
    : esc(Array.isArray(msgs) ? msgs[0] : msgs);
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
