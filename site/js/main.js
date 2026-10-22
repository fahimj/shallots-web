import { initMobileNav, initScrollSpy } from './nav.js';
import { initLightbox, initClickToLoad } from './gallery.js';

const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
initMobileNav(toggle, nav);
initScrollSpy([...nav.querySelectorAll('a')]);

initLightbox(document.getElementById('gallery'), document.querySelector('dialog.lightbox'));
document.querySelectorAll('a[data-video]').forEach(initClickToLoad);
