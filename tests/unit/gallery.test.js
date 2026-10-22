import { test, expect, beforeEach, beforeAll, vi } from 'vitest';
import { initLightbox, initClickToLoad } from '../../site/js/gallery.js';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

let gallery;
let dialog;
let links;

function setMotion(reduce) {
  window.matchMedia = vi.fn(q => ({ matches: reduce && q.includes('reduce'), media: q }));
}

beforeEach(() => {
  setMotion(false);
  document.body.innerHTML = `
    <div id="g">
      <figure><a href="a.jpg" data-lightbox data-caption="Alpha"><img alt="A"></a></figure>
      <figure><a href="b.jpg" data-lightbox data-caption="Bravo"><img alt="B"></a></figure>
      <figure><a href="c.jpg" data-lightbox data-caption="Charlie"><img alt="C"></a></figure>
      <figure class="g-video"><a href="v.mp4" data-video data-poster="p.jpg"><img alt="V"></a></figure>
    </div>
    <dialog class="lightbox">
      <button class="lightbox-close"></button>
      <button class="lightbox-prev"></button>
      <button class="lightbox-next"></button>
      <img class="lightbox-img" alt="">
      <p class="lightbox-caption"></p>
    </dialog>`;
  gallery = document.getElementById('g');
  dialog = document.querySelector('dialog');
  links = [...gallery.querySelectorAll('a[data-lightbox]')];
});

const shown = () => ({
  src: dialog.querySelector('.lightbox-img').getAttribute('src'),
  caption: dialog.querySelector('.lightbox-caption').textContent,
});

test('open shows the clicked image', () => {
  const lb = initLightbox(gallery, dialog);
  lb.open(1);
  expect(dialog.hasAttribute('open')).toBe(true);
  expect(shown()).toEqual({ src: 'b.jpg', caption: 'Bravo' });
  expect(dialog.querySelector('.lightbox-img').alt).toBe('B');
});

test('next wraps', () => {
  const lb = initLightbox(gallery, dialog);
  lb.open(2);
  lb.next();
  expect(shown().src).toBe('a.jpg');
});

test('prev wraps', () => {
  const lb = initLightbox(gallery, dialog);
  lb.open(0);
  lb.prev();
  expect(shown().src).toBe('c.jpg');
});

test('arrow keys navigate while open', () => {
  const lb = initLightbox(gallery, dialog);
  lb.open(0);
  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  expect(shown().src).toBe('b.jpg');
  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  expect(shown().src).toBe('a.jpg');
});

test('close restores focus to opener', () => {
  const lb = initLightbox(gallery, dialog);
  links[1].click();
  expect(shown().src).toBe('b.jpg');
  lb.close();
  expect(document.activeElement).toBe(links[1]);
});

test('click-to-load swaps link for video', () => {
  const link = gallery.querySelector('a[data-video]');
  const figure = link.closest('figure');
  initClickToLoad(link);
  link.click();
  const video = figure.querySelector('video');
  expect(video.getAttribute('src')).toBe('v.mp4');
  expect(video.getAttribute('poster')).toBe('p.jpg');
  expect(video.autoplay).toBe(true);
  expect(figure.querySelector('a[data-video]')).toBeNull();
});

test('click-to-load does not autoplay with reduced motion', () => {
  setMotion(true);
  const link = gallery.querySelector('a[data-video]');
  const figure = link.closest('figure');
  initClickToLoad(link);
  link.click();
  expect(figure.querySelector('video').autoplay).toBe(false);
});
