import * as React from 'react';

import {
  unstable_useContentManagerContext as useContentManagerContext,
  useDocumentRBAC,
  useForm,
  useNotification,
} from '@strapi/strapi/admin';

import { blockName, copyBlock, newBlock, relationFields, type Components } from './blockData';
import type { ZoneItem } from './liveBlocks';

const FIELD = 'content';

/** Sent by the live page. `key` is the block's key in the form; null is the start. */
export interface BlockRequest {
  action: 'up' | 'down' | 'duplicate' | 'remove' | 'add';
  key: string | null;
}

/**
 * Changes blocks through Strapi's own form, so nothing is saved until the
 * editor saves. `onChange` gets the position to select after each change.
 */
export function useBlockActions(
  blocks: ZoneItem[],
  saved: ZoneItem[] | undefined,
  onChange: (select: number | null) => void
) {
  const { components: schemas, contentType } = useContentManagerContext();
  const components = schemas as unknown as Components;
  const { addFieldRow, moveFieldRow, removeFieldRow, disabled } = useForm('VisualEditor', (form) => form);
  const { canUpdateFields, canUserAction } = useDocumentRBAC('VisualEditor', (rbac) => rbac);
  const { toggleNotification } = useNotification();
  /** Where the next block goes, while the editor chooses it. */
  const [adding, setAdding] = React.useState<number | null>(null);
  const [removed, setRemoved] = React.useState<{ block: ZoneItem; index: number } | null>(null);

  // Once saved, a removed block is gone and its ids cannot come back.
  React.useEffect(() => setRemoved(null), [saved]);

  const canEdit = !disabled && canUserAction(FIELD, canUpdateFields ?? [], 'dynamiczone');
  const zone = contentType?.attributes[FIELD] as { components?: string[] } | undefined;

  const insert = (block: ZoneItem, index: number) => {
    addFieldRow(FIELD, block, index);
    setRemoved(null);
    onChange(index);
  };

  const run = ({ action, key }: BlockRequest) => {
    if (!canEdit) return;
    const index = blocks.findIndex((block) => block.__temp_key__ === key);
    if (action === 'add') {
      if (key === null || index >= 0) setAdding(index + 1);
      return;
    }
    // The page showed a block that has already moved or gone.
    if (index < 0) return;
    const block = blocks[index];

    if (action === 'duplicate') {
      insert(copyBlock(block, components), index + 1);
      if (relationFields(block.__component, components).length > 0) {
        toggleNotification({
          type: 'info',
          message: 'La copia no incluye los contenidos relacionados del bloque. Selecciónalos de nuevo.',
        });
      }
    }
    if (action === 'remove') {
      removeFieldRow(FIELD, index);
      setRemoved({ block, index });
      onChange(null);
    }
    if (action === 'up' || action === 'down') {
      const target = index + (action === 'up' ? -1 : 1);
      if (target < 0 || target >= blocks.length) return;
      moveFieldRow(FIELD, index, target);
      setRemoved(null);
      onChange(target);
    }
  };

  return {
    canEdit,
    run,
    picker:
      adding === null
        ? null
        : {
            components,
            uids: zone?.components ?? [],
            onCancel: () => setAdding(null),
            onPick: (uid: string) => {
              setAdding(null);
              insert(newBlock(uid, components), adding);
            },
          },
    removed: removed && {
      name: blockName(removed.block.__component, components),
      // The form may have lost more blocks since then.
      undo: () => insert(removed.block, Math.min(removed.index, blocks.length)),
    },
  };
}
