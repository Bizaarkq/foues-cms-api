/**
 * Bridge to the blocks of Strapi's own form. The content manager has no API to
 * open a block, so this relies on its markup: the zone is the first ordered
 * list of accordions in the main column.
 */

const HEADER = 'h3 > button[aria-controls]';

function formBlocks(): Element[] {
  const lists = document.querySelectorAll('#main-content ol');
  const zone = [...lists].find((list) => list.querySelector(`:scope > li ${HEADER}`));
  return zone ? [...zone.children] : [];
}

/** Position of the block that contains an element of the form. */
export function findBlock(element: Element): number | null {
  const index = formBlocks().findIndex((block) => block.contains(element));
  return index < 0 ? null : index;
}

/** Opens a block of the form and scrolls to it. */
export function openBlock(index: number): void {
  const block = formBlocks()[index];
  if (!block) return;
  // The first header is the block itself; the ones inside belong to its items.
  const header = block.querySelector<HTMLElement>(HEADER);
  if (header?.dataset.state === 'closed') header.click();
  block.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
