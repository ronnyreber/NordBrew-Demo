import catalog from "@/data/products.json";

export type Machine = (typeof catalog.machines)[number];

/** Limits of the form field "Anzahl der Mitarbeiter im Unternehmen". */
export const headcountLimits = { min: 1, max: 100000 } as const;

/**
 * Reads the form value of the headcount field. Returns null for anything that is
 * not a whole positive number within the limits, so the caller can reject it
 * instead of guessing. Thousands separators and spaces are tolerated, because a
 * person typing "1.200" means 1200.
 */
export function parseHeadcount(input: string): number | null {
  const cleaned = input.trim().replace(/[.\s ]/g, "");
  if (!/^[0-9]+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isInteger(value)) return null;
  if (value < headcountLimits.min || value > headcountLimits.max) return null;
  return value;
}

/**
 * Deterministic mapping from headcount to machine. Every machine carries a range
 * of employees (`peopleFrom` to `peopleTo`) in the product catalogue; the machine
 * whose range contains the number wins. No parsing of a tier label, no estimate,
 * no language model. The ranges are contiguous and do not overlap, so at most one
 * machine matches. Above the highest range the largest machine is recommended —
 * how many of them are needed is settled by sales.
 */
export function recommendationFor(headcount: number | null): Machine | null {
  if (headcount === null) return null;

  const match = catalog.machines.find(
    (machine) => headcount >= machine.peopleFrom && headcount <= machine.peopleTo,
  );
  if (match) return match;

  const smallest = catalog.machines.reduce((current, machine) =>
    machine.peopleFrom < current.peopleFrom ? machine : current,
  );
  if (headcount < smallest.peopleFrom) return smallest;

  return catalog.machines.reduce((current, machine) =>
    machine.peopleTo > current.peopleTo ? machine : current,
  );
}

/** True while the number sits above the largest machine's range. */
export function needsMultipleMachines(headcount: number | null): boolean {
  if (headcount === null) return false;
  const largest = catalog.machines.reduce((current, machine) =>
    machine.peopleTo > current.peopleTo ? machine : current,
  );
  return headcount > largest.peopleTo;
}

const euroFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
});

export const formatEuro = (amount: number) => euroFormat.format(amount);

const countFormat = new Intl.NumberFormat("de-DE");

export const formatCount = (value: number) => countFormat.format(value);

export { catalog };
