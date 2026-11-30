(() => {
  if (window.top !== window) return;
  const { branch, commit, built } = document.currentScript.dataset;
  const host = document.createElement('aside');
  host.setAttribute('aria-label', 'Branch preview');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { all: initial; position: fixed; inset: 0 0 auto; z-index: 2147483647; pointer-events: none }
      div { box-sizing: border-box; width: fit-content; max-width: 100%; margin: auto;
        display: flex; align-items: center; gap: .7em; padding: 4px 10px;
        background: #182439; color: white; border-radius: 0 0 8px 8px;
        font: 12px/1.5 system-ui, sans-serif; pointer-events: auto }
      span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
      strong, time { white-space: nowrap }
      a { color: #a9d1ff; font-family: monospace }
      button { color: inherit; background: transparent; border: 0; cursor: pointer; font-size: 16px }
      @media (max-width: 480px) { time { display: none } }
      @media print { :host { display: none } }
    </style>
    <div><strong>PR preview</strong><span></span><a></a><time></time>
    <button type="button" aria-label="Hide preview banner">×</button></div>`;
  const label = root.querySelector('span');
  label.textContent = label.title = branch;
  const link = root.querySelector('a');
  link.href = 'https://github.com/Joeljoel/joel-montgomery-graphics/commit/' + commit;
  link.textContent = commit.slice(0, 7);
  link.title = commit;
  const time = root.querySelector('time');
  time.dateTime = built;
  time.textContent = 'Built ' + new Date(built).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  root.querySelector('button').onclick = () => host.remove();
  document.body.append(host);
})();
