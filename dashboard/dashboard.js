const { Permissions, WebhookClient, MessageEmbed } = require("discord.js")
const moment = require('moment')
const { mem, cpu, os } = require('node-os-utils');
var metrics = require('datadog-metrics');
const url = require("url");
const axios = require('axios');
const path = require("path");
const express = require("express");
const flash = require("express-flash");
const passport = require("passport");
const session = require("express-session");
const Strategy = require("passport-discord").Strategy;
const config = require("../config");
const voucher_codes = require("voucher-code-generator");
const ejs = require("ejs");
const helmet = require('helmet');
const Transaction = require('../database/schemas/Transaction');
const paypal = require('@paypal/checkout-server-sdk');
const bodyParser = require("body-parser");
const Discord = require("discord.js");
const fetch = require("node-fetch")
const fs = require("fs");;
const GuildSettings = require("../database/schemas/GuildSchema");
const MusicPanel = require('../database/schemas/MusicPanel');
const Blacklist = require("../database/schemas/Blacklist");
const PlayerSettings = require("../database/schemas/PlayerSchema");
const Ticket = require("../database/schemas/Chat");
const User = require("../database/schemas/User");
const Levels = require("../database/schemas/Levels");
const Level = require("../database/schemas/Levels");
const Playlist = require("../database/schemas/Playlist")
const Chat = require("../database/schemas/Chat")
const Code = require("../database/schemas/Code");
const Postulacion = require("../database/schemas/Post");
const app = express();
const MemoryStore = require("memorystore")(session);
const languageMiddleware = require('../middleware/language');

module.exports = async (client) => {

  const dataDir = path.resolve(`${process.cwd()}${path.sep}/dashboard/pagina`); 
  const templateDir = path.resolve(`${dataDir}${path.sep}views`); 


  passport.serializeUser((user, done) => done(null, user));
  passport.deserializeUser((obj, done) => done(null, obj));


  var callbackUrl;
  var domain;
  
  try {
    const domainUrl = new URL(config.domain);
    domain = {
      host: domainUrl.hostname,
      protocol: domainUrl.protocol
    };
  } catch (e) {
    console.log(e);
    throw new TypeError("Invalid domain specific in the config file.");
  }
  
  if (config.usingCustomDomain) {
    callbackUrl =  `${domain.protocol}//${domain.host}/callback`
  } else {
    callbackUrl = `${domain.protocol}//${domain.host}${config.port == 80 ? "" : `:${config.port}`}/callback`;
  }
  

  console.log(`Dashboard lista:\n${callbackUrl}`);

passport.use(new Strategy({
  clientID: config.id,
  clientSecret: config.clientSecret,
  callbackURL: callbackUrl,
  scope: ["identify", "guilds"]
}, (accessToken, refreshToken, profile, done) => {
  // Guarda el token para usar /users/@me/guilds
  profile.oauthAccessToken = accessToken;
  profile.oauthRefreshToken = refreshToken;
  process.nextTick(() => done(null, profile));
}));


  app.use(session({
    store: new MemoryStore({ checkPeriod: 86400000 }),
    secret: "#@%#&^$^$%@$^$&%#$%@#$%$^%&$%^#$%@#$%#E%#%@$FEErfgr3g#%GT%536c53cc6%5%tv%4y4hrgrggrgrgf4n",
    resave: true,
    saveUninitialized: true,
  }));

  app.use(passport.initialize());
  app.use(passport.session());
  
  app.use(flash());
  app.use((req, res, next) => {
    const lang = req.acceptsLanguages('es', 'en') || 'en'; // Detecta el idioma del cliente.
    res.locals.messages = req.flash();
    req.language = lang; // Configura el idioma en el objeto `req`.
    next();
});
  app.locals.domain = "https://kazutobot.xyz/";

  app.engine("html", ejs.renderFile);
  app.set("view engine", "html");

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.urlencoded({ extended: false }));

app.use(bodyParser.json());
app.disable('x-powered-by');

  app.use("/", express.static(path.resolve(`${dataDir}${path.sep}assets`)));

  const renderTemplate = (res, req, template, data = {}) => {
    const baseData = {
      bot: client,
      path: req.path,
      user: req.isAuthenticated() ? req.user : null
    };
    res.render(path.resolve(`${templateDir}${path.sep}${template}`), Object.assign(baseData, data));
  };
const checkAuth = (req, res, next) => {
  if (req.isAuthenticated()) return next();

  // Guardar la URL anterior correctamente
  req.session.backURL = req.originalUrl || req.url;
  res.redirect("/login");
};

// Ruta de login principal
app.get("/login", (req, res, next) => {
  // Configuración del backURL
  if (!req.session.backURL && req.headers.referer) {
    const parsed = url.parse(req.headers.referer);
    if (parsed.hostname === app.locals.domain) {
      req.session.backURL = parsed.path;
    }
  }
  req.session.backURL = req.session.backURL || "/";
  next();
}, passport.authenticate("discord"));

// Callback para el login principal
app.get("/callback", passport.authenticate("discord", { failureRedirect: "/" }), (req, res) => {
  // Redirigir al backURL guardado o a la raíz
  const redirectURL = req.session.backURL || "/";
  req.session.backURL = null;
  res.redirect(redirectURL);
});



app.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err); // Manejo del error si logout falla
    }
    req.session.destroy(() => {
      res.redirect("/"); // Redirige al usuario después de destruir la sesión
    });
  });
});

app.use(languageMiddleware);
app.get('/', (req, res) => {
  res.redirect('/es'); // Siempre redirige primero
});

// En tu archivo principal de rutas (donde está app.get("/:lang"))



// Ruta para obtener leaderboard de niveles
app.get("/api/leaderboard/levels", async (req, res) => {
  try {
    const topUsers = await Level.find()
      .sort({ level: -1, xp: -1 })
      .limit(10)
      .select('userId level xp -_id');
    
    res.json({ success: true, data: topUsers });
  } catch (error) {
    console.error("Error fetching level leaderboard:", error);
    res.status(500).json({ success: false, error: "Error al obtener el leaderboard" });
  }
});

// Ruta para obtener leaderboard de reputación
app.get("/api/leaderboard/reputation", async (req, res) => {
  try {
    const topUsers = await Level.find({ reputation: { $exists: true, $ne: 0 } })
      .sort({ reputation: -1 })
      .limit(10)
      .select('userId reputation -_id');
    
    res.json({ success: true, data: topUsers });
  } catch (error) {
    console.error("Error fetching reputation leaderboard:", error);
    res.status(500).json({ success: false, error: "Error al obtener el leaderboard" });
  }
});

// Ruta para obtener info de usuario de Discord
app.get("/api/user/:userId", async (req, res) => {
  try {
    const user = await client.users.fetch(req.params.userId).catch(() => null);
    if (!user) {
      return res.json({ success: false, error: "Usuario no encontrado" });
    }
    res.json({
      success: true,
      data: {
        username: user.username,
        avatar: user.displayAvatarURL({ format: 'png', size: 128 })
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: "Error al obtener usuario" });
  }
});

// Ruta principal (ya existente, sin cambios)
app.get("/:lang", (req, res) => {
  const language = req.params.lang || 'en';
  renderTemplate(res, req, "inicio.ejs", {req, translations: req.translations });
});

  
    app.get("/:lang/informacion", (req, res) => {
    renderTemplate(res, req, "informacion.ejs", {req, translations: req.translations });
  });
  app.get("/:lang/comandos", (req, res) => {
  renderTemplate(res, req, "comandos.ejs", {req, translations: req.translations });
  });
// Configuración de servidores patrocinadores
const sponsors = [
    {
        id: '1', 
        guildId: '1093603257802293299', // Reemplaza con el ID real del servidor
        name: 'Kazuto App Studios',
        description: 'Servidor de soporte Oficial de Kazuto',
        website: 'https://kazuto.app/',
        type: 'gold' // gold, silver, bronze
    },
    {
        id: '2',
        guildId: '1322790756079112192',
        name: 'Snowclik',
        description: 'Servidor Oficial del Creador de contenido Snowclik',
        website: 'https://ko-fi.com/snowclik/shop',
        type: 'silver'
    }
    // Agrega más patrocinadores aquí
];

// Función para obtener información del servidor de Discord
async function getDiscordServerInfo(guildId) {
    try {
        // Primero intenta con el bot
        const guild = client.guilds.cache.get(guildId);
        
        if (guild) {
            return {
                id: guild.id,
                name: guild.name,
                members: guild.memberCount || 0,
                presence_count: guild.members.cache.filter(m => m.presence?.status !== 'offline').size || 0,
                instant_invite: null,
                iconUrl: guild.iconURL({ dynamic: true, size: 256 }) || 'https://cdn.discordapp.com/embed/avatars/0.png'
            };
        }
        
        // Si no está en el servidor, intenta obtener info del widget
        const widgetResponse = await axios.get(
            `https://discord.com/api/guilds/${guildId}/widget.json`,
            { timeout: 5000 }
        );
        
        // Intenta obtener el icono desde el endpoint público
        let iconUrl = 'https://cdn.discordapp.com/embed/avatars/0.png';
        
        // El widget devuelve el hash del icono
        if (widgetResponse.data.icon) {
            // Determina si es animado (comienza con a_)
            const extension = widgetResponse.data.icon.startsWith('a_') ? 'gif' : 'png';
            iconUrl = `https://cdn.discordapp.com/icons/${guildId}/${widgetResponse.data.icon}.${extension}?size=256`;
        }
        
        return {
            id: widgetResponse.data.id,
            name: widgetResponse.data.name,
            members: widgetResponse.data.members ? widgetResponse.data.members.length : 0,
            presence_count: widgetResponse.data.presence_count || 0,
            instant_invite: widgetResponse.data.instant_invite,
            iconUrl: iconUrl
        };
        
    } catch (error) {
        console.error(`Error al obtener info del servidor ${guildId}:`, error.message);
        
        // Fallback: devolver datos básicos
        return {
            id: guildId,
            name: 'Servidor Discord',
            members: 0,
            presence_count: 0,
            instant_invite: null,
            iconUrl: 'https://cdn.discordapp.com/embed/avatars/0.png'
        };
    }
}

// Ruta de patrocinadores
app.get("/:lang/sponsors", async (req, res) => {
    try {
        // Obtener información de todos los servidores patrocinadores
        const sponsorsWithInfo = await Promise.all(
            sponsors.map(async (sponsor) => {
                const discordInfo = await getDiscordServerInfo(sponsor.guildId);
                return {
                    ...sponsor,
                    discord: discordInfo
                };
            })
        );

        renderTemplate(res, req, "sponsors.ejs", {
            req, 
            translations: req.translations,
            sponsors: sponsorsWithInfo
        });
    } catch (error) {
        console.error('Error en página de patrocinadores:', error);
        res.status(500);
        renderTemplate(res, req, "error.ejs", {
            req,
            translations: req.translations,
            error: 'Error al cargar los patrocinadores'
        });
    }
});
  app.get("/:lang/politica", (req, res) => {
  renderTemplate(res, req, "privacy.ejs", {req, translations: req.translations });
  });
  app.get("/:lang/branding", (req, res) => {
  renderTemplate(res, req, "brand.ejs", {req, translations: req.translations });
  });
  app.get("/:lang/tos", (req, res) => {
  renderTemplate(res, req, "tos.ejs", {req, translations: req.translations });
  });
    app.get("/:lang/recursos", (req, res) => {
  renderTemplate(res, req, "recursos.ejs", {req, translations: req.translations });
  });
    app.get("/:lang/premium", (req, res) => {
  renderTemplate(res, req, "premium.ejs", {req, translations: req.translations });
  });
app.get('/:lang/gift/:code', async (req, res) => {
  const code = await Code.findOne({ code: req.params.code });
      
  // Si el código no existe, redirigir a una página de error
  if (!code) {
    return res.render(path.resolve(`${templateDir}${path.sep}/redeemCode.ejs`), { 
      res, 
      req, 
      translations: req.translations, 
      error: true, 
      message: 'El código ha expirado o ya ha sido reclamado.', 
      user: req.user 
    });
  }
      
  // Si el código existe, mostrar la página de canje
  renderTemplate(res, req, 'redeemCode.ejs', { 
    req,
    translations: req.translations, 
    error: false, 
    code: code, 
    user: req.user 
  });
});
app.get('/:lang/user/:userId/settings', checkAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const playerSettings = await PlayerSettings.findOne({ userId });
    
    // Si no existen configuraciones, crear configuración por defecto
    if (!playerSettings) {
      const defaultButtons = [
        { id: 'play', position: 1, visible: true },
        { id: 'pause', position: 2, visible: true },
        { id: 'skip', position: 3, visible: true },
        { id: 'previous', position: 4, visible: true },
        { id: 'shuffle', position: 5, visible: true },
        { id: 'repeat', position: 6, visible: true },
        { id: 'volume', position: 7, visible: true }
      ];
      
      await PlayerSettings.create({
        userId,
        buttons: defaultButtons
      });
      
    return renderTemplate(res, req, 'playerSettings.ejs', {
      req,
      translations: req.translations,
        buttons: defaultButtons,
        lang: req.params.lang
      });
    }
    
    // Si existen configuraciones, enviarlas a la vista
    return renderTemplate(res, req, 'playerSettings.ejs', {
      req,
      translations: req.translations,
      user: req.user,
      buttons: playerSettings.buttons,
      lang: req.params.lang
    });
    
  } catch (error) {
    console.error('Error loading settings:', error);
    return res.status(500).render('error', {
      message: 'Error al cargar la configuración',
      lang: req.params.lang
    });
  }
});

// Ruta para guardar las configuraciones
app.post('/:lang/user/:userId/settings', checkAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { buttons } = req.body;
    
    await PlayerSettings.findOneAndUpdate(
      { userId },
      { buttons },
      { upsert: true, new: true }
    );
    
    return res.json({ success: true });
  } catch (error) {
    console.error('Error saving settings:', error);
    return res.status(500).json({ success: false, error: 'Error al guardar la configuración' });
  }
});
app.get('/:lang/profile/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const lang = req.params.lang || 'es';
    
    if (!userId || userId.length < 10) {
      return renderTemplate(res, req, '404.ejs', { 
        req,
        error: 'ID de usuario inválido',
        user: req.user || null,
        translations: req.translations
      });
    }
    
    const userData = await User.findOne({ Id: userId });
    
    if (!userData) {
      return renderTemplate(res, req, '404.ejs', { 
        req,
        error: 'Usuario no encontrado',
        user: req.user || null,
        translations: req.translations
      });
    }
    
    // Obtener usuario de Discord
    let discordUser = null;
    try {
      discordUser = await client.users.fetch(userId);
    } catch (error) {
      console.error('Error al obtener usuario de Discord:', error);
    }
    
    // CORREGIDO: Solo UserId (no UserID)
    const userPlaylist = await Playlist.findOne({ UserId: userId });
    const usuarioName = discordUser?.username || userPlaylist?.Username || userData.Username || 'Usuario';
    
    const userAvatar = discordUser 
      ? discordUser.displayAvatarURL({ format: 'png', size: 512 })
      : (userData.avatar || '/files/kazutoicon.png');
    
    const userLevel = await Levels.findOne({ userId }) || { 
      level: 1, 
      xp: 0, 
      userId,
      reputation: 0 
    };
    
    // CALCULAR RANKING POR NIVEL
    const allUsers = await Levels.find().sort({ level: -1, xp: -1 });
    const userRank = allUsers.findIndex(u => u.userId === userId) + 1;
    const totalUsers = allUsers.length;
    
    // CALCULAR RANKING POR REPUTACIÓN
    const allUsersRep = await Levels.find({ reputation: { $exists: true, $ne: 0 } }).sort({ reputation: -1 });
    const userRepRank = allUsersRep.findIndex(u => u.userId === userId) + 1;
    const totalUsersRep = allUsersRep.length;
    
    const isLoggedIn = req.user ? true : false;
    const isOwnProfile = isLoggedIn && req.user.id === userId;
    
    // CORREGIDO: Solo UserId y filtro de privacidad mejorado
    const query = { UserId: userId };
    
    if (!isOwnProfile) {
      query.Privacy = "Publica"; // Solo públicas para otros usuarios
    }
    
    const page = parseInt(req.query.page) || 1;
    const limit = 15;
    const skip = (page - 1) * limit;
    
    // Debug: Ver qué query se está ejecutando
    console.log('Query de playlists:', JSON.stringify(query));
    
    const playlists = await Playlist.find(query)
      .sort({ CreatedOn: -1 })
      .skip(skip)
      .limit(limit);
    
    console.log(`Encontradas ${playlists.length} playlists para usuario ${userId}`);
    
    const totalPlaylists = await Playlist.countDocuments(query);
    const totalPages = Math.ceil(totalPlaylists / limit);
    
    const premiumPlan = userData.isPremium ? (userData.premium?.plan || 'Premium') : 'Gratuito';
    
    renderTemplate(res, req, 'userprofile.ejs', {
      req,
      translations: req.translations, 
      user: req.user || null,
      userData,
      usuarioName,
      userAvatar,
      userLevel,
      userRank,
      totalUsers,
      userRepRank: userRepRank || null,
      totalUsersRep,
      playlists,
      isOwnProfile,
      premiumPlan,
      pagination: {
        currentPage: page,
        totalPages,
        totalPlaylists
      }
    });
    
  } catch (error) {
    console.error('Error al obtener perfil de usuario:', error);
    renderTemplate(res, req, '404.ejs', { 
      req,
      error: 'Error al cargar el perfil. Por favor, intenta de nuevo más tarde.',
      user: req.user || null,
      translations: req.translations || {}
    });
  }
});
// Ruta POST para dar/quitar reputación desde el perfil
app.post('/api/reputation', async (req, res) => {
  try {
    // Verificar que el usuario esté autenticado
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Debes iniciar sesión para votar' 
      });
    }

    const { targetUserId, action, reason } = req.body;

    // Validaciones
    if (!targetUserId || !action) {
      return res.status(400).json({ 
        success: false, 
        error: 'Datos incompletos' 
      });
    }

    if (targetUserId === req.user.id) {
      return res.status(400).json({ 
        success: false, 
        error: 'No puedes darte reputación a ti mismo' 
      });
    }

    const COOLDOWN_TIME = 12 * 60 * 60 * 1000; // 12 horas

    // Obtener datos del votante
    let giverData = await Levels.findOne({ userId: req.user.id });
    if (!giverData) {
      giverData = await Levels.create({ userId: req.user.id });
    }

    // Verificar cooldown
    const cooldowns = giverData.reputationCooldowns || new Map();
    const lastVote = cooldowns.get(targetUserId);
    const now = Date.now();

    if (lastVote && (now - lastVote) < COOLDOWN_TIME) {
      const timeLeft = COOLDOWN_TIME - (now - lastVote);
      const hoursLeft = Math.floor(timeLeft / (60 * 60 * 1000));
      const minutesLeft = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
      
      return res.status(429).json({ 
        success: false, 
        error: `Debes esperar ${hoursLeft}h ${minutesLeft}m antes de votar a este usuario de nuevo` 
      });
    }

    // Aplicar cambio de reputación
    const amount = action === 'plus' ? 1 : -1;

    // Actualizar receptor
    const updatedTarget = await Levels.findOneAndUpdate(
      { userId: targetUserId },
      {
        $inc: { reputation: amount },
        $push: {
          reputationHistory: {
            fromUserId: req.user.id,
            amount: amount,
            reason: reason || 'Sin razón especificada',
            timestamp: new Date()
          }
        }
      },
      { new: true, upsert: true }
    );

    // Actualizar cooldown del votante
    await Levels.findOneAndUpdate(
      { userId: req.user.id },
      {
        $set: { [`reputationCooldowns.${targetUserId}`]: now }
      },
      { upsert: true }
    );

    res.json({ 
      success: true, 
      newReputation: updatedTarget.reputation,
      message: `Reputación ${action === 'plus' ? 'aumentada' : 'disminuida'} exitosamente`
    });

  } catch (error) {
    console.error('Error en API de reputación:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error al procesar la reputación' 
    });
  }
});



const { Buffer } = require('buffer');

// Función para codificar la información de la pista en el formato que Lavalink espera
function encodeTrack(track) {
    // Esta es una versión simplificada. En un entorno real, deberías usar la biblioteca oficial de Lavalink para la codificación
    const trackInfo = {
        title: track.title || 'Sin título',
        author: track.author || 'Desconocido',
        length: track.duration || 0,
        identifier: track.identifier || (track.uri ? track.uri.split('/').pop() : 'unknown'),
        isStream: track.isStream || false,
        uri: track.uri,
        sourceName: track.sourceName || (track.uri && track.uri.includes('youtube') ? 'youtube' : 'unknown')
    };
    
    // Convertir la información a JSON y luego a base64
    const trackJson = JSON.stringify(trackInfo);
    return Buffer.from(trackJson).toString('base64');
}

// Ruta para obtener una playlist por ID
app.get('/:lang/playlist/:playlistId', async (req, res) => {
    try {
        const playlistId = req.params.playlistId;
        
        // Buscar la playlist en la base de datos
        const playlist = await Playlist.findOne({ ID: playlistId });
        
        // Verificar si la playlist existe
        if (!playlist) {
            return res.status(404).json({ 
                success: false, 
                message: 'Playlist no encontrada' 
            });
        }
        
        // Verificar si la playlist es pública
        if (playlist.Privacy !== 'Publica') {
            return res.status(403).json({ 
                success: false, 
                message: 'Esta playlist es privada' 
            });
        }
        
        // Preparar el formato para Lavalink
        const tracks = playlist.Playlist.map(track => {
            const encoded = encodeTrack(track);
            
            return {
                encoded: encoded,
                info: {
                    identifier: track.identifier || (track.uri ? track.uri.split('/').pop() : 'unknown'),
                    isSeekable: true,
                    author: track.author || 'Desconocido',
                    length: track.duration || 0,
                    isStream: track.isStream || false,
                    position: 0,
                    title: track.title || 'Sin título',
                    uri: track.uri,
                    artworkUrl: track.artworkUrl || '',
                    isrc: null,
                    sourceName: track.sourceName || (track.uri && track.uri.includes('youtube') ? 'youtube' : 'unknown')
                },
                pluginInfo: {}
            };
        });
        
        // Formato final para Lavalink
        const response = {
            loadType: "PLAYLIST_LOADED",
            playlistInfo: {
                name: playlist.PlaylistName,
                selectedTrack: 0
            },
            tracks: tracks
        };
        
        return res.json(response);
        
    } catch (error) {
        console.error('Error al obtener playlist:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Error interno del servidor' 
        });
    }
});

// Ruta para obtener playlists con paginación (API)
app.get("/:lang/profile/:userId/playlists", async (req, res) => {
    const userId = req.params.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = 15;
    const skip = (page - 1) * limit;
    
    try {
        // Si la petición espera JSON (AJAX)
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
            const user = req.user;
            const isOwnProfile = user && user.id === userId;
            
            // CORREGIDO: Solo UserId
            const query = { UserId: userId };
            
            if (!isOwnProfile) {
                query.Privacy = "Publica"; // Solo públicas
            }
            
            console.log('Query AJAX playlists:', JSON.stringify(query));
            
            const playlists = await Playlist.find(query)
                .sort({ CreatedOn: -1 })
                .skip(skip)
                .limit(limit)
                .lean();
            
            console.log(`AJAX: Encontradas ${playlists.length} playlists`);
            
            const totalPlaylists = await Playlist.countDocuments(query);
            
            return res.json({
                success: true,
                playlists: playlists,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(totalPlaylists / limit),
                    totalPlaylists: totalPlaylists,
                    limit: limit
                }
            });
        }
        
        // Si no, redirigir a la página de perfil
        res.redirect(`/${req.params.lang}/profile/${userId}`);
        
    } catch (error) {
        console.error('Error al obtener playlists:', error);
        res.status(500).json({
            success: false,
            error: 'Error al cargar las playlists'
        });
    }
});


app.post('/:lang/gift/:code/redeem', async (req, res) => {
  try {
    const codeInput = req.params.code;
    const code = await Code.findOne({ code: codeInput });
        
    if (!code) {
      return res.json({ 
        success: false, 
        message: 'El código ha expirado o ya ha sido reclamado.'
      });
    }

    const { plan, duration } = code;

    const durationMap = {
      minutely: 60 * 1000,
      daily: 24 * 60 * 60 * 1000,
      weekly: 7 * 24 * 60 * 60 * 1000,
      monthly: 30 * 24 * 60 * 60 * 1000,
      yearly: 365 * 24 * 60 * 60 * 1000,
      lifetime: Infinity,
    };

    const addedTime = durationMap[duration];
    if (!addedTime && addedTime !== Infinity) {
      return res.json({ 
        success: false, 
        message: 'La duración del código especificado es inválida.'
      });
    }

    // Buscar o crear el usuario
    let user = await User.findOne({ Id: req.user.id });
    if (!user) {
      user = new User({
        Id: req.user.id,
        isPremium: false,
        premium: { 
          pendingPlans: [],
          redeemedBy: [],
          redeemedAt: null,
          expiresAt: null,
          plan: null
        }
      });
    }

    // Asegurarse de que pendingPlans esté inicializado
    if (!user.premium || !Array.isArray(user.premium.pendingPlans)) {
      user.premium = {
        ...user.premium,
        pendingPlans: []
      };
    }

    const currentTime = Date.now();
    let message = '';
    
    // Aplicar la lógica para canjear el código
    if (!user.isPremium) {
      // Si no tiene premium activo, activar el plan inmediatamente
      user.isPremium = true;
      user.premium.redeemedBy = [req.user.id];
      user.premium.redeemedAt = currentTime;
      user.premium.expiresAt = addedTime === Infinity ? Infinity : currentTime + addedTime;
      user.premium.plan = plan;
      message = `¡Has activado el plan ${plan}!`;
    } else {
      // Si ya tiene un plan activo
      if (user.premium.plan === plan) {
        // Si es el mismo plan, extender la duración
        if (user.premium.expiresAt !== Infinity) {
          user.premium.expiresAt += addedTime;
        }
        user.premium.redeemedBy.push(req.user.id);
        message = `¡Has extendido tu plan ${plan} actual!`;
      } else {
        // Si es un plan diferente, agregarlo a pendientes
        const pendingPlan = {
          plan,
          duration: addedTime,
          redeemedAt: currentTime,
          redeemedBy: [req.user.id]
        };
        
        user.premium.pendingPlans.push(pendingPlan);
        message = `Actualmente tienes activo el plan ${user.premium.plan}. El plan ${plan} se ha añadido a tus planes pendientes y se activará cuando expire tu plan actual.`;
      }
    }

    await user.save();
    await Code.deleteOne({ code: codeInput }); // Asegúrate de eliminar el código correcto

    res.json({ 
      success: true, 
      message: message,
      plan: plan,
      duration: duration,
      expiresAt: user.premium.expiresAt === Infinity ? 'Nunca' : new Date(user.premium.expiresAt).toISOString(),
      pendingPlans: user.premium.pendingPlans.length
    });
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ 
      success: false, 
      message: 'Ha ocurrido un error al procesar tu solicitud.'
    });
  }
});

const MANAGE_GUILD_BIT = 0x20;

function hasManageGuildBit(permInteger) {
  try {
    if (permInteger === undefined || permInteger === null) return false;
    const n = typeof permInteger === 'string' ? BigInt(permInteger) : BigInt(permInteger);
    return (n & BigInt(MANAGE_GUILD_BIT)) !== 0n;
  } catch {
    return false;
  }
}

async function fetchUserGuildsFromOAuth(req) {
  const accessToken = req.user?.oauthAccessToken;
  if (!accessToken) return [];
  const resp = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { Authorization: `Bearer ${accessToken}` }
  }).catch(() => null);
  if (!resp || !resp.ok) return [];
  const items = await resp.json();
  return Array.isArray(items) ? items : [];
}

app.get('/:lang/dashboard', checkAuth, async (req, res) => {
  try {
    // Verificación rápida de token
    if (!req.user?.oauthAccessToken) {
      return renderTemplate(res, req, '/config/dashboard.ejs', {
        req,
        translations: req.translations,
        perms: null,
        guilds: [] // mostrará empty state
      });
    }

    const rawGuilds = await fetchUserGuildsFromOAuth(req);
    const manageableGuilds = [];

    for (const g of rawGuilds) {
      if (!hasManageGuildBit(g.permissions)) continue;
      const hasBot = client.guilds.cache.has(g.id);
      manageableGuilds.push({
        id: g.id,
        name: g.name,
        iconURL: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128` : 'https://cdn.discordapp.com/embed/avatars/0.png',
        hasBot
      });
    }

    manageableGuilds.sort((a, b) => Number(b.hasBot) - Number(a.hasBot) || a.name.localeCompare(b.name));

    return renderTemplate(res, req, '/config/dashboard.ejs', {
      req,
      translations: req.translations,
      perms: null,
      guilds: manageableGuilds
    });
  } catch (err) {
    console.error('Error /dashboard:', err);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: 'No se pudieron cargar tus servidores'
    });
  }
});

// HELPERS para icon
function buildGuildIconURL(gid, iconHash) {
  if (!iconHash) return 'https://cdn.discordapp.com/embed/avatars/0.png';
  const ext = iconHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/icons/${gid}/${iconHash}.${ext}?size=128`;
}


function hasManageGuildBit(permInteger) {
  try {
    if (permInteger === undefined || permInteger === null) return false;
    const n = typeof permInteger === 'string' ? BigInt(permInteger) : BigInt(permInteger);
    return (n & BigInt(MANAGE_GUILD_BIT)) !== 0n;
  } catch {
    return false;
  }
}

async function fetchUserGuildsFromOAuth(req) {
  const accessToken = req.user?.oauthAccessToken;
  if (!accessToken) return [];
  
  const resp = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  }).catch(() => null);
  
  if (!resp || !resp.ok) return [];
  const items = await resp.json();
  return Array.isArray(items) ? items : [];
}

// MIDDLEWARE CORREGIDO - ensureGuildManage
async function ensureGuildManage(req, res, next) {
  const guildId = req.params.guildId;
  
  try {
    const accessToken = req.user?.oauthAccessToken;
    
    // Inicializar variables
    req.oauthGuild = null;
    req.hasBot = false;
    req.guild = client.guilds.cache.get(guildId) || null;
    
    if (req.guild) {
      req.hasBot = true;
    }
    
    // CRÍTICO: Validar permisos del usuario vía OAuth
    if (accessToken) {
      const resp = await fetch('https://discord.com/api/users/@me/guilds', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      }).catch(() => null);
      
      if (resp && resp.ok) {
        const userGuilds = await resp.json().catch(() => []);
        
        if (Array.isArray(userGuilds)) {
          const target = userGuilds.find(g => g.id === guildId) || null;
          
          if (target) {
            req.oauthGuild = {
              id: target.id,
              name: target.name,
              icon: target.icon // hash
            };
            
            // VALIDACIÓN DE PERMISOS - BLOQUEAR SI NO TIENE MANAGE SERVER
            if (!hasManageGuildBit(target.permissions)) {
              console.error(`❌ Usuario ${req.user.id} sin permisos en guild ${guildId}`);
              return renderTemplate(res, req, 'error.ejs', {
                req,
                translations: req.translations,
                error: '⛔ No tienes permisos de "Gestionar Servidor" en este servidor.'
              });
            }
            
            // Si tiene permisos, continuar
            return next();
          } else {
            // El usuario no pertenece a este guild
            console.error(`❌ Usuario ${req.user.id} no pertenece al guild ${guildId}`);
            return renderTemplate(res, req, 'error.ejs', {
              req,
              translations: req.translations,
              error: '⛔ No tienes acceso a este servidor.'
            });
          }
        }
      }
    }
    
    // Si no hay accessToken o falla la validación OAuth, bloquear acceso
    console.error(`❌ Sin accessToken o validación fallida para guild ${guildId}`);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: '⛔ No se pudo verificar tu acceso a este servidor.'
    });
    
  } catch (e) {
    console.error('ensureGuildManage error:', e);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: '⛔ Error al verificar permisos.'
    });
  }
}


app.get('/:lang/dashboard/:guildId', checkAuth, ensureGuildManage, async (req, res) => {
  try {
    const lang = req.params.lang;
    const guildId = req.params.guildId;

    // Construye guildMeta con prioridad:
    // 1) OAuth (siempre disponible cuando el usuario pertenece)
    // 2) Bot (cuando esté en el servidor)
    // 3) Fallbacks
    let name = 'Servidor';
    let iconURL = 'https://cdn.discordapp.com/embed/avatars/0.png';

    if (req.oauthGuild) {
      name = req.oauthGuild.name || name;
      iconURL = buildGuildIconURL(guildId, req.oauthGuild.icon);
    } else if (req.guild) {
      name = req.guild.name || name;
      const icon = req.guild.icon; // hash si accedes a bajo nivel
      iconURL = req.guild.iconURL
        ? req.guild.iconURL({ size: 128, format: 'png' }) || iconURL
        : (icon ? buildGuildIconURL(guildId, icon) : iconURL);
    }

    const guildMeta = { id: guildId, name, iconURL };

    // Mostrar plugins
    const plugins = [
      { key: 'blacklist', name: 'Blacklist', path: `/${lang}/dashboard/${guildId}/blacklist`, enabled: true },
      { key: 'alwayson', name: 'Sistema 24/7', path: `/${lang}/dashboard/${guildId}/alwayson`, enabled: true },
      { key: 'panel', name: 'Panel', path: `/${lang}/dashboard/${guildId}/panel`, enabled: true }
    ];

    return renderTemplate(res, req, '/config/guild_plugins.ejs', {
      req,
      translations: req.translations,
      guild: guildMeta,
      plugins
    });
  } catch (err) {
    console.error('Error /:lang/dashboard/:guildId:', err);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: 'No se pudo cargar la configuración del servidor'
    });
  }
});

// helper para icon url
function buildGuildIconURL(gid, iconHash) {
  if (!iconHash) return 'https://cdn.discordapp.com/embed/avatars/0.png';
  const ext = iconHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/icons/${gid}/${iconHash}.${ext}?size=128`;
}
// ============= HELPERS =============

// Helper: obtener usuario por ID via REST
async function restGetUser(token, userId) {
  try {
    const res = await fetch(`https://discord.com/api/v10/users/${userId}`, {
      headers: { 'Authorization': `Bot ${token}` }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error('Error fetching user:', err);
    return null;
  }
}

// Helper: obtener miembro del servidor via REST
async function restGetGuildMember(token, guildId, userId) {
  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, {
      headers: { 'Authorization': `Bot ${token}` }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error('Error fetching member:', err);
    return null;
  }
}

// Helper: obtener guild completo via REST
async function restGetGuild(token, guildId) {
  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}?with_counts=false`, {
      headers: { 'Authorization': `Bot ${token}` }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error('Error fetching guild:', err);
    return null;
  }
}

// Helper: calcular posición más alta de rol
function getHighestRolePosition(member, guild) {
  if (!member || !member.roles || !guild || !guild.roles) return 0;
  const roles = member.roles
    .map(roleId => guild.roles.find(r => r.id === roleId))
    .filter(Boolean);
  return Math.max(...roles.map(r => r.position || 0), 0);
}

// ============= RUTAS =============

// GET /dashboard/:guildId/blacklist
// GET /dashboard/:guildId/blacklist (PRINCIPAL - renderiza HTML)
app.get('/:lang/dashboard/:guildId/blacklist', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;

  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10; // <--- Cambiar a 10 en producción
    const skip = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      Blacklist.find({ guildId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Blacklist.countDocuments({ guildId })
    ]);

    const safeEntries = await Promise.all(entries.map(async (entry) => {
      const user = await restGetUser(panelBotToken, entry.userId).catch(() => null);
      const moderator = await restGetUser(panelBotToken, entry.moderatorId).catch(() => null);
      
      return {
        ...entry,
        username: user ? user.username : `Usuario ${entry.userId}`,
        moderator: moderator ? moderator.username : `Moderador ${entry.moderatorId}`
      };
    }));

    let name = 'Servidor';
    let iconURL = 'https://cdn.discordapp.com/embed/avatars/0.png';

    if (req.oauthGuild) {
      name = req.oauthGuild.name || name;
      iconURL = buildGuildIconURL(guildId, req.oauthGuild.icon) || iconURL;
    } else if (req.guild) {
      name = req.guild.name || name;
      iconURL = req.guild.iconURL || iconURL;
    }

    return renderTemplate(res, req, '/config/plugins/blacklist.ejs', {
      req,
      translations: req.translations,
      guild: { id: guildId, name, iconURL },
      blacklist: safeEntries,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit) || 1,
        totalItems: total,
        limit
      }
    });
  } catch (err) {
    console.error('Error GET blacklist:', err);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: 'No se pudo cargar la lista negra'
    });
  }
});

// GET /dashboard/:guildId/blacklist/list (AJAX - retorna JSON)
app.get('/:lang/dashboard/:guildId/blacklist/list', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const [entries, total] = await Promise.all([
      Blacklist.find({ guildId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Blacklist.countDocuments({ guildId })
    ]);

    // Enriquecer con datos de usuario
    const items = await Promise.all(entries.map(async (entry) => {
      const user = await restGetUser(panelBotToken, entry.userId).catch(() => null);
      const moderator = await restGetUser(panelBotToken, entry.moderatorId).catch(() => null);
      
      return {
        ...entry,
        username: user ? user.username : `Usuario ${entry.userId}`,
        moderator: moderator ? moderator.username : `Moderador ${entry.moderatorId}`
      };
    }));

    return res.json({
      success: true,
      items,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit) || 1,
        totalItems: total,
        limit
      }
    });
  } catch (err) {
    console.error('Error list blacklist:', err);
    return res.status(500).json({ success: false, error: 'Error interno' });
  }
});

// POST /dashboard/:guildId/blacklist/ban
app.post('/:lang/dashboard/:guildId/blacklist/ban', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const moderatorId = req.user.id;
  const { userId, reason } = req.body;

  console.log('[BAN] Request:', { guildId, moderatorId, userId, reason });

  if (!userId || !reason) {
    return res.status(400).json({ 
      success: false, 
      error: 'Datos incompletos' 
    });
  }

  // Validar formato de ID
  if (!/^\d{17,19}$/.test(userId)) {
    return res.status(400).json({ 
      success: false, 
      error: 'ID de usuario inválido' 
    });
  }

  try {
    // Verificar si ya está en blacklist
    const exists = await Blacklist.findOne({ guildId, userId });
    if (exists) {
      return res.status(409).json({ 
        success: false, 
        error: 'El usuario ya está en la lista negra' 
      });
    }

    // Obtener guild
    const guild = await restGetGuild(panelBotToken, guildId);
    if (!guild) {
      console.error('[BAN] No se pudo obtener guild');
      return res.status(400).json({ 
        success: false, 
        error: 'No se pudo acceder al servidor' 
      });
    }

    // Verificar que no sea el owner del servidor
    if (userId === guild.owner_id) {
      return res.status(403).json({ 
        success: false, 
        error: 'No puedes banear al propietario' 
      });
    }

    // Verificar que no se banee a sí mismo
    if (userId === moderatorId) {
      return res.status(403).json({ 
        success: false, 
        error: 'No puedes banearte a ti mismo' 
      });
    }

    // Obtener usuario objetivo
    const targetUser = await restGetUser(panelBotToken, userId);
    if (!targetUser) {
      console.error('[BAN] Usuario no encontrado:', userId);
      return res.status(404).json({ 
        success: false, 
        error: 'Usuario no encontrado en Discord' 
      });
    }

    // Verificar que no sea un bot
    if (targetUser.bot) {
      return res.status(403).json({ 
        success: false, 
        error: 'No puedes banear bots' 
      });
    }

    // Obtener miembros del servidor para comparar jerarquía (opcional)
    const targetMember = await restGetGuildMember(panelBotToken, guildId, userId);
    const modMember = await restGetGuildMember(panelBotToken, guildId, moderatorId);

    // Si ambos están en el servidor, verificar jerarquía de roles
    if (targetMember && modMember) {
      const targetHighest = getHighestRolePosition(targetMember, guild);
      const modHighest = getHighestRolePosition(modMember, guild);

      console.log('[BAN] Role positions - Target:', targetHighest, 'Mod:', modHighest);

      // Solo el owner puede banear a alguien con rol igual o superior
      if (moderatorId !== guild.owner_id && targetHighest >= modHighest) {
        return res.status(403).json({ 
          success: false, 
          error: 'No puedes banear a alguien con rol igual o superior' 
        });
      }
    }

    // Crear entrada en blacklist
    const newEntry = await Blacklist.create({ 
      guildId, 
      userId, 
      reason, 
      moderatorId,
      createdAt: new Date()
    });

    console.log('[BAN] Usuario baneado exitosamente:', newEntry._id);

    return res.json({ 
      success: true,
      message: 'Usuario añadido a la blacklist' 
    });

  } catch (err) {
    console.error('[BAN] Error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Error interno del servidor' 
    });
  }
});

// POST /dashboard/:guildId/blacklist/unban
app.post('/:lang/dashboard/:guildId/blacklist/unban', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const { userId } = req.body;

  console.log('[UNBAN] Request:', { guildId, userId });

  if (!userId) {
    return res.status(400).json({ 
      success: false, 
      error: 'ID de usuario requerido' 
    });
  }

  try {
    const exists = await Blacklist.findOne({ guildId, userId });
    if (!exists) {
      return res.status(404).json({ 
        success: false, 
        error: 'El usuario no está en la lista negra' 
      });
    }

    await Blacklist.deleteOne({ guildId, userId });
    
    console.log('[UNBAN] Usuario desbaneado exitosamente');

    return res.json({ 
      success: true,
      message: 'Usuario removido de la blacklist' 
    });

  } catch (err) {
    console.error('[UNBAN] Error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Error interno del servidor' 
    });
  }
});


// ─────────────────────────────────────────────────────────────
// ENV / CONFIG
// ─────────────────────────────────────────────────────────────
const PANEL_BOT_ID = '739231660721045524';
// Mueve este token a .env en producción: process.env.PANEL_BOT_TOKEN
const panelBotToken = "NzM5MjMxNjYwNzIxMDQ1NTI0.GRgr-S.cILPweNtyJEdeuEaki8XIk_eEGa4SHYHDer9HQ"; // Bot token (secreto)
const supportUrl = 'https://discord.gg/Wyq8sB8qfy';

// Flags: IsComponentsV2 = 1 << 15
const MESSAGE_FLAG_COMPONENTS_V2 = 32768;

// Permisos requeridos
const REQUIRED_PERMS = new Permissions([
  'VIEW_CHANNEL',
  'SEND_MESSAGES',
  'EMBED_LINKS',
  'ATTACH_FILES',
]);

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
function buildGuildIconURL(gid, iconHash) {
  if (!iconHash) return 'https://cdn.discordapp.com/embed/avatars/0.png';
  const ext = iconHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/icons/${gid}/${iconHash}.${ext}?size=128`;
}

function permissionBitsFor(required) {
  return required.bitfield;
}

async function checkBotPermissionsInChannel(client, guildId, channelId, botId = PANEL_BOT_ID) {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return { ok: false, reason: 'El bot no está en el servidor' };

  const channel = guild.channels.cache.get(channelId);
  if (!channel) return { ok: false, reason: 'Canal no encontrado' };

  const me = await guild.members.fetch(botId).catch(() => null);
  if (!me) return { ok: false, reason: 'El bot no está en el servidor' };

  const permsIn = channel.permissionsFor(me);
  if (!permsIn) return { ok: false, reason: 'No se pudieron calcular permisos' };

  const missing = [];
  if (!permsIn.has('VIEW_CHANNEL')) missing.push('ViewChannel');
  if (!permsIn.has('SEND_MESSAGES')) missing.push('SendMessages');
  if (!permsIn.has('EMBED_LINKS')) missing.push('EmbedLinks');
  if (!permsIn.has('ATTACH_FILES')) missing.push('AttachFiles');

  return missing.length ? { ok: false, reason: `Permisos faltantes: ${missing.join(', ')}` } : { ok: true };
}

// REST helpers (fallback para guild y canales)
async function fetchGuildViaREST(botToken, guildId) {
  const r = await fetch(`https://discord.com/api/v10/guilds/${guildId}`, {
    headers: { Authorization: `Bot ${botToken}` }
  }).catch(() => null);
  if (!r || !r.ok) return null;
  return await r.json();
}

async function fetchGuildChannelsViaREST(botToken, guildId) {
  const r = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
    headers: { Authorization: `Bot ${botToken}` }
  }).catch(() => null);
  if (!r || !r.ok) return [];
  const arr = await r.json();
  // type: 0=text, 5=news
  return arr
    .filter(c => c.type === 0 || c.type === 5)
    .map(c => ({ id: c.id, name: `#${c.name}` }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ─────────────────────────────────────────────────────────────
// HELPERS PANEL (Embed tradicional v12)
// ─────────────────────────────────────────────────────────────

function buildMusicPanelEmbedPayload(supUrl) {
  return {
    embeds: [
      {
        title: '🎵 Panel de Música',
        description: 'Menciona al bot seguido de la canción o URL para reproducir aquí.',
        color: 0x5865F2, // azul Discord
        image: {
          url: 'https://kazuto.app/files/bannerpanel.png'
        },
        fields: [
          {
            name: '💡 Cómo usar',
            value: 'Menciona a @Kazuto seguido del nombre de la canción o la URL.\nEjemplo: `@Kazuto Bohemian Rhapsody`',
            inline: true
          },
          {
            name: '🔗 ¿Necesitas ayuda?',
            value: `[Únete al servidor de soporte](${supUrl})`,
            inline: true
          }
        ],
        footer: {
          text: 'Panel de Música · Kazuto',
          icon_url: 'https://kazuto.app/files/icon.png'
        },
        timestamp: new Date().toISOString()
      }
    ]
  };
}

// Envío de embed por REST (v12 compatible)
async function sendEmbedMessage(botToken, channelId, payload) {
  if (!botToken) throw new Error('Falta PANEL_BOT_TOKEN');
  const resp = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bot ${botToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`POST /messages failed: ${resp.status} ${err}`);
  }
  return await resp.json();
}

async function deleteMessage(botToken, channelId, messageId) {
  if (!botToken) throw new Error('Falta PANEL_BOT_TOKEN');
  await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${messageId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bot ${botToken}` }
  }).catch(() => {});
}

// REST helpers de validación
async function restGuild(botToken, guildId) {
  const r = await fetch(`https://discord.com/api/v10/guilds/${guildId}`, {
    headers: { Authorization: `Bot ${botToken}` }
  }).catch(() => null);
  if (!r || !r.ok) return null;
  return await r.json();
}

async function restChannel(botToken, channelId) {
  const r = await fetch(`https://discord.com/api/v10/channels/${channelId}`, {
    headers: { Authorization: `Bot ${botToken}` }
  }).catch(() => null);
  if (!r || !r.ok) return null;
  return await r.json();
}

async function restFetchMessage(botToken, channelId, messageId) {
  const r = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${messageId}`, {
    headers: { Authorization: `Bot ${botToken}` }
  }).catch(() => null);
  if (!r) return null;
  if (r.status === 404) return null;
  if (!r.ok) return null;
  return await r.json();
}

async function restProbeSend(botToken, channelId) {
  const resp = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bot ${botToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: '✅ Panel listo para publicar.' })
  }).catch(() => null);
  if (!resp) return { ok: false, reason: 'Sin respuesta' };
  const text = await resp.text();
  if (resp.status === 403) return { ok: false, reason: '403 Forbidden (faltan permisos para enviar mensajes).' };
  if (resp.status === 404) return { ok: false, reason: '404 Not Found (canal inválido o sin acceso).' };
  if (!resp.ok) return { ok: false, reason: `${resp.status} ${text}` };

  try {
    const msg = JSON.parse(text);
    await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${msg.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bot ${botToken}` }
    }).catch(() => {});
  } catch {}
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// ROUTES PANEL
// ─────────────────────────────────────────────────────────────

// GET Panel UI
app.get('/:lang/dashboard/:guildId/panel', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  try {
    let panel = await MusicPanel.findOne({ guildId }).lean();

    // Sanity check: si hay messageId pero el mensaje no existe, limpia doc
    if (panel?.messageId && panel?.channelId) {
      const exists = await restFetchMessage(panelBotToken, panel.channelId, panel.messageId);
      if (!exists) {
        await MusicPanel.updateOne({ guildId }, { $set: { messageId: null, enabled: false } });
        panel = await MusicPanel.findOne({ guildId }).lean();
      }
    }

    // Carga canales: cache -> REST
    let channels = [];
    if (req.guild?.channels?.cache?.size) {
      channels = req.guild.channels.cache
        .filter(c => c.type === 'text' || c.type === 'news')
        .map(c => ({ id: c.id, name: `#${c.name}` }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }
    if ((!channels || channels.length === 0) && panelBotToken) {
      const restChannels = await fetchGuildChannelsViaREST(panelBotToken, guildId);
      if (restChannels.length) channels = restChannels;
    }

    // Meta guild (OAuth > cache > REST)
    let name = req.oauthGuild?.name || req.guild?.name || 'Servidor';
    let iconURL = req.oauthGuild
      ? buildGuildIconURL(guildId, req.oauthGuild.icon)
      : (req.guild?.iconURL?.({ size: 128, format: 'png' }) || 'https://cdn.discordapp.com/embed/avatars/0.png');
    if (name === 'Servidor' && panelBotToken) {
      const g = await restGuild(panelBotToken, guildId);
      if (g) {
        name = g.name || name;
        iconURL = g.icon ? buildGuildIconURL(guildId, g.icon) : iconURL;
      }
    }

    return renderTemplate(res, req, '/config/plugins/panel.ejs', {
      req,
      translations: req.translations,
      guild: { id: guildId, name, iconURL },
      panel,
      channels
    });
  } catch (err) {
    console.error('GET panel error:', err);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: 'No se pudo cargar el panel'
    });
  }
});

// POST Activar/Actualizar Panel (embed tradicional)
app.post('/:lang/dashboard/:guildId/panel', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const { channelId } = req.body;

  try {
    // Verifica que el bot del panel esté en el guild
    const g = await restGuild(panelBotToken, guildId);
    if (!g) {
      return res.status(400).json({ 
        success: false, 
        error: 'El bot del panel no está en el servidor o no es accesible.' 
      });
    }

    // Verifica que el canal exista/accesible
    const ch = await restChannel(panelBotToken, channelId);
    if (!ch) {
      return res.status(400).json({ 
        success: false, 
        error: 'Canal inválido o no accesible por el bot.' 
      });
    }

    // Sonda de permisos efectivos
    const probe = await restProbeSend(panelBotToken, channelId);
    if (!probe.ok) {
      return res.status(403).json({ 
        success: false, 
        error: `No se puede publicar en el canal: ${probe.reason}` 
      });
    }

    let panelDoc = await MusicPanel.findOne({ guildId });

    // Si hay mensaje previo, bórralo
    if (panelDoc?.messageId && panelDoc?.channelId) {
      await deleteMessage(panelBotToken, panelDoc.channelId, panelDoc.messageId).catch(() => {});
    }

    // Publica el panel con embed tradicional
    const payload = buildMusicPanelEmbedPayload(supportUrl);
    
    // Intentar enviar el mensaje
    let sent;
try {
  sent = await sendEmbedMessage(panelBotToken, channelId, payload);
} catch (sendError) {
  console.error('Error al enviar mensaje:', sendError);
  
  // Extraer el código del error desde el mensaje JSON
  let errorCode = null;
  try {
    // El error tiene formato: "POST /messages failed: 403 {"message": "...", "code": 50013}"
    const match = sendError.message.match(/"code":\s*(\d+)/);
    if (match) {
      errorCode = parseInt(match[1]);
    }
  } catch (e) {
    // Si falla el parsing, continuar sin código
  }
  
  // Detectar errores por código
  if (errorCode === 50013) {
    return res.status(403).json({ 
      success: false, 
      error: 'Falta permiso: Enviar Mensajes' 
    });
  }
  
  if (errorCode === 50001) {
    return res.status(403).json({ 
      success: false, 
      error: 'Falta permiso: Ver Canal' 
    });
  }
  
  if (errorCode === 10003) {
    return res.status(404).json({ 
      success: false, 
      error: 'El canal no existe' 
    });
  }

  if (errorCode === 50035) {
    return res.status(400).json({ 
      success: false, 
      error: 'Error de formato del mensaje' 
    });
  }

  // Error genérico
  return res.status(500).json({ 
    success: false, 
    error: 'Error al publicar el panel' 
  });
}


    // Guarda estado en la base de datos
    panelDoc = await MusicPanel.findOneAndUpdate(
      { guildId },
      { 
        guildId, 
        channelId, 
        messageId: sent.id, 
        enabled: true 
      },
      { upsert: true, new: true }
    );

    return res.json({ 
      success: true, 
      panel: { 
        channelId: panelDoc.channelId, 
        messageId: panelDoc.messageId, 
        enabled: true 
      } 
    });

  } catch (err) {
    console.error('Error general en POST /panel:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Error interno del servidor. Intenta nuevamente.' 
    });
  }
});


// POST Desactivar Panel
app.post('/:lang/dashboard/:guildId/panel/disable', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  try {
    const doc = await MusicPanel.findOne({ guildId });
    if (doc?.messageId && doc?.channelId) {
      await deleteMessage(panelBotToken, doc.channelId, doc.messageId).catch(() => {});
    }
    await MusicPanel.findOneAndUpdate(
      { guildId },
      { enabled: false, messageId: null },
      { upsert: true }
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('Disable panel error:', err);
    return res.status(500).json({ success: false, error: 'Error al desactivar el panel' });
  }
});



//
  app.get("/generate-code", checkAuth, (req, res) => {
    renderTemplate(res, req, "/code.ejs", { perms: Permissions });
  });
// Rutas para la personalización del perfil
app.get("/:lang/custom-profile", checkAuth, (req, res) => {
    // Pasar los datos del usuario, incluyendo configuración de perfil actual si existe
    const userData = {
        req,
        translations: req.translations,
        profileConfig: req.user.profileConfig || {
            banner: "https://kazutobot.xyz/files/banner.png",
            profilePic: "https://kazutobot.xyz/files/kazutoicon.png",
            decoration: "none"
        }
    };
    
    renderTemplate(res, req, "/users/customprofile.ejs", userData);
});

app.post('/:lang/save-profile', checkAuth, async (req, res) => {
    try {
        const { banner, profilePic, decoration } = req.body;
        
        // Valores por defecto
        const DEFAULT_BANNER = "https://kazutobot.xyz/files/banner.png";
        const DEFAULT_PROFILE_PIC = "https://kazutobot.xyz/files/kazutoicon.png";
        
        // Validar que sean URLs de Imgur o las URLs por defecto
        if ((banner !== DEFAULT_BANNER && !banner.match(/^https?:\/\/(?:i\.)?imgur\.com/)) || 
            (profilePic !== DEFAULT_PROFILE_PIC && !profilePic.match(/^https?:\/\/(?:i\.)?imgur\.com/))) {
            return res.json({ success: false, error: 'Las URLs deben ser de Imgur' });
        }
        
        // Validar que la decoración existe
        const validDecorations = ['kirby', 'sonic', 'mario', 'pikachu', 'link', 'samus', 'none'];
        if (!validDecorations.includes(decoration)) {
            return res.json({ success: false, error: 'Decoración no válida' });
        }
        
        // Guardar en la base de datos
        // Esto asume que tienes un modelo User con un campo profileConfig
        // Ajusta esto según tu estructura de base de datos
       /* await User.findByIdAndUpdate(req.user.id, { 
            profileConfig: { banner, profilePic, decoration }
        }); */

        // Registrar en logs
        console.log(`Usuario ${req.user.username} (ID: ${req.user.id}) actualizó su perfil`);
        
        res.json({ success: true });
    } catch (error) {
        console.error("Error al guardar perfil:", error);
        res.json({ success: false, error: 'Error del servidor al guardar el perfil' });
    }
});
const sections = {
  'home': {
    title: 'Wiki',
    banner: '/files/banner.jpg',
    description: 'Bienvenido a la Wiki/Documentación de Kazuto.',
  },
  'getting-started': {
    title: 'Getting Started',
    banner: '/files/banner.png',
    description: 'Learn how to set up and start using our bot',
    subsections: {
      'introduction': {
        title: 'Introduction',
        banner: '/files/banner.png',
        description: 'Get started with our bot'
      },
      'quick-start': {
        title: 'Quick Start',
        banner: '/files/banner.png',
        description: 'Quick start guide'
      },
      'installation': {
        title: 'Installation',
        description: 'Installation instructions'
      }
    }
  },
  'commands': {
    title: 'Comandos',
    banner: '/files/banner.png',
    description: 'Explora todos los comandos del bot.',
    subsections: {
      'music': {
        title: 'Comandos de Música',
        description: 'Revisa toda la información sobre los comandos de música.'
      },
      'information': {
        title: 'Comandos de Información',
        description: 'Comandos generales o de temas informativos sobre Kazuto.'
      },
      'playlist': {
        title: 'Comandos Playlist',
        description: 'Información detallada del uso de los comandos de playlist.'
      },
      'utility': {
        title: 'Comandos de Utilidad',
        description: 'Comandos de utilidad y toda su información.'
      }
    }
  },
  'configuration': {
    title: 'Configuration',
    banner: '/files/banner.png',
    description: 'Configure the bot for your server',
    subsections: {
      'setup': {
        title: 'Basic Setup',
        description: 'Configure the basic bot settings'
      },
      'permissions': {
        title: 'Permissions',
        description: 'Set up permissions for different roles'
      },
      'customization': {
        title: 'Customization',
        description: 'Customize the bot for your server'
      }
    }
  },
  'api': {
    title: 'API',
    banner: '/files/banner.png',
    description: 'API documentation and references',
    subsections: {
      'reference': {
        title: 'API Reference',
        description: 'Detailed documentation for the bot\'s API'
      },
      'webhooks': {
        title: 'Webhooks',
        description: 'Guide for using webhooks with the bot'
      }
    }
  }
};

app.get('/:lang/docs/', (req, res) => {
  renderTemplate(res, req, '/docs/docs.ejs', {
    req,
    translations: req.translations,
    title: "Documentación",
    sections,
    currentSection: 'home',
    banner: sections.home.banner,
    description: sections.home.description,
  });
});

// API para cargar contenido dinámicamente
app.get('/:lang/api/content/:section/:subsection?', async (req, res) => {
  const { section, subsection } = req.params;
  
  // Verificar si la sección existe
  if (!sections[section]) {
    return res.status(404).json({ error: 'Section not found' });
  }

  try {
    let templatePath;
    let data;
    
    if (subsection) {
      // Cargar subsección
      if (!sections[section].subsections?.[subsection]) {
        return res.status(404).json({ error: 'Subsection not found' });
        console.log('Subsection not found')
      }

      // Usar path.join para construir la ruta correctamente
      templatePath = path.join(templateDir, 'docs', 'pages', section, `${subsection}.ejs`);
      data = {
        ...sections[section].subsections[subsection],
        parentSection: section
      };
    } else {
      // Cargar sección principal
      templatePath = path.join(templateDir, 'docs', 'pages', section, 'index.ejs');
      data = sections[section];
    }

    // Verifica la ruta generada
    console.log('Template path:', templatePath); 

    // Renderizar el contenido
    const content = await new Promise((resolve, reject) => {
      req.app.render(templatePath, {
        req,
        translations: req.translations,
        sections,
        currentSection: subsection || section,
        ...data
      }, (err, html) => {
        if (err) reject(err);
        else resolve(html);
      });
    });

    res.json({
      title: data.title,
      description: data.description,
      banner: data.banner,
      content,
      section,
      subsection
    });
  } catch (error) {
    console.error('Render error:', error);
    res.status(500).json({ error: 'Error rendering content' });
  }
});


const { WebhookClient, EmbedBuilder } = require('discord.js');


// Webhook para notificaciones
const ticketWebhook = new WebhookClient({ 
  id: '1294075050005102592', 
  token: 'YqK9O1VxXmWNFzUXA_7UiDRhEnQQIPZHAT3hGGhoMdcOTYN9cBstBqh0Q8XGcacTf-Of' 
});

const ADMIN_IDS = ["631510830332248095", "894309600029999104"];

// Middleware: verificar acceso al ticket
async function checkTicketAccess(req, res, next) {
  try {
    const ticket = await Ticket.findById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });
    
    const isOwner = req.user.id === ticket.userId;
    const isAdmin = ADMIN_IDS.includes(req.user.id);
    
    if (isOwner || isAdmin) {
      req.ticket = ticket;
      req.isAdmin = isAdmin;
      return next();
    }
    return res.status(403).json({ error: 'Sin acceso' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Error al verificar acceso' });
  }
}

// GET: listar tickets del usuario
app.get("/:lang/contacto", checkAuth, async (req, res) => {
  try {
    const isAdmin = ADMIN_IDS.includes(req.user.id);
    const tickets = isAdmin 
      ? await Ticket.find().sort({ createdAt: -1 })
      : await Ticket.find({ userId: req.user.id }).sort({ createdAt: -1 });
    
    renderTemplate(res, req, "/contacto.ejs", { 
      req,
      tickets, 
      isAdmin,
      translations: req.translations 
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error al cargar tickets");
  }
});

// POST: crear ticket
app.post('/:lang/create-ticket', checkAuth, async (req, res) => {
  try {
    const { subject, message } = req.body;
    
    if (!subject || !message) {
      return res.status(400).json({ error: 'Asunto y mensaje requeridos' });
    }

    const newTicket = new Ticket({
      userId: req.user.id,
      username: req.user.username,
      userAvatar: req.user.avatar 
        ? `https://cdn.discordapp.com/avatars/${req.user.id}/${req.user.avatar}.png`
        : `https://cdn.discordapp.com/embed/avatars/${parseInt(req.user.discriminator) % 5}.png`,
      subject: subject.trim(),
      messages: [{
        userId: req.user.id,
        username: req.user.username,
        avatar: req.user.avatar 
          ? `https://cdn.discordapp.com/avatars/${req.user.id}/${req.user.avatar}.png`
          : `https://cdn.discordapp.com/embed/avatars/${parseInt(req.user.discriminator) % 5}.png`,
        message: message.trim(),
        isAdmin: false,
        timestamp: new Date()
      }]
    });

    await newTicket.save();

    // Notificar por webhook
    try {
  const embed = new MessageEmbed()
    .setTitle('🎫 Nuevo Ticket Creado')
    .setDescription(`**Asunto:** ${subject}`)
    .addField('Usuario', `${req.user.username} (${req.user.id})`, true)
    .addField('Ticket ID', newTicket._id.toString(), true)
    .addField('Mensaje', message.length > 1024 ? message.substring(0, 1021) + '...' : message)
    .setColor(0x6366f1)
    .setThumbnail(newTicket.userAvatar)
    .setTimestamp();

  await ticketWebhook.send({
    username: 'Kazuto App - Tickets',
    embeds: [embed]
  });
    } catch (webhookErr) {
      console.error('Error al enviar webhook:', webhookErr);
    }

    res.json({ success: true, ticketId: newTicket._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear ticket' });
  }
});

// GET: ver ticket específico
app.get('/:lang/ticket/:ticketId', checkAuth, checkTicketAccess, async (req, res) => {
  try {
    renderTemplate(res, req, "/ticket.ejs", { 
      req,
      ticket: req.ticket,
      isAdmin: req.isAdmin,
      translations: req.translations 
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error al cargar ticket");
  }
});

// POST: enviar mensaje en ticket
app.post('/:lang/ticket/:ticketId/message', checkAuth, checkTicketAccess, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Mensaje vacío' });
    }

    const newMessage = {
      userId: req.user.id,
      username: req.user.username,
      avatar: req.user.avatar 
        ? `https://cdn.discordapp.com/avatars/${req.user.id}/${req.user.avatar}.png`
        : `https://cdn.discordapp.com/embed/avatars/${parseInt(req.user.discriminator) % 5}.png`,
      message: message.trim(),
      isAdmin: req.isAdmin,
      timestamp: new Date()
    };

    await Ticket.findByIdAndUpdate(req.params.ticketId, {
      $push: { messages: newMessage }
    });

    res.json({ success: true, message: newMessage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al enviar mensaje' });
  }
});

// GET: obtener mensajes (para polling)
app.get('/:lang/ticket/:ticketId/messages', checkAuth, checkTicketAccess, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId).select('messages');
    res.json({ messages: ticket.messages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al cargar mensajes' });
  }
});

// POST: cerrar ticket
app.post('/:lang/ticket/:ticketId/close', checkAuth, checkTicketAccess, async (req, res) => {
  try {
    await Ticket.findByIdAndUpdate(req.params.ticketId, { 
      closed: true,
      closedAt: new Date(),
      closedBy: req.user.id
    });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al cerrar ticket' });
  }
});

// POST: reabrir ticket
app.post('/:lang/ticket/:ticketId/reopen', checkAuth, checkTicketAccess, async (req, res) => {
  try {
    await Ticket.findByIdAndUpdate(req.params.ticketId, { 
      closed: false,
      closedAt: null,
      closedBy: null
    });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al reabrir ticket' });
  }
});

// DELETE: eliminar ticket (solo admins)
app.delete('/:lang/ticket/:ticketId', checkAuth, checkTicketAccess, async (req, res) => {
  try {
    if (!req.isAdmin) {
      return res.status(403).json({ error: 'Solo admins pueden eliminar' });
    }
    await Ticket.findByIdAndDelete(req.params.ticketId);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar ticket' });
  }
});

app.get("/:lang/shop", checkAuth, async (req, res) => {
    const plans = ["bronze", "silver", "gold"];
    const durations = ["daily", "weekly", "monthly"];
    const bannerMessage = req.session.bannerMessage || null;
    try {
        // Buscar los datos de niveles del usuario
        const levelData = await Levels.findOne({ userId: req.user.id });
        
        // Si no se encuentran datos de niveles
        if (!levelData) {
            return res.status(404).send("No se encontraron datos de niveles para este usuario.");
        }

        // Renderizar la tienda con los productos, carrito y niveles
        renderTemplate(res, req, "/shop/shop.ejs", {
            req,
            translations: req.translations,
            plans,
            bannerMessage,
            durations,
            user: req.user,
            cart: req.session.cart || [],
            levels: levelData, // Pasar los datos de niveles a la plantilla
            req, 
            translations: req.translations,
        });
    } catch (error) {
        console.error("Error al obtener datos de niveles:", error);
        res.status(500).send("Error interno del servidor.");
    }
});


// Agregar o actualizar producto en el carrito (AJAX)
app.post("/:lang/add-to-cart", checkAuth, (req, res) => {
    const { plan, duration } = req.body;

    // Inicializar el carrito si no existe en la sesión
    req.session.cart = req.session.cart || [];
    
    // Verificar si el producto ya está en el carrito
    const existingItemIndex = req.session.cart.findIndex(item => item.plan === plan && item.duration === duration);
    
    if (existingItemIndex !== -1) {
        // Si el producto ya existe, incrementar la cantidad
        req.session.cart[existingItemIndex].quantity = (req.session.cart[existingItemIndex].quantity || 1) + 1;
        req.session.bannerMessage = `Se ha actualizado la cantidad de "${plan}" en el carrito.`;
    } else {
        // Si no existe, agregarlo con cantidad 1
        req.session.cart.push({ plan, duration, quantity: 1 });
        req.session.bannerMessage = `El producto "${plan}" ha sido agregado al carrito.`;
    }

    // Responder con el carrito actualizado en formato JSON
    res.json({ 
        success: true,
        cart: req.session.cart,
        message: req.session.bannerMessage 
    });
});

// Remover producto del carrito (AJAX)
app.post("/:lang/remove-from-cart", checkAuth, (req, res) => {
    const { index } = req.body; // El índice del producto a eliminar

    // Verificar si el carrito existe en la sesión
    if (req.session.cart && index >= 0 && index < req.session.cart.length) {
        const removedItem = req.session.cart[index];
        
        // Si la cantidad es mayor que 1, decrementar
        if (removedItem.quantity > 1) {
            removedItem.quantity -= 1;
            req.session.bannerMessage = `Se ha reducido la cantidad de "${removedItem.plan}" en el carrito.`;
        } else {
            // Eliminar el producto del carrito
            req.session.cart.splice(index, 1);
            req.session.bannerMessage = `El producto "${removedItem.plan}" ha sido eliminado del carrito.`;
        }
        
        // Responder con el carrito actualizado
        res.json({ 
            success: true, 
            cart: req.session.cart,
            message: req.session.bannerMessage
        });
    } else {
        res.status(400).json({ 
            success: false, 
            message: "No se pudo encontrar el producto en el carrito."
        });
    }
});

// Obtener el contenido actual del carrito (AJAX)
app.get("/:lang/get-cart", checkAuth, (req, res) => {
    res.json({ 
        success: true, 
        cart: req.session.cart || [] 
    });
});

app.get("/:lang/purchase-success", checkAuth, (req, res) => {
    const purchaseData = req.session.purchaseData;
    if (!purchaseData) return res.redirect(`/${req.language}/shop`);
    // Limpiamos los datos de la sesión
    delete req.session.purchaseData;
    renderTemplate(res, req, "/shop/purchase-success.ejs", {
        req, 
        durations: purchaseData.durations,
        translations: req.translations, 
        codes: purchaseData.codes, 
        totalCost: purchaseData.totalCost,
        plans: purchaseData.plans
    });
});

app.post("/:lang/buy-confirm", checkAuth, async (req, res) => {
    const user = await User.findOne({ Id: req.user.id });
    if (!user) {
        return res.status(404).json({ success: false, message: "Usuario no encontrado." });
    }

    const levelData = await Levels.findOne({ userId: user.Id });

    // Verificar si el carrito está vacío
    if (!req.session.cart || req.session.cart.length === 0) {
        return res.status(400).json({ success: false, message: "Tu carrito está vacío." });
    }

    let totalCost = 0;
    let plans = [];
    let codes = [];
    let durations = []; // Array para las duraciones

    // Calcular el costo total y verificar los requisitos de nivel
    for (const item of req.session.cart) {
        let cost = 1500; // Costo base para productos estándar
        let requiredLevel = 1; // Nivel mínimo base
        const quantity = item.quantity || 1; // Usar la cantidad del producto o 1 por defecto

        // Ajustar costo y nivel requerido según el plan y duración
        if (item.plan.toLowerCase() === "gold") {
            if (item.duration === "weekly" || item.duration === "monthly") {
                cost = 5000;
                requiredLevel = 200;
            } else if(item.duration === "daily") { 
                cost = 2500;
                requiredLevel = 5;
            }
        } else if (item.plan.toLowerCase() === "bronze") {
            if (item.duration === "weekly" || item.duration === "monthly") {
                cost = 1500;
                requiredLevel = 50;
            } else if(item.duration === "daily") { 
                cost = 500;
                requiredLevel = 1;
            }
        } else if (item.plan.toLowerCase() === "silver") {
            if (item.duration === "weekly" || item.duration === "monthly") {
                cost = 3500;
                requiredLevel = 50;
            } else if(item.duration === "daily") { 
                cost = 500;
                requiredLevel = 1;
            }
        }

        // Verificar que el usuario cumpla con el nivel requerido
        if (levelData.level < requiredLevel) {
            return res.status(400).json({ 
                success: false, 
                message: `No tienes el nivel necesario para comprar el producto ${item.plan}.`
            });
        }

        // Multiplicar el costo por la cantidad
        const itemTotalCost = cost * quantity;
        totalCost += itemTotalCost; // Sumar el costo al total
        
        // Agregar el plan y duración para cada unidad del producto
        for (let i = 0; i < quantity; i++) {
            plans.push(item.plan);
            durations.push(item.duration);
            
            // Generar códigos premium para cada unidad
            const codePremium = voucher_codes.generate({ pattern: "####-####-####" });
            const code = codePremium.toString().toUpperCase();
            const findCode = await Code.findOne({ code });

            // Verificar si el código ya existe
            if (!findCode) {
                await Code.create({ code, plan: item.plan, duration: item.duration });
                codes.push(code); // Guardar el código generado
            }
        }
    }

    // Verificar si el usuario tiene suficiente experiencia
    if (levelData.xp < totalCost) {
        return res.status(400).json({ 
            success: false, 
            message: "No tienes suficiente experiencia para comprar los productos."
        });
    }

    // Descontar la experiencia del usuario
    levelData.xp -= totalCost;
    await levelData.save();

    // Actualizar el estado del usuario con los códigos premium
    user.premium.redeemedBy.push(...codes); // Guardar los códigos redimidos
    user.premium.plan = plans[0]; // Asignar el plan del primer producto
    user.premium.expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000; // Ejemplo: 30 días de duración
    
    // Limpiar el carrito después de la compra
    req.session.cart = []; 

    await user.save();

    req.session.purchaseData = { 
        codes, 
        totalCost, 
        plans, 
        durations 
    };
    
    // Save session explicitly to ensure data is stored
    await new Promise((resolve, reject) => {
        req.session.save(err => {
            if (err) reject(err);
            resolve();
        });
    });

    res.json({ 
        success: true,
        codes,
        totalCost,
        plans,
        durations,
        redirectUrl: `/${req.language}/purchase-success`
    });
});



  app.get("/team/:userID", checkAuth, async (req, res) => {
   
        renderTemplate(res, req, "/team/panel.ejs", { perms: Permissions });
});


  app.get("/team/:userID/gestion", checkAuth, async (req, res) => {
   
        renderTemplate(res, req, "/team/gestion.ejs", { perms: Permissions });
});

app.get("/:lang/postulacion", checkAuth, async (req, res) => { 
    const userId = req.user.id;

    // Verificar si el usuario ya ha enviado una postulación
    const postulacionExistente = await Postulacion.findOne({ userID: userId });
    if (postulacionExistente) {
        return res.send("Ya has enviado una postulación anteriormente. No puedes volver a postularte.");
    }

    renderTemplate(res, req, "/post.ejs", { perms: Permissions, req, translations: req.translations }); 
});


const webhookClient = new WebhookClient('1294075050005102592', 'YqK9O1VxXmWNFzUXA_7UiDRhEnQQIPZHAT3hGGhoMdcOTYN9cBstBqh0Q8XGcacTf-Of');


app.post("/:lang/postulacion", checkAuth, async (req, res) => {
    const userId = req.user.id;
    const rolSeleccionado = req.body.rolSeleccionado;
    const experiencia = req.body.experiencia;
    const motivacion = req.body.motivacion;
    const disponibilidad = req.body.disponibilidad;
    const preguntaTecnica = req.body.preguntaTecnica;
    const jefeModeradorGestion = req.body.jefeModeradorGestion || 'No se respondió';
    const adminGestion = req.body.adminGestion || 'No se respondió';
    const adminResponsabilidad = req.body.adminResponsabilidad || 'No se respondió';

    // Verificar si el usuario ya ha enviado una postulación
    const postulacionExistente = await Postulacion.findOne({ userID: userId });
    if (postulacionExistente) {
        return res.send("Ya has enviado una postulación anteriormente.");
    }

    // Crear una nueva postulación
    const nuevaPostulacion = new Postulacion({
        userID: userId,
        rolSeleccionado: rolSeleccionado,
    });

    await nuevaPostulacion.save();  // Guardar en la base de datos

    // Crear el embed del mensaje
    const embed = new MessageEmbed()
        .setTitle('Nueva Postulación de Staff')
        .setColor(0x00FFFF)
        .addField('ID de Usuario', userId, true)
        .addField('Rol Seleccionado', rolSeleccionado, true)
        .addField('Experiencia Previa', experiencia, false)
        .addField('Motivación', motivacion, false)
        .addField('Disponibilidad', disponibilidad, false)
        .addField('Resolución de Conflictos', preguntaTecnica, false);

    // Incluir las preguntas adicionales si corresponde
    if (rolSeleccionado === 'Jefe Moderador') {
        embed.addField('Gestión como Jefe Moderador', jefeModeradorGestion, false);
    } else if (rolSeleccionado === 'Admin') {
        embed.addField('Gestión como Admin', adminGestion, false);
        embed.addField('Responsabilidad como Admin', adminResponsabilidad, false);
    }

    // Enviar el webhook
    webhookClient.send({
        content: 'Una nueva postulación ha sido recibida:',
        username: 'Kazuto Bot - Postulaciones',
        avatarURL: 'https://images-ext-1.discordapp.net/external/gpnkhWanILZt4MACrPWt91W-0bDG3Q9OmFGZnpVBEqw/%3Fsize%3D4096/https/cdn.discordapp.com/icons/1093603257802293299/75b6c0acf5dcba81cb3f4a6ad54505f6.png?format=webp&quality=lossless',
        embeds: [embed],
    });

    res.send("Tu postulación ha sido enviada exitosamente.");
});

app.post("/team/:userID/gestion", checkAuth, async (req, res) => {

     const data = req.body;

    if(Object.prototype.hasOwnProperty.call(data, "sendUser")){
   client.users.fetch(`${data.userID}`).then(usuario => {
    

    const embed = new Discord.MessageEmbed()
        .setAuthor(client.user.username, client.user.displayAvatarURL())
        .setDescription(`> <:__:1211794088521768970> ¡**Has recibido un mensaje de mis Desarrolladores**!\n\n<:infoEmoji:1217556888812650586> ${data.messageUser}`)
        .setColor("YELLOW")
        .addField("> Soporte", '[Ir allí](https://discord.gg/Wyq8sB8qfy)', true)
        .addField("> Atención", 'Esto es para recibir sugerencias de la comunidad para solucionar errores o dar mejoras en el bot. Queremos que Kazuto sea sencillo de usar.')
        .setFooter("© Kazuto Bot Studios")
        .setTimestamp();

    usuario.send(embed);
   })

    }

    renderTemplate(res, req, "/team/gestion.ejs", { perms: Permissions });
});

 // Maneja la ruta POST para cambiar el avatar del bot
app.post('/change-avatar', (req, res) => {
    // Extrae la URL del nuevo avatar del cuerpo de la solicitud
    const { avatarURL } = req.body;


        // Cambia el avatar del bot utilizando el cliente Discord
        client.user.setAvatar(avatarURL)
            .then(() => {
                console.log('Avatar del bot cambiado con éxito');
                res.status(200).send('Avatar del bot cambiado con éxito');
            })
            .catch(error => {
                console.error('Error al cambiar el avatar del bot:', error);
                res.status(500).send('Error al cambiar el avatar del bot');
            });

});
app.get('/:lang/user/:userId', checkAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        const userData = await User.findOne({ Id: userId });
        const levels = await Levels.findOne({ userId });

        if (!userData) {
            return res.status(404).send('Usuario no encontrado');
        }

        // Obtener las transacciones del usuario
        const transactions = await Transaction.find({
            userId: userId
        }).sort({ createdAt: -1 }); // Ordenar por fecha, las más recientes primero

        renderTemplate(res, req, "/users/profile.ejs", { 
            userData,
            levels,
            transactions, // Pasamos las transacciones a la plantilla
            avatarUrl: `https://kazutobot.xyz/files/kazutoicon.png`,
            activeTab: 'main',
            req, 
            translations: req.translations
        });
    } catch (error) {
        console.error('Error al cargar perfil:', error);
        res.status(500).send('Error del servidor');
    }
});
app.get("/:lang/user/:userID/albums", checkAuth, async (req, res) => {
    try {
        // Obtener la información del usuario de la base de datos
        const userData = await User.findOne({ Id: req.params.userID });

        // Verificar si el usuario está en la base de datos
        if (!userData) {
            return res.status(404).send("Usuario no encontrado");
        }

        // Obtener las listas de reproducción del usuario
        const playlists = await Playlist.find({ UserId: req.params.userID });

        // Definir la variable de página para las listas de reproducción y para las canciones de la primera lista
        const page = parseInt(req.query.page) || 0;
        const pageSize = 10;
        const trackPage = 0; // Definir la página de canciones para la primera lista
        const trackPageSize = 10; // Definir el tamaño de página para las canciones

        // Pasar la información del usuario y las listas de reproducción a la plantilla
        renderTemplate(res, req, "/users/playlist.ejs", { perms: Permissions, req, translations: req.translations, playlists: playlists, userData: userData, page: page, pageSize: pageSize, trackPage: trackPage, trackPageSize: trackPageSize });
    } catch (error) {
        console.error("Error al obtener la información del usuario:", error);
        res.status(500).send("Error del servidor al obtener la información del usuario");
    }
});
app.get("/:lang/user/:userID/daily", checkAuth, async (req, res) => {
 
    try {
        const levelData = await Levels.findOne({ userId: req.user.id });
        const now = Date.now();
        const lastClaim = levelData?.lastesttDailyy || 0;
        const remainingTime = 86400000 - (now - lastClaim); // 24 horas en milisegundos
        
        renderTemplate(res, req, "/users/daily.ejs", {
            user: req.user,
            canClaim: remainingTime <= 0,
            remainingTime: Math.max(0, remainingTime),
            req, 
            translations: req.translations
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error al cargar la página de recompensa diaria');
    }

});
app.post('/:lang/user/:userID/redeem', checkAuth, async (req, res) => {
    if (!req.user) {
        return res.status(401).json({ 
            success: false,
            error: 'No autenticado' 
        });
    }

    const { code: codeInput } = req.body;
    
    try {
        const code = await Code.findOne({ code: codeInput });
        if (!code) {
            return res.status(404).json({ 
                success: false,
                error: 'El código ha expirado o ya ha sido reclamado.'
            });
        }

        const { plan, duration } = code;

        const durationMap = {
            minutely: 60 * 1000,
            daily: 24 * 60 * 60 * 1000,
            weekly: 7 * 24 * 60 * 60 * 1000,
            monthly: 30 * 24 * 60 * 60 * 1000,
            yearly: 365 * 24 * 60 * 60 * 1000,
            lifetime: Infinity,
        };

        const addedTime = durationMap[duration];
        if (!addedTime) {
            return res.status(400).json({ 
                success: false,
                error: 'La duración del código especificado es inválida.'
            });
        }

        let user = await User.findOne({ Id: req.user.id });
        if (!user) {
            user = new User({
                Id: req.user.id,
                premium: {
                    pendingPlans: [],
                    redeemedBy: [],
                    redeemedAt: null,
                    expiresAt: null,
                    plan: null
                }
            });
        }

        if (!Array.isArray(user.premium.pendingPlans)) {
            user.premium.pendingPlans = [];
        }

        const currentTime = Date.now();
        let message;

        if (!user.isPremium) {
            user.isPremium = true;
            user.premium.redeemedBy = [req.user.id];
            user.premium.redeemedAt = currentTime;
            user.premium.expiresAt = currentTime + addedTime;
            user.premium.plan = plan;
            message = `¡Plan ${plan} activado con éxito!`;
        } else {
            if (user.premium.plan === plan) {
                user.premium.expiresAt += addedTime;
                user.premium.redeemedBy.push(req.user.id);
                message = `¡Duración del plan ${plan} extendida!`;
            } else {
                const pendingPlan = {
                    plan,
                    duration: addedTime,
                    redeemedAt: currentTime,
                    redeemedBy: [req.user.id]
                };
                user.premium.pendingPlans.push(pendingPlan);
                message = `Plan ${plan} añadido a tus planes pendientes. Se activará cuando expire tu plan actual.`;
            }
        }

        await user.save();
        await code.deleteOne();

        res.json({ 
            success: true,
            message,
            premium: user.premium.plan
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ 
            success: false,
            error: 'Error al procesar el código'
        });
    }
});

app.post("/:lang/user/:userID/daily-claim", checkAuth, async (req, res) => {
    if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
    }

    try {
        const levelData = await Levels.findOne({ userId: req.user.id });
        const now = Date.now();
        
        if (!levelData) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const lastClaim = levelData.lastesttDailyy || 0;
        if (now - lastClaim < 86400000) { // 24 horas en milisegundos
            return res.status(400).json({ error: 'Ya has reclamado tu recompensa diaria' });
        }

        // Generar recompensa aleatoria
        const random = Math.random();
        let plan, duration, xpGain;
        
        if (random < 0.05) { // 5% probabilidad
            plan = 'gold';
            duration = 'daily';
            xpGain = 1000;
        } else if (random < 0.35) { // 30% probabilidad
            plan = 'silver';
            duration = 'weekly';
            xpGain = 500;
        } else { // 65% probabilidad
            plan = 'bronze';
            duration = 'weekly';
            xpGain = 250;
        }

        // Generar código
        const codePremium = voucher_codes.generate({ pattern: "####-####-####" });
        const code = codePremium[0].toUpperCase();
        
        // Guardar código
        await Code.create({ code, plan, duration });
        
        // Actualizar XP y timestamp
        levelData.xp += xpGain;
        levelData.lastesttDailyy = now;
        await levelData.save();

        res.json({
            success: true,
            reward: {
                plan,
                duration,
                xpGain,
                code
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al procesar la recompensa' });
    }
})



app.post("/:lang/user/:userID/albums/playlist/create", checkAuth, async (req, res) => {
  try {
    const userID = req.user.id;
    const { playlistName } = req.body;

    // Verificar si el usuario existe
    const user = await User.findOne({Id: userID});
    if (!user) return res.status(404).send("Usuario no encontrado");

    // Verificar si ya existe una playlist con el mismo nombre para este usuario
    const existingPlaylist = await Playlist.findOne({ UserId: userID, PlaylistName: playlistName });
    if (existingPlaylist) {
      return res.status(400).send("Ya existe una playlist con este nombre para este usuario");
    }
    
    // Generar ID aleatorio
    const randomId = generateRandomId();
    // Crear la nueva playlist
    const playlist = await Playlist.create({
      Username: req.user.username,
      UserId: userID,
      PlaylistName: playlistName,
      Playlist: [],
      Privacy: "Privada",
      CreatedOn: Math.round(Date.now() / 1000),
      ID: randomId,
      Plan: user.premium.plan,
    });

    res.redirect(`/${req.language}/user/${userID}/albums`); // Redirigir de vuelta al perfil del usuario
  } catch (error) {
    console.error(error);
    res.status(500).send("Error interno del servidor");
  }
});
function generateRandomId() {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    const charactersLength = characters.length;
    for (let i = 0; i < 5; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
}
app.post("/:lang/user/:userID/albums/playlist/delete/:playlistName", checkAuth, async (req, res) => {
    try {
        const { userID, playlistName } = req.params;

        // Verificar si la playlist existe y pertenece al usuario
        const playlist = await Playlist.findOne({ UserId: userID, PlaylistName: playlistName });
        if (!playlist) return res.status(404).send("Playlist no encontrada");

        // Eliminar la playlist
        await playlist.delete();

        res.redirect(`/${req.language}/user/${userID}/albums`); // Redirigir de vuelta al perfil del usuario
    } catch (error) {
        console.error(error);
        res.status(500).send("Error interno del servidor");
    }
});

// ==================== WEB PLAYER ROUTES ====================

// Helper: Verificar si el usuario está en un canal de voz
async function getUserVoiceChannel(client, guildId, userId) {
  try {
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return null;
    
    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member || !member.voice.channel) return null;
    
    return {
      id: member.voice.channel.id,
      name: member.voice.channel.name,
      type: member.voice.channel.type
    };
  } catch (err) {
    console.error('Error getting voice channel:', err);
    return null;
  }
}

// Helper: Obtener información del player actual
function getPlayerInfo(client, guildId) {
  const player = client.manager?.players?.get(guildId);
  if (!player) return null;
  
  const track = player.queue.current;
  
  return {
    connected: player.connected,
    playing: player.playing,
    paused: player.paused,
    position: player.position,
    volume: player.volume,
    loop: player.trackRepeat ? 'track' : player.queueRepeat ? 'queue' : 'off',
    current: track ? {
      title: track.title,
      author: track.author,
      duration: track.duration,
      thumbnail: track.thumbnail || track.displayThumbnail?.(),
      uri: track.uri,
      requester: track.requester ? {
        id: track.requester.id,
        username: track.requester.username
      } : null
    } : null,
    queue: player.queue.map(t => ({
      title: t.title,
      author: t.author,
      duration: t.duration,
      thumbnail: t.thumbnail || t.displayThumbnail?.(),
      uri: t.uri
    }))
  };
}

// GET - Página principal del web player
app.get('/:lang/dashboard/:guildId/player', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const userId = req.user.id;
  
  try {
    // Obtener metadata del guild
    let name = 'Servidor';
    let iconURL = 'https://cdn.discordapp.com/embed/avatars/0.png';
    
    if (req.oauthGuild) {
      name = req.oauthGuild.name || name;
      iconURL = buildGuildIconURL(guildId, req.oauthGuild.icon);
    } else if (req.guild) {
      name = req.guild.name || name;
      iconURL = req.guild.iconURL?.({ size: 128, format: 'png' }) || iconURL;
    }
    
    // Verificar si el usuario está en un canal de voz
    const voiceChannel = await getUserVoiceChannel(client, guildId, userId);
    
    // Obtener información del player si existe
    const playerInfo = getPlayerInfo(client, guildId);
    
    return renderTemplate(res, req, '/config/plugins/webplayer.ejs', {
      req,
      translations: req.translations,
      guild: { id: guildId, name, iconURL },
      voiceChannel,
      player: playerInfo,
      userId
    });
  } catch (err) {
    console.error('Error GET player:', err);
    return renderTemplate(res, req, 'error.ejs', {
      req,
      translations: req.translations,
      error: 'No se pudo cargar el reproductor'
    });
  }
});

// GET - Estado actual del player (para polling/actualizaciones)
app.get('/:lang/dashboard/:guildId/player/status', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const userId = req.user.id;
  
  try {
    const voiceChannel = await getUserVoiceChannel(client, guildId, userId);
    const playerInfo = getPlayerInfo(client, guildId);
    
    return res.json({
      success: true,
      voiceChannel,
      player: playerInfo
    });
  } catch (err) {
    console.error('Error player status:', err);
    return res.status(500).json({ success: false, error: 'Error interno' });
  }
});

// POST - Reproducir canción
app.post('/:lang/dashboard/:guildId/player/play', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const userId = req.user.id;
  const { query } = req.body;
  
  try {
    // Verificar que el usuario esté en un canal de voz
    const voiceChannel = await getUserVoiceChannel(client, guildId, userId);
    if (!voiceChannel) {
      return res.status(400).json({ 
        success: false, 
        error: 'Debes estar conectado a un canal de voz' 
      });
    }
    
    if (!query || query.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Debes proporcionar una canción o URL' 
      });
    }
    
    // Obtener o crear player
    let player = client.manager.players.get(guildId);
    
    if (!player) {
      player = client.manager.create({
        guild: guildId,
        voiceChannel: voiceChannel.id,
        textChannel: null, // Web player no necesita canal de texto
        selfDeafen: true
      });
    }
    
    // Conectar si no está conectado
    if (!player.connected) {
      player.connect();
    }
    
    // Buscar canción
    const res_search = await client.manager.search(query, { 
      requester: { id: userId, username: req.user.username }
    });
    
    if (!res_search || !res_search.tracks || res_search.tracks.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'No se encontraron resultados' 
      });
    }
    
    // Agregar a la cola
    if (res_search.loadType === 'PLAYLIST_LOADED') {
      player.queue.add(res_search.tracks);
    } else {
      player.queue.add(res_search.tracks[0]);
    }
    
    // Reproducir si no está reproduciendo
    if (!player.playing && !player.paused) {
      player.play();
    }
    
    const track = res_search.tracks[0];
    
    return res.json({ 
      success: true, 
      message: `Añadido a la cola: ${track.title}`,
      track: {
        title: track.title,
        author: track.author,
        duration: track.duration,
        thumbnail: track.thumbnail || track.displayThumbnail?.()
      }
    });
  } catch (err) {
    console.error('Error play:', err);
    return res.status(500).json({ success: false, error: 'Error al reproducir' });
  }
});

// POST - Pausar/Reanudar
app.post('/:lang/dashboard/:guildId/player/pause', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    player.pause(!player.paused);
    
    return res.json({ 
      success: true, 
      paused: player.paused,
      message: player.paused ? 'Pausado' : 'Reanudado'
    });
  } catch (err) {
    console.error('Error pause:', err);
    return res.status(500).json({ success: false, error: 'Error al pausar' });
  }
});

// POST - Siguiente canción
app.post('/:lang/dashboard/:guildId/player/skip', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    if (!player.queue.current) {
      return res.status(400).json({ success: false, error: 'No hay canción reproduciéndose' });
    }
    
    player.stop();
    
    return res.json({ success: true, message: 'Canción saltada' });
  } catch (err) {
    console.error('Error skip:', err);
    return res.status(500).json({ success: false, error: 'Error al saltar' });
  }
});

// POST - Canción anterior
app.post('/:lang/dashboard/:guildId/player/previous', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    if (!player.queue.previous) {
      return res.status(400).json({ success: false, error: 'No hay canción anterior' });
    }
    
    player.queue.unshift(player.queue.previous);
    player.stop();
    
    return res.json({ success: true, message: 'Reproduciendo canción anterior' });
  } catch (err) {
    console.error('Error previous:', err);
    return res.status(500).json({ success: false, error: 'Error al retroceder' });
  }
});

// POST - Cambiar volumen
app.post('/:lang/dashboard/:guildId/player/volume', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const { volume } = req.body;
  
  try {
    if (volume === undefined || volume < 0 || volume > 100) {
      return res.status(400).json({ success: false, error: 'Volumen inválido (0-100)' });
    }
    
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    player.setVolume(volume);
    
    return res.json({ success: true, volume, message: `Volumen ajustado a ${volume}%` });
  } catch (err) {
    console.error('Error volume:', err);
    return res.status(500).json({ success: false, error: 'Error al cambiar volumen' });
  }
});

// POST - Cambiar posición (seek)
app.post('/:lang/dashboard/:guildId/player/seek', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const { position } = req.body;
  
  try {
    if (position === undefined || position < 0) {
      return res.status(400).json({ success: false, error: 'Posición inválida' });
    }
    
    const player = client.manager.players.get(guildId);
    if (!player || !player.queue.current) {
      return res.status(404).json({ success: false, error: 'No hay canción reproduciéndose' });
    }
    
    player.seek(position);
    
    return res.json({ success: true, position, message: 'Posición actualizada' });
  } catch (err) {
    console.error('Error seek:', err);
    return res.status(500).json({ success: false, error: 'Error al cambiar posición' });
  }
});

// POST - Cambiar modo de repetición
app.post('/:lang/dashboard/:guildId/player/loop', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const { mode } = req.body; // 'off', 'track', 'queue'
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    switch (mode) {
      case 'track':
        player.setTrackRepeat(true);
        player.setQueueRepeat(false);
        break;
      case 'queue':
        player.setTrackRepeat(false);
        player.setQueueRepeat(true);
        break;
      case 'off':
      default:
        player.setTrackRepeat(false);
        player.setQueueRepeat(false);
        break;
    }
    
    return res.json({ success: true, mode, message: `Modo de repetición: ${mode}` });
  } catch (err) {
    console.error('Error loop:', err);
    return res.status(500).json({ success: false, error: 'Error al cambiar modo de repetición' });
  }
});

// POST - Mezclar cola
app.post('/:lang/dashboard/:guildId/player/shuffle', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    if (player.queue.length === 0) {
      return res.status(400).json({ success: false, error: 'La cola está vacía' });
    }
    
    player.queue.shuffle();
    
    return res.json({ success: true, message: 'Cola mezclada' });
  } catch (err) {
    console.error('Error shuffle:', err);
    return res.status(500).json({ success: false, error: 'Error al mezclar' });
  }
});

// POST - Detener y desconectar
app.post('/:lang/dashboard/:guildId/player/stop', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    player.destroy();
    
    return res.json({ success: true, message: 'Reproductor detenido' });
  } catch (err) {
    console.error('Error stop:', err);
    return res.status(500).json({ success: false, error: 'Error al detener' });
  }
});

// POST - Remover canción de la cola
app.post('/:lang/dashboard/:guildId/player/remove', checkAuth, ensureGuildManage, async (req, res) => {
  const guildId = req.params.guildId;
  const { index } = req.body;
  
  try {
    const player = client.manager.players.get(guildId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'No hay reproductor activo' });
    }
    
    if (index === undefined || index < 0 || index >= player.queue.length) {
      return res.status(400).json({ success: false, error: 'Índice inválido' });
    }
    
    const removed = player.queue.remove(index);
    
    return res.json({ 
      success: true, 
      message: `Removido: ${removed.title}`,
      removed: {
        title: removed.title,
        author: removed.author
      }
    });
  } catch (err) {
    console.error('Error remove:', err);
    return res.status(500).json({ success: false, error: 'Error al remover canción' });
  }
});

// Configuración de PayPal
// Configuración de PayPal IPN
const paypalIpnHandler = express.raw({ type: 'application/x-www-form-urlencoded' });
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "smtp.sendgrid.net",
    port: 587,
    secure: false, // Cambiar a true si usas el puerto 465
    auth: {
        user: "apikey", // SIEMPRE "apikey", no tu correo
        pass: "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", // La API Key de SendGrid
    },
});

// Middleware para parsear datos de formulario
app.use(express.urlencoded({ extended: false }));

app.post('/ipn', async (req, res) => {
    const ipnData = req.body;
    
    console.log('IPN recibido:', JSON.stringify(ipnData, null, 2));
    
    try {
        // Validaciones iniciales
        const txnId = ipnData.txn_id;
        if (!txnId) {
            console.error('IPN sin ID de transacción', ipnData);
            return res.status(200).send('OK');
        }

        // Verificar transacción duplicada
        const existingTransaction = await Transaction.findOne({ paymentId: txnId });
        if (existingTransaction) {
            console.log(`Transacción duplicada detectada: ${txnId}`);
            return res.status(200).send('OK');
        }

        // Preparar verificación con PayPal
        const verificationBody = new URLSearchParams(ipnData);
        verificationBody.append('cmd', '_notify-validate');
        
        // Seleccionar URL de PayPal según el entorno
        const paypalUrl = process.env.NODE_ENV === 'production' 
            ? 'https://www.paypal.com/cgi-bin/webscr'
            : 'https://ipnpb.sandbox.paypal.com/cgi-bin/webscr';
            
        // Verificar con PayPal
        const response = await fetch(paypalUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: verificationBody.toString()
        });

        const verificationText = await response.text();
        console.log()
        console.log('Respuesta de verificación PayPal:', verificationText);
        
        // Verificación de PayPal exitosa
        if (ipnData.payment_status !== 'verified') {
            // Validaciones de seguridad
            const receiverEmail = ipnData.payer_email;
            const expectedEmail = process.env.PAYPAL_RECEIVER_EMAIL || ipnData.payer_email;
            
            if (expectedEmail && receiverEmail !== expectedEmail) {
                console.error(`Email de receptor incorrecto: ${receiverEmail}, esperado: ${expectedEmail}`);
                return res.status(200).send('OK');
            }
            
            // Validar moneda
            const currency = ipnData.mc_currency;
            const expectedCurrency = process.env.EXPECTED_CURRENCY || 'USD';
            
            if (currency !== expectedCurrency) {
                console.error(`Moneda incorrecta: ${currency}, esperada: ${expectedCurrency}`);
                return res.status(200).send('OK');
            }
            
            // Verificar estado del pago
            if (ipnData.payment_status !== 'Completed') {
                console.log(`IPN recibido pero el estado no es 'Completed': ${ipnData.payment_status}`);
                return res.status(200).send('OK');
            }

            // Validar ID de usuario
            const userId = ipnData.custom;
            if (!userId) {
                console.error('No se encontró ID de usuario en el campo custom');
                return res.status(200).send('OK');
            }
            
            // Generar código premium
            const codePremium = voucher_codes.generate({
                pattern: "####-####-####"
            })[0].toUpperCase();
           
            // Determinar tipo de plan
            const itemName = ipnData.item_name || '';
            const planType = itemName.toLowerCase();
            const durationPlan = planType.includes('permanente') ? 'lifetime' : 
                                 planType.includes('mensual') ? 'monthly' : 'yearly';

            // Guardar código premium
            const premiumCode = new Code({
                code: codePremium || "Test",
                plan: planType || "Test",
                duration: durationPlan || "111111",
                createdAt: new Date()
            });
            await premiumCode.save();
                    
            // Crear registro de transacción
            const transaction = new Transaction({
                userId,
                paymentId: txnId,
                plan: planType || "Test",
                code: codePremium || "Test",
                duration: durationPlan || "11111",
                amount: ipnData.mc_gross,
                currency: ipnData.mc_currency,
                payerEmail: ipnData.payer_email,
                status: 'Completado',
                rawIpnData: JSON.stringify(ipnData),
                createdAt: new Date()
            });
            await transaction.save();
            
            // Calcular fechas de expiración
            const currentDate = new Date();
            const currentTimestamp = currentDate.getTime();

            let expirationTimestamp;
            switch (durationPlan) {
                case "lifetime":
                case "infinity":
                    expirationTimestamp = 0;
                    break;
                case "yearly":
                    expirationTimestamp = currentTimestamp + (365 * 24 * 60 * 60 * 1000);
                    break;
                case "monthly":
                    expirationTimestamp = currentTimestamp + (30 * 24 * 60 * 60 * 1000);
                    break;
                default:
                    expirationTimestamp = currentTimestamp;
            }

            // Actualizar usuario a premium
            const updateResult = await User.findOneAndUpdate(
                { Id: userId },
                { 
                    isPremium: true,
                    premium: {
                        redeemedBy: [codePremium],
                        redeemedAt: currentTimestamp,
                        expiresAt: expirationTimestamp,
                        plan: planType
                    }
                },
                { new: true }
            );
            
            // Manejar resultado de actualización
            if (!updateResult) {
                console.error(`Usuario con ID ${userId} no encontrado`);
                return res.status(200).send('OK');
            }

            console.log(`Usuario ${userId} actualizado a premium con código: ${codePremium}`);
            
            // Envío de email de confirmación
            try {
const mailOptions = {
    from: "soporte@kazuto.app",
    to: receiverEmail,
    subject: "¡Felicidades! Ahora eres Premium en Kazuto 🚀",
    html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 10px; overflow: hidden;">
            <div style="background-color: #1e1e2f; padding: 20px; text-align: center;">
                <img src="https://kazuto.app/files/kazutoicon.png" alt="Kazuto Bot Studios" style="width: 80px; border-radius: 50%;">
                <h2 style="color: #fff; margin-top: 10px;">Kazuto Bot Studios</h2>
            </div>
            
            <img src="https://kazuto.app/files/banner.png" alt="Banner Kazuto" style="width: 100%; display: block;">
            
            <div style="padding: 20px;">
                <h3 style="color: #333; text-align: center;">¡Gracias por tu compra, ${receiverEmail}! 🎉</h3>
                <p style="color: #555; font-size: 16px;">Ahora eres <strong>Premium</strong> y puedes disfrutar de todos los beneficios exclusivos.</p>
                
                <div style="background-color: #f4f4f4; padding: 15px; border-radius: 8px; margin: 15px 0;">
                    <p style="margin: 5px 0;"><strong>Tu código premium:</strong> <span style="color: #1e88e5;">https://kazuto.app/es/gift/${codePremium}</span></p>
                    <p style="margin: 5px 0;"><strong>Plan adquirido:</strong> ${planType}</p>
                    <p style="margin: 5px 0;"><strong>Fecha de activación:</strong> ${new Date().toLocaleDateString()}</p>
                    <p style="margin: 5px 0;">
                        <strong>Expiración:</strong> 
                        ${expirationTimestamp ? `<span style="color: red;">${new Date(expirationTimestamp).toLocaleDateString()}</span>` : "<span style='color: green;'>Este plan es vitalicio.</span>"}
                    </p>
                </div>

                <p style="color: #555; text-align: center;">Si tienes alguna duda, contáctanos en <a href="mailto:soporte@kazuto.app" style="color: #1e88e5;">soporte@kazuto.app</a></p>
            </div>

            <div style="background-color: #1e1e2f; padding: 15px; text-align: center;">
                <p style="color: #fff; font-size: 14px;">© 2025 Kazuto Bot Studios | Todos los derechos reservados</p>
            </div>
        </div>
    `
};


                await transporter.sendMail(mailOptions);
                console.log(`✅ Email de confirmación enviado a ${receiverEmail}`);
            } catch (emailError) {
                console.error("❌ Error enviando email de confirmación:", emailError);
            }

        } else if (verificationText === 'INVALID') {
            console.error('PayPal IPN verificado como INVALID');
        } else {
            console.error(`Respuesta inesperada de PayPal: ${verificationText}`);
        }
        
    } catch (error) {
        console.error('Error procesando IPN:', error);
    }
    
    // Siempre responder con 200 OK
    return res.status(200).send('OK');
});
// Rutas de redirección separadas para el cliente
app.get('/payment-success', (req, res) => {
    res.render('payment-success', { code: req.query.code });
});

app.get('/payment-cancel', (req, res) => {
    res.render('payment-cancel');
});

// Ruta para mostrar el estado de la suscripción
app.get('/subscription-status/:userId', checkAuth, async (req, res) => {
    try {
        // Verificar que el usuario solo pueda ver su propia información
        if (req.user.id !== req.params.userId) {
            return res.status(403).send('No tienes permiso para ver esta información');
        }
        
        const userId = req.params.userId;
        const userData = await User.findOne({ Id: userId });
        
        if (!userData) {
            return res.status(404).send('Usuario no encontrado');
        }

        // Obtener todas las transacciones del usuario
        const transactions = await Transaction.find({
            userId: userId
        }).sort({ createdAt: -1 }); // Ordenar por fecha, las más recientes primero

        renderTemplate(res, req, "/users/subscription.ejs", { 
            req,
            translations: req.translations,
            userData,
            transactions,
            activeTab: 'subscription'
        });
    } catch (error) {
        console.error('Error al obtener estado de suscripción:', error);
        res.status(500).send('Error del servidor');
    }
});
  
app.post("/generate-code", checkAuth, async (req, res) => {
    try {
        // Aquí ejecuta tu lógica para generar los códigos premium
        // Puedes acceder a los datos del formulario desde req.body

        const plan = req.body.plan; // Obtener el plan desde el formulario
        const amount = req.body.amount; // Obtener la cantidad desde el formulario

        console.log(plan)

        let codes = [];

        for (let i = 0; i < amount; i++) {
            // Generar código premium y guardarlo en la base de datos
            const codePremium = voucher_codes.generate({ pattern: "####-####-####" });

            const code = codePremium.toString().toUpperCase();
            const findCode = await Code.findOne({ code: code });

            if (!findCode) {
                await Code.create({ code: code, plan: plan });

                codes.push(`${i + 1} - ${code}`);
            }
        }

        res.status(200).json({ success: true, message: "Códigos premium generados exitosamente", codes: codes });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Hubo un error al generar los códigos premium" });
    }
});


  //--
    app.get("*", (req, res) => {
      var fullUrl = req.protocol + '://' + req.get('host') + req.originalUrl;



      if (fullUrl == domain || fullUrl == `${domain}/style.css` || fullUrl == `${domain.host}/style.css` || fullUrl == `${domain.host}/favico.ico` ) {

        renderTemplate(res, req, "index.ejs", {req, translations: req.translations });


      } else {

        renderTemplate(res, req, "404.ejs");
      }
    });

const ports = [25821];

ports.forEach(port => {
    app.listen(port, () => console.log(`Servidor corriendo en el puerto ${port}`));
    });
}

