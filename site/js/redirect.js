// Sections that moved from the homepage to the shallots page.
export const SHALLOT_SECTIONS = ['origin', 'quality', 'specifications', 'logistics', 'gallery'];

// Returns the relative URL to send an old homepage anchor to, or null.
export function movedAnchorTarget(page, hash) {
  if (page !== 'home') return null;
  return SHALLOT_SECTIONS.includes(hash.slice(1)) ? `shallots/${hash}` : null;
}
