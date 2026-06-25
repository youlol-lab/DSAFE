const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const Ticket = require('../database/models/Ticket');
const { sanitizeTicketName } = require('../utils/tickets');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rename')
    .setDescription('Rename the current ticket channel')
    .addStringOption(option => option.setName('name').setDescription('New channel name').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction) {
    const ticket = await Ticket.findOne({ guildId: interaction.guildId, channelId: interaction.channelId });
    if (!ticket) return interaction.reply({ content: 'This channel is not a ticket.', ephemeral: true });

    const topic = interaction.options.getString('name');
    const safeName = sanitizeTicketName(topic);
    await interaction.channel.setName(safeName);
    ticket.topic = topic;
    await ticket.save();
    await interaction.reply({ content: `Renamed the ticket to ${topic}.`, ephemeral: false });
  }
};
