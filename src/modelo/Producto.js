const db = require('./ConexionDB');

class Producto {
    constructor(id_producto, id_categoria, codigo_barras, nombre, precio_venta, existencia, stock_minimo, activo = 1) {
        this.id_producto = id_producto;
        this.id_categoria = id_categoria;
        this.codigo_barras = codigo_barras;
        this.nombre = nombre;
        this.precio_venta = parseFloat(precio_venta);
        this.existencia = parseInt(existencia, 10);
        this.stock_minimo = parseInt(stock_minimo, 10);
        this.activo = activo;
    }

    requiereResurtido() {
        return this.existencia <= this.stock_minimo;
    }

    static async buscarPorCodigoONombre(termino) {
        const conexion = await db.obtenerConexion();
        try {
            const [filas] = await conexion.execute(
                `SELECT p.*, c.nombre AS categoria 
                 FROM productos p 
                 LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
                 WHERE p.activo = 1 AND (p.codigo_barras = ? OR p.nombre LIKE ?)`,
                [termino, `%${termino}%`]
            );
            return filas;
        } finally {
            conexion.release();
        }
    }

    static async obtenerTodos() {
        const conexion = await db.obtenerConexion();
        try {
            const [filas] = await conexion.execute(
                `SELECT p.*, c.nombre AS categoria 
                 FROM productos p 
                 LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
                 WHERE p.activo = 1
                 ORDER BY p.nombre ASC`
            );
            return filas;
        } finally {
            conexion.release();
        }
    }

    async guardar() {
        const conexion = await db.obtenerConexion();
        try {
            const [resultado] = await conexion.execute(
                `INSERT INTO productos (id_categoria, codigo_barras, nombre, precio_venta, existencia, stock_minimo, activo) 
                 VALUES (?, ?, ?, ?, ?, ?, 1)`,
                [this.id_categoria || null, this.codigo_barras, this.nombre, this.precio_venta, this.existencia, this.stock_minimo]
            );
            this.id_producto = resultado.insertId;
            return this;
        } finally {
            conexion.release();
        }
    }
}

module.exports = Producto;