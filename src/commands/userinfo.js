const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Show information about a user')
    .addUserOption(option => option.setName('user').setDescription('User to inspect').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    const member = interaction.guild?.members.cache.get(target.id);

    const embed = new EmbedBuilder()
      .setColor('#00d4ff')
      .setTitle(`User info • ${target.tag}`)
      .addFields(
        { name: 'ID', value: target.id, inline: false },
        { name: 'Created', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:F>`, inline: false },
        { name: 'Joined', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>` : 'Not available', inline: false }
      );

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
