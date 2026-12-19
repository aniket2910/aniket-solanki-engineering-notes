import type { DragEvent } from 'react';

/** The drag payload type for a board card, so other drags (text, files) are ignored. */
export const CARD = 'application/x-tracker-card';

export const isCard = (e: DragEvent) => e.dataTransfer.types.includes(CARD);
