const { EmbedBuilder } = require('discord.js');
const GuildSettings = require('../database/models/GuildSettings');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member) {
    const settings = await GuildSettings.findOne({ guildId: member.guild.id });
    if (!settings?.moderation?.modLogChannelId) return;
    const channel = member.guild.channels.cache.get(settings.moderation.modLogChannelId);
    if (!channel) return;

    const auditLogs = await member.guild.fetchAuditLogs({ type: 20, limit: 1 }).catch(() => null);
    const kickLog = auditLogs?.entries?.first();
    const isKick = kickLog?.target?.id === member.id && kickLog?.executor?.id !== member.id;
    const moderator = kickLog?.executor ? `<@${kickLog.executor.id}>` : 'Unknown';
    const reason = kickLog?.reason || 'No reason provided';

    const embed = new EmbedBuilder()
      .setColor('#ff6b6b')
      .setTitle(isKick ? 'Member Kicked' : 'Member Left')
      .setDescription(isKick
        ? `${member.user.tag} was kicked by ${moderator}.\nReason: ${reason}`
        : `${member.user.tag} left the server.`)
      .setFooter({ text: `User ID: ${member.id}` });

    await channel.send({ embeds: [embed] });
  }
};
