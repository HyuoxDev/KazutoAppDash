const { Schema, model } = require("mongoose");

const Playlist = new Schema({
    Username: {
        type: String,
        required: false
    },
    UserId: {
        type: String,
        required: true
    },
    PlaylistName: {
        type: String,
        required: true
    },
    Playlist: {
        type: Array,
        required: true
    },
    CreatedOn: {
        type: Number,
        required: true
    },
    Privacy: {
        type: String,
        required: true,
        default: "Privada"
    },
    ID: {
        type: String,
        required: true,
        unique: true
    },
    Plan: {
        type: String,
        required: true
    }
});

module.exports = model('playlistUsersG', Playlist);
