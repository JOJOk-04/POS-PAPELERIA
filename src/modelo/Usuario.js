const db = require('./ConexionDB');

class Usuario {
    constructor(id_usuario, nombre, rol, password_usuario = null) {
        this.id_usuario = id_usuario;
        this.nombre = nombre;
        this.rol = rol;
        this.password_usuario = password_usuario;
    }

    static async autenticar(nombre, password) {
        const conexion = await db.obtenerConexion();
        try {
            const [filas] = await conexion.execute(
                'SELECT id_usuario, nombre, rol FROM usuarios WHERE nombre = ? AND password_usuario = ?',
                [nombre, password]
            );
            if (filas.length === 0) return null;
            const u = filas[0];
            return new Usuario(u.id_usuario, u.nombre, u.rol);
        } finally {
            conexion.release();
        }
    }

    static async obtenerTodos() {
        const conexion = await db.obtenerConexion();
        try {
            const [filas] = await conexion.execute('SELECT id_usuario, nombre, rol FROM usuarios');
            return filas;
        } finally {
            conexion.release();
        }
    }

    async guardar() {
        const conexion = await db.obtenerConexion();
        try {
            const [resultado] = await conexion.execute(
                'INSERT INTO usuarios (nombre, rol, password_usuario) VALUES (?, ?, ?)',
                [this.nombre, this.rol, this.password_usuario]
            );
            this.id_usuario = resultado.insertId;
            return this;
        } finally {
            conexion.release();
        }
    }
}

module.exports = Usuario;