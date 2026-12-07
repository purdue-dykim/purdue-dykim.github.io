/* Step-by-step looping diagrams.
   <figure class="fig" data-anim data-hold="2600">
     <svg class="anim">  elements with data-s="n" appear at step n; data-u="m" hides them again from step m  </svg>
     <figcaption data-caps='["step 1 text","step 2 text"]'></figcaption>
   </figure>
   Plays only while on screen; click to pause or resume. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const fig of document.querySelectorAll('[data-anim]')) {
    const svg = fig.querySelector('svg');
    const cap = fig.querySelector('figcaption');
    const caps = JSON.parse(cap.dataset.caps);
    const n = caps.length;
    const hold = Number(fig.dataset.hold || 2600);
    const parts = [...svg.querySelectorAll('[data-s]')];

    const dots = document.createElement('span');
    dots.className = 'dots';
    dots.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) dots.append(document.createElement('i'));
    const num = document.createElement('b');
    const txt = document.createElement('span');
    cap.append(dots, num, txt);

    let step = 0, timer = 0, visible = false, paused = false;

    function show(k) {
      step = k;
      for (const el of parts) {
        const s = Number(el.dataset.s), u = Number(el.dataset.u || Infinity);
        el.classList.toggle('on', k >= s && k < u);
      }
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i < k));
      num.textContent = `${k}/${n}`;
      txt.textContent = caps[k - 1];
    }

    function tick() {
      clearTimeout(timer);
      if (!visible || paused) return;
      timer = setTimeout(() => { show(step >= n ? 1 : step + 1); tick(); }, step >= n ? hold * 1.6 : hold);
    }

    fig.showStep = show;
    fig.stepCount = n;
    if (new URLSearchParams(location.search).has('render')) { show(1); continue; }
    if (still) { show(n); continue; }
    show(1);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; tick(); }, { threshold: 0.35 }).observe(fig);
    fig.style.cursor = 'pointer';
    fig.title = 'Click to pause or resume';
    fig.addEventListener('click', () => { paused = !paused; if (!paused) show(step >= n ? 1 : step + 1); tick(); });
  }
})();
