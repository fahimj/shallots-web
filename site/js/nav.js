export function initMobileNav(toggle, menu) {
  const setOpen = open => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.dataset.open = String(open);
  };

  setOpen(false);
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
}

export function initScrollSpy(links, { IntersectionObserverImpl = globalThis.IntersectionObserver } = {}) {
  const setActive = id => {
    for (const link of links) {
      if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };

  if (IntersectionObserverImpl) {
    const ratios = new Map();
    const observer = new IntersectionObserverImpl(entries => {
      for (const entry of entries) ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      let best = null;
      let bestRatio = 0;
      for (const [id, ratio] of ratios) {
        if (ratio > bestRatio) [best, bestRatio] = [id, ratio];
      }
      if (best) setActive(best);
    }, { rootMargin: '-72px 0px -50% 0px', threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });

    for (const link of links) {
      const section = document.getElementById(link.getAttribute('href').slice(1));
      if (section) observer.observe(section);
    }
  }

  return { setActive };
}
