const { EmbedBuilder } = require('discord.js');
const Verification = require('../database/models/Verification');
const GuildSettings = require('../database/models/GuildSettings');
const Ticket = require('../database/models/Ticket');
const { sanitizeTicketName } = require('../utils/tickets');

function attachInteractionResponder(interaction) {
  if (interaction.__safeResponderAttached) {
    return interaction;
  }

  const originalReply = interaction.reply.bind(interaction);

  interaction.reply = async function safeReply(options) {
    const replyOptions = typeof options === 'string' ? { content: options } : (options || {});

    if (interaction.deferred || interaction.replied) {
      if (replyOptions.ephemeral && typeof interaction.followUp === 'function') {
        return interaction.followUp(replyOptions);
      }
      if (typeof interaction.editReply === 'function') {
        return interaction.editReply(replyOptions);
      }
      return originalReply(replyOptions);
    }

    if (typeof interaction.deferReply === 'function') {
      await interaction.deferReply({ ephemeral: Boolean(replyOptions.ephemeral) });
      if (replyOptions.ephemeral && typeof interaction.followUp === 'function') {
        return interaction.followUp(replyOptions);
      }
      if (typeof interaction.editReply === 'function') {
        return interaction.editReply(replyOptions);
      }
    }

    return originalReply(replyOptions);
  };

  interaction.__safeResponderAttached = true;
  return interaction;
}

module.exports = {
  attachInteractionResponder,
  name: 'interactionCreate',
  async execute(interaction, client) {
    attachInteractionResponder(interaction);

    if (interaction.isModalSubmit()) {
      if (interaction.customId === 'help:settings:modal') {
        const logChannel = interaction.fields.getTextInputValue('logChannel');
        const welcomeChannel = interaction.fields.getTextInputValue('welcomeChannel');

        await GuildSettings.findOneAndUpdate(
          { guildId: interaction.guild.id },
          { $set: { 'moderation.modLogChannelId': logChannel || null, 'welcome.channelId': welcomeChannel || null } },
          { upsert: true, new: true }
        );

        return interaction.reply({ content: 'Settings updated successfully.', ephemeral: true });
      }
    }

    if (interaction.isButton() || interaction.isStringSelectMenu()) {
      if (interaction.message?.interaction?.commandName === 'help') {
        return;
      }

      if (interaction.customId === 'ticket:create') {
        const channelName = sanitizeTicketName(`ticket-${interaction.user.username}`);
        const channel = await interaction.guild.channels.create({
          name: channelName,
          type: 0,
          parent: process.env.TICKET_CATEGORY_ID || null,
          permissionOverwrites: [
            { id: interaction.guild.id, deny: ['ViewChannel'] },
            { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] }
          ]
        });

        await Ticket.create({
          guildId: interaction.guild.id,
          channelId: channel.id,
          creatorId: interaction.user.id,
          topic: 'Support'
        });

        const embed = new EmbedBuilder()
          .setColor('#00d4ff')
          .setTitle('Ticket Opened')
          .setDescription(`Your support ticket is ready: ${channel}`);

        await interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (interaction.customId === 'verify:confirm') {
        const verification = await Verification.findOne({ guildId: interaction.guild.id });
        if (!verification) {
          return interaction.reply({ content: 'Verification is not configured for this server.', ephemeral: true });
        }
        if (!verification.enabled) {
          return interaction.reply({ content: 'Verification is currently disabled.', ephemeral: true });
        }

        const role = interaction.guild.roles.cache.get(verification.roleId) || await interaction.guild.roles.fetch(verification.roleId).catch(() => null);
        if (!role) {
          return interaction.reply({ content: 'The verified role could not be found. Please contact a moderator.', ephemeral: true });
        }

        await interaction.member.roles.add(role).catch(() => {});
        await interaction.reply({ content: 'Verification complete. You now have access.', ephemeral: true });
      }

      if (interaction.customId.startsWith('help:')) {
        const pages = {
          'help:moderation': 'Moderation tools include /ban, /kick, /timeout, /warn, /warnings, and /clearwarnings.',
          'help:security': 'Security tools include anti-link, anti-invite, anti-spam, anti-raid, lockdown, and logging.',
          'help:tickets': 'Tickets can be opened with the panel, managed with /add, /remove, /claim, /rename, and /close.',
          'help:stats': 'Statistics are available through the live dashboard and the logging system.'
        };

        const embed = new EmbedBuilder()
          .setColor('#00d4ff')
          .setTitle('ELIJAHSEC Feature')
          .setDescription(pages[interaction.customId]);

        await interaction.reply({ embeds: [embed], ephemeral: true });
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      if (typeof interaction.deferReply === 'function' && !interaction.deferred && !interaction.replied) {
        await interaction.deferReply();
      }
      await command.execute(interaction);
    } catch (error) {
      console.error(error);
      try {
        await interaction.reply({ content: 'An error occurred while running this command.', ephemeral: true });
      } catch (replyError) {
        console.error('Interaction reply fallback failed:', replyError);
      }
    }
  }
};
