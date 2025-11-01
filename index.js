
const Discord = require("discord.js");
const mongoose = require("mongoose");
const config = require("./config");
const DataBase = require("./database/mongoose");
const Dashboard = require("./dashboard/dashboard");
const { Client, Events, GatewayIntentBits } = require('discord.js');
const { Manager } = require('erela.js');

const client = new Discord.Client({
  ws: {
    intents: [
    /*  "GUILDS",
      "GUILD_MEMBERS",
      "GUILD_MESSAGES" */
      'GUILD_VOICE_STATES'
    ]
  }
});
let url = "mongodb+srv://Kazito:3216138289jp@kazito.j5ccd9o.mongodb.net/?retryWrites=true&w=majority&appName=Kazito";
mongoose.connect(url, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Se ha conectado a mongo correctamente')
})

client.config = config;


// Configurar Lavalink Manager
client.manager = new Manager({
  nodes: [
    {
      host: 'lavalink.jirayu.net', // Cambia si Lavalink está en otro servidor
      port: 13592,
      password: 'youshallnotpass',
      retryAmount: 5,
      retryDelay: 3000,
      secure: false
    }
  ],
  send: (id, payload) => {
    const guild = client.guilds.cache.get(id);
    if (guild) guild.shard.send(payload);
  }
});

// ==================== EVENTOS DE LAVALINK ====================

client.manager.on('nodeConnect', node => {
  console.log(`✅ Lavalink node "${node.options.identifier}" conectado`);
});

client.manager.on('nodeError', (node, error) => {
  console.error(`❌ Error en Lavalink node "${node.options.identifier}":`, error.message);
});

client.manager.on('nodeReconnect', node => {
  console.log(`🔄 Reconectando Lavalink node "${node.options.identifier}"`);
});

client.manager.on('trackStart', (player, track) => {
  console.log(`🎵 Reproduciendo: ${track.title} en guild ${player.guild}`);
  
});

client.manager.on('trackEnd', (player, track) => {
  console.log(`✅ Canción finalizada: ${track.title}`);
});

client.manager.on('queueEnd', player => {
  console.log(`⏹️ Cola terminada en guild ${player.guild}`);
  
  const channel = client.channels.cache.get(player.textChannel);
  if (channel) {
    const embed = new Discord.MessageEmbed()
      .setColor('#5865F2')
      .setDescription('⏹️ La cola ha terminado. Usa `!play` para reproducir más música.')
      .setFooter('Kazuto Music Player')
      .setTimestamp();
    
    channel.send(embed);
  }
  
  // Opcional: Destruir player después de 2 minutos de inactividad
  setTimeout(() => {
    if (player && !player.playing && player.state === 'CONNECTED') {
      player.destroy();
    }
  }, 120000);
});

client.manager.on('playerMove', (player, oldChannel, newChannel) => {
  console.log(`🔄 Player movido de ${oldChannel} a ${newChannel}`);
  player.voiceChannel = newChannel;
  if (player.paused) return;
});

client.manager.on('playerDisconnect', player => {
  console.log(`🔌 Player desconectado en guild ${player.guild}`);
});

client.manager.on('socketClosed', (player, payload) => {
  console.log(`🔌 Socket cerrado en guild ${player.guild}: ${payload.reason} (Code: ${payload.code})`);
});

// ==================== EVENTOS DEL BOT ====================

// IMPORTANTE: Reenviar eventos de voz a Lavalink (Discord.js v12)
client.on('raw', d => {
  if (client.manager) {
    client.manager.updateVoiceState(d);
  }
});

// ==================== HELPER FUNCTIONS ====================

function formatDuration(ms) {
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor(ms / (1000 * 60 * 60));
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}


client.on("ready", async () => {
  /*console.log("Fetching members...");

  for (const [id, guild] of client.guilds.cache) {
    await guild.members.fetch();
  }

  console.log("Fetched members."); 

  console.log(`Bot is ready. (${client.guilds.cache.size} Guilds - ${client.channels.cache.size} Channels - ${client.users.cache.size} Users)`);*/
  console.log(`${client.user.username} esta listo en la dashboard`)
  Dashboard(client);
});

client.login("ODI0NjkzMTY4MDAyOTU3MzE0.GcDabV.uWlIejr9BF_NvRWROO1hRLAL7BuGR9m3zHQkqM");

//TOKEN = NzM5MjMxNjYwNzIxMDQ1NTI0.GRgr-S.cILPweNtyJEdeuEaki8XIk_eEGa4SHYHDer9HQ