import {
  getScrollEdges,
  getStickyHeaderShift,
  NO_HIDDEN_EDGES,
  sameScrollEdges,
  type ScrollEdges,
} from '@/utils/data-table';
import { Table, type TableProps } from '@mantine/core';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import classes from './DataTable.module.css';

export interface DataTableProps extends Omit<
  TableProps,
  'stickyHeader' | 'stickyHeaderOffset'
> {
  /** Narrowest the table gets before it scrolls sideways inside its card. */
  minWidth?: number;
  /** Keeps the header row below the app header while the table is on screen. */
  stickyHeader?: boolean;
  /** Phones and tablets: the first column stays put while the rest scrolls. */
  pinFirstColumn?: boolean;
  /**
   * Phones: each row becomes a card. The first cell is the card title; give
   * every other `Table.Td` a `data-label` with its column name, and keep each
   * cell's content in one element so the label and value line up.
   */
  stackOnMobile?: boolean;
  /**
   * Names the scroll region keyboard users focus when the table overflows.
   * Defaults to the table's `aria-label`, then "Scrollable table".
   */
  scrollLabel?: string;
}

function useDataTableLayout(pinFirstColumn: boolean, stickyHeader: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const [edges, setEdges] = useState<ScrollEdges>(NO_HIDDEN_EDGES);

  // Layout effect: a too-wide table must not paint over its card before the
  // scroller switches to overflow-x: auto.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const scroller = scrollerRef.current;
    const table = tableRef.current;
    if (!root || !scroller || !table) return;

    const update = () => {
      const isOverflowing = table.offsetWidth > scroller.clientWidth + 1;
      setOverflowing(isOverflowing);
      const next = isOverflowing
        ? getScrollEdges(
            scroller.scrollLeft,
            scroller.scrollWidth,
            scroller.clientWidth,
          )
        : NO_HIDDEN_EDGES;
      setEdges((previous) =>
        sameScrollEdges(previous, next) ? previous : next,
      );
      if (pinFirstColumn) {
        const firstCell = table.rows[0]?.cells[0];
        root.style.setProperty(
          '--dt-data-table-pin-width',
          `${firstCell?.offsetWidth ?? 0}px`,
        );
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(table);
    scroller.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', update);
    };
  }, [pinFirstColumn]);

  // A sticky header can't stick to the page from inside a horizontal scroll
  // container, so while the table overflows, shift the header down by hand
  // as the page scrolls.
  const shiftHeader = stickyHeader && overflowing;
  useEffect(() => {
    const table = tableRef.current;
    const head = table?.tHead;
    const probe = probeRef.current;
    if (!shiftHeader || !table || !head || !probe) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = table.getBoundingClientRect();
      const shift = getStickyHeaderShift({
        tableTop: rect.top,
        tableHeight: rect.height,
        headerHeight: head.offsetHeight,
        stickyTop: probe.offsetHeight,
      });
      if (shift) head.style.setProperty('transform', `translateY(${shift}px)`);
      else head.style.removeProperty('transform');
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    // Rows can change height (new page, expanded cell) without a scroll.
    const observer = new ResizeObserver(schedule);
    observer.observe(table);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      head.style.removeProperty('transform');
    };
  }, [shiftHeader]);

  return { rootRef, scrollerRef, tableRef, probeRef, overflowing, edges };
}

/**
 * The wiki's reference table: striped, compact rows that scroll sideways
 * inside their card with a shadow on the cut-off edge. See
 * docs/development.md ("Tables").
 */
export default function DataTable({
  minWidth,
  stickyHeader = false,
  pinFirstColumn = false,
  stackOnMobile = false,
  scrollLabel,
  striped = true,
  verticalSpacing = 'xs',
  className,
  children,
  ...tableProps
}: DataTableProps) {
  const { rootRef, scrollerRef, tableRef, probeRef, overflowing, edges } =
    useDataTableLayout(pinFirstColumn, stickyHeader);
  const tableLabel = tableProps['aria-label'];

  return (
    <div
      ref={rootRef}
      className={classes.root}
      data-overflowing={overflowing || undefined}
      data-hidden-start={edges.hiddenStart || undefined}
      data-hidden-end={edges.hiddenEnd || undefined}
      data-sticky-header={stickyHeader || undefined}
      data-pin-first-column={pinFirstColumn || undefined}
      data-stack-on-mobile={stackOnMobile || undefined}
      style={
        minWidth
          ? ({ '--dt-data-table-min-width': `${minWidth}px` } as CSSProperties)
          : undefined
      }
    >
      {stickyHeader && (
        <div ref={probeRef} className={classes.probe} aria-hidden />
      )}
      <div
        ref={scrollerRef}
        className={classes.scroller}
        // Lets keyboard users scroll the hidden columns into view; a focusable
        // container needs a role and name for screen readers to announce it.
        tabIndex={overflowing ? 0 : undefined}
        role={overflowing ? 'region' : undefined}
        aria-label={
          overflowing
            ? (scrollLabel ?? tableLabel ?? 'Scrollable table')
            : undefined
        }
      >
        <Table
          ref={tableRef}
          striped={striped}
          verticalSpacing={verticalSpacing}
          className={[classes.table, className].filter(Boolean).join(' ')}
          {...tableProps}
        >
          {children}
        </Table>
      </div>
    </div>
  );
}
