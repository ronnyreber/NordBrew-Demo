import catalog from "@/data/products.json";

export type Machine = (typeof catalog.machines)[number];

/** Options of the form field "Anzahl der Mitarbeiter im Unternehmen". */
export const employeeTiers = [
  { value: "unter-10", label: "unter 10 Mitarbeitende", reference: 8 },
  { value: "10-25", label: "10 – 25 Mitarbeitende", reference: 20 },
  { value: "25-60", label: "25 – 60 Mitarbeitende", reference: 50 },
  { value: "60-120", label: "60 – 120 Mitarbeitende", reference: 100 },
  { value: "120+", label: "mehr als 120 Mitarbeitende", reference: 150 },
] as const;

export type EmployeeTier = (typeof employeeTiers)[number]["value"];

/**
 * Deterministic mapping from headcount to machine, based on the category limits in
 * the product catalogue. No estimate, no language model. Outside the categories the
 * closest machine wins: the smallest below the lowest category, the largest above
 * the highest one. Quantities and details are settled by sales.
 */
export function recommendationFor(tier: EmployeeTier | ""): Machine | null {
  const selected = employeeTiers.find((entry) => entry.value === tier);
  if (!selected) return null;

  const match = catalog.machines.find(
    (machine) =>
      selected.reference >= machine.peopleFrom && selected.reference <= machine.peopleTo,
  );
  if (match) return match;

  const smallest = catalog.machines.reduce((current, machine) =>
    machine.peopleFrom < current.peopleFrom ? machine : current,
  );
  if (selected.reference < smallest.peopleFrom) return smallest;

  return catalog.machines.reduce((current, machine) =>
    machine.peopleTo > current.peopleTo ? machine : current,
  );
}

const euroFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
});

export const formatEuro = (amount: number) => euroFormat.format(amount);

export { catalog };
