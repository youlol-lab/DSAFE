const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giverole')
    .setDescription('Give a role to a user')
    .addUserOption(option => option.setName('user').setDescription('User to update').setRequired(true))
    .addRoleOption(option => option.setName('role').setDescription('Role to give').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  async execute(interaction) {
    const target = interaction.options.getMember('user');
    const role = interaction.options.getRole('role');

    if (!target || !role) {
      return interaction.reply({ content: 'Please provide both a user and a role.', ephemeral: true });
    }

    if (role.comparePositionTo(interaction.guild.members.me.roles.highest) >= 0) {
      return interaction.reply({ content: 'I cannot assign that role because it is above my highest role.', ephemeral: true });
    }

    if (role.comparePositionTo(interaction.member.roles.highest) >= 0) {
      return interaction.reply({ content: 'You cannot assign that role because it is above your highest role.', ephemeral: true });
    }

    await target.roles.add(role);
    await interaction.reply({ content: `Gave ${role} to ${target.user.tag}.`, ephemeral: false });
  }
};
