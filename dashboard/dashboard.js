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
const PlayerSettings = require("../database/schemas/PlayerSchema");
const Ticket = require("../database/schemas/Chat");
const User = require("../database/schemas/User");
const Levels = require("../database/schemas/Levels");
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
  },
  (accessToken, refreshToken, profile, done) => {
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
    const userPlaylist = await Playlist.findOne({ UserId: userId });
    const usuarioName = userPlaylist.Username;
    // Obtener información del usuario
    const userData = await User.findOne({ Id: userId });
    
    if (!userData) {
      return res.status(404).render('error', { 
        error: 'Usuario no encontrado',
        user: req.user || null
      });
    }
    
    // Obtener nivel del usuario
    const userLevel = await Levels.findOne({ userId });
    
    // Determinar si el usuario está logueado y si es el mismo perfil
    const isLoggedIn = req.user ? true : false;
    const isOwnProfile = isLoggedIn && req.user.id === userId;
    
    // Obtener playlists según las condiciones:
    // - Si es su propio perfil, mostrar todas
    // - Si no, mostrar solo las públicas
    const query = isOwnProfile 
      ? { UserId: userId } 
      : { UserId: userId, Privacy: { $ne: "Privada" } };
    
    // Paginación
    const page = parseInt(req.query.page) || 1;
    const limit = 15;
    const skip = (page - 1) * limit;
    
    // Obtener playlists con paginación
    const playlists = await Playlist.find(query)
      .sort({ CreatedOn: -1 })
      .skip(skip)
      .limit(limit);
    
    // Contar total de playlists para la paginación
    const totalPlaylists = await Playlist.countDocuments(query);
    const totalPages = Math.ceil(totalPlaylists / limit);
    
    // Determinar plan premium
    const premiumPlan = userData.isPremium ? userData.premium.plan : 'Gratuito';
    
    // Renderizar la vista
    renderTemplate(res, req, 'publicProfile.ejs', {
      req,
      translations: req.translations, 
      user: req.user || null,
      userData,
      usuarioName,
      userLevel: userLevel || { level: 1, xp: 0 },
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
    res.status(500).render('error', { 
      error: 'Error al cargar el perfil',
      user: req.user || null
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
// Ruta para obtener más playlists vía AJAX (para paginación sin recargar)
app.post('/:lang/profile/:userId/playlists', async (req, res) => {
  try {
    const userId = req.params.userId;
    const page = parseInt(req.body.page) || 1;
    const limit = 15;
    const skip = (page - 1) * limit;
    
    // Determinar si el usuario está logueado y si es el mismo perfil
    const isLoggedIn = req.user ? true : false;
    const isOwnProfile = isLoggedIn && req.user.id === userId;
    
    // Filtrar según condiciones
    const query = isOwnProfile 
      ? { UserId: userId } 
      : { UserId: userId, Privacy: { $ne: "Privada" } };
    
    // Obtener playlists para la página solicitada
    const playlists = await Playlist.find(query)
      .sort({ CreatedOn: -1 })
      .skip(skip)
      .limit(limit);
    
    // Devolver solo los datos necesarios como JSON
    res.json({
      playlists,
      currentPage: page
    });
    
  } catch (error) {
    console.error('Error al obtener playlists:', error);
    res.status(500).json({ error: 'Error al cargar playlists' });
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
  app.get("/dashboard", checkAuth, (req, res) => {
    renderTemplate(res, req, "/config/dashboard.ejs", { perms: Permissions });
  });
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


app.get("/:lang/contacto", checkAuth, async (req, res) => {
    try {
       
        const tickets = await Ticket.find({ userId: req.user.id });
        const allTickets = await Ticket.find();
        renderTemplate(res, req, "/contacto.ejs", { req, tickets, allTickets, translations: req.translations  });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al cargar los tickets.");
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





app.post('/:lang/create-ticket', checkAuth, async (req, res) => {
    try {
        const { message } = req.body;
        const newTicket = new Ticket({
            userId: req.user.id,
            message: message
        });
        await newTicket.save();
        res.redirect(`/${req.language}/contacto`); // Redirigir de vuelta a la página de contacto
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al crear el ticket.");
    }
});
// Middleware para verificar si el usuario es el propietario del ticket o un administrador
function checkTicketAccess(req, res, next) {
    const adminIds = ["631510830332248095", "894309600029999104"];
    Ticket.findById(req.params.ticketId, (err, ticket) => {
        if (err || !ticket) {
            return res.status(404).send("Ticket no encontrado.");
        }
        // Verificar si el usuario es el creador del ticket o un admin
        if (req.user.id === ticket.userId || adminIds.includes(req.user.id)) {
            return next(); // Permitir el acceso
        } else {
            return res.status(403).send('No tienes acceso a cerrar este ticket.'); // Denegar acceso
        }
    });
}

// Ruta para cerrar un ticket
app.post('/:lang/close-ticket/:ticketId', checkAuth, checkTicketAccess, async (req, res) => {
    try {
        await Ticket.findByIdAndUpdate(req.params.ticketId, { closed: true });
        res.redirect(`/${req.language}/contacto`); // Redirigir a la página de contacto
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al cerrar el ticket.");
    }
});
// Ruta para reabrir un ticket
app.post('/:lang/reopen-ticket/:ticketId', checkAuth, checkTicketAccess, async (req, res) => {
    try {
        await Ticket.findByIdAndUpdate(req.params.ticketId, { closed: false });
        res.redirect(`/${req.language}/contacto`); // Redirigir a la página de contacto
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al reabrir el ticket.");
    }
});


// Ruta para enviar un mensaje en el chat
app.post('/:lang/ticket/:ticketId/message', checkAuth, checkTicketAccess, async (req, res) => {
    try {
        const { message } = req.body;
        const username = req.user.username; // Asegúrate de que `req.user.username` esté disponible
        await Ticket.findByIdAndUpdate(
            req.params.ticketId,
            { $push: { chat: { username, message } } } // Guarda el nombre de usuario en lugar de la ID
        );
        res.redirect(`/${req.language}/ticket/${req.params.ticketId}`); // Redirigir a la página del ticket
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al enviar el mensaje.");
    }
});
// Ruta para eliminar un ticket
app.post('/:lang/delete-ticket/:ticketId', checkAuth, checkTicketAccess, async (req, res) => {
    try {
        await Ticket.findByIdAndDelete(req.params.ticketId);
        res.redirect(`/${req.language}/contacto`); // Redirigir a la página de contacto después de eliminar
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al eliminar el ticket.");
    }
});


// Ruta para acceder a un ticket específico
app.get('/:lang/ticket/:ticketId', checkAuth, checkTicketAccess, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.ticketId);
        if (!ticket) {
            return res.status(404).send("Ticket no encontrado.");
        }
        renderTemplate(res, req, "/ticket.ejs", { req, translations: req.translations, ticket }); // Renderizar la vista del ticket
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al cargar el ticket.");
    }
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

