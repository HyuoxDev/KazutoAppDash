module.exports = {
  nodes: [
    {
      host: 'lavalink.jirayu.net', // Cambia si Lavalink está en otro servidor
      port: 13592,
      password: 'youshallnotpass', // Debe coincidir con application.yml
      retryAmount: 5,
      retryDelay: 3000,
      secure: false
    }
  ],
  options: {
    clientName: 'Kazuto',
    defaultSearchPlatform: 'youtube',
    restTimeout: 10000,
    moveOnDisconnect: false,
    resumeKey: 'KazutoResume',
    resumeTimeout: 60,
    useUnresolvedData: true,
    send: (id, payload) => {
      const guild = client.guilds.cache.get(id);
      if (guild) guild.shard.send(payload);
    }
  }
};
