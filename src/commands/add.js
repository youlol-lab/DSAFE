const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const Ticket = require('../database/models/Ticket');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('add')
    .setDescription('Add a user to the current ticket')
    .addUserOption(option => option.setName('user').setDescription('User to add').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const ticket = await Ticket.findOne({ guildId: interaction.guildId, channelId: interaction.channelId });
    if (!ticket) return interaction.reply({ content: 'This channel is not a ticket.', ephemeral: true });

    await interaction.channel.permissionOverwrites.edit(target.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
    await interaction.reply({ content: `Added ${target.tag} to the ticket.`, ephemeral: false });
  }
};
