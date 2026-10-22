import { test, expect, beforeEach } from 'vitest';
import { initMobileNav, initScrollSpy } from '../../site/js/nav.js';

let toggle;
let menu;

beforeEach(() => {
  document.body.innerHTML = `
    <button class="nav-toggle" aria-expanded="false">Menu</button>
    <nav id="site-nav"><a href="#origin">O</a><a href="#quality">Q</a><a href="#contact">C</a></nav>`;
  toggle = document.querySelector('button');
  menu = document.querySelector('nav');
});

test('toggle opens and closes', () => {
  initMobileNav(toggle, menu);
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(menu.dataset.open).toBe('true');
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(menu.dataset.open).toBe('false');
});

test('Escape closes and returns focus', () => {
  initMobileNav(toggle, menu);
  toggle.click();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(toggle);
});

test('link click closes menu', () => {
  initMobileNav(toggle, menu);
  toggle.click();
  menu.querySelector('a').click();
  expect(menu.dataset.open).toBe('false');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
});

test('setActive marks exactly one link', () => {
  class StubObserver { observe() {} }
  document.body.insertAdjacentHTML('beforeend', '<section id="origin"></section><section id="quality"></section><section id="contact"></section>');
  const links = [...menu.querySelectorAll('a')];
  const spy = initScrollSpy(links, { IntersectionObserverImpl: StubObserver });
  spy.setActive('quality');
  const active = menu.querySelectorAll('[aria-current="true"]');
  expect(active).toHaveLength(1);
  expect(active[0].getAttribute('href')).toBe('#quality');
});
