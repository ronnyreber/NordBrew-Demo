import { currentLocale } from "@/lib/locale-server";
import { crmValue, type Locale } from "@/lib/i18n";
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
  /** Current role, so the default edit/delete actions can lock themselves. */
  roleKey?: string;
  /** Where to return after deleting this record. Defaults to the back link. */
  deleteHref?: string;
};

function formatField(value: unknown, kind: string | undefined, locale: Locale, key: string) {
  switch (kind) {
    case "money":
      return money(value as string | number | null, locale);
    case "percent":
      return percent(value as string | number | null, locale);
    case "number":
      return count(value as string | number | null, locale);
    case "date":
      return day(value as Date | string | null, locale);
    case "boolean":
      return value === null || value === undefined ? "—" : locale === "en" ? (value ? "yes" : "no") : value ? "ja" : "nein";
    default:
      return crmValue(locale, key, text(value == null ? null : String(value)));
  }
}

function cellClass(kind: string | undefined) {
  if (kind === "id") return "tabelle__kennung";
  if (kind === "money" || kind === "percent" || kind === "number") return "tabelle__zahl";
  return undefined;
}

export async function RecordView({ record, backHref, backLabel, actions, roleKey, deleteHref }: Props) {
  const locale = await currentLocale();
  const show = (value: unknown, kind?: string, key = "") => formatField(value, kind, locale, key);
  const actionNode =
    actions ?? (record.editable === false ? null : (
      <RecordActions
        entityKey={record.entityKey}
        id={record.id}
        values={record.values}
        roleKey={roleKey}
        backHref={deleteHref ?? backHref}
      />
    ));

  const inhalt = (
    <>
      <section className="tafel">
        <h2 className="tafel__titel">Stammdaten</h2>
        <dl className="stammdaten">
          {record.fields.map((field) => {
            const rendered = show(field.value, field.kind, field.label);
            // A field links elsewhere only when it carries an href and a value
            // to show; an empty value stays a plain dash, not an empty link.
            const linked = field.href && field.value !== null && field.value !== undefined && field.value !== "";
            return (
              <div key={field.label} className="stammdaten__paar">
                <dt>{field.label}</dt>
                <dd className={field.kind === "money" || field.kind === "number" || field.kind === "percent" ? "tabelle__zahl" : undefined}>
                  {linked ? <Link href={field.href as string}>{rendered}</Link> : rendered}
                </dd>
              </div>
            );
          })}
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
                      const value = show(row[column.key], column.kind, column.key);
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

      {record.audit ? (
        <section className="tafel tafel--datensatz">
          <h2 className="tafel__titel">Datensatz</h2>
          <dl className="stammdaten">
            <div className="stammdaten__paar">
              <dt>Erstellt am</dt>
              <dd>{show(record.audit.created_at, "date")}</dd>
            </div>
            <div className="stammdaten__paar">
              <dt>Zuletzt aktualisiert</dt>
              <dd>{show(record.audit.updated_at, "date")}</dd>
            </div>
            <div className="stammdaten__paar">
              <dt>Zuletzt geändert von</dt>
              <dd>{show(record.audit.updated_by, "text")}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </>
  );

  return (
    <>
      <nav className="zurueck">
        <Link href={backHref}>← {backLabel}</Link>
      </nav>

      <header className="seitenkopf">
        <div>
          <h1>{record.heading}</h1>
          <p className="seitenkopf__beschreibung">{record.subheading.split(" · ").map((part, i) => i ? crmValue(locale, "status", part) : part).join(" · ")}</p>
        </div>
      </header>

      {actionNode ? (
        <div className="detailraster">
          <div className="detailraster__inhalt">{inhalt}</div>
          <aside className="detailraster__aktionen">{actionNode}</aside>
        </div>
      ) : (
        inhalt
      )}
    </>
  );
}
