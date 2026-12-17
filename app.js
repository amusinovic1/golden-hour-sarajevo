'use strict';

const maxQuantity = 999;
const tierPricing = [
  {min:1, max:14, price:250, label:'1–14'},
  {min:15, max:49, price:175, label:'15–49'},
  {min:50, max:maxQuantity, price:150, label:'50+'},
];
const formats = [
  {id:'classic', label:'10 × 15 cm', description:'Klasični format', tiers:tierPricing},
  {id:'medium', label:'13 × 18 cm', description:'Za veći album ili okvir', price:500},
  {id:'large', label:'15 × 21 cm', description:'Veći otisak', price:700},
  {id:'a4', label:'21 × 29 cm', description:'A4 prema cjenovniku studija', price:1000},
  {id:'polaroid', label:'Polaroid', description:'Otisak u Polaroid stilu', price:800},
];
const $ = selector => document.querySelector(selector);
const money = cents => `${(cents / 100).toFixed(2).replace('.', ',')} KM`;
const rateTier = quantity => tierPricing.find(tier=>quantity>=tier.min && quantity<=tier.max);
const inputs = new Map();
const prices = new Map();
let order = [];
let total = 0;

function toggleMenu(open) {
  $('#nav').classList.toggle('open', open);
  $('#menu').setAttribute('aria-expanded', String(open));
  $('#menu').setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
}
$('#menu').addEventListener('click', () => toggleMenu(!$('#nav').classList.contains('open')));
$('#nav').addEventListener('click', event => { if(event.target.closest('a')) toggleMenu(false); });
document.addEventListener('keydown', event => { if(event.key==='Escape') toggleMenu(false); });

function dom(tag, text, className) {
  const element = document.createElement(tag);
  if(text !== undefined) element.textContent = text;
  if(className) element.className = className;
  return element;
}

for (const format of formats) {
  const row = dom('div',undefined,'format-row');
  const label = dom('div');
  label.append(dom('strong',format.label),dom('small',format.description));
  const price = dom('span',undefined,'price');
  const controls = dom('div',undefined,'quantity');
  const input = dom('input');
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = '0';
  input.max = String(maxQuantity);
  input.step = '1';
  input.value = '0';
  input.setAttribute('aria-label',`Količina ${format.label}`);
  const minus = dom('button','−');
  const plus = dom('button','+');
  minus.type = plus.type = 'button';
  minus.setAttribute('aria-label',`Smanji količinu ${format.label}`);
  plus.setAttribute('aria-label',`Povećaj količinu ${format.label}`);

  for (const [button, delta] of [[minus,-1],[plus,1]]) {
    button.addEventListener('click', () => {
      const current = input.validity.valid ? Number(input.value) : 0;
      input.value = String(Math.min(maxQuantity,Math.max(0,current+delta)));
      update();
    });
  }
  input.addEventListener('input',update);
  input.addEventListener('blur',() => { if(input.value==='' && !input.validity.badInput) input.value='0'; update(); });
  controls.append(minus,input,plus);
  row.append(label,price,controls);
  $('#formats').append(row);
  inputs.set(format.id,input);
  prices.set(format.id,price);
}

const tierElements = new Map(tierPricing.map(tier=>{
  const li = dom('li',`${tier.label} kom · ${money(tier.price)}`);
  $('#tiers').append(li);
  return [tier.min,li];
}));

function update() {
  let invalid = false;
  order = [];
  let activeTier;
  for (const format of formats) {
    const input = inputs.get(format.id);
    const valid = input.validity.valid;
    if (!valid) invalid = true;
    input.setAttribute('aria-invalid', String(!valid));
    const quantity = valid ? Number(input.value) : 0;
    const tier = format.tiers && rateTier(quantity);
    const price = tier?.price ?? format.price;
    if (format.tiers) activeTier = tier;
    prices.get(format.id).textContent = price === undefined ? `od ${money(tierPricing.at(-1).price)}` : money(price);
    if (quantity > 0) order.push({label:format.label,quantity,price,subtotal:quantity*price});
  }
  for (const [min,li] of tierElements) li.classList.toggle('active',min===activeTier?.min);
  total = order.reduce((sum,item)=>sum+item.subtotal,0);
  const items = $('#items');
  items.replaceChildren();
  if (order.length===0) items.append(dom('li','Unesite količinu uz željeni format.'));
  for (const item of order) {
    const li = dom('li');
    const name = dom('span',`${item.quantity} kom · ${item.label}`);
    name.append(dom('br'),dom('small',`${money(item.price)} po komadu`));
    li.append(name,dom('strong',money(item.subtotal)));
    items.append(li);
  }
  $('#amount').textContent = invalid ? '—' : money(total);
  $('#prepare').disabled = invalid || order.length===0;
  $('#quantity-status').textContent = invalid ? `Unesite cijeli broj od 0 do ${maxQuantity}.` : '';
}

function buildMessage() {
  const note = $('#note').value.trim();
  const body = [
    'Pozdrav, želim upit za izradu fotografija:',
    '',
    ...order.map(item=>`• ${item.quantity} kom · ${item.label} · ${money(item.subtotal)}`),
    '',
    `Informativni iznos: ${money(total)}`,
    'Preuzimanje: SCC, 3. sprat.',
    'Molim vas da potvrdite cijenu i rok preuzimanja.',
    ...(note ? ['',`Napomena: ${note}`] : []),
  ].join('\n');
  $('#message').textContent = body;
  $('#email').href = `mailto:goldenhourstudio1@gmail.com?subject=${encodeURIComponent('Upit za izradu fotografija')}&body=${encodeURIComponent(body.replace(/\n/g,'\r\n'))}`;
}

$('#prepare').addEventListener('click', () => {
  buildMessage();
  $('#copy-status').textContent = '';
  $('#draft').showModal();
});
$('#close-draft').addEventListener('click', () => $('#draft').close());
$('#note').addEventListener('input', buildMessage);
$('#copy').addEventListener('click',async () => {
  try {
    await navigator.clipboard.writeText($('#message').textContent);
    $('#copy-status').textContent = 'Poruka je kopirana.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents($('#message'));
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copy-status').textContent = 'Poruka je označena za ručno kopiranje.';
  }
});

update();
