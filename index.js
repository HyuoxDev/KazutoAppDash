
const Discord = require("discord.js");
const mongoose = require("mongoose");
const config = require("./config");
const DataBase = require("./database/mongoose");
const Dashboard = require("./dashboard/dashboard");
const { Client, Events, GatewayIntentBits } = require('discord.js');

const client = new Discord.Client({
  ws: {
    intents: [
    /*  "GUILDS",
      "GUILD_MEMBERS",
      "GUILD_MESSAGES" */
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