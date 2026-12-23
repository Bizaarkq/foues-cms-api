import * as React from 'react';

import { Button, Flex, Typography } from '@strapi/design-system';

import type { ZoneItem } from '../liveBlocks';
import { LiveView } from './LiveView';

const PAGE = 'api::page.page';

interface PanelProps {
  model: string;
  documentId?: string;
  activeTab: 'draft' | 'published' | null;
  document?: { content?: ZoneItem[] };
}

/** Side panel of the page edit view: opens the live view next to the form. */
export function VisualEditorPanel({ model, documentId, activeTab, document }: PanelProps) {
  if (model !== PAGE || activeTab === 'published') return null;

  return {
    title: 'Editor visual',
    content: documentId ? (
      <OpenLiveView documentId={documentId} saved={document?.content} />
    ) : (
      <Typography variant="pi" textColor="neutral600">
        Guarda la página para poder verla mientras la editas.
      </Typography>
    ),
  };
}

function OpenLiveView({ documentId, saved }: { documentId: string; saved?: ZoneItem[] }) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <Flex direction="column" alignItems="stretch" width="100%" data-visual-editor-panel>
      <Button variant={isOpen ? 'tertiary' : 'secondary'} fullWidth onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? 'Cerrar' : 'Abrir'}
      </Button>
      {isOpen && (
        <LiveView documentId={documentId} saved={saved} onClose={() => setIsOpen(false)} />
      )}
    </Flex>
  );
}
