const languages = {
  es: {
    nav: {
      home: "Inicio",
      sources: "Fuentes",
      team: "Equipo",
      profile: "Perfil",
      daily: "Recompensa Diaria",
      shop: "Tienda",
      support: "Soporte",
      logout: "Cerrar sesión",
      login: "Iniciar sesión"

    },
    home: {
      subtitle: "El Espadachín de la Música",
      description: "Experimenta la música como nunca antes con la más alta calidad, filtros, playlist y niveles te esperan.",
      adddiscord: "Añadir a tú servidor",
      joinserver: "Unirse al servidor",
      featurestitle: "Características",
      featureaudiotitle: "Audio de alta Frecuencia",
      featureaudiodescription: "Disfruta de música en alta calidad con opciones de audio personalizadas y efectos inmersivos.",
      featureleveltitle: "Sistema de Economía",
      featureleveldescription: "Sistema de economía basado en niveles y experiencia, los cuales te permiten comprar en la tienda.",
      featurealwaystitle: "24/7 Sin parar",
      featurealwaysdescription: "Reproduce música ininterrumpidamente con el sistema de reconexión automática.",
      featurespecialtitle: "Efectos Especiales",
      featurespecialdescription: "Personaliza tu experiencia con efectos de sonido y filtros suaves.",
      featureplaylisttitle: "Playlists Avanzadas",
      featureplaylistdescription: "Create and share custom playlists with the community and synchronize them between servers.",
      numberstalktitle: "Números que Hablan",
      numberstalkservers: "Servidores",
      numberstalkusers: "Usuarios",
      numberstalkcommands: "Comandos Usados",
      popularcommands: "Comandos Populares",
      popularcommandplay: "Reproduce música desde múltiples fuentes con calidad premium.",
      popularcommandsearch: "Realiza una busqueda avanzada de tus canciones o artistas favoritos.",
      popularcommandalways: "¡Que la música no pare! Mantén conectado el bot al canal de voz 24/7.",
      popularcommandplaylist: "Gestiona tus playlists personalizadas a otro nivel.",
      popularcommandblacklist: "Gestiona el sistema de blacklist de tú servidor, prohíbe el uso del bot a usuarios con comportamientos indebidos.",
      revolutiontitle: "¿Listo para Revolucionar tu Servidor?",
      revolutiondescription: "Únete a la comunidad de Kazuto y lleva tu experiencia musical al siguiente nivel."
    },
    about: {
      title: "Sobre nosotros",
      content: "Información acerca de nuestra empresa"
    }
  },
  en: {
    nav: {
      home: "Home",
      sources: "Sources",
      team: "Team",
      profile: "Profile",
      daily: "Daily Reward",
      shop: "Shop",
      support: "Support",
      logout: "Logout",
      login: "Login"
    },
    home: {
      subtitle: "The Swordsman of Music",
      description: "Experience music like never before with the highest quality; filters, playlists, and levels await you.",
      adddiscord: "Add to your server",
      joinserver: "Join the server",
      featurestitle: "Features",
      featureaudiotitle: "High-Frequency Audio",
      featureaudiodescription: "Enjoy high-quality music with customized audio options and immersive effects.",
      featureleveltitle: "Economy System",
      featureleveldescription: "Economy system based on levels and experience, allowing you to shop in the store.",
      featurealwaystitle: "24/7 Non-stop",
      featurealwaysdescription: "Play music uninterruptedly with the automatic reconnection system.",
      featurespecialtitle: "Special Effects",
      featurespecialdescription: "Customize your experience with sound effects and smooth filters.",
      featureplaylisttitle: "Advanced Playlists",
      featureplaylistdescription: "Create and share custom playlists with the community and synchronize them between servers.",
      numberstalktitle: "Numbers that Speak",
      numberstalkservers: "Servers",
      numberstalkusers: "Users",
      numberstalkcommands: "Commands Used",
      popularcommands: "Popular Commands",
      popularcommandplay: "Play music from multiple sources with premium quality.",
      popularcommandsearch: "Perform an advanced search of your favorite songs or artists.",
      popularcommandalways: "Let the music never stop! Keep the bot connected to the voice channel 24/7.",
      popularcommandplaylist: "Manage your custom playlists to another level.",
      popularcommandblacklist: "Manage your server's blacklist system; prohibit bot usage for users with inappropriate behavior.",
      revolutiontitle: "Ready to Revolutionize your Server?",
      revolutiondescription: "Join the Kazuto community and take your musical experience to the next level."
  },
    about: {
      title: "About Us",
      content: "Information about our company"
    }
  }
};

const languageMiddleware = (req, res, next) => {
  const lang = req.path.split('/')[1];
  if (['es', 'en'].includes(lang)) {
    req.language = lang;
    req.translations = languages[lang];
  } else {
    req.language = 'es'; // idioma por defecto
    req.translations = languages['es'];
  }
  next();
};
module.exports = languageMiddleware;
