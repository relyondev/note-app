import { IconButton } from '@affine/component';
import {
  ArrowDownSmallIcon,
  ArrowUpSmallIcon,
  CloseIcon,
} from '@blocksuite/icons/rc';
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { clearPaint, findRanges, paint } from './dom';
import * as styles from './find-bar.css';

/**
 * Cari di dalam dokumen. `⌘F` / `Ctrl+F` membuka; menekannya lagi saat kotak
 * cari sedang fokus diteruskan ke pencarian bawaan browser.
 */
export const NoteFindBar = ({
  containerRef,
  enabled,
}: {
  containerRef: RefObject<HTMLElement | null>;
  enabled: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [regex, setRegex] = useState(false);
  const [ranges, setRanges] = useState<Range[] | null>([]);
  const [current, setCurrent] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const visible = open && enabled;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() !== 'f' ||
        !(e.metaKey || e.ctrlKey) ||
        e.altKey ||
        e.shiftKey ||
        document.activeElement === inputRef.current
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      returnFocus.current = document.activeElement as HTMLElement | null;
      setOpen(true);
      requestAnimationFrame(() => inputRef.current?.select());
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [enabled]);

  // Cari ulang saat kata kunci, opsi, atau isi editor berubah.
  useEffect(() => {
    const root = containerRef.current;
    if (!visible || !root) return;
    const run = () => {
      setRanges(findRanges(root, query, { matchCase, regex }));
    };
    run();
    let timer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 200);
    });
    observer.observe(root, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [containerRef, matchCase, query, regex, visible]);

  useEffect(() => setCurrent(0), [matchCase, query, regex]);

  const total = ranges?.length ?? 0;
  const index = total ? Math.min(current, total - 1) : 0;

  useEffect(() => {
    if (!visible || !ranges) {
      clearPaint();
      return;
    }
    paint(ranges, index);
    ranges[index]?.startContainer.parentElement?.scrollIntoView({
      block: 'nearest',
    });
    return clearPaint;
  }, [index, ranges, visible]);

  const step = useCallback(
    (delta: number) => {
      if (total) setCurrent((index + delta + total) % total);
    },
    [index, total]
  );

  const close = useCallback(() => {
    setOpen(false);
    returnFocus.current?.focus();
  }, []);

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === 'Enter' && e.target === inputRef.current) {
        e.preventDefault();
        step(e.shiftKey ? -1 : 1);
      }
    },
    [close, step]
  );

  if (!visible) return null;

  return (
    <div
      className={styles.bar}
      role="search"
      data-testid="note-find-bar"
      onKeyDown={onKeyDown}
    >
      <input
        ref={inputRef}
        className={styles.input}
        aria-label="Find in document"
        placeholder="Find in document"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <span
        className={styles.count}
        aria-live="polite"
        data-testid="note-find-count"
      >
        {ranges === null
          ? 'Invalid'
          : query
            ? `${total ? index + 1 : 0}/${total}`
            : ''}
      </span>
      <button
        type="button"
        className={styles.toggle}
        aria-label="Match case"
        aria-pressed={matchCase}
        onClick={() => setMatchCase(v => !v)}
      >
        Aa
      </button>
      <button
        type="button"
        className={styles.toggle}
        aria-label="Regular expression"
        aria-pressed={regex}
        onClick={() => setRegex(v => !v)}
      >
        .*
      </button>
      <IconButton aria-label="Previous match" onClick={() => step(-1)}>
        <ArrowUpSmallIcon />
      </IconButton>
      <IconButton aria-label="Next match" onClick={() => step(1)}>
        <ArrowDownSmallIcon />
      </IconButton>
      <IconButton aria-label="Close find" onClick={close}>
        <CloseIcon />
      </IconButton>
    </div>
  );
};
