// Presentation only: the original File remains in the conversation's
// attachment snapshot. Preview URLs are local and never sent to the API.
const previewTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function attachmentExtension(name) {
  const match = /\.([a-z0-9]{1,12})$/i.exec(name);
  return match ? match[1].toUpperCase() : 'FILE';
}

export function attachmentSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1).replace(/\.0$/, '') + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB';
}

// Reuse one object URL per File, including when a branch is rendered again.
// Reset releases all previews without touching the generated-image URLs.
export function createAttachmentRenderer(doc, urls = URL, onPreview = null) {
  const previews = new Map();
  function clear() {
    for (const url of previews.values()) urls.revokeObjectURL(url);
    previews.clear();
  }
  function render(file) {
    const extension = attachmentExtension(file.name);
    const interactive = !!onPreview && previewTypes.has(file.type);
    const card = doc.createElement(interactive ? 'button' : 'div');
    if (interactive) {
      card.type = 'button';
      card.disabled = true;
      card.setAttribute('aria-label', 'Open attachment: ' + file.name);
    }
    card.className = 'message-attachment';
    card.title = file.name;
    const visual = doc.createElement('span');
    visual.className = 'message-attachment-visual';
    visual.setAttribute('aria-hidden', 'true');
    const badge = doc.createElement('span');
    badge.className = 'message-attachment-extension';
    badge.textContent = extension;
    visual.append(badge);
    if (previewTypes.has(file.type)) {
      try {
        if (!previews.has(file)) previews.set(file, urls.createObjectURL(file));
        const img = doc.createElement('img');
        img.className = 'message-attachment-thumbnail';
        img.alt = '';
        img.decoding = 'async';
        img.hidden = true;
        img.addEventListener('load', () => {
          badge.hidden = true; img.hidden = false;
          if (interactive) {
            onPreview(card, file, previews.get(file));
            card.disabled = false;
          }
        }, { once: true });
        img.addEventListener('error', () => { img.remove(); badge.hidden = false; }, { once: true });
        visual.append(img);
        img.src = previews.get(file);
      } catch { /* The extension badge is also the fallback for invalid previews. */ }
    }
    const details = doc.createElement('span');
    details.className = 'message-attachment-details';
    const name = doc.createElement('span');
    name.className = 'message-attachment-name';
    name.textContent = file.name;
    const metadata = doc.createElement('span');
    metadata.className = 'message-attachment-meta';
    metadata.textContent = [extension, attachmentSize(file.size)].filter(Boolean).join(' · ');
    details.append(name, metadata);
    card.append(visual, details);
    return card;
  }
  return { render, clear };
}
