function sanitizeTicketName(name) {
  return String(name || 'ticket')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80) || 'ticket';
}

function buildTranscriptText(messages = []) {
  return messages
    .map(message => `${message.author?.tag || 'Unknown'}: ${message.content || ''}`)
    .join('\n');
}

module.exports = { sanitizeTicketName, buildTranscriptText };
