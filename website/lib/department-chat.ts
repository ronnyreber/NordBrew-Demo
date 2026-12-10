export type DepartmentChannelKey = "sales" | "management";

export type DepartmentChannel = {
  key: DepartmentChannelKey;
  label: string;
  description: string;
};

export const DEPARTMENT_CHANNELS: Record<DepartmentChannelKey, DepartmentChannel> = {
  sales: {
    key: "sales",
    label: "Sales",
    description: "Gemeinsamer Vorgangskanal für Sales und Teamleitung.",
  },
  management: {
    key: "management",
    label: "Management",
    description: "Interner Kanal für Geschäftsführung und Administration.",
  },
};

const CHANNEL_ROLES: Record<DepartmentChannelKey, readonly string[]> = {
  sales: ["sales", "teamlead_sales"],
  management: ["ceo", "admin_ai_ops"],
};

export function accessibleDepartmentChannels(roleKey: string): DepartmentChannel[] {
  return (Object.keys(DEPARTMENT_CHANNELS) as DepartmentChannelKey[])
    .filter((key) => CHANNEL_ROLES[key].includes(roleKey) || roleKey === "admin_ai_ops")
    .map((key) => DEPARTMENT_CHANNELS[key]);
}

export function canAccessDepartmentChannel(roleKey: string, channel: string): channel is DepartmentChannelKey {
  return accessibleDepartmentChannels(roleKey).some((entry) => entry.key === channel);
}
