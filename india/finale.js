// ---------- RSW coming soon, India: the end ----------
// The waiting list. ink.js brings the end up after the three shots; this sends each sign-up (name and email) to WAITLIST_URL.
(() => {
  // Where sign-ups go: a Google Apps Script web app that adds each one to a sheet (~/work-5.5/rsw-waitlist)
  const WAITLIST_URL = '';
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const $ = (selector) => document.querySelector(selector);

  // ---------- The waiting list ----------
  const form = $('.waitlist');
  const input = (name) => form.querySelector(`[name="${name}"]`); // not form.name: that's the form's own name
  const button = form.querySelector('button');
  const message = $('.waitlist-msg');
  form.hidden = !WAITLIST_URL; // no email box until there's somewhere to save the sign-ups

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
