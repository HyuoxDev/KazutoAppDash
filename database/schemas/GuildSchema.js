const {Schema, model} = require('mongoose');

const GuildSchema = new Schema({
    guildID: String,
    reaccion_roles: Array,
    sistema_tickets: {type: Object, default: {canal: "", mensaje: ""}},
    sugerencias: {type: String},
    bienvenidas: {type: String},
    emojiy: {type: String, default: "1052258683347812402"},
    emojin: {type: String, default: "1052258614389248143"},

    niveles: {type: Object, default: {canal: "", mensaje: ""}},
    prefix: {
        type: String,
        default: process.env.PREFIX
    },
    language: {
        type: String,
        default: process.env.LANGUAGE
    },
})

module.exports = model("ServersConfigX", GuildSchema);