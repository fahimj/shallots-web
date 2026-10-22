export function initLightbox(gallery, dialog) {
  const links = [...gallery.querySelectorAll('a[data-lightbox]')];
  const img = dialog.querySelector('.lightbox-img');
  const caption = dialog.querySelector('.lightbox-caption');
  let index = 0;
  let opener = null;

  const show = i => {
    index = (i + links.length) % links.length;
    const link = links[index];
    img.src = link.getAttribute('href');
    img.alt = link.querySelector('img')?.alt ?? '';
    caption.textContent = link.dataset.caption ?? '';
  };

  const open = i => {
    opener = links[i];
    show(i);
    if (!dialog.open) dialog.showModal();
  };
  const close = () => dialog.close();
  const next = () => show(index + 1);
  const prev = () => show(index - 1);

  links.forEach((link, i) => link.addEventListener('click', event => {
    event.preventDefault();
    open(i);
  }));

  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') next();
    else if (event.key === 'ArrowLeft') prev();
  });
  // Native Escape and close() both end here.
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) close();
  });
  dialog.querySelector('.lightbox-close')?.addEventListener('click', close);
  dialog.querySelector('.lightbox-next')?.addEventListener('click', next);
  dialog.querySelector('.lightbox-prev')?.addEventListener('click', prev);

  return { open, close, next, prev };
}

export function initClickToLoad(link) {
  link.addEventListener('click', event => {
    event.preventDefault();
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.autoplay = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    video.setAttribute('poster', link.dataset.poster);
    video.setAttribute('src', link.getAttribute('href'));
    link.replaceWith(video);
    video.focus();
  });
}
