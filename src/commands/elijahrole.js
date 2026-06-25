const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('elijahrole')
    .setDescription('Give a specific role to a user')
    .addUserOption(option => option.setName('user').setDescription('User to update').setRequired(true))
    .addStringOption(option => option.setName('role').setDescription('Role name or ID').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  async execute(interaction) {
    const target = interaction.options.getMember('user');
    const roleInput = interaction.options.getString('role');

    if (!target) {
      return interaction.reply({ content: 'That user could not be found.', ephemeral: true });
    }

    const role = interaction.guild.roles.cache.find(r => r.name.toLowerCase() === roleInput.toLowerCase() || r.id === roleInput)
      || await interaction.guild.roles.fetch(roleInput).catch(() => null);

    if (!role) {
      return interaction.reply({ content: 'That role was not found.', ephemeral: true });
    }

    if (role.comparePositionTo(interaction.guild.members.me.roles.highest) >= 0) {
      return interaction.reply({ content: 'I cannot assign that role because it is above my highest role.', ephemeral: true });
    }

    if (role.comparePositionTo(interaction.member.roles.highest) >= 0) {
      return interaction.reply({ content: 'You cannot assign that role because it is above your highest role.', ephemeral: true });
    }

    await target.roles.add(role);
    await interaction.reply({ content: `Assigned ${role.name} to ${target.user.tag}.`, ephemeral: false });
  }
};
