require('dotenv').config();
const { Client, Collection, GatewayIntentBits, Partials, ActivityType } = require('discord.js');
const { connectDB, disconnectDB } = require('./database/connection');
const { loadCommands, registerCommands, logCommandStats } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const { validateConfig } = require('./config');

const { config, errors } = validateConfig();

if (errors.length) {
  console.error('❌ Configuration Validation Failed');
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  for (const error of errors) {
    console.error(`  • ${error}`);
  }
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  process.exit(1);
}

process.on('uncaughtException', error => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', error => {
  console.error('❌ Unhandled Rejection:', error);
  process.exit(1);
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildBans,
    GatewayIntentBits.GuildWebhooks
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User, Partials.GuildMember]
});

client.commands = new Collection();
client.cooldowns = new Map();
client.securityState = {
  raidMode: false,
  lockdownActive: false,
  joinFlood: new Map(),
  mentionSpam: new Map(),
  recentBans: []
};

// Flag to prevent multiple command registrations
let commandsRegistered = false;

(async () => {
  try {
    console.log('🚀 Starting ELIJAHSEC Bot...');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // Connect to MongoDB BEFORE logging in
    console.log('\n📦 Step 1: Database Connection');
    const dbConnected = await connectDB();
    client.dbConnected = dbConnected;

    // Load commands from disk
    console.log('\n📦 Step 2: Loading Commands');
    const { stats } = loadCommands(client);
    logCommandStats(stats);

    // Load event handlers
    console.log('\n📦 Step 3: Loading Events');
    loadEvents(client);
    console.log('  ✓ Event handlers loaded');

    // Set up error handlers
    client.on('error', error => console.error('❌ Discord Client Error:', error));
    client.on('warn', warning => console.warn('⚠️  Discord Warning:', warning));

    // Login to Discord
    console.log('\n📦 Step 4: Logging into Discord');
    await client.login(config.token);
    console.log('  ✓ Logged in successfully');

    // Fetch application info
    await client.application.fetch();

    // Register slash commands (only once)
    if (!commandsRegistered) {
      console.log('\n📦 Step 5: Registering Slash Commands');
      await registerCommands(client);
      commandsRegistered = true;
    }

    // Set bot activity
    client.user.setActivity({ name: 'ELIJAHSEC • Live Security', type: ActivityType.Watching });

    console.log('\n✅ ELIJAHSEC is Online');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`   Bot: ${client.user.tag}`);
    console.log(`   Database: ${dbConnected ? '✅ Connected' : '⚠️  Offline'}`);
    console.log(`   Commands: ${client.commands.size} loaded`);
    console.log(`   Scope: ${config.guildId ? `Test Guild (${config.guildId})` : 'Global'}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  } catch (error) {
    console.error('\n❌ Failed to Start ELIJAHSEC');
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error(`Error: ${error.message}`);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    await disconnectDB();
    process.exit(1);
  }
})();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await disconnectDB();
  process.exit(0);
});

