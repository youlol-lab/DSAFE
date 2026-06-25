const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');
const config = require('../config');

/**
 * Recursively load all command files from the commands directory
 * @param {Client} client - Discord client
 * @returns {Object} { commands: Collection, stats: { loaded, failed, duplicates } }
 */
function loadCommands(client) {
  const commandsDir = path.join(__dirname, '../commands');
  const stats = {
    loaded: 0,
    failed: 0,
    duplicates: 0,
    failedCommands: []
  };

  const commandNames = new Set();

  /**
   * Recursively scan directory for command files
   */
  function scanDirectory(dir) {
    const files = fs.readdirSync(dir, { withFileTypes: true });

    for (const file of files) {
      const fullPath = path.join(dir, file.name);

      // Skip hidden files and directories
      if (file.name.startsWith('.')) continue;

      if (file.isDirectory()) {
        // Recursively scan subdirectories
        scanDirectory(fullPath);
      } else if (file.isFile() && file.name.endsWith('.js') && file.name !== '.gitkeep') {
        try {
          // Clear require cache to ensure fresh load
          delete require.cache[require.resolve(fullPath)];
          const command = require(fullPath);

          // Validate command structure
          if (!command.data) {
            stats.failed++;
            stats.failedCommands.push({
              file: path.relative(commandsDir, fullPath),
              error: 'Missing "data" property (SlashCommandBuilder)'
            });
            continue;
          }

          if (!command.execute || typeof command.execute !== 'function') {
            stats.failed++;
            stats.failedCommands.push({
              file: path.relative(commandsDir, fullPath),
              error: 'Missing or invalid "execute" function'
            });
            continue;
          }

          const commandName = command.data.name;

          if (!commandName) {
            stats.failed++;
            stats.failedCommands.push({
              file: path.relative(commandsDir, fullPath),
              error: 'Command name is empty or undefined'
            });
            continue;
          }

          // Check for duplicates
          if (commandNames.has(commandName)) {
            stats.duplicates++;
            stats.failedCommands.push({
              file: path.relative(commandsDir, fullPath),
              error: `Duplicate command name: "${commandName}" (skipped)`
            });
            continue;
          }

          // Register command
          client.commands.set(commandName, command);
          commandNames.add(commandName);
          stats.loaded++;
        } catch (error) {
          stats.failed++;
          stats.failedCommands.push({
            file: path.relative(commandsDir, fullPath),
            error: error.message
          });
        }
      }
    }
  }

  scanDirectory(commandsDir);

  return { stats };
}

/**
 * Register slash commands globally or to a test guild
 * @param {Client} client - Discord client
 * @returns {Promise<Object>} Registration results
 */
async function registerCommands(client) {
  if (!config.token) {
    throw new Error('DISCORD_TOKEN is required for slash command registration');
  }

  const rest = new REST({ version: '10' }).setToken(config.token);
  const clientId = client.application?.id || config.clientId;

  if (!clientId) {
    throw new Error('CLIENT_ID is required for slash command registration');
  }

  const slashCommands = [];
  const registrationErrors = [];

  // Serialize all commands
  for (const [commandName, command] of client.commands) {
    try {
      if (!command.data.toJSON) {
        registrationErrors.push({
          command: commandName,
          error: 'SlashCommandBuilder does not have toJSON method'
        });
        continue;
      }

      const payload = command.data.toJSON();

      // Validate payload
      if (!payload.name) {
        registrationErrors.push({
          command: commandName,
          error: 'Serialized command has no name'
        });
        continue;
      }

      slashCommands.push(payload);
    } catch (error) {
      registrationErrors.push({
        command: commandName,
        error: error.message
      });
    }
  }

  if (!slashCommands.length) {
    console.warn('⚠️  No slash commands available for registration');
    return {
      success: false,
      registered: 0,
      failed: registrationErrors.length,
      errors: registrationErrors
    };
  }

  try {
    let route;
    let scope;

    // Use test guild if configured (for instant updates during development)
    if (config.guildId) {
      route = Routes.applicationGuildCommands(clientId, config.guildId);
      scope = `guild ${config.guildId}`;
    } else {
      route = Routes.applicationCommands(clientId);
      scope = 'globally';
    }

    // Delete old commands first to prevent conflicts
    try {
      const existingCommands = await rest.get(route);
      const existingNames = new Set(existingCommands.map(cmd => cmd.name));
      const newNames = new Set(slashCommands.map(cmd => cmd.name));

      // Delete commands that no longer exist
      for (const existingCmd of existingCommands) {
        if (!newNames.has(existingCmd.name)) {
          await rest.delete(`${route}/${existingCmd.id}`);
          console.log(`  🗑️  Deleted old command: ${existingCmd.name}`);
        }
      }
    } catch (error) {
      console.warn(`  ⚠️  Could not clean up old commands: ${error.message}`);
    }

    // Register all commands
    const result = await rest.put(route, { body: slashCommands });

    console.log(`\n✅ Slash Command Registration Complete`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📊 Registration Summary:`);
    console.log(`  ✓ Successfully registered: ${result.length} command(s) ${scope}`);
    console.log(`  ✗ Failed to register: ${registrationErrors.length} command(s)`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    if (registrationErrors.length > 0) {
      console.log(`\n❌ Failed Commands:`);
      for (const { command, error } of registrationErrors) {
        console.log(`  • ${command}: ${error}`);
      }
    }

    return {
      success: true,
      registered: result.length,
      failed: registrationErrors.length,
      errors: registrationErrors
    };
  } catch (error) {
    console.error(`\n❌ Slash Command Registration Failed`);
    console.error(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.error(`Error: ${error.message}`);
    console.error(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    if (error.status === 401) {
      console.error(`\n⚠️  Authentication failed. Check your DISCORD_TOKEN.`);
    } else if (error.status === 403) {
      console.error(`\n⚠️  Permission denied. Verify the bot has the "applications.commands" scope.`);
    }

    throw error;
  }
}

/**
 * Log command loading statistics
 * @param {Object} stats - Statistics from loadCommands
 */
function logCommandStats(stats) {
  console.log(`\n📦 Command Loading Summary`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`  ✓ Successfully loaded: ${stats.loaded} command(s)`);
  console.log(`  ✗ Failed to load: ${stats.failed} command(s)`);
  console.log(`  ⚠️  Duplicate names skipped: ${stats.duplicates}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

  if (stats.failedCommands.length > 0) {
    console.log(`\n❌ Issues Found:`);
    for (const { file, error } of stats.failedCommands) {
      console.log(`  • ${file}`);
      console.log(`    └─ ${error}`);
    }
  }
}

module.exports = { loadCommands, registerCommands, logCommandStats };

