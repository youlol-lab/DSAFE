const { EmbedBuilder } = require('discord.js');
const GuildSettings = require('../database/models/GuildSettings');

module.exports = {
  name: 'guildBanAdd',
  async execute(ban) {
    const settings = await GuildSettings.findOne({ guildId: ban.guild.id });
    if (!settings?.moderation?.modLogChannelId) return;
    const channel = ban.guild.channels.cache.get(settings.moderation.modLogChannelId);
    if (!channel) return;

    const auditLogs = await ban.guild.fetchAuditLogs({ type: 22, limit: 1 }).catch(() => null);
    const banLog = auditLogs?.entries?.first();
    const moderator = banLog?.executor ? `<@${banLog.executor.id}>` : 'Unknown';
    const reason = banLog?.reason || 'No reason provided';

    const embed = new EmbedBuilder()
      .setColor('#ffcc00')
      .setTitle('Member Banned')
      .setDescription(`${ban.user.tag} was banned by ${moderator}.\nReason: ${reason}`)
      .setFooter({ text: `User ID: ${ban.user.id}` });
    await channel.send({ embeds: [embed] });
  }
};
