import { query } from "./db";

export const TEMPLATE_READ_ROLES = ["sales", "teamlead_sales", "ceo", "admin_ai_ops"];
export const TEMPLATE_WRITE_ROLES = ["teamlead_sales", "ceo", "admin_ai_ops"];

export type TemplateVersion = {
  version_number: number;
  content_html: string;
  status: "aktiv" | "archiviert";
  source_version: number | null;
  change_reason: string;
  changed_by: string;
  created_at: string;
};

export type Template = {
  template_id: string;
  kind: "offer" | "contract";
  name: string;
  format: string;
  status: string;
  source_path: string | null;
  version: string;
  content_html: string;
  updated_at: string;
  versions: TemplateVersion[];
};

export function canReadTemplates(roleKey: string): boolean {
  return TEMPLATE_READ_ROLES.includes(roleKey);
}

export function canWriteTemplates(roleKey: string): boolean {
  return TEMPLATE_WRITE_ROLES.includes(roleKey);
}

export async function listTemplates(): Promise<Template[]> {
  const rows = await query<Omit<Template, "versions">>(
    `SELECT template_id, kind, name, format, status, source_path,
            COALESCE(version, '1') AS version,
            COALESCE(content_html, '') AS content_html,
            updated_at
       FROM crm.templates
      WHERE kind IN ('offer', 'contract')
      ORDER BY kind, name, template_id`,
  );
  if (rows.length === 0) return [];
  const versions = await query<TemplateVersion & { template_id: string }>(
    `SELECT template_id, version_number, content_html, status, source_version,
            change_reason, changed_by, created_at
       FROM crm.template_versions
      WHERE template_id = ANY($1::text[])
      ORDER BY template_id, version_number DESC`,
    [rows.map((row) => row.template_id)],
  );
  const byTemplate = new Map<string, TemplateVersion[]>();
  for (const version of versions) {
    const list = byTemplate.get(version.template_id) ?? [];
    list.push(version);
    byTemplate.set(version.template_id, list);
  }
  return rows.map((row) => ({ ...row, versions: byTemplate.get(row.template_id) ?? [] }));
}
