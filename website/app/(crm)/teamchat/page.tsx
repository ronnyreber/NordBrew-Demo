import { DepartmentChat } from "@/components/DepartmentChat";
import { accessibleDepartmentChannels } from "@/lib/department-chat";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function TeamChatPage() {
  const account = await currentAccount();
  if (!account) return null;
  return <DepartmentChat accountName={account.display_name} channels={accessibleDepartmentChannels(account.role_key)} />;
}
