function createDialog(title) {
  const dialog = document.createElement('dialog');
  dialog.className = 'job-dialog';
  const heading = document.createElement('h2');
  heading.textContent = title;
  dialog.setAttribute('aria-label', title);
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.onclick = () => dialog.close();
  const header = document.createElement('header');
  header.append(heading, close);
  dialog.append(header);
  document.body.append(dialog);
  return dialog;
}

export function askLayout(size, initial) {
  const dialog = createDialog('Lay up PDF');
  const hint = document.createElement('p');
  hint.textContent = 'Choose the layout for ' + size + '.';
  const form = document.createElement('form');
  const fields = {};
  for (const [key, label, value] of [['columns','Columns',initial.columns], ['rows','Rows',initial.rows], ['bleedMm','Bleed (mm)',initial.bleedMm ?? 3]]) {
    const caption = document.createElement('label');
    caption.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.required = true;
    const bleed = key === 'bleedMm';
    input.min = bleed ? 0 : 1;
    input.step = bleed ? 'any' : 1;
    if (!bleed) input.max = 32;
    input.value = value ?? '';
    fields[key] = input;
    caption.append(input);
    form.append(caption);
  }
  const submit = document.createElement('button');
  submit.textContent = 'Download layup';
  form.append(submit);
  dialog.append(hint, form);
  return new Promise(resolve => {
    let settings;
    form.onsubmit = event => {
      event.preventDefault();
      settings = Object.fromEntries(Object.entries(fields).map(([key, input]) => [key, input.valueAsNumber]));
      dialog.close();
    };
    dialog.onclose = () => { dialog.remove(); resolve(settings); };
    dialog.showModal();
    (initial.columns ? fields.rows : fields.columns).focus();
  });
}

export async function chooseMaskShapes(file) {
  const dialog = createDialog('Choose the shapes to use as masks');
  const frame = document.createElement('iframe');
  frame.title = 'Advanced Shape Mask Converter';
  const closed = new Promise(resolve => {
    dialog.onclose = () => { dialog.remove(); resolve(); };
  });
  frame.onload = () => {
    const doc = frame.contentDocument;
    doc.getElementById('mode-switcher').click();
    const picker = doc.getElementById('file-input');
    const transfer = new DataTransfer();
    transfer.items.add(file);
    picker.files = transfer.files;
    picker.dispatchEvent(new Event('change', {bubbles:true}));
  };
  frame.src = new URL('../shape-mask/?utilitiesFrame=1', import.meta.url);
  dialog.append(frame);
  dialog.showModal();
  await closed;
}
