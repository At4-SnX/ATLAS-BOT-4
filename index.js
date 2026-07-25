require("dotenv").config();
const { Client, GatewayIntentBits, Partials, EmbedBuilder } = require("discord.js");
const { askAtlas } = require("./utils/llm");

const ATLAS_CHANNEL_ID = process.env.ATLAS_CHANNEL_ID || "";
const EMBED_COLOR = 0x2c2568;
const EMBED_DESCRIPTION_LIMIT = 4000; // marge de sécurité sous la limite Discord de 4096

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

const { ActivityType } = require("discord.js");

client.once("ready", () => {
  console.log(`[ATLAS AI] Connectée en tant que ${client.user.tag} ✅`);

  client.user.setActivity("discord.gg/atlasrpfr", {
    type: ActivityType.Streaming,
    url: "https://www.twitch.tv/atlasrp_officiel" // Obligatoire pour le point violet
  });
});


  if (!ATLAS_CHANNEL_ID) {
    console.warn(
      "[ATLAS AI] ⚠️ ATLAS_CHANNEL_ID n'est pas défini : le bot ne répondra dans aucun salon."
    );
  }
});

/**
 * Découpe un texte long en plusieurs morceaux, chacun sous la limite de
 * description d'un embed Discord (4096 caractères).
 */
function splitIntoChunks(text, maxLength) {
  const chunks = [];
  let remaining = text;
  while (remaining.length > maxLength) {
    chunks.push(remaining.slice(0, maxLength));
    remaining = remaining.slice(maxLength);
  }
  chunks.push(remaining);
  return chunks;
}

function buildReplyEmbeds(responseText) {
  const chunks = splitIntoChunks(responseText, EMBED_DESCRIPTION_LIMIT);
  // Discord limite à 10 embeds par message
  return chunks.slice(0, 10).map((chunk) =>
    new EmbedBuilder().setColor(EMBED_COLOR).setDescription(chunk)
  );
}

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!ATLAS_CHANNEL_ID) return;
  if (message.channelId !== ATLAS_CHANNEL_ID) return; // ATLAS AI ne répond que dans ce salon

  const content = message.content.trim();
  if (!content) return;

  await message.channel.sendTyping();

  try {
    const responseText = await askAtlas(
      message.channelId,
      message.member?.displayName || message.author.username,
      content
    );

    const embeds = buildReplyEmbeds(responseText);
    await message.reply({ embeds });
  } catch (error) {
    console.error("[ATLAS AI] Erreur Groq:", error);
    const errorEmbed = new EmbedBuilder()
      .setColor(EMBED_COLOR)
      .setDescription(
        "⚠️ ATLAS AI rencontre une difficulté technique pour répondre. Réessaie dans un instant."
      );
    await message.reply({ embeds: [errorEmbed] }).catch(() => {});
  }
});

client.login(process.env.DISCORD_TOKEN);
