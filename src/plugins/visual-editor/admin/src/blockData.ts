import type { ZoneItem } from './liveBlocks';

interface Attribute {
  type: string;
  component?: string;
  repeatable?: boolean;
  required?: boolean;
  default?: unknown;
}

export type Components = Record<
  string,
  | {
      attributes: Record<string, Attribute>;
      category?: string;
      info?: { displayName?: string; description?: string };
    }
  | undefined
>;

type Fields = Record<string, unknown>;

const attributesOf = (uid: string, components: Components) =>
  Object.entries(components[uid]?.attributes ?? {});

/** The values Strapi's own form gives to a component that was just added. */
function defaults(uid: string, components: Components): Fields {
  const fields: Fields = {};
  for (const [name, attribute] of attributesOf(uid, components)) {
    if (attribute.default !== undefined) fields[name] = attribute.default;
    else if (attribute.type === 'component' && attribute.required) {
      fields[name] = attribute.repeatable ? [] : defaults(attribute.component!, components);
    }
  }
  return fields;
}

export function newBlock(uid: string, components: Components): ZoneItem {
  return { __component: uid, ...defaults(uid, components) };
}

/** Fields without the ids that tie components to the saved entry. */
function copyFields(uid: string, { id: _id, ...fields }: Fields, components: Components): Fields {
  for (const [name, { type, component }] of attributesOf(uid, components)) {
    const value = fields[name];
    if (!value) continue;
    if (type === 'component') {
      fields[name] = Array.isArray(value)
        ? value.map((item) => copyFields(component!, item, components))
        : copyFields(component!, value as Fields, components);
    }
    // The form only holds changes to a relation, not what is already saved.
    if (type === 'relation') {
      fields[name] = { connect: (value as { connect?: unknown[] }).connect ?? [], disconnect: [] };
    }
  }
  return fields;
}

export function copyBlock(block: ZoneItem, components: Components): ZoneItem {
  const { __temp_key__: _key, ...fields } = block;
  return copyFields(block.__component, fields, components) as ZoneItem;
}

export function relationFields(uid: string, components: Components): string[] {
  return attributesOf(uid, components)
    .filter(([, { type }]) => type === 'relation')
    .map(([name]) => name);
}

export function blockName(uid: string, components: Components): string {
  return components[uid]?.info?.displayName ?? uid;
}
