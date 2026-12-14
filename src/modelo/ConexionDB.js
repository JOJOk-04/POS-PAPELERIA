require('dotenv').config();
const mysql = require('mysql2/promise');

class ConexionDB {
    constructor() {
        this.configuracion = {
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT) || 4000,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            ssl: {
                minVersion: 'TLSv1.2',
                rejectUnauthorized: true
            }
        };
        this.pool = mysql.createPool(this.configuracion);
    }

    async obtenerConexion() {
        try {
            const conexion = await this.pool.getConnection();
            return conexion;
        } catch (error) {
            console.error('Error crítico al conectar con la base de datos:', error.message);
            throw error;
        }
    }
}

const db = new ConexionDB();
module.exports = db;