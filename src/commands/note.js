const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('note')
    .setDescription('Store a short note for a user')
    .addUserOption(option => option.setName('user').setDescription('User to note').setRequired(true))
    .addStringOption(option => option.setName('text').setDescription('Note text').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const text = interaction.options.getString('text');
    const noteKey = `note:${interaction.guildId}:${target.id}`;
    interaction.client.notes = interaction.client.notes || new Map();
    interaction.client.notes.set(noteKey, { userId: target.id, text, createdAt: new Date().toISOString() });
    await interaction.reply({ content: `Saved a note for ${target.tag}.`, ephemeral: true });
  }
};
