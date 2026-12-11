"use client";

import { useMemo, useState } from "react";
import demoUsers from "@/data/demo-users.json";
import { ChatWidget } from "@/components/ChatWidget";

type DemoUser = (typeof demoUsers)[number];

export default function ChatWidgetPreviewPage() {
  const [accountKey, setAccountKey] = useState(demoUsers[0].fixture_key);
  const selectedUser = useMemo<DemoUser>(
    () => demoUsers.find((user) => user.fixture_key === accountKey) ?? demoUsers[0],
    [accountKey],
  );

  return (
    <main className="chat-widget-preview">
      <div className="bahn chat-widget-preview__content">
        <a className="chat-widget-preview__back" href="/">← NordBrew Website</a>
        <p className="hero__auge">Session 03b · isoliertes Preview</p>
        <h1>Floating Chat-Widget</h1>
        <p>
          Diese Preview zeigt das wiederverwendbare Widget außerhalb der CRM-Navigation.
          Der Button unten rechts öffnet den Verlauf.
        </p>
        <label className="chat-widget-preview__account">
          Demo-Konto für den Test
          <select value={selectedUser.fixture_key} onChange={(event) => setAccountKey(event.target.value)}>
            {demoUsers.map((user) => (
              <option value={user.fixture_key} key={user.fixture_key}>
                {user.display_name} · {user.role_label}
              </option>
            ))}
          </select>
        </label>
        <p className="chat-widget-preview__hint">
          Smoke-Test: Frage nach einer Maschine für 25 bis 60 Personen und stelle danach eine sensible Frage zu offenen Opportunities.
        </p>
      </div>
      <ChatWidget
        accountKey={selectedUser.fixture_key}
        accountName={selectedUser.display_name}
        roleLabel={selectedUser.role_label}
        locale="de"
        preview
      />
    </main>
  );
}

