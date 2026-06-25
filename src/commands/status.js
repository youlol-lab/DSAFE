const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

const APP_LOGO_URL = process.env.APP_LOGO_URL || 'https://cdn.discordapp.com/embed/avatars/0.png';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Show ELIJAHSEC live status'),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor('#00d4ff')
      .setTitle('ELIJAHSEC Status')
      .setThumbnail(APP_LOGO_URL)
      .setDescription('The bot is online and ready for live protection.')
      .addFields(
        { name: 'Guild', value: interaction.guild.name },
        { name: 'Members', value: `${interaction.guild.memberCount}` },
        { name: 'Uptime', value: 'Live' }
      );

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
