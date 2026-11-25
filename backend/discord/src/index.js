import {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
} from "discord.js";

const token = process.env.DISCORD_BOT_TOKEN;
const guildId = process.env.DISCORD_GUILD_ID;
const commandName = process.env.DISCORD_COMMAND_NAME || "nb-check";
const governanceUrl = process.env.N8N_GOVERNANCE_URL || "http://n8n:5678/webhook/nordbrew/governance/check";
const adapterSecret = process.env.N8N_ADAPTER_SHARED_SECRET;

if (!token || !guildId || !adapterSecret) {
  console.error("DISCORD_BOT_TOKEN, DISCORD_GUILD_ID und N8N_ADAPTER_SHARED_SECRET sind erforderlich.");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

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

function roleIdsFromInteraction(interaction) {
  const roles = interaction.member?.roles;
  if (roles?.cache) return [...roles.cache.keys()];
  if (Array.isArray(roles)) return roles;
  return [];
}

function renderDecision(result) {
  const decision = result.decision === "allow" ? "ERLAUBT" : "VERWEIGERT";
  const fields = result.visible_fields?.length ? result.visible_fields.join(", ") : "keine";
  const payload = result.visible_payload && Object.keys(result.visible_payload).length
    ? `\nSynthetische Daten: \`${JSON.stringify(result.visible_payload)}\``
    : "";
  return [
    `**NordBrew: ${decision}**`,
    `Rolle: ${result.role ?? "keine eindeutige Rolle"}`,
    `Ressource/Aktion: ${result.resource}/${result.action}`,
    `Sichtbare Felder: ${fields}`,
    `Grund: ${result.reason}`,
    `Correlation ID: \`${result.correlation_id}\``,
    payload,
  ].join("\n").slice(0, 1900);
}

client.once("ready", async () => {
  const guild = await client.guilds.fetch(guildId);
  await guild.commands.create(command.toJSON());
  console.log(`Discord-Adapter bereit: ${guild.name} / ${commandName}`);
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== commandName) return;

  if (interaction.guildId !== guildId) {
    await interaction.reply({ content: "Dieser Testbefehl ist nur auf dem konfigurierten NordBrew-Testserver erlaubt.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const record = interaction.options.getString("record") || undefined;
  const payload = {
    version: "2",
    source: "discord",
    principal: {
      provider: "discord",
      external_user_id: interaction.user.id,
      guild_id: interaction.guildId,
      role_ids: roleIdsFromInteraction(interaction),
    },
    request: {
      resource: interaction.options.getString("resource"),
      action: interaction.options.getString("action"),
      context: record ? { record } : {},
    },
  };

  try {
    const response = await fetch(governanceUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-nordbrew-adapter-secret": adapterSecret,
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(`n8n HTTP ${response.status}`);
    await interaction.editReply(renderDecision(result));
  } catch (error) {
    console.error("Governance request failed:", error.message);
    await interaction.editReply("NordBrew-Governance konnte nicht erreicht werden. Zugriff bleibt sicherheitshalber verweigert.");
  }
});

client.login(token);
