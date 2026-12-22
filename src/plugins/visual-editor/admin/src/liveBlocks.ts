/** A dynamic zone item, as the content manager keeps it in the form. */
export interface ZoneItem {
  __component: string;
  /** Missing until the block is saved. Unique per component type only. */
  id?: number;
  __temp_key__?: string;
  [field: string]: unknown;
}

/** Shape read by `lib/live-content.ts` in foues-cms-frontend. */
export interface LiveBlock {
  component: string;
  /** Position in the saved draft; the site takes relations from there. */
  saved: number | null;
  fields: Record<string, unknown>;
}

export function toLiveBlocks(typed: ZoneItem[] = [], saved: ZoneItem[] = []): LiveBlock[] {
  return typed.map(({ __component, id, __temp_key__: _key, ...fields }) => {
    const index =
      id === undefined
        ? -1
        : saved.findIndex((block) => block.__component === __component && block.id === id);
    return { component: __component, saved: index < 0 ? null : index, fields };
  });
}
