import http from "node:http";
import { randomUUID } from "node:crypto";

const port = Number(process.env.PORT || 8091);
const chatUrl = process.env.N8N_CHAT_URL || "http://n8n:5678/webhook/nordbrew/company-chat-local/";
const secret = process.env.N8N_ADAPTER_SHARED_SECRET || "nordbrew_adapter_dev_only";
const roleMap = Object.fromEntries(String(process.env.MATTERMOST_ROLE_MAP || "sales=sales,teamlead_sales=teamlead_sales,ceo=ceo")
  .split(",").map((entry) => entry.split("=")).filter(([key, value]) => key && value));

function send(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  response.end(body);
}

function parseRole(body) {
  const explicit = body.role_key || body.user_role || body.props?.role_key;
  if (explicit && roleMap[explicit]) return roleMap[explicit];
  const roles = Array.isArray(body.user_roles) ? body.user_roles : String(body.user_roles || "").split(",").filter(Boolean);
  return roles.map((role) => roleMap[role] || role).find((role) => ["sales", "teamlead_sales", "ceo"].includes(role)) || null;
}

async function ask(body) {
  const question = String(body.text || "").replace(/^\/nb-ask\s*/i, "").trim();
  const role = parseRole(body);
  return fetch(chatUrl, {
    method: "POST",
    headers: { "content-type": "application/json", "x-nordbrew-adapter-secret": secret },
    body: JSON.stringify({
      version: "1", source: "mattermost", principal: { provider: "mattermost", external_user_id: body.user_id || "local-user", role_key: role },
      conversation: { conversation_id: body.channel_id || "local-channel", message_id: randomUUID() },
      request: { intent: "ask", text: question, query_type: "auto" },
    }),
  }).then(async (response) => ({ status: response.status, body: await response.json().catch(() => ({ error: "Ungültige n8n-Antwort." })) }));
}

const server = http.createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/health") return send(response, 200, { ok: true, service: "mattermost-adapter" });
  if (request.method !== "POST" || request.url !== "/hooks/nb-ask") return send(response, 404, { error: "not_found" });
  let raw = "";
  request.on("data", (chunk) => { raw += chunk; });
  request.on("end", async () => {
    try {
      const body = JSON.parse(raw || "{}");
      if (!body.text) return send(response, 422, { error: "text_required" });
      const result = await ask(body);
      send(response, result.status >= 400 ? 502 : 200, { ok: result.status < 400, ...result.body });
    } catch (error) {
      console.error("Mattermost adapter failed", error);
      send(response, 502, { ok: false, error: "n8n nicht erreichbar" });
    }
  });
});

server.listen(port, "0.0.0.0", () => console.log(`Mattermost-Adapter bereit auf :${port} /hooks/nb-ask`));
