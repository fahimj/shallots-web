import { initMobileNav, initScrollSpy } from './nav.js';
import { initLightbox, initClickToLoad } from './gallery.js';
import { initRfqForm } from './rfq.js';
import { WHATSAPP_NUMBER } from './config.js';
import { stringsFor } from './strings.js';
import { movedAnchorTarget } from './redirect.js';

// Old links like /#specifications point at sections that now live on /shallots/.
const followMovedAnchor = () => {
  const moved = movedAnchorTarget(document.body.dataset.page, location.hash);
  if (moved) location.replace(moved);
};
followMovedAnchor();
window.addEventListener('hashchange', followMovedAnchor);

const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
initMobileNav(toggle, nav);
initScrollSpy([...nav.querySelectorAll('a[href^="#"]')]);

const gallery = document.getElementById('gallery');
const lightbox = document.querySelector('dialog.lightbox');
if (gallery && lightbox) initLightbox(gallery, lightbox);
document.querySelectorAll('a[data-video]').forEach(initClickToLoad);

const rfq = document.getElementById('rfq');
if (rfq) {
  initRfqForm(rfq, {
    whatsappNumber: WHATSAPP_NUMBER,
    strings: stringsFor(document.documentElement.lang),
  });
}
