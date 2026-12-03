// ---------- RSW coming soon, India: the end ----------
// The countdown to the launch and the waiting list. ink.js brings the end up after the three shots; this keeps
// the clock ticking and sends each sign-up (name and email) to WAITLIST_URL.
(() => {
  // The launch: 1 February 2027, midnight in Ahmedabad (the same date as RSW TV)
  const LAUNCH = Date.parse('2027-02-01T00:00:00+05:30');
  // Where sign-ups go: a Google Apps Script web app that adds each one to a sheet (~/work-5.5/rsw-waitlist)
  const WAITLIST_URL = '';
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const $ = (selector) => document.querySelector(selector);

  // ---------- The countdown ----------
  const units = Object.fromEntries([...document.querySelectorAll('.count [data-u]')].map((el) => [el.dataset.u, el]));
  const two = (n) => String(n).padStart(2, '0');
  function tick() {
    const s = Math.max(0, Math.floor((LAUNCH - Date.now()) / 1000));
    units.d.textContent = two(Math.floor(s / 86400));
    units.h.textContent = two(Math.floor(s / 3600) % 24);
    units.m.textContent = two(Math.floor(s / 60) % 60);
    units.s.textContent = two(s % 60);
  }
  tick();
  setInterval(tick, 250); // a quarter second, so the seconds turn over on time

  // ---------- The waiting list ----------
  const form = $('.waitlist');
  const input = (name) => form.querySelector(`[name="${name}"]`); // not form.name: that's the form's own name
  const button = form.querySelector('button');
  const message = $('.waitlist-msg');

  function say(text, field) {
    message.textContent = text;
    for (const el of form.querySelectorAll('input')) el.removeAttribute('aria-invalid');
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  function joined(name) {
    $('.who').textContent = name ? `, ${name.split(/\s+/)[0]}` : '';
    form.hidden = true;
    const thanks = $('.waitlist-done');
    thanks.hidden = false;
    thanks.focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = input('name').value.trim();
    const email = input('email').value.trim();
    if (input('company').value) return joined(name); // only a bot fills the hidden field: it's told it worked
    if (!WAITLIST_URL) return say('The waiting list opens very soon. Please check back.'); // no sheet connected yet
    if (!name) return say('Please enter your name.', input('name'));
    if (!EMAIL.test(email)) return say('Please enter a valid email.', input('email'));
    button.disabled = true;
    say('Saving…');
    try {
      const response = await fetch(WAITLIST_URL, { method: 'POST', body: new URLSearchParams({ name, email, page: location.href }) });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || 'not saved');
      joined(name);
    } catch {
      say("Couldn't save that. Please try again.");
    } finally {
      button.disabled = false;
    }
  });
})();
