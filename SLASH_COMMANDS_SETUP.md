# Slash Commands Setup Guide

## Overview

This guide explains the production-ready slash command system for ELIJAHSEC Discord bot.

## Features

✅ **Automatic Command Loading**
- Recursively scans `/src/commands` directory
- Loads all `.js` files automatically on startup
- Supports nested subdirectories

✅ **Validation & Error Handling**
- Validates every command before registration
- Checks for required `data` (SlashCommandBuilder) and `execute` function
- Continues loading other commands if one fails
- Detailed error logging with file paths and error messages

✅ **Duplicate Prevention**
- Automatically detects and skips duplicate command names
- Prevents conflicts during registration

✅ **Discord REST API Integration**
- Uses Discord REST API for reliable command registration
- Automatically deletes old/invalid commands before re-registering
- Supports both global and guild-scoped registration

✅ **Development Mode**
- Set `GUILD_ID` environment variable to register commands to a test guild
- Instant command updates (no 1-hour global cache delay)
- Perfect for development and testing

✅ **Detailed Logging**
- Shows total commands loaded
- Lists successfully registered commands
- Reports failed commands with exact errors
- Displays registration scope (global or test guild)

✅ **Startup Blocking**
- MongoDB connection is required before bot starts
- Commands are registered before bot becomes fully operational
- Prevents multiple registration attempts

## Environment Variables

```env
# Required
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_application_id_here
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/dbname

# Optional
GUILD_ID=your_test_guild_id_here  # For development (instant updates)
```

## Command File Structure

Every command file must export:

```javascript
const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  // Required: SlashCommandBuilder instance
  data: new SlashCommandBuilder()
    .setName('commandname')
    .setDescription('Command description')
    .addUserOption(option => option.setName('user').setDescription('User').setRequired(true)),
  
  // Required: Async execute function
  async execute(interaction) {
    // Handle the command
    await interaction.reply({ content: 'Response' });
  }
};
```

## Startup Process

1. **Configuration Validation** - Checks required environment variables
2. **MongoDB Connection** - Connects to database (exits if fails)
3. **Command Loading** - Recursively loads all commands from `/src/commands`
4. **Event Loading** - Loads event handlers
5. **Discord Login** - Authenticates with Discord
6. **Slash Command Registration** - Registers commands via REST API
7. **Bot Ready** - Sets activity and becomes operational

## Logs

### Successful Startup

```
🚀 Starting ELIJAHSEC Bot...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📦 Step 1: Database Connection
🔄 Connecting to MongoDB...
✅ Connected to MongoDB

📦 Step 2: Loading Commands
📦 Command Loading Summary
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ✓ Successfully loaded: 35 command(s)
  ✗ Failed to load: 0 command(s)
  ⚠️  Duplicate names skipped: 0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📦 Step 3: Loading Events
  ✓ Event handlers loaded

📦 Step 4: Logging into Discord
  ✓ Logged in successfully

📦 Step 5: Registering Slash Commands
✅ Slash Command Registration Complete
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 Registration Summary:
  ✓ Successfully registered: 35 command(s) globally
  ✗ Failed to register: 0 command(s)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ ELIJAHSEC is Online
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Bot: ELIJAHSEC#1234
   Database: ✅ Connected
   Commands: 35 loaded
   Scope: Global
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Error Handling

If a command fails to load:

```
❌ Issues Found:
  • commands/broken.js
    └─ Missing "execute" function
  • commands/invalid.js
    └─ Command name is empty or undefined
```

## Discord Bot Permissions

Ensure your bot has these OAuth2 scopes:
- ✅ `bot`
- ✅ `applications.commands`

And these permissions:
- ✅ Send Messages
- ✅ Embed Links
- ✅ Manage Messages
- ✅ Ban Members
- ✅ Kick Members
- ✅ Manage Channels
- ✅ Manage Roles

## Development vs Production

### Development (Test Guild)

```env
GUILD_ID=123456789  # Your test server ID
```

**Benefits:**
- Commands update instantly (no 1-hour cache)
- Perfect for testing new commands
- Isolated from production

### Production (Global)

```env
# Don't set GUILD_ID
```

**Behavior:**
- Commands registered globally
- Available in all servers where bot is invited
- May take up to 1 hour to appear in all servers (Discord cache)

## Troubleshooting

### Commands Not Appearing

1. **Check logs** - Look for registration errors
2. **Verify bot permissions** - Ensure `applications.commands` scope is set
3. **Check GUILD_ID** - If set, commands only appear in that guild
4. **Wait for cache** - Global commands may take 1 hour to appear
5. **Restart bot** - Force re-registration

### MongoDB Connection Failed

```
❌ MongoDB Connection Failed
Error: ECONNREFUSED
⚠️  Connection refused. Check if MongoDB is running and accessible.
```

**Solutions:**
- Verify MongoDB URI in `MONGODB_URI` environment variable
- Check MongoDB server is running
- Verify network connectivity
- Check credentials in connection string

### Command Validation Errors

```
❌ Issues Found:
  • commands/mycommand.js
    └─ Missing "data" property (SlashCommandBuilder)
```

**Solutions:**
- Ensure command exports `data` property with SlashCommandBuilder
- Ensure command exports `execute` async function
- Check for syntax errors in command file

## Performance

- **Command Loading**: ~50-100ms for 35 commands
- **Registration**: ~500-1000ms depending on command count
- **Startup Time**: ~2-3 seconds total (including MongoDB connection)

## Production Deployment on Railway

1. Set environment variables in Railway dashboard:
   - `DISCORD_TOKEN`
   - `CLIENT_ID`
   - `MONGODB_URI`

2. Deploy the bot:
   ```bash
   git push origin main
   ```

3. Monitor logs:
   ```bash
   railway logs
   ```

4. Verify commands appear in Discord

## Advanced: Custom Command Directories

To add commands in subdirectories:

```
src/commands/
├── moderation/
│   ├── ban.js
│   ├── kick.js
│   └── warn.js
├── tickets/
│   ├── create.js
│   └── close.js
└── utility/
    ├── help.js
    └── ping.js
```

The loader automatically scans all subdirectories recursively.

## API Reference

### loadCommands(client)

Loads all commands from `/src/commands` directory.

**Returns:**
```javascript
{
  stats: {
    loaded: 35,        // Successfully loaded
    failed: 0,         // Failed to load
    duplicates: 0,     // Duplicate names
    failedCommands: [] // Array of errors
  }
}
```

### registerCommands(client)

Registers loaded commands via Discord REST API.

**Returns:**
```javascript
{
  success: true,
  registered: 35,
  failed: 0,
  errors: []
}
```

### logCommandStats(stats)

Logs command loading statistics to console.

## Support

For issues or questions:
1. Check the logs for error messages
2. Verify environment variables
3. Ensure MongoDB is accessible
4. Check Discord bot permissions
5. Review command file syntax

