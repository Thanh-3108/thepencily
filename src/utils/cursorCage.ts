export interface Point2D {
  x: number;
  y: number;
}

export interface ViewportBounds {
  width: number;
  height: number;
}

export interface CaretPoint {
  node: Node;
  offset: number;
}

export type VirtualCursorMode = 'default' | 'pointer' | 'text' | 'col-resize';

export interface PointerDeltaOptions {
  /** Reject single-frame movement jumps larger than this (Chromium pointer-lock spike guard). */
  maxDelta?: number;
  /** True during the first ~140ms after pointerlockchange to suppress initial hardware jump. */
  settling?: boolean;
}

export function clampPointToViewport(point: Point2D, bounds: ViewportBounds): Point2D {
  const maxX = Math.max(0, Math.floor(bounds.width) - 1);
  const maxY = Math.max(0, Math.floor(bounds.height) - 1);
  const x = Number.isFinite(point.x) ? point.x : Math.round(maxX / 2);
  const y = Number.isFinite(point.y) ? point.y : Math.round(maxY / 2);
  return {
    x: Math.max(0, Math.min(maxX, x)),
    y: Math.max(0, Math.min(maxY, y)),
  };
}

/**
 * Applies a pointer-lock movement delta with spike rejection and exact viewport edge clamping.
 */
export function applyPointerDelta(
  current: Point2D,
  movementX: number,
  movementY: number,
  bounds: ViewportBounds,
  options: PointerDeltaOptions = {}
): Point2D {
  if (!Number.isFinite(movementX) || !Number.isFinite(movementY)) {
    return clampPointToViewport(current, bounds);
  }

  const maxDelta = options.maxDelta ?? (options.settling ? 120 : 260);
  if (Math.abs(movementX) > maxDelta || Math.abs(movementY) > maxDelta) {
    return clampPointToViewport(current, bounds);
  }

  return clampPointToViewport(
    {
      x: current.x + movementX,
      y: current.y + movementY,
    },
    bounds
  );
}

export function isClickWithinTolerance(
  start: Point2D | null,
  end: Point2D,
  maxDistance = 14
): boolean {
  if (!start) return true;
  return Math.hypot(end.x - start.x, end.y - start.y) <= maxDistance;
}

/**
 * Computes word boundaries [start, end) around a character offset for double-click selection.
 */
export function findWordBounds(text: string, offset: number): { start: number; end: number } | null {
  if (!text) return null;
  const clamped = Math.max(0, Math.min(text.length - 1, offset));
  const isWordChar = (ch: string) => /[\p{L}\p{N}'’-]/u.test(ch);

  let pivot = clamped;
  if (!isWordChar(text[pivot])) {
    if (pivot > 0 && isWordChar(text[pivot - 1])) {
      pivot = pivot - 1;
    } else if (pivot + 1 < text.length && isWordChar(text[pivot + 1])) {
      pivot = pivot + 1;
    } else {
      return null;
    }
  }

  let start = pivot;
  while (start > 0 && isWordChar(text[start - 1])) {
    start--;
  }
  let end = pivot + 1;
  while (end < text.length && isWordChar(text[end])) {
    end++;
  }
  return end > start ? { start, end } : null;
}

const CLICKABLE_SELECTOR =
  'button, a[href], input, select, textarea, label, [role="button"], [role="switch"], [role="tab"], [role="option"]';

const NON_SELECTABLE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [role="switch"], [role="tab"], [role="option"], [role="separator"], .select-none';

const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'number',
  'password',
  'tel',
  'url',
  '',
]);

export function findClickableTarget(target: Element | null): Element | null {
  if (!target) return null;
  return target.closest(CLICKABLE_SELECTOR) || target;
}

export function isSelectableTextTarget(target: Element | null): boolean {
  if (!target) return false;
  if (target.closest(NON_SELECTABLE_SELECTOR)) return false;
  if (target instanceof HTMLElement) {
    const style = window.getComputedStyle(target);
    if (style.userSelect === 'none') return false;
  }
  return true;
}

export function detectVirtualCursorMode(target: Element | null): VirtualCursorMode {
  if (!target) return 'default';

  const separator = target.closest('[role="separator"], .cursor-col-resize');
  if (separator) return 'col-resize';

  const textField = target.closest('textarea, input, [contenteditable="true"]');
  if (textField) {
    if (textField instanceof HTMLInputElement) {
      const t = (textField.type || 'text').toLowerCase();
      if (TEXT_INPUT_TYPES.has(t)) return 'text';
      return 'pointer';
    }
    return 'text';
  }

  const interactive = target.closest(
    'button, a[href], label, select, [role="button"], [role="switch"], [role="tab"], [role="option"]'
  );
  if (interactive) {
    if (
      (interactive instanceof HTMLButtonElement || interactive instanceof HTMLSelectElement) &&
      interactive.disabled
    ) {
      return 'default';
    }
    return 'pointer';
  }

  if (target.closest('[data-highlightable="true"]')) {
    return 'text';
  }

  return 'default';
}

/**
 * Resolves the exact DOM text node and character offset at viewport coordinates (x, y)
 * using standard caretPositionFromPoint with caretRangeFromPoint fallback.
 */
export function getCaretPointFromCoords(x: number, y: number): CaretPoint | null {
  if (typeof document === 'undefined') return null;

  const docWithCaret = document as Document & {
    caretPositionFromPoint?: (
      x: number,
      y: number
    ) => { offsetNode: Node | null; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };

  try {
    if (typeof docWithCaret.caretPositionFromPoint === 'function') {
      const pos = docWithCaret.caretPositionFromPoint(x, y);
      if (pos && pos.offsetNode) {
        return { node: pos.offsetNode, offset: pos.offset };
      }
    }
    if (typeof docWithCaret.caretRangeFromPoint === 'function') {
      const range = docWithCaret.caretRangeFromPoint(x, y);
      if (range && range.startContainer) {
        return { node: range.startContainer, offset: range.startOffset };
      }
    }
  } catch {
    // Ignore invalid coordinates outside document
  }

  return null;
}

/**
 * Applies a live browser text selection between anchor and focus caret points
 * (supporting both forward and backward drags while Pointer Lock is active).
 */
export function applyVirtualSelectionRange(anchor: CaretPoint, focus: CaretPoint): string {
  const sel = window.getSelection();
  if (!sel) return '';

  try {
    if (typeof sel.setBaseAndExtent === 'function') {
      sel.setBaseAndExtent(anchor.node, anchor.offset, focus.node, focus.offset);
      return sel.toString();
    }

    const range = document.createRange();
    const cmp = anchor.node.compareDocumentPosition(focus.node);
    const isBackward =
      anchor.node === focus.node
        ? focus.offset < anchor.offset
        : Boolean(cmp & Node.DOCUMENT_POSITION_PRECEDING);

    if (isBackward) {
      range.setStart(focus.node, focus.offset);
      range.setEnd(anchor.node, anchor.offset);
    } else {
      range.setStart(anchor.node, anchor.offset);
      range.setEnd(focus.node, focus.offset);
    }
    sel.removeAllRanges();
    sel.addRange(range);
    return sel.toString();
  } catch {
    return sel.toString();
  }
}

/**
 * Selects the whole word at the given caret point (used for caged double-click highlighting).
 */
export function selectWordAtCaret(caret: CaretPoint): string {
  if (caret.node.nodeType !== Node.TEXT_NODE) return '';
  const text = caret.node.textContent || '';
  const bounds = findWordBounds(text, caret.offset);
  if (!bounds) return '';
  return applyVirtualSelectionRange(
    { node: caret.node, offset: bounds.start },
    { node: caret.node, offset: bounds.end }
  );
}

/**
 * Walks up from the hovered element under the virtual cursor to find the nearest
 * scrollable container that can actually scroll in the requested wheel direction.
 */
export function findScrollableAncestor(
  target: Element | null,
  deltaX: number,
  deltaY: number
): HTMLElement | null {
  let node: Element | null = target;
  const scrollableOverflow = new Set(['auto', 'scroll', 'overlay']);

  while (node && node !== document.documentElement) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      const canScrollY =
        Math.abs(deltaY) > 0 &&
        scrollableOverflow.has(style.overflowY) &&
        node.scrollHeight > node.clientHeight + 1;
      const canScrollX =
        Math.abs(deltaX) > 0 &&
        scrollableOverflow.has(style.overflowX) &&
        node.scrollWidth > node.clientWidth + 1;

      if (canScrollY) {
        const atTop = node.scrollTop <= 0;
        const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) {
          return node;
        }
      }
      if (canScrollX) {
        const atLeft = node.scrollLeft <= 0;
        const atRight = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
        if ((deltaX < 0 && !atLeft) || (deltaX > 0 && !atRight)) {
          return node;
        }
      }
    }
    node = node.parentElement;
  }

  return null;
}
