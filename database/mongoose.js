const { connect } = require('mongoose');
const GuildSchema = require('./schemas/GuildSchema');
module.exports = class Database {

    connect() {
        console.log(`Conectando a la base de datos`.yellow);

        connect("mongodb+srv://Kazito:3216138289jp@kazito.j5ccd9o.mongodb.net/?retryWrites=true&w=majority&appName=Kazito", {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        }).then(() => {
            console.log(`Conectado a la base de datos de MongoDB`.blue)
        }).catch((err) => {
            console.log(`☁ ERROR AL CONECTAR A LA BASE DE DATOS DE MONGODB`.bgRed);
            console.log(err);
        });
    }

  

}