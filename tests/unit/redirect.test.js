import { test, expect } from 'vitest';
import { movedAnchorTarget } from '../../site/js/redirect.js';

test('sends moved shallot anchors on the homepage to the shallots page', () => {
  expect(movedAnchorTarget('home', '#specifications')).toBe('shallots/#specifications');
  expect(movedAnchorTarget('home', '#gallery')).toBe('shallots/#gallery');
});

test('leaves anchors that still exist on the homepage alone', () => {
  for (const hash of ['', '#about', '#contact', '#products']) expect(movedAnchorTarget('home', hash)).toBeNull();
});

test('does nothing on other pages', () => expect(movedAnchorTarget(undefined, '#specifications')).toBeNull());
