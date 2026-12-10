"use client";

import { SIZES } from "@/lib/paging";
import { translate, type Locale } from "@/lib/i18n";

type Props = {
  page: number;
  pages: number;
  size: number;
  total: number;
  /** Rows on the current page, for the "x bis y" line. */
  shown: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  disabled: boolean;
  locale: Locale;
};

/**
 * Page numbers with gaps: always the first and last page, and a window
 * around the current one, so the row stays short even at forty pages.
 * A gap is marked by null.
 */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);

  const around = new Set<number>([1, pages, page]);
  for (const offset of [-2, -1, 1, 2]) {
    const candidate = page + offset;
    if (candidate > 1 && candidate < pages) around.add(candidate);
  }

  const sorted = [...around].sort((a, b) => a - b);
  const result: (number | null)[] = [];
  let previous = 0;
  for (const current of sorted) {
    if (previous && current - previous > 1) result.push(null);
    result.push(current);
    previous = current;
  }
  return result;
}

export function Pagination({ page, pages, size, total, shown, onPage, onSize, disabled, locale }: Props) {
  const first = total === 0 ? 0 : (page - 1) * size + 1;
  const last = (page - 1) * size + shown;

  return (
    <nav className="blaettern" aria-label={translate(locale, "pagination.pages")}>
      <p className="blaettern__stand">
        {total === 0 ? translate(locale, "pagination.none") : translate(locale, "pagination.range", { first, last, total })}
      </p>

      <div className="blaettern__seiten">
        <button
          type="button"
          className="seite"
          onClick={() => onPage(page - 1)}
          disabled={disabled || page <= 1}
          aria-label={translate(locale, "pagination.previous")}
        >
          ‹
        </button>

        {pageNumbers(page, pages).map((number, index) =>
          number === null ? (
            <span key={`luecke-${index}`} className="blaettern__luecke" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={number}
              type="button"
              className={number === page ? "seite seite--aktiv" : "seite"}
              onClick={() => onPage(number)}
              disabled={disabled}
              aria-current={number === page ? "page" : undefined}
            >
              {number}
            </button>
          ),
        )}

        <button
          type="button"
          className="seite"
          onClick={() => onPage(page + 1)}
          disabled={disabled || page >= pages}
          aria-label={translate(locale, "pagination.next")}
        >
          ›
        </button>
      </div>

      <label className="blaettern__groesse">
        <span>{translate(locale, "pagination.perPage")}</span>
        <select
          value={size}
          onChange={(event) => onSize(Number(event.target.value))}
          disabled={disabled}
        >
          {SIZES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    </nav>
  );
}
