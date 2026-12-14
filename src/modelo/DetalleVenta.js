class DetalleVenta {
    constructor(id_producto, cantidad, precio_unitario) {
        this.id_producto = id_producto || null;
        this.cantidad = parseInt(cantidad, 10);
        this.precio_unitario = parseFloat(precio_unitario);
        this.subtotal = this.cantidad * this.precio_unitario;
    }
}

module.exports = DetalleVenta;