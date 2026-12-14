let carrito = [];
let totalVenta = 0;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificar sesión y aplicar control de roles (RBAC)
    const usuarioNombre = sessionStorage.getItem('usuarioLogueado');
    const usuarioRol = sessionStorage.getItem('rolLogueado');

    if (!usuarioNombre) {
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('lblCajeroActivo').innerHTML = `
        <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
        ${usuarioRol}: ${usuarioNombre}
    `;



    // Referencias DOM
    const inputBuscar = document.getElementById('inputBuscar');
    const btnIrCobrar = document.getElementById('btnIrCobrar');
    const btnRegresar = document.getElementById('btnRegresar');
    const selectMetodoPago = document.getElementById('selectMetodoPago');
    const seccionEfectivo = document.getElementById('seccionEfectivo');
    const seccionCambio = document.getElementById('seccionCambio');
    const inputEfectivo = document.getElementById('inputEfectivo');
    const inputCambio = document.getElementById('inputCambio');
    const btnFinalizarVenta = document.getElementById('btnFinalizarVenta');

    // ==========================================
// LÓGICA DE CASCADA (AUTOCOMPLETADO)
// ==========================================
const contenedorBuscador = inputBuscar.parentNode;
const listaResultados = document.createElement('ul');
listaResultados.id = 'listaResultados';
listaResultados.className = 'absolute z-50 w-full bg-white border border-gray-200 rounded-xl shadow-2xl mt-2 hidden max-h-60 overflow-y-auto divide-y divide-gray-100 top-full left-0';
contenedorBuscador.appendChild(listaResultados);

let timeoutBuscador;

inputBuscar.addEventListener('input', () => {
    clearTimeout(timeoutBuscador);
    const termino = inputBuscar.value.trim();

    if (termino.length < 2) {
        listaResultados.classList.add('hidden');
        return;
    }

    timeoutBuscador = setTimeout(async () => {
        try {
            const respuesta = await fetch(`http://localhost:3000/api/producto/buscar-multiple/${encodeURIComponent(termino)}`);
            const datos = await respuesta.json();

            if (datos.exito && datos.productos && datos.productos.length > 0) {
                listaResultados.innerHTML = '';
                datos.productos.forEach(prod => {
                    const li = document.createElement('li');
                    li.className = 'p-4 hover:bg-blue-50 cursor-pointer flex justify-between items-center transition-colors';
                    li.innerHTML = `
                        <div>
                            <p class="font-bold text-slate-800">${prod.nombre}</p>
                            <p class="text-xs text-slate-500 font-mono">${prod.codigo_barras || 'SIN CÓDIGO'} • Stock: ${prod.existencia}</p>
                        </div>
                        <span class="font-black text-green-600">$${parseFloat(prod.precio_venta || prod.precio).toFixed(2)}</span>
                    `;

                    li.onmousedown = (e) => {
                        e.preventDefault();
                        agregarAlCarrito(prod);
                        inputBuscar.value = '';
                        listaResultados.classList.add('hidden');
                        inputBuscar.focus();
                    };
                    listaResultados.appendChild(li);
                });
                listaResultados.classList.remove('hidden');
            } else {
                listaResultados.innerHTML = '<li class="p-4 text-slate-500 text-center font-medium">No se encontraron productos...</li>';
                listaResultados.classList.remove('hidden');
            }
        } catch (error) {
            console.error("Error al cargar sugerencias:", error);
        }
    }, 250);
});

// Ocultar cascada si haces clic fuera del buscador
document.addEventListener('click', (e) => {
    if (!contenedorBuscador.contains(e.target)) {
        listaResultados.classList.add('hidden');
    }
});
    // Buscar al presionar Enter
    inputBuscar.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            const termino = inputBuscar.value.trim();
            if (!termino) return;

            try {
                const res = await fetch(`http://localhost:3000/api/producto/${encodeURIComponent(termino)}`);
                const datos = await res.json();

                if (datos.exito && datos.productos && datos.productos.length > 0) {
                    // Si coincide exacto por código o solo hay 1 resultado, agregar directo
                    const exacto = datos.productos.find(p => p.codigo_barras === termino) || datos.productos[0];
                    agregarAlCarrito(exacto);
                    inputBuscar.value = '';
                } else {
                    alert('Producto no encontrado en el catálogo.');
                }
            } catch (error) {
                alert('Error de conexión con el servidor.');
            }
        }
    });

    btnIrCobrar.addEventListener('click', () => cambiarVistaPago(true));
    btnRegresar.addEventListener('click', () => cambiarVistaPago(false));

    selectMetodoPago.addEventListener('change', (e) => {
        if (e.target.value === 'Efectivo') {
            seccionEfectivo.style.display = 'block';
            seccionCambio.style.display = 'block';
            inputEfectivo.focus();
        } else {
            seccionEfectivo.style.display = 'none';
            seccionCambio.style.display = 'none';
        }
    });

    inputEfectivo.addEventListener('input', () => {
        const efectivo = parseFloat(inputEfectivo.value) || 0;
        const cambio = efectivo - totalVenta;
        inputCambio.value = (cambio >= 0 && totalVenta > 0) ? cambio.toFixed(2) : '0.00';
    });

    // Confirmar y guardar venta en MySQL
    btnFinalizarVenta.addEventListener('click', async () => {
        const metodo = selectMetodoPago.value;
        let efectivo = totalVenta;
        let cambioFinal = 0;

        if (metodo === 'Efectivo') {
            efectivo = parseFloat(inputEfectivo.value) || 0;
            if (efectivo < totalVenta) {
                return alert('El efectivo ingresado no es suficiente para cubrir el total.');
            }
            cambioFinal = parseFloat((efectivo - totalVenta).toFixed(2));
        }

        const folioGenerado = 'TKT-' + Date.now().toString().slice(-6);
        const idUsuario = parseInt(sessionStorage.getItem('idLogueado'), 10) || 1;

        btnFinalizarVenta.disabled = true;
        try {
            const respuesta = await fetch('http://localhost:3000/api/venta', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    folio: folioGenerado,
                    subtotal: totalVenta,
                    total: totalVenta,
                    efectivo_recibido: efectivo,
                    cambio: cambioFinal,
                    metodo_pago: metodo,
                    id_usuario: idUsuario,
                    carrito: carrito.map(item => ({
                        id_producto: item.id_producto,
                        cantidad: item.cantidad,
                        precio_unitario: item.precio
                    }))
                })
            });

            const resultado = await respuesta.json();
            if (resultado.exito) {
                imprimirTicketVenta(folioGenerado, totalVenta, efectivo, cambioFinal, metodo, carrito);
                carrito = [];
                actualizarInterfaz();
                selectMetodoPago.value = 'Efectivo';
                seccionEfectivo.style.display = 'block';
                seccionCambio.style.display = 'block';
                cambiarVistaPago(false);
            } else {
                alert('Error al guardar venta: ' + resultado.mensaje);
            }
        } catch (error) {
            alert('No se pudo conectar con el servidor para procesar el cobro.');
        } finally {
            btnFinalizarVenta.disabled = false;
        }
    });
});

function agregarAlCarrito(productoBD) {
    if (productoBD.existencia <= 0) {
        return alert(`Stock insuficiente: "${productoBD.nombre}" tiene 0 existencias.`);
    }

    const precioUnitario = parseFloat(productoBD.precio_venta);
    const existente = carrito.find(p => p.id_producto === productoBD.id_producto);

    if (existente) {
        if (existente.cantidad + 1 > productoBD.existencia) {
            return alert(`Stock insuficiente: solo quedan ${productoBD.existencia} piezas disponibles.`);
        }
        existente.cantidad += 1;
        existente.subtotal = existente.cantidad * precioUnitario;
    } else {
        carrito.push({
            id_producto: productoBD.id_producto,
            codigo_barras: productoBD.codigo_barras || 'SIN-COD',
            nombre: productoBD.nombre,
            precio: precioUnitario,
            existenciaMax: productoBD.existencia,
            cantidad: 1,
            subtotal: precioUnitario
        });
    }
    actualizarInterfaz();
}

window.agregarServicioRapido = function (nombreServicio, precioUnitario) {
    const existente = carrito.find(p => p.nombre === nombreServicio && p.id_producto === null);

    if (existente) {
        existente.cantidad += 1;
        existente.subtotal = existente.cantidad * precioUnitario;
    } else {
        carrito.push({
            id_producto: null,
            codigo_barras: 'SERVICIO',
            nombre: nombreServicio,
            precio: parseFloat(precioUnitario),
            existenciaMax: 999999,
            cantidad: 1,
            subtotal: parseFloat(precioUnitario)
        });
    }
    actualizarInterfaz();
};

function actualizarInterfaz() {
    const tablaProductos = document.getElementById('tablaProductos');
    tablaProductos.innerHTML = '';
    totalVenta = 0;

    carrito.forEach((item, index) => {
        totalVenta += item.subtotal;
        tablaProductos.innerHTML += `
            <tr class="hover:bg-blue-50/50 transition-colors border-b border-gray-100">
                <td class="p-4 text-slate-600 font-mono text-sm">${item.codigo_barras}</td>
                <td class="p-4 text-slate-800 font-medium">${item.nombre}</td>
                <td class="p-4 text-center">
                    <div class="flex items-center justify-center gap-3">
                        <button onclick="disminuirCantidad(${index})" class="w-7 h-7 flex items-center justify-center bg-gray-200 hover:bg-gray-300 rounded-full font-bold text-slate-700 transition-colors cursor-pointer">-</button>
                        <span class="font-bold text-slate-700 w-6 text-center">${item.cantidad}</span>
                        <button onclick="aumentarCantidad(${index})" class="w-7 h-7 flex items-center justify-center bg-gray-200 hover:bg-gray-300 rounded-full font-bold text-slate-700 transition-colors cursor-pointer">+</button>
                    </div>
                </td>
                <td class="p-4 text-right font-bold text-slate-700">$ ${item.subtotal.toFixed(2)}</td>
                <td class="p-4 text-center">
                    <button onclick="eliminarDelCarrito(${index})" class="bg-red-100 text-red-600 hover:bg-red-500 hover:text-white px-3 py-1 rounded-md font-bold transition-colors cursor-pointer">X</button>
                </td>
            </tr>
        `;
    });

    document.getElementById('lblTotalPrincipal').innerText = `$ ${totalVenta.toFixed(2)}`;
    document.getElementById('lblTotalPago').innerText = `$ ${totalVenta.toFixed(2)}`;
}

window.aumentarCantidad = function (index) {
    if (carrito[index].cantidad + 1 > carrito[index].existenciaMax) {
        return alert(`Stock insuficiente: máximo ${carrito[index].existenciaMax} unidades.`);
    }
    carrito[index].cantidad += 1;
    carrito[index].subtotal = carrito[index].cantidad * carrito[index].precio;
    actualizarInterfaz();
};

window.disminuirCantidad = function (index) {
    if (carrito[index].cantidad > 1) {
        carrito[index].cantidad -= 1;
        carrito[index].subtotal = carrito[index].cantidad * carrito[index].precio;
        actualizarInterfaz();
    } else {
        eliminarDelCarrito(index);
    }
};

window.eliminarDelCarrito = function (index) {
    carrito.splice(index, 1);
    actualizarInterfaz();
    if (carrito.length === 0 && !document.getElementById('vistaPago').classList.contains('hidden')) {
        cambiarVistaPago(false);
    }
};

window.vaciarCarrito = function () {
    if (carrito.length > 0 && confirm('¿Estás seguro de que deseas vaciar el carrito?')) {
        carrito = [];
        actualizarInterfaz();
        if (!document.getElementById('vistaPago').classList.contains('hidden')) cambiarVistaPago(false);
    }
};

function cambiarVistaPago(mostrarPago) {
    const vistaResumen = document.getElementById('vistaResumen');
    const vistaPago = document.getElementById('vistaPago');
    if (mostrarPago) {
        if (carrito.length === 0) return alert('Agrega artículos al carrito antes de cobrar.');
        vistaResumen.classList.add('hidden');
        vistaPago.classList.remove('hidden');
        document.getElementById('inputEfectivo').value = '';
        document.getElementById('inputCambio').value = '0.00';
        document.getElementById('inputEfectivo').focus();
    } else {
        vistaPago.classList.add('hidden');
        vistaResumen.classList.remove('hidden');
        document.getElementById('inputBuscar').focus();
    }
}
function imprimirTicketVenta(folio, total, efectivo, cambio, metodoPago, carritoVendido) {
    let htmlTicket = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Ticket ${folio}</title>
            <style>
                @page { margin: 0; size: 80mm auto; }
                body { 
                    font-family: 'Courier New', Courier, monospace; 
                    width: 72mm; 
                    margin: 0 auto; 
                    padding: 4mm;
                    font-size: 12px; 
                    color: black;
                }
                .centrado { text-align: center; }
                .derecha { text-align: right; }
                .bold { font-weight: bold; }
                .linea { border-bottom: 1px dashed black; margin: 5px 0; }
                table { width: 100%; border-collapse: collapse; margin-top: 5px; }
                th { text-align: left; border-bottom: 1px solid black; padding-bottom: 3px; }
                td { padding: 3px 0; }
                .totales-grid { margin-top: 10px; width: 100%; }
            </style>
        </head>
        <body>
            <div class="centrado">
                <h2 style="margin-bottom: 2px;">PAPELERÍA CHOPO</h2>
                <p style="margin-top: 0; font-size: 10px;">
                    Sucursal Principal<br>
                    Folio: ${folio}<br>
                    Fecha: ${new Date().toLocaleString('es-MX')}
                </p>
            </div>
            <div class="linea"></div>
            
            <table>
                <thead>
                    <tr>
                        <th style="width: 15%">Cant</th>
                        <th style="width: 55%">Descripción</th>
                        <th style="width: 30%" class="derecha">Importe</th>
                    </tr>
                </thead>
                <tbody>
    `;

    carritoVendido.forEach(item => {
        const nombreCorto = item.nombre.length > 16 ? item.nombre.substring(0, 16) + '...' : item.nombre;
        htmlTicket += `
                    <tr>
                        <td class="centrado">${item.cantidad}</td>
                        <td>${nombreCorto}</td>
                        <td class="derecha">$${item.subtotal.toFixed(2)}</td>
                    </tr>
        `;
    });

    htmlTicket += `
                </tbody>
            </table>
            <div class="linea"></div>
            
            <table class="totales-grid">
                <tr><td class="bold">TOTAL:</td><td class="derecha bold">$${total.toFixed(2)}</td></tr>
                <tr><td>PAGÓ CON (${metodoPago.toUpperCase()}):</td><td class="derecha">$${efectivo.toFixed(2)}</td></tr>
                <tr><td>CAMBIO:</td><td class="derecha">$${cambio.toFixed(2)}</td></tr>
            </table>

            <div class="linea"></div>
            <div class="centrado" style="margin-top: 15px;">
                <p class="bold">¡Gracias por su compra!</p>
                <p style="font-size: 9px;">Conserve este ticket para cualquier aclaración.</p>
            </div>
        </body>
        </html>
    `;

    const ventanaImpresion = window.open('', '_blank', 'width=400,height=600');
    ventanaImpresion.document.write(htmlTicket);
    ventanaImpresion.document.close();
    ventanaImpresion.focus();

    setTimeout(() => {
        ventanaImpresion.print();
        ventanaImpresion.close();
    }, 500);
}
window.cerrarSesion = function () {
    sessionStorage.clear();
    window.location.href = 'login.html';
};