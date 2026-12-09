/**
 * Page sizes the user may pick.
 *
 * Its own module on purpose: both the query layer and the browser need this,
 * and importing it from lib/crm would drag the Postgres driver into the
 * client bundle.
 */
export const SIZES = [25, 50, 100, 150] as const;

export const DEFAULT_SIZE = 50;
