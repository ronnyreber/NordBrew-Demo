import Link from "next/link";
import type { ReactNode } from "react";
import { RecordActions } from "./RecordActions";
import type { Record_ } from "@/lib/record";
import { count, day, money, percent, text } from "@/lib/format";

type Props = {
  record: Record_;
  /** Where the back link leads, and what it is called. */
  backHref: string;
  backLabel: string;
  actions?: ReactNode;
};

function show(value: unknown, kind: string | undefined) {
  switch (kind) {
    case "money":
      return money(value as string | number | null);
    case "percent":
      return percent(value as string | number | null);
    case "number":
      return count(value as string | number | null);
    case "date":
      return day(value as Date | string | null);
    case "boolean":
      return value === null || value === undefined ? "—" : value ? "ja" : "nein";
    default:
      return text(value as string | null);
  }
}

function cellClass(kind: string | undefined) {
  if (kind === "id") return "tabelle__kennung";
  if (kind === "money" || kind === "percent" || kind === "number") return "tabelle__zahl";
  return undefined;
}

export function RecordView({ record, backHref, backLabel, actions }: Props) {
  return (
    <>
      <nav className="zurueck">
        <Link href={backHref}>← {backLabel}</Link>
      </nav>

      <header className="seitenkopf seitenkopf--mit-aktionen">
        <div>
          <h1>{record.heading}</h1>
          <p className="seitenkopf__beschreibung">{record.subheading}</p>
        </div>
        {actions ?? (record.editable === false ? null : <RecordActions entityKey={record.entityKey} id={record.id} values={record.values} />)}
      </header>

      <section className="tafel">
        <h2 className="tafel__titel">Stammdaten</h2>
        <dl className="stammdaten">
          {record.fields.map((field) => (
            <div key={field.label} className="stammdaten__paar">
              <dt>{field.label}</dt>
              <dd className={field.kind === "money" || field.kind === "number" || field.kind === "percent" ? "tabelle__zahl" : undefined}>
                {show(field.value, field.kind)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {record.related.map((block) => (
        <section className="tafel" key={block.title}>
          <h2 className="tafel__titel">
            {block.title}
            <span className="tafel__titelzahl">
              {block.rows.length} {block.rows.length === 1 ? "Eintrag" : "Einträge"}
            </span>
          </h2>
          <div className="tafel__rollbereich">
            <table className="tabelle">
              <thead>
                <tr>
                  {block.columns.map((column) => (
                    <th key={column.key} className={cellClass(column.kind)}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Keyed by position: a related table has no single column
                    that is unique, for example an offer carries one row per
                    revision under the same number. The list is rendered on
                    the server and never reordered, so the position is stable. */}
                {block.rows.map((row, index) => (
                  <tr key={index}>
                    {block.columns.map((column) => {
                      const value = show(row[column.key], column.kind);
                      const linkable =
                        block.hrefBase && block.hrefKey === column.key && row[column.key];
                      return (
                        <td key={column.key} className={cellClass(column.kind)}>
                          {linkable ? (
                            <Link href={`${block.hrefBase}/${encodeURIComponent(String(row[column.key]))}`}>
                              {value}
                            </Link>
                          ) : (
                            value
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
