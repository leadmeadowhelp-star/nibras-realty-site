// Nibras — shared motion helpers (scroll reveals, count-ups, parallax)
export function initFX(scope) {
  scope = scope || document;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = 'cubic-bezier(.22,.61,.21,1)';

  // Scroll reveals
  const els = Array.from(scope.querySelectorAll('[data-reveal]'));
  const forceShow = () => {
    els.forEach((el) => {
      el.style.transition = 'none';
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  };
  // Always print / capture fully revealed
  window.addEventListener('beforeprint', forceShow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') forceShow();
  });
  if (!reduce && document.visibilityState !== 'hidden') {
    els.forEach((el) => {
      if (el.__fx) return;
      el.__fx = 1;
      const kind = el.getAttribute('data-reveal') || 'up';
      const delay = parseInt(el.getAttribute('data-reveal-delay') || '0', 10);
      el.style.transition = 'none';
      if (kind === 'line') {
        el.style.transform = 'scaleX(0)';
        el.style.transformOrigin = 'left center';
      } else {
        el.style.opacity = '0';
        el.style.transform = 'translateY(26px)';
      }
      el.__fxShow = () => {
        el.style.transition = 'opacity 1.15s ' + ease + ' ' + delay + 'ms, transform 1.15s ' + ease + ' ' + delay + 'ms';
        el.style.opacity = '1';
        el.style.transform = kind === 'line' ? 'scaleX(1)' : 'translateY(0)';
      };
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && e.target.__fxShow) {
          e.target.__fxShow();
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    els.forEach((el) => io.observe(el));
  }

  // Count-up numerals
  const counters = Array.from(scope.querySelectorAll('[data-count]'));
  const io2 = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io2.unobserve(el);
      if (el.__fxc) return;
      el.__fxc = 1;
      const target = parseFloat(el.getAttribute('data-count'));
      const pre = el.getAttribute('data-prefix') || '';
      const suf = el.getAttribute('data-suffix') || '';
      if (reduce || isNaN(target)) return;
      const t0 = performance.now();
      const dur = 1900;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const v = target * (1 - Math.pow(1 - p, 4));
        el.textContent = pre + Math.round(v).toLocaleString('en-IN') + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.4 });
  counters.forEach((el) => io2.observe(el));

  // Parallax (slow, heavy)
  const pls = Array.from(scope.querySelectorAll('[data-parallax]'));
  if (pls.length && !reduce) {
    const onScroll = () => {
      const y = window.scrollY;
      pls.forEach((el) => {
        const f = parseFloat(el.getAttribute('data-parallax')) || 0.12;
        el.style.transform = 'translateY(' + (y * f).toFixed(1) + 'px) scale(1.1)';
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Scroll progress hairline
  const prog = scope.querySelector('[data-scroll-progress]');
  if (prog && !prog.__fxp) {
    prog.__fxp = 1;
    const upd = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')';
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd, { passive: true });
    upd();
  }

  // Scroll-driven word reveal (pinned statement)
  scope.querySelectorAll('[data-word-reveal]').forEach((el) => {
    if (el.__fxw) return;
    el.__fxw = 1;
    const words = Array.from(el.querySelectorAll('[data-w]'));
    if (!words.length) return;
    if (reduce) { words.forEach((w) => { w.style.opacity = '1'; }); return; }
    const track = el.closest('[data-word-track]');
    if (!track) { words.forEach((w) => { w.style.opacity = '1'; }); return; }
    const upd = () => {
      const r = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height - vh;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      const n = p * (words.length + 2);
      words.forEach((w, i) => {
        const o = Math.min(1, Math.max(0, n - i));
        w.style.opacity = (0.13 + 0.87 * o).toFixed(3);
      });
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd, { passive: true });
    upd();
  });

  // Scroll-driven era scrubber (year time-machine)
  scope.querySelectorAll('[data-era-track]').forEach((track) => {
    if (track.__fxe) return;
    track.__fxe = 1;
    const yearEl = track.querySelector('[data-era-year]');
    const progEl = track.querySelector('[data-era-progress]');
    const eras = Array.from(track.querySelectorAll('[data-era]'));
    const bgs = Array.from(track.querySelectorAll('[data-era-bg]'));
    const y0 = parseInt(track.getAttribute('data-year-from'), 10) || 1984;
    const y1 = parseInt(track.getAttribute('data-year-to'), 10) || 2026;
    const starts = eras.map((e) => parseInt(e.getAttribute('data-era-start'), 10) || y0);
    const setEra = (idx) => {
      eras.forEach((e, i) => {
        e.style.opacity = i === idx ? '1' : '0';
        e.style.transform = i === idx ? 'translateY(0)' : 'translateY(14px)';
      });
      bgs.forEach((b, i) => {
        b.style.opacity = i === idx ? (b.getAttribute('data-era-opacity') || '0.15') : '0';
      });
      if (yearEl) yearEl.style.color = idx === eras.length - 1 ? '#C9A24B' : '#F2EFE9';
    };
    if (reduce) {
      if (yearEl) yearEl.textContent = String(y1);
      if (progEl) progEl.style.transform = 'scaleX(1)';
      setEra(eras.length - 1);
      return;
    }
    let cur = -1;
    const upd = () => {
      const r = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height - vh;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      const year = Math.round(y0 + (y1 - y0) * p);
      if (yearEl) yearEl.textContent = String(year);
      if (progEl) progEl.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      let idx = 0;
      for (let i = 0; i < starts.length; i++) if (year >= starts[i]) idx = i;
      if (idx !== cur) { cur = idx; setEra(idx); }
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd, { passive: true });
    upd();
  });

  // Magnetic CTAs (desktop pointers only)
  if (!reduce && !window.matchMedia('(hover: none)').matches) {
    scope.querySelectorAll('[data-magnetic]').forEach((el) => {
      if (el.__mag) return;
      el.__mag = 1;
      const base = el.style.transition;
      el.style.transition = (base ? base + ', ' : '') + 'transform .3s cubic-bezier(.22,.61,.21,1)';
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.16;
        const dy = (e.clientY - r.top - r.height / 2) * 0.28;
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', () => { el.style.transform = 'translate(0,0)'; });
    });
  }
}
