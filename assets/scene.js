/* Time-driven diagrams, described in markup and rendered to video by tools/render_videos.py.

   <figure class="fig" data-scene data-dur="12">
     <svg class="anim">
       <g data-on="2" data-off="9">…</g>                  visible from 2 s to 9 s (data-off optional)
       <path data-pkt="1,2,copper; 4,5,mint" d="…"/>      a dot rides the path from 1 s to 2 s, again 4 s to 5 s
       <path data-flow="0,12,1.2,0.9,ink" d="…"/>         from 0 s to 12 s, a dot every 1.2 s, each taking 0.9 s
       <text data-say='[[0,"a"],[3,"b"]]'></text>         text that changes at given times
     </svg>
     <figcaption data-caps='[[0,"first"],[4,"second"]]'></figcaption>
   </figure>

   window.scene = { duration, setTime(t) } draws any instant exactly. Without ?render the page just plays. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const fig = document.querySelector('figure[data-scene]');
  if (!fig) return;
  const svg = fig.querySelector('svg');
  const D = Number(fig.dataset.dur);
  const clamp = x => Math.max(0, Math.min(1, x));
  const vis = (t, a, b, f = 0.35) => clamp((t - a) / f) * clamp((b - t) / f);
  const endFade = t => 1 - clamp((t - (D - 0.6)) / 0.6);

  const shows = [...svg.querySelectorAll('[data-on]')].map(el => ({ el, a: Number(el.dataset.on), b: Number(el.dataset.off || 1e9) }));
  const says = [...svg.querySelectorAll('[data-say]')].map(el => ({ el, seq: JSON.parse(el.dataset.say) }));

  const layer = document.createElementNS(NS, 'g');
  svg.append(layer);
  const pkts = [];
  const add = (path, a, b, colour) => {
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', 6);
    dot.setAttribute('fill', `var(--${colour.trim()})`);
    dot.setAttribute('stroke', 'var(--paper)');
    dot.setAttribute('stroke-width', 2);
    layer.append(dot);
    pkts.push({ dot, path, len: path.getTotalLength(), a: Number(a), b: Number(b) });
  };
  for (const path of svg.querySelectorAll('[data-pkt]'))
    for (const item of path.dataset.pkt.split(';')) { const [a, b, c] = item.split(','); add(path, a, b, c); }
  for (const path of svg.querySelectorAll('[data-flow]')) {
    const [from, to, every, travel, c, phase = 0] = path.dataset.flow.split(',');
    for (let a = Number(from) + Number(phase); a + Number(travel) <= Number(to); a += Number(every)) add(path, a, a + Number(travel), c);
  }

  const cap = fig.querySelector('figcaption');
  const caps = JSON.parse(cap.dataset.caps);
  const capN = document.createElement('b'), capT = document.createElement('span');
  cap.append(capN, capT);

  function setTime(t) {
    const fade = endFade(t);
    for (const s of shows) s.el.style.opacity = vis(t, s.a, s.b) * fade;
    for (const s of says) {
      let k = -1;
      while (k + 1 < s.seq.length && t >= s.seq[k + 1][0]) k++;
      s.el.textContent = k < 0 ? '' : s.seq[k][1];
      s.el.style.opacity = fade;
    }
    for (const p of pkts) {
      const u = clamp((t - p.a) / (p.b - p.a)), e = u * u * (3 - 2 * u), pt = p.path.getPointAtLength(p.len * e);
      p.dot.setAttribute('cx', pt.x);
      p.dot.setAttribute('cy', pt.y);
      p.dot.style.opacity = t >= p.a && t <= p.b ? fade : 0;
    }
    let n = 0;
    while (n + 1 < caps.length && t >= caps[n + 1][0]) n++;
    capN.textContent = `${n + 1}/${caps.length}`;
    capT.textContent = caps[n][1];
    capN.style.opacity = capT.style.opacity = fade;
  }

  window.scene = { duration: D, setTime };
  setTime(0);
  if (!new URLSearchParams(location.search).has('render')) {
    const t0 = performance.now();
    const loop = now => { setTime(((now - t0) / 1000) % D); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
})();
