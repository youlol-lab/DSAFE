const { EmbedBuilder } = require('discord.js');
const GuildSettings = require('../database/models/GuildSettings');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member, client) {
    const settings = await GuildSettings.findOne({ guildId: member.guild.id });
    if (!settings?.moderation?.modLogChannelId) return;
    const channel = member.guild.channels.cache.get(settings.moderation.modLogChannelId);
    if (!channel) return;

    const auditLogs = await member.guild.fetchAuditLogs({ type: 20, limit: 1 }).catch(() => null);
    const kickLog = auditLogs?.entries?.first();
    const moderator = kickLog?.executor ? `<@${kickLog.executor.id}>` : 'Unknown';
    const reason = kickLog?.reason || 'No reason provided';

    const embed = new EmbedBuilder()
      .setColor('#ff6b6b')
      .setTitle('Member Kicked')
      .setDescription(`${member.user.tag} was kicked by ${moderator}.\nReason: ${reason}`)
      .setFooter({ text: `User ID: ${member.id}` });

    await channel.send({ embeds: [embed] });
  }
};
