import { cookies } from "next/headers";
import { query } from "./db";

export const SESSION_COOKIE = "nordbrew_account";

export type Account = {
  fixture_key: string;
  display_name: string;
  role_key: string;
  role_label: string;
  description: string;
};

/**
 * All selectable demo accounts, read from governance.fixture_users.
 * One account per role; the roles themselves live in governance.roles.
 */
export async function listAccounts(): Promise<Account[]> {
  return query<Account>(
    `SELECT u.fixture_key,
            u.display_name,
            u.role_key,
            r.display_name AS role_label,
            r.description
       FROM governance.fixture_users u
       JOIN governance.roles r ON r.role_key = u.role_key
      WHERE u.active
      ORDER BY r.display_name`,
  );
}

export async function findAccount(fixtureKey: string): Promise<Account | null> {
  const rows = await query<Account>(
    `SELECT u.fixture_key,
            u.display_name,
            u.role_key,
            r.display_name AS role_label,
            r.description
       FROM governance.fixture_users u
       JOIN governance.roles r ON r.role_key = u.role_key
      WHERE u.active AND u.fixture_key = $1`,
    [fixtureKey],
  );
  return rows[0] ?? null;
}

/**
 * The account of the current session, or null when nobody is signed in.
 * The cookie holds only the key; the role is always resolved server-side from
 * the database, so the browser cannot grant itself a role.
 */
export async function currentAccount(): Promise<Account | null> {
  const store = await cookies();
  const key = store.get(SESSION_COOKIE)?.value;
  if (!key) return null;
  return findAccount(key);
}
