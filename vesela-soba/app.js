'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const whatsapp = 'https://wa.me/38762667101';
const dateInput = $('[name=date]');
const planner = $('#planner');
const form = $('#plan-form');
const preview = $('#preview');
const photos = [
  {file:'igraonica', title:'Igraonica na spratu'},
  {file:'roditelji', title:'Prostor za roditelje'},
  {file:'dekoracija', title:'Primjer dekoracije za proslavu'},
  {file:'ulaz', title:'Ulaz u Veselu Sobu'},
];

function todayInSarajevo() {
  const fields = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Europe/Sarajevo', year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date());
  const part = name => fields.find(field=>field.type===name).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function formatDate(date) {
  const [year,month,day] = date.split('-');
  return `${day}.${month}.${year}.`;
}

function setDateContext() {
  dateInput.min = todayInSarajevo();
  $('#play-whatsapp').href = `${whatsapp}?text=${encodeURIComponent(`Pozdrav, imate li termin za slobodnu igru danas, ${formatDate(dateInput.min)} Hvala!`)}`;
}

function setMenu(open) {
  $('#nav').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
  $('#menu').setAttribute('aria-label',open?'Zatvori meni':'Otvori meni');
}
$('#menu').addEventListener('click',()=>setMenu(!$('#nav').classList.contains('open')));
$('#nav').addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false);});
document.addEventListener('keydown',event=>{if(event.key==='Escape')setMenu(false);});

function selectedExtras() {
  return $$('#extra-list input:checked').map(input=>input.value);
}

function showForm() {
  const extras = selectedExtras();
  $('#selected-extras').hidden = extras.length===0;
  $('#selected-extras').textContent = extras.length ? `Dodaci za upit: ${extras.join(', ')}` : '';
  $('#copy-status').textContent = '';
  preview.hidden = true;
  form.hidden = false;
}

$$('[data-plan]').forEach(button=>button.addEventListener('click',()=>{
  setDateContext();
  if(button.dataset.package) form.elements.namedItem('package').value = button.dataset.package;
  showForm();
  planner.showModal();
  form.elements.namedItem('package').focus();
}));

function dayGroup(value) {
  const day = new Date(`${value}T12:00:00Z`).getUTCDay();
  return day===0 || day>=5 ? 'Vikend (petak–nedjelja)' : 'Radni dan (ponedjeljak–četvrtak)';
}

dateInput.addEventListener('input',()=>{
  $('#day-note').textContent = dateInput.value && dateInput.validity.valid ? dayGroup(dateInput.value) : '';
});

form.addEventListener('submit',event=>{
  event.preventDefault();
  setDateContext();
  if(!form.reportValidity()) return;
  const data = new FormData(form);
  const extras = selectedExtras();
  const note = String(data.get('note') ?? '').trim();
  const adults = data.get('adults');
  const time = data.get('time');
  const date = data.get('date');
  const lines = [
    'Pozdrav! Želim provjeriti termin za rođendan u Veseloj Sobi.',
    `Paket: ${data.get('package')}`,
    `Datum: ${formatDate(date)} ${dayGroup(date)}`,
    time && `Vrijeme: ${time}`,
    `Broj djece: ${data.get('children')}`,
    adults !== '' && `Broj odraslih: ${adults}`,
    extras.length>0 && `Dodaci: ${extras.join(', ')}`,
    note && `Napomena: ${note}`,
    'Molim vas da potvrdite raspoloživost i cijenu. Hvala!',
  ].filter(Boolean);
  const message = lines.join('\n');
  $('#message').textContent = message;
  $('#whatsapp').href = `${whatsapp}?text=${encodeURIComponent(message)}`;
  form.hidden = true;
  preview.hidden = false;
  $('#preview-title').focus();
});

$('#edit').addEventListener('click',()=>{ showForm(); dateInput.focus(); });
$('#copy').addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText($('#message').textContent);
    $('#copy-status').textContent = 'Poruka je kopirana.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#message'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copy-status').textContent = 'Poruka je označena za ručno kopiranje.';
  }
});

for (const photo of photos) {
  const figure = document.createElement('figure');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gallery-photo';
  button.setAttribute('aria-label', `Uvećaj: ${photo.title}`);
  const img = document.createElement('img');
  img.src = `assets/${photo.file}.webp`;
  img.alt = photo.title;
  img.loading = 'lazy';
  const caption = document.createElement('figcaption');
  caption.textContent = photo.title;
  button.append(img);
  figure.append(button,caption);
  $('#gallery').append(figure);
  button.addEventListener('click',()=>{
    const large = $('#large-photo');
    large.src = img.src;
    large.alt = photo.title;
    $('#photo-title').textContent = photo.title;
    $('#lightbox').showModal();
  });
}

$$('dialog').forEach(dialog=>dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close()));
setDateContext();
