import {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
} from "discord.js";
import { createServer } from "node:http";

const token = process.env.DISCORD_BOT_TOKEN;
const guildId = process.env.DISCORD_GUILD_ID;
const commandName = process.env.DISCORD_COMMAND_NAME || "nb-check";
const governanceUrl = process.env.N8N_GOVERNANCE_URL || "http://n8n:5678/webhook/nordbrew/governance/check";
const chatUrl = process.env.N8N_CHAT_URL || "http://n8n:5678/webhook/nordbrew/company-chat";
const salesUrl = process.env.N8N_SALES_URL || "http://n8n:5678/webhook/nordbrew/sales-process";
const approvalUrl = process.env.N8N_OFFER_APPROVAL_URL || "http://n8n:5678/webhook/nordbrew/offer-approval";
const offerReviseUrl = process.env.N8N_OFFER_REVISE_URL || "http://n8n:5678/webhook/nordbrew/offer-revise";
const adapterSecret = process.env.N8N_ADAPTER_SHARED_SECRET;
const publicChatEnabled = process.env.DISCORD_PUBLIC_CHAT_ENABLED === "true";
const publicChatChannelIds = parseList(process.env.DISCORD_PUBLIC_CHAT_CHANNEL_IDS);
const publicChatRoleIds = parseList(process.env.DISCORD_PUBLIC_CHAT_ROLE_IDS);
const publicSensitiveQuestionPattern = /\b(?:opportun|pipeline|kunden?|kundendaten|angebot|vertrag|ticket|pdf|drive|owner|account|rabatt|freigabe|revision)\w*/i;
const healthPort = Number(process.env.DISCORD_HEALTH_PORT || "8091");
let discordReady = false;

if (!token || !guildId || !adapterSecret) {
  console.error("DISCORD_BOT_TOKEN, DISCORD_GUILD_ID und N8N_ADAPTER_SHARED_SECRET sind erforderlich.");
  process.exit(1);
}

const intents = [GatewayIntentBits.Guilds];
if (publicChatEnabled) intents.push(GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent);
const client = new Client({ intents });

const command = new SlashCommandBuilder()
  .setName(commandName)
  .setDescription("Prüft eine NordBrew-Rollenberechtigung")
  .addStringOption((option) =>
    option.setName("resource").setDescription("NordBrew-Ressource").setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName("action")
      .setDescription("Aktion")
      .setRequired(true)
      .addChoices(
        { name: "read", value: "read" },
        { name: "create", value: "create" },
        { name: "update", value: "update" },
        { name: "approve", value: "approve" },
        { name: "execute", value: "execute" },
      ),
  )
  .addStringOption((option) =>
    option.setName("record").setDescription("Optionaler synthetischer Datensatz").setRequired(false),
  );

const askCommand = new SlashCommandBuilder()
  .setName("nb-ask")
  .setDescription("Fragt freigegebenes NordBrew-Wissen ab")
  .addStringOption((option) => option.setName("question").setDescription("Frage an das Unternehmenswissen").setRequired(true));

const reviseCommand = new SlashCommandBuilder()
  .setName("nb-revise")
  .setDescription("Löst nach Änderungen in Google Sheets eine Entwurfsrevision aus")
  .addStringOption((option) => option.setName("kind").setDescription("Entwurfstyp").setRequired(true).addChoices(
    { name: "Angebot", value: "offer" },
    { name: "Vertrag", value: "contract" },
  ))
  .addStringOption((option) => option.setName("reference").setDescription("Angebots- oder Vertragsnummer").setRequired(true))
  .addIntegerOption((option) => option.setName("revision").setDescription("Aktuelle Revision").setRequired(true).setMinValue(1))
  .addStringOption((option) => option.setName("changes").setDescription("Änderungsvorschlag").setRequired(true))
  .addNumberOption((option) => option.setName("discount").setDescription("Neuer Rabattwert in Prozent, optional").setRequired(false).setMinValue(0).setMaxValue(100));

const approveCommand = new SlashCommandBuilder()
  .setName("nb-approve")
  .setDescription("Gibt einen aktuellen Entwurf frei")
  .addStringOption((option) => option.setName("kind").setDescription("Entwurfstyp").setRequired(true).addChoices(
    { name: "Angebot", value: "offer" },
    { name: "Vertrag", value: "contract" },
  ))
  .addStringOption((option) => option.setName("reference").setDescription("Angebots- oder Vertragsnummer").setRequired(true))
  .addIntegerOption((option) => option.setName("revision").setDescription("Zu genehmigende Revision").setRequired(true).setMinValue(1));

const rejectCommand = new SlashCommandBuilder()
  .setName("nb-reject")
  .setDescription("Lehnt eine aktuelle Angebotsrevision ab")
  .addStringOption((option) => option.setName("kind").setDescription("Entwurfstyp").setRequired(true).addChoices(
    { name: "Angebot", value: "offer" },
  ))
  .addStringOption((option) => option.setName("reference").setDescription("Angebots- oder Vertragsnummer").setRequired(true))
  .addIntegerOption((option) => option.setName("revision").setDescription("Abzulehnende Revision").setRequired(true).setMinValue(1))
  .addStringOption((option) => option.setName("reason").setDescription("Nachvollziehbare Begründung").setRequired(true));

const commandsCommand = new SlashCommandBuilder()
  .setName("commands")
  .setDescription("Zeigt die verfügbaren NordBrew-Befehle");

createServer((_request, response) => {
  const ready = discordReady && client.isReady();
  response.statusCode = ready ? 200 : 503;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify({ ok: ready, discord_ready: ready }));
}).listen(healthPort, "0.0.0.0");

function roleIdsFromInteraction(interaction) {
  const roles = interaction.member?.roles;
  if (roles?.cache) return [...roles.cache.keys()];
  if (Array.isArray(roles)) return roles;
  return [];
}

function parseList(value) {
  return String(value || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function roleIdsFromMessage(message) {
  const roles = message.member?.roles;
  if (roles?.cache) return [...roles.cache.keys()];
  if (Array.isArray(roles)) return roles;
  return [];
}

function principalFromMessage(message) {
  return {
    provider: "discord",
    external_user_id: message.author.id,
    guild_id: message.guildId,
    role_ids: roleIdsFromMessage(message),
  };
}

function renderDecision(result) {
  const decision = result.decision === "allow" ? "ERLAUBT" : "VERWEIGERT";
  const role = result.role ?? result.matched_role ?? result.required_role ?? "keine eindeutige Rolle";
  const action = result.action ?? "approve";
  const reason = result.reason ?? result.message ?? "keine Angabe";
  const fields = result.visible_fields?.length ? result.visible_fields.join(", ") : "keine";
  const payload = result.visible_payload && Object.keys(result.visible_payload).length
    ? `\nSynthetische Daten: \`${JSON.stringify(result.visible_payload)}\``
    : "";
  return [
    `**NordBrew: ${decision}**`,
    `Rolle: ${role}`,
    `Ressource/Aktion: ${result.resource ?? "unbekannt"}/${action}`,
    `Sichtbare Felder: ${fields}`,
    `Grund: ${reason}`,
    `Correlation ID: \`${result.correlation_id}\``,
    payload,
  ].join("\n").slice(0, 1900);
}

function renderCommands() {
  return [
    "**NordBrew-Befehle**",
    `\`/commands\` — diese Hilfe anzeigen`,
    `\`/${commandName} resource action [record]\` — Rollen- und Datensatzberechtigung prüfen`,
    "  Aktionen: `read`, `create`, `update`, `approve`, `execute`",
    "`/nb-ask question` — Produkt-, Pipeline-, Opportunity-, Angebots- und Vertragswissen abfragen",
    "`/nb-revise kind reference revision changes [discount]` — nach Sheets-Änderungen den Revisionsworkflow auslösen",
    "  `discount`: neuer Rabattwert in Prozent, optional; ohne Angabe bleibt der Rabatt unverändert",
    "`/nb-approve kind reference revision` — aktuelle Revision verbindlich freigeben",
    "`/nb-reject kind reference revision reason` — aktuelle Revision mit Begründung ablehnen",
    "  `kind`: `offer` oder `contract`",
    "",
    "In `#sales` und `#management`: `@NordBrew Frage` — öffentliche, generische Produktkatalog-Antwort",
    "",
    "Antworten sind zunächst ephemer. Freigaben und Dokumentaktionen werden serverseitig rollen- und revisionsgeprüft; externe Nachrichten werden nicht automatisch versendet.",
  ].join("\n").slice(0, 1900);
}

function principalFromInteraction(interaction) {
  return {
    provider: "discord",
    external_user_id: interaction.user.id,
    guild_id: interaction.guildId,
    role_ids: roleIdsFromInteraction(interaction),
  };
}

function chatEnvelope(interaction, request) {
  return {
    version: "1",
    source: "discord",
    principal: principalFromInteraction(interaction),
    conversation: {
      conversation_id: interaction.channelId,
      message_id: interaction.id,
      thread_id: interaction.channel?.isThread?.() ? interaction.channelId : null,
    },
    request,
  };
}

function publicChatEnvelope(message, question) {
  return {
    version: "1",
    source: "discord",
    principal: principalFromMessage(message),
    conversation: {
      conversation_id: message.channelId,
      message_id: message.id,
      thread_id: message.channel?.isThread?.() ? message.channelId : null,
    },
    request: {
      intent: "ask",
      text: question,
      reference: null,
      kind: null,
      revision: null,
      query_type: "catalog_lookup",
      source_ids: ["product_catalog"],
    },
  };
}

function renderResult(result) {
  if (result.decision) return renderDecision(result);
  const links = Array.isArray(result.links)
    ? result.links
      .filter((link) => link?.url && link?.label)
      .slice(0, 3)
      .map((link) => `${link.label}: ${link.url}`)
    : [];
  const records = Array.isArray(result.records)
    ? result.records
      .slice(0, 12)
      .map((record) => {
        const reference = record.reference || record.opportunity_id || record.angebot_id || record.vertrag_id;
        const label = record.title || record.name || record.firma || record.display_name || record.status;
        return reference && label ? `- ${reference}: ${label}` : null;
      })
      .filter(Boolean)
    : [];
  const evidenceSource = result.source_evidence?.display_name || result.source_evidence?.source_id;
  const evidence = result.source_evidence?.read_at
    ? `Quelle: ${evidenceSource || "unbekannt"}\nStand: ${result.source_evidence.read_at}`
    : null;
  const lines = [
    `**NordBrew: ${result.status ?? "VERARBEITET"}**`,
    result.answer ? `Antwort: ${result.answer}` : null,
    result.message ? result.message : null,
    records.length ? `Treffer:\n${records.join("\n")}` : null,
    links.length ? `Links:\n${links.join("\n")}` : null,
    evidence,
    result.reference ? `Vorgang: \`${result.reference}\`` : null,
    result.revision ? `Revision: ${result.revision}` : null,
    result.sources?.length ? `Quellen: ${result.sources.map((source) => source.display_name || source.source_id).join(", ")}` : null,
    result.drive_url ? `Drive: ${result.drive_url}` : null,
    result.mailbox ? `Mailbox: ${result.mailbox}` : null,
    result.correlation_id ? `Correlation ID: \`${result.correlation_id}\`` : null,
  ].filter(Boolean);
  return lines.join("\n").slice(0, 1900);
}

async function callWorkflow(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-nordbrew-adapter-secret": adapterSecret,
    },
    body: JSON.stringify(payload),
  });
  const body = await response.text();
  let result;
  try {
    result = body ? JSON.parse(body) : {};
  } catch {
    throw new Error(`n8n HTTP ${response.status}: Antwort war kein JSON`);
  }
  if (!response.ok) throw new Error(`n8n HTTP ${response.status}`);
  return result;
}

client.once("ready", async () => {
  discordReady = true;
  const guild = await client.guilds.fetch(guildId);
  await guild.commands.create(command.toJSON());
  await guild.commands.create(askCommand.toJSON());
  await guild.commands.create(reviseCommand.toJSON());
  await guild.commands.create(approveCommand.toJSON());
  await guild.commands.create(rejectCommand.toJSON());
  await guild.commands.create(commandsCommand.toJSON());
  console.log(`Discord-Adapter bereit: ${guild.name} / ${commandName}, nb-ask, nb-revise, nb-approve, nb-reject, commands; public chat: ${publicChatEnabled ? publicChatChannelIds.join(",") || "keine Channels" : "wartet auf Message Content Intent"}`);
});

client.on("messageCreate", async (message) => {
  if (!publicChatEnabled) return;
  if (!message.inGuild() || message.author.bot) return;
  if (!publicChatChannelIds.includes(message.channelId)) return;
  if (!message.mentions.users.has(client.user.id)) return;

  const roleIds = roleIdsFromMessage(message);
  const allowed = roleIds.some((roleId) => publicChatRoleIds.includes(roleId));
  if (!allowed) {
    await message.reply({
      content: "NordBrew ist in diesem öffentlichen Chat für deine Rolle nicht freigeschaltet.",
      allowedMentions: { repliedUser: false },
    });
    return;
  }

  const question = message.content
    .replace(new RegExp(`<@!?${client.user.id}>`, "g"), "")
    .trim();
  if (!question) {
    await message.reply({
      content: "Bitte stelle eine generische Frage zum NordBrew-Produktkatalog.",
      allowedMentions: { repliedUser: false },
    });
    return;
  }

  if (publicSensitiveQuestionPattern.test(question)) {
    await message.reply({
      content: "Im öffentlichen Chat sind nur generische Fragen zum NordBrew-Produktkatalog erlaubt. Für geschützte Vorgänge nutze bitte `/nb-ask`.",
      allowedMentions: { repliedUser: false },
    });
    return;
  }

  try {
    await message.channel.sendTyping();
    const result = await callWorkflow(chatUrl, publicChatEnvelope(message, question));
    await message.reply({
      content: renderResult(result),
      allowedMentions: { repliedUser: false },
    });
  } catch (error) {
    console.error("Public chat request failed:", error.message);
    await message.reply({
      content: "NordBrew konnte die öffentliche Wissensabfrage gerade nicht beantworten.",
      allowedMentions: { repliedUser: false },
    });
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand() || ![commandName, "nb-ask", "nb-revise", "nb-approve", "nb-reject", "commands"].includes(interaction.commandName)) return;

  if (interaction.guildId !== guildId) {
    await interaction.reply({ content: "Dieser Testbefehl ist nur auf dem konfigurierten NordBrew-Testserver erlaubt.", ephemeral: true });
    return;
  }

  if (interaction.commandName === "commands") {
    await interaction.reply({ content: renderCommands(), ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  let url = governanceUrl;
  let payload;
  if (interaction.commandName === commandName) {
    const record = interaction.options.getString("record") || undefined;
    payload = {
      version: "2",
      source: "discord",
      principal: principalFromInteraction(interaction),
      request: {
        resource: interaction.options.getString("resource"),
        action: interaction.options.getString("action"),
        context: record ? { record } : {},
      },
    };
  } else if (interaction.commandName === "nb-ask") {
    url = chatUrl;
    payload = chatEnvelope(interaction, {
      intent: "ask",
      text: interaction.options.getString("question"),
      reference: null,
      kind: null,
      revision: null,
    });
  } else {
    const kind = interaction.options.getString("kind");
    const reference = interaction.options.getString("reference");
    const revision = interaction.options.getInteger("revision");
    const isApprovalDecision = interaction.commandName === "nb-reject"
      || (interaction.commandName === "nb-approve" && kind === "offer");
    // Angebotsrevisionen gehen an den eigenen Revisionsworkflow, alles andere an den Sales-Prozess.
    const isOfferRevision = interaction.commandName === "nb-revise" && kind === "offer";
    url = isApprovalDecision ? approvalUrl : isOfferRevision ? offerReviseUrl : salesUrl;
    const isApprove = interaction.commandName === "nb-approve";
    const reason = interaction.commandName === "nb-reject" ? interaction.options.getString("reason") : null;
    // Der Rabattwert ist optional. Ohne Angabe bleibt der Rabatt der Pipeline unverändert.
    const discount = interaction.commandName === "nb-revise" ? interaction.options.getNumber("discount") : null;
    payload = chatEnvelope(interaction, {
      intent: isApprove ? "approve" : interaction.commandName === "nb-reject" ? "reject" : "revise",
      text: isApprove ? `${kind} ${reference} freigeben` : interaction.commandName === "nb-reject" ? reason : interaction.options.getString("changes"),
      reference,
      kind,
      revision,
      discount: discount === null || discount === undefined ? null : Number(discount),
    });
  }

  try {
    const result = await callWorkflow(url, payload);
    await interaction.editReply(renderResult(result));
  } catch (error) {
    console.error("Governance request failed:", error.message);
    await interaction.editReply("NordBrew-Governance konnte nicht erreicht werden. Zugriff bleibt sicherheitshalber verweigert.");
  }
});

client.login(token);
