const express = require('express');
const cors = require('cors');
const path = require('path');

const db = require('../modelo/ConexionDB');
const Usuario = require('../modelo/Usuario');
const Producto = require('../modelo/Producto');
const Venta = require('../modelo/Venta');
const DetalleVenta = require('../modelo/DetalleVenta');

const app = express();
const PORT = 3000;
const fs = require('fs');

// Detecta automáticamente si 'vista' está en la raíz o dentro de 'src/vista'
const rutaRaiz = path.join(__dirname, '../../vista');
const rutaSrc = path.join(__dirname, '../vista');
const rutaVista = fs.existsSync(rutaRaiz) ? rutaRaiz : rutaSrc;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(rutaVista));

app.get('/', (req, res) => {
    res.sendFile(path.join(rutaVista, 'login.html'));
});

app.get('/login.html', (req, res) => {
    res.sendFile(path.join(rutaVista, 'login.html'));
});

// ==========================================
// 1. AUTENTICACIÓN Y USUARIOS
// ==========================================
app.post('/api/login', async (req, res) => {
    const { nombre, password } = req.body;
    try {
        const usuario = await Usuario.autenticar(nombre, password);
        if (!usuario) {
            return res.status(401).json({ exito: false, mensaje: 'Usuario o contraseña incorrectos' });
        }
        res.json({ exito: true, usuario });
    } catch (error) {
        console.error('Error en /api/login:', error);
        res.status(500).json({ exito: false, mensaje: 'Error interno al iniciar sesión' });
    }
});

app.get('/api/usuarios', async (req, res) => {
    try {
        const usuarios = await Usuario.obtenerTodos();
        res.json(usuarios);
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({ exito: false, mensaje: 'Error al obtener usuarios' });
    }
});

app.post('/api/usuarios', async (req, res) => {
    const { nombre, rol, password_usuario } = req.body;
    try {
        const nuevoUsuario = new Usuario(null, nombre, rol, password_usuario);
        await nuevoUsuario.guardar();
        res.json({ exito: true, usuario: nuevoUsuario });
    } catch (error) {
        console.error('Error al registrar usuario:', error);
        res.status(500).json({ exito: false, mensaje: 'Error al registrar usuario' });
    }
});

app.delete('/api/usuarios/:id', async (req, res) => {
    let conexion;
    try {
        conexion = await db.obtenerConexion();
        await conexion.execute('DELETE FROM usuarios WHERE id_usuario = ?', [req.params.id]);
        res.json({ exito: true, mensaje: 'Usuario eliminado' });
    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        res.status(500).json({ exito: false, mensaje: 'No se puede eliminar este usuario porque ya tiene ventas registradas.' });
    } finally {
        if (conexion) conexion.release();
    }
});

// ==========================================
// 2. PRODUCTOS E INVENTARIO
// ==========================================
app.get('/api/productos', async (req, res) => {
    try {
        const productos = await Producto.obtenerTodos();
        res.json(productos);
    } catch (error) {
        res.status(500).json({ exito: false, mensaje: 'Error al cargar catálogo' });
    }
});

app.get('/api/producto/:termino', async (req, res) => {
    try {
        const resultados = await Producto.buscarPorCodigoONombre(req.params.termino);
        if (resultados.length === 0) {
            return res.status(404).json({ exito: false, mensaje: 'Producto no encontrado' });
        }
        res.json({ exito: true, productos: resultados });
    } catch (error) {
        res.status(500).json({ exito: false, mensaje: 'Error al buscar producto' });
    }
});

// Ruta para la cascada (Autocompletado)
app.get('/api/producto/buscar-multiple/:termino', async (req, res) => {
    let conexion;
    try {
        const termino = `%${req.params.termino}%`;
        conexion = await db.obtenerConexion();
        const [filas] = await conexion.execute(
            'SELECT * FROM productos WHERE activo = TRUE AND (codigo_barras LIKE ? OR nombre LIKE ?) LIMIT 10',
            [termino, termino]
        );
        res.json({ exito: true, productos: filas });
    } catch (error) {
        console.error('Error en cascada:', error);
        res.status(500).json({ exito: false, mensaje: 'Error en la búsqueda múltiple.' });
    } finally {
        if (conexion) conexion.release();
    }
});

app.post('/api/productos', async (req, res) => {
    const { id_categoria, codigo_barras, nombre, precio_venta, existencia, stock_minimo } = req.body;
    try {
        const nuevo = new Producto(null, id_categoria, codigo_barras, nombre, precio_venta, existencia, stock_minimo);
        await nuevo.guardar();
        res.json({ exito: true, producto: nuevo });
    } catch (error) {
        res.status(500).json({ exito: false, mensaje: 'Error al guardar producto (verifica que el código de barras no esté repetido)' });
    }
});

app.put('/api/productos/:id/stock', async (req, res) => {
    const { cantidad_sumar, id_usuario } = req.body;
    const id_producto = req.params.id;
    let conexion;
    try {
        conexion = await db.obtenerConexion();
        await conexion.beginTransaction();

        const [rows] = await conexion.execute('SELECT existencia FROM productos WHERE id_producto = ? FOR UPDATE', [id_producto]);
        if (rows.length === 0) throw new Error('Producto no encontrado');

        const nuevaExistencia = rows[0].existencia + parseInt(cantidad_sumar, 10);
        await conexion.execute('UPDATE productos SET existencia = ? WHERE id_producto = ?', [nuevaExistencia, id_producto]);
        await conexion.execute(
            `INSERT INTO movimientosinventario (id_producto, tipo_movimiento, cantidad, existencia_resultante, motivo, id_usuario)
             VALUES (?, 'ENTRADA', ?, ?, 'Resurtido de inventario', ?)`,
            [id_producto, cantidad_sumar, nuevaExistencia, id_usuario || null]
        );

        await conexion.commit();
        res.json({ exito: true, nuevaExistencia });
    } catch (error) {
        if (conexion) await conexion.rollback();
        res.status(500).json({ exito: false, mensaje: 'Error al actualizar stock' });
    } finally {
        if (conexion) conexion.release();
    }
});

// ==========================================
// 3. PUNTO DE VENTA (COBRO CON TRANSACCIÓN ACID)
// ==========================================
app.post('/api/venta', async (req, res) => {
    const { folio, subtotal, total, efectivo_recibido, cambio, metodo_pago, id_usuario, carrito } = req.body;
    try {
        const detalles = carrito.map(item => new DetalleVenta(item.id_producto, item.cantidad, item.precio_unitario));
        const nuevaVenta = new Venta(folio, subtotal, total, efectivo_recibido, cambio, metodo_pago, id_usuario, detalles);
        const resultado = await nuevaVenta.registrarTransaccion();
        res.json({ exito: true, ...resultado });
    } catch (error) {
        console.error('Error procesando venta:', error);
        res.status(500).json({ exito: false, mensaje: 'Error al registrar la venta en base de datos' });
    }
});

// ==========================================
// 4. HISTORIAL DE VENTAS Y CORTE DE CAJA
// ==========================================
app.get('/api/ventas', async (req, res) => {
    let conexion;
    try {
        conexion = await db.obtenerConexion();
        const [ventas] = await conexion.execute(
            `SELECT v.*, u.nombre AS cajero 
             FROM ventas v 
             LEFT JOIN usuarios u ON v.id_usuario = u.id_usuario 
             ORDER BY v.fecha_hora DESC`
        );
        res.json(ventas);
    } catch (error) {
        res.status(500).json({ exito: false, mensaje: 'Error al consultar historial' });
    } finally {
        if (conexion) conexion.release();
    }
});

app.get('/api/alertas', async (req, res) => {
    let conexion;
    try {
        conexion = await db.obtenerConexion();
        const [alertas] = await conexion.execute(
            `SELECT a.*, p.nombre, p.codigo_barras 
             FROM alertasstock a 
             INNER JOIN productos p ON a.id_producto = p.id_producto 
             WHERE a.estado = 'PENDIENTE' 
             ORDER BY a.fecha_hora DESC`
        );
        res.json(alertas);
    } catch (error) {
        res.status(500).json({ exito: false, mensaje: 'Error al consultar alertas' });
    } finally {
        if (conexion) conexion.release();
    }
});

// Encender servidor
app.listen(PORT, () => {
    console.log(`Servidor de Papelería Chopo corriendo en http://localhost:${PORT}`);
});