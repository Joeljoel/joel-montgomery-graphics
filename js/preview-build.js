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
      strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
      time { white-space: nowrap }
      a { color: #a9d1ff; font-family: monospace }
      button { color: inherit; background: transparent; border: 0; cursor: pointer; font-size: 16px }
      @media (max-width: 680px) {
        div { flex-wrap: wrap; justify-content: center; row-gap: 0 }
        strong { flex-basis: 100%; text-align: center }
      }
      @media print { :host { display: none } }
    </style>
    <div><strong hidden></strong><span></span><a></a><time></time>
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

  async function showPullRequest() {
    const params = new URLSearchParams({ state: 'open', head: 'Joeljoel:' + branch, base: 'master' });
    const response = await fetch('https://api.github.com/repos/Joeljoel/joel-montgomery-graphics/pulls?' + params);
    if (!response.ok) return;
    const [pr] = await response.json();
    if (!pr) return;
    const heading = root.querySelector('strong');
    heading.textContent = heading.title = 'PR ' + pr.number + ' ' + pr.title;
    heading.hidden = false;
  }
  // Keep the deployed revision visible even when GitHub is unreachable.
  showPullRequest().catch(() => {});
})();
