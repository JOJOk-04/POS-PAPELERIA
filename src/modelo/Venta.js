const db = require('./ConexionDB');

class Venta {
    constructor(folio, subtotal, total, efectivo_recibido, cambio, metodo_pago, id_usuario, detalles = []) {
        this.folio = folio;
        this.subtotal = parseFloat(subtotal);
        this.total = parseFloat(total);
        this.efectivo_recibido = parseFloat(efectivo_recibido);
        this.cambio = parseFloat(cambio);
        this.metodo_pago = metodo_pago || 'Efectivo';
        this.id_usuario = id_usuario || null;
        this.detalles = detalles;
    }

    async registrarTransaccion() {
        const conexion = await db.obtenerConexion();
        try {
            await conexion.beginTransaction();

            // 1. Insertar cabecera de venta
            const [resVenta] = await conexion.execute(
                `INSERT INTO ventas (folio, subtotal, total, efectivo_recibido, cambio, metodo_pago, id_usuario) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [this.folio, this.subtotal, this.total, this.efectivo_recibido, this.cambio, this.metodo_pago, this.id_usuario]
            );
            const id_venta = resVenta.insertId;

            // 2. Procesar cada partida del carrito
            for (const item of this.detalles) {
                const idProd = item.id_producto ?? null;
                const subtotalItem = item.cantidad * item.precio_unitario;

                await conexion.execute(
                    `INSERT INTO detalleventa (id_venta, id_producto, cantidad, precio_unitario, subtotal) 
                     VALUES (?, ?, ?, ?, ?)`,
                    [id_venta, idProd, item.cantidad, item.precio_unitario, subtotalItem]
                );

                // Si es un producto físico registrado en catálogo, descontar stock y auditar
                if (idProd !== null) {
                    const [prodRows] = await conexion.execute(
                        'SELECT existencia, stock_minimo FROM productos WHERE id_producto = ? FOR UPDATE',
                        [idProd]
                    );

                    if (prodRows.length > 0) {
                        const nuevaExistencia = Math.max(0, prodRows[0].existencia - item.cantidad);
                        const stockMinimo = prodRows[0].stock_minimo;

                        await conexion.execute(
                            'UPDATE productos SET existencia = ? WHERE id_producto = ?',
                            [nuevaExistencia, idProd]
                        );

                        await conexion.execute(
                            `INSERT INTO movimientosinventario (id_producto, tipo_movimiento, cantidad, existencia_resultante, motivo, id_usuario) 
                             VALUES (?, 'SALIDA', ?, ?, ?, ?)`,
                            [idProd, item.cantidad, nuevaExistencia, `Venta ${this.folio}`, this.id_usuario]
                        );

                        // Generar alerta automática si cayó al stock mínimo
                        if (nuevaExistencia <= stockMinimo) {
                            await conexion.execute(
                                `INSERT INTO alertasstock (id_producto, existencia_detectada, stock_minimo, estado) 
                                 VALUES (?, ?, ?, 'PENDIENTE')`,
                                [idProd, nuevaExistencia, stockMinimo]
                            );
                        }
                    }
                }
            }

            // 3. Registrar comprobante en tabla tickets
            await conexion.execute(
                `INSERT INTO tickets (id_venta, tipo_comprobante, ruta_archivo) VALUES (?, 'Ticket POS', ?)`,
                [id_venta, `tickets/${this.folio}.pdf`]
            );

            await conexion.commit();
            return { id_venta, folio: this.folio };
        } catch (error) {
            await conexion.rollback();
            throw error;
        } finally {
            conexion.release();
        }
    }
}

module.exports = Venta;