// Shows the result of a contact form submission. The form posts to Buildroom,
// which redirects back here with ?contact=verzonden or ?contact=fout.
const MESSAGES = {
  verzonden: {
    text: 'Bedankt, je bericht is verstuurd. Je hoort zo snel mogelijk van mij.',
    variant: 'success',
  },
  fout: {
    text: 'Je bericht kon niet worden verstuurd. Probeer het later nog eens, of bel 06 13 38 36 56.',
    variant: 'error',
  },
};

const params = new URLSearchParams(window.location.search);
const message = MESSAGES[params.get('contact')];
const status = document.getElementById('contact-status');

if (message && status) {
  status.textContent = message.text;
  status.classList.add(`contact-status--${message.variant}`);
  status.hidden = false;

  // Drop the query string so a reload or a shared link doesn't repeat the message.
  params.delete('contact');
  const query = params.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
}
