import * as React from 'react';

import { Box, Button, Flex, Typography } from '@strapi/design-system';
import { useFetchClient, useForm } from '@strapi/strapi/admin';
import { createPortal } from 'react-dom';

import { toLiveBlocks, type ZoneItem } from '../liveBlocks';
import { findBlock, openBlock } from '../formBlocks';
import { useBlockActions } from '../useBlockActions';
import { BlockPicker } from './BlockPicker';
import { SplitHandle, useSplitWidth } from './SplitHandle';

/** Marks messages of the visual editor; the site uses the same value. */
const SOURCE = 'foues-visual-editor';
const UPDATE_INTERVAL_MS = 250;

/**
 * The form moves to the right and the view takes the left of the window. The
 * form is Strapi's own, so fields, validation, permissions and saving are the
 * ones editors already know. Its side panels stay in sight, so saving and
 * publishing never need a scroll.
 */
const layout = (width: number) => `
  #main-content {
    position: fixed;
    inset: 0 0 0 ${width}vw;
    overflow: auto;
    z-index: 3;
    background: inherit;
  }
  #main-content :has(> aside [data-visual-editor-panel]) {
    position: sticky;
    top: 16px;
  }
`;

const DEVICES = [
  { label: 'Escritorio', width: 1280 },
  { label: 'Tableta', width: 768 },
  { label: 'Móvil', width: 390 },
];

interface LiveViewProps {
  documentId: string;
  /** Content of the saved draft. */
  saved?: ZoneItem[];
  onClose: () => void;
}

export function LiveView({ documentId, saved, onClose }: LiveViewProps) {
  const typed = useForm('VisualEditor', (state) => state.values.content as ZoneItem[] | undefined);
  const { url, problem, reload } = useViewUrl(documentId);
  // Counts loads: the view asks for the content again each time it opens.
  const [loads, setLoads] = React.useState(0);
  const [width, setWidth] = useSplitWidth();
  const [device, setDevice] = React.useState(DEVICES[0]);
  const iframe = React.useRef<HTMLIFrameElement>(null);

  // Position to select once the change that caused it is on both sides.
  const select = React.useRef<number | null>();
  const toOpen = React.useRef<number | null>(null);
  const actions = useBlockActions(typed ?? [], saved, (index) => {
    select.current = index;
    toOpen.current = index;
  });
  const { canEdit } = actions;
  const run = React.useRef(actions.run);
  React.useEffect(() => {
    run.current = actions.run;
  });

  const send = React.useCallback(
    (message: object) => {
      if (!url) return;
      iframe.current?.contentWindow?.postMessage({ source: SOURCE, ...message }, new URL(url).origin);
    },
    [url]
  );

  React.useEffect(() => {
    if (!url) return undefined;
    const { origin } = new URL(url);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== iframe.current?.contentWindow) return;
      if (event.data?.source !== SOURCE) return;
      if (event.data.type === 'ready') setLoads((count) => count + 1);
      if (event.data.type === 'expired') reload();
      if (event.data.type === 'select') openBlock(event.data.index);
      if (event.data.type === 'action') run.current(event.data);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [url, reload]);

  // Sends the latest content at most once per interval, also while typing.
  // `saved` changes after saving, and then relations have to be read again.
  const latest = React.useRef({ typed, saved, canEdit });
  const timer = React.useRef<number>();
  React.useEffect(() => {
    latest.current = { typed, saved, canEdit };
    if (loads === 0 || timer.current) return;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      const now = latest.current;
      const blocks = toLiveBlocks(now.typed, now.saved);
      const keys = now.canEdit ? (now.typed ?? []).map((block) => block.__temp_key__) : null;
      // Plain data only: the form can hold values that cannot be posted.
      send({ type: 'content', blocks: JSON.parse(JSON.stringify(blocks)), keys, select: select.current });
      select.current = undefined;
    }, UPDATE_INTERVAL_MS);
  }, [loads, typed, saved, canEdit, send]);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  // A block that was added, moved or restored opens in the form.
  React.useEffect(() => {
    if (toOpen.current === null) return;
    openBlock(toOpen.current);
    toOpen.current = null;
  }, [typed]);

  // Working on a block in the form brings it into view on the page.
  React.useEffect(() => {
    if (loads === 0) return undefined;
    const onFocus = (event: FocusEvent) => {
      const index = findBlock(event.target as Element);
      if (index !== null) send({ type: 'select', index });
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, [loads, send]);

  return createPortal(
    <>
      <style>{layout(width)}</style>
      <Flex
        tag="section"
        aria-label="Vista en vivo de la página"
        direction="column"
        alignItems="stretch"
        background="neutral100"
        position="fixed"
        top={0}
        bottom={0}
        left={0}
        width={`${width}vw`}
        zIndex={4}
      >
        <Flex background="neutral0" padding={2} gap={2} justifyContent="space-between">
          <Flex gap={1} role="group" aria-label="Tamaño de pantalla">
            {DEVICES.map((option) => (
              <Button
                key={option.label}
                size="S"
                variant={option === device ? 'secondary' : 'ghost'}
                aria-pressed={option === device}
                onClick={() => setDevice(option)}
              >
                {option.label}
              </Button>
            ))}
          </Flex>
          <Button size="S" variant="tertiary" onClick={onClose}>
            Cerrar
          </Button>
        </Flex>
        {actions.removed && (
          <Flex role="status" background="neutral800" padding={2} gap={3} justifyContent="center">
            <Typography textColor="neutral0">Se eliminó el bloque «{actions.removed.name}».</Typography>
            <Button size="S" variant="secondary" onClick={actions.removed.undo}>
              Deshacer
            </Button>
          </Flex>
        )}
        {problem ? (
          <Box padding={6}>
            <Typography role="alert">{problem}</Typography>
          </Box>
        ) : (
          url && <ScaledFrame ref={iframe} src={url} width={device.width} />
        )}
      </Flex>
      <SplitHandle width={width} onChange={setWidth} />
      {actions.picker && <BlockPicker {...actions.picker} />}
    </>,
    document.body
  );
}

/** Shows the site at the real width of the device, shrunk to the space available. */
const ScaledFrame = React.forwardRef<HTMLIFrameElement, { src: string; width: number }>(
  function ScaledFrame({ src, width }, ref) {
    const box = React.useRef<HTMLDivElement>(null);
    const [size, setSize] = React.useState({ width: 0, height: 0 });

    React.useEffect(() => {
      const observer = new ResizeObserver(([entry]) =>
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
      );
      if (box.current) observer.observe(box.current);
      return () => observer.disconnect();
    }, []);

    const scale = Math.min(1, size.width / width);
    return (
      <div ref={box} style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
        {size.width > 0 && (
          <iframe
            ref={ref}
            src={src}
            title="Página en vivo"
            style={{
              border: 0,
              width,
              height: size.height / scale,
              transform: `scale(${scale})`,
              transformOrigin: '0 0',
              marginLeft: Math.max(0, (size.width - width * scale) / 2),
            }}
          />
        )}
      </div>
    );
  }
);

/** Signed address of the live view. It is asked for again when it expires. */
function useViewUrl(documentId: string) {
  const { get } = useFetchClient();
  const [url, setUrl] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    get('/content-manager/preview/url/api::page.page', { params: { documentId, status: 'draft' } })
      .then(({ data }) => {
        if (!active) return;
        const link = data?.data?.url;
        if (link) setUrl(`${link}&live=1`);
        else setProblem('Asigna una ruta a la página y guárdala para poder verla.');
      })
      .catch(() => {
        if (active) setProblem('No se pudo abrir la vista. Revisa que la vista previa esté configurada.');
      });
    return () => {
      active = false;
    };
  }, [get, documentId, attempt]);

  const reload = React.useCallback(() => setAttempt((current) => current + 1), []);
  return { url, problem, reload };
}
