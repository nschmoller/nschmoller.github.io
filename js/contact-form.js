// Tells Buildroom how long the visitor was on the page. The field is added here
// and not in the HTML, so a bot that only copies the form doesn't send it.
const form = document.querySelector('form[action$="/contact_requests"]');

if (form) {
  const field = document.createElement('input');
  field.type = 'hidden';
  field.name = 'seconds_on_page';

  form.addEventListener('submit', () => {
    field.value = Math.floor(performance.now() / 1000);
    form.append(field);
  });

  document.getElementById('contact-no-script').hidden = true;
}
