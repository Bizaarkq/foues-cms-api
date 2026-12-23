import * as React from 'react';

import { Box } from '@strapi/design-system';

import { clampWidth, DEFAULT_WIDTH, MAX_WIDTH, MIN_WIDTH } from '../splitWidth';

const STORAGE_KEY = 'foues-visual-editor-width';
const KEY_STEP = 5;

/** Width of the live view, remembered in this browser. */
export function useSplitWidth() {
  const [width, setWidth] = React.useState(() => {
    try {
      return clampWidth(localStorage.getItem(STORAGE_KEY));
    } catch {
      return DEFAULT_WIDTH;
    }
  });
  const change = React.useCallback((next: number) => {
    const clamped = clampWidth(next);
    setWidth(clamped);
    try {
      localStorage.setItem(STORAGE_KEY, String(clamped));
    } catch {
      // Storage is blocked: the width lasts until the view closes.
    }
  }, []);
  return [width, change] as const;
}

interface SplitHandleProps {
  width: number;
  onChange: (width: number) => void;
}

/** Bar between the live view and the form: drag it, or use the arrow keys. */
export function SplitHandle({ width, onChange }: SplitHandleProps) {
  return (
    <Box
      role="separator"
      aria-orientation="vertical"
      aria-label="Ancho de la vista en vivo"
      aria-valuenow={width}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={MAX_WIDTH}
      tabIndex={0}
      background="neutral200"
      position="fixed"
      top={0}
      bottom={0}
      left={`calc(${width}vw - 4px)`}
      width="8px"
      zIndex={5}
      style={{ cursor: 'col-resize', touchAction: 'none' }}
      // Captured, so dragging goes on over the iframe.
      onPointerDown={(event: React.PointerEvent) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event: React.PointerEvent) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          onChange((event.clientX / window.innerWidth) * 100);
        }
      }}
      onDoubleClick={() => onChange(DEFAULT_WIDTH)}
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === 'ArrowLeft') onChange(width - KEY_STEP);
        if (event.key === 'ArrowRight') onChange(width + KEY_STEP);
      }}
    />
  );
}
