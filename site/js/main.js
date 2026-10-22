import { initMobileNav, initScrollSpy } from './nav.js';

const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
initMobileNav(toggle, nav);
initScrollSpy([...nav.querySelectorAll('a')]);
