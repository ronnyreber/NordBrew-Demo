import type { DashboardData } from "@/lib/dashboard";
import { translate, type Locale } from "@/lib/i18n";

type Props = { data: DashboardData; locale: Locale };

export function DashboardView({ data, locale }: Props) {
  return (
    <>
      <header className="seitenkopf">
        <h1>{data.title}</h1>
        <p className="seitenkopf__beschreibung">{data.intro}</p>
      </header>
      <section className="dashboard-karten" aria-label={translate(locale, "dashboard.entries")}>
        {data.cards.map((card) => (
          <article className="dashboard-karte" key={card.label}>
            <p>{card.label}</p>
            <strong>{card.value}</strong>
            <span>{card.detail}</span>
          </article>
        ))}
      </section>
      {data.sections.map((section) => (
        <section className="tafel" key={section.title}>
          <h2 className="tafel__titel">{section.title}<span className="tafel__titelzahl">{section.rows.length} {translate(locale, "dashboard.entries")}</span></h2>
          <div className="tafel__rollbereich">
            <table className="tabelle">
              <thead><tr>{section.columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
              <tbody>{section.rows.map((row, index) => <tr key={index}>{section.columns.map((column) => <td key={column.key}>{String(row[column.key] ?? "—")}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
