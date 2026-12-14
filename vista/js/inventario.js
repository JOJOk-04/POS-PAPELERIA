let listaProductos = [];

document.addEventListener('DOMContentLoaded', () => {
    const rol = sessionStorage.getItem('rolLogueado');
    if (!rol) return (window.location.href = 'login.html');
    

    cargarInventario();

    document.getElementById('filtroInventario').addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        const filtrados = listaProductos.filter(p =>
            p.nombre.toLowerCase().includes(q) || (p.codigo_barras && p.codigo_barras.toLowerCase().includes(q))
        );
        renderizarTabla(filtrados);
    });

    document.getElementById('formNuevoProducto').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nuevo = {
            id_categoria: parseInt(document.getElementById('prodCategoria').value, 10),
            codigo_barras: document.getElementById('prodCodigo').value.trim(),
            nombre: document.getElementById('prodNombre').value.trim(),
            precio_venta: parseFloat(document.getElementById('prodPrecio').value),
            existencia: parseInt(document.getElementById('prodExistencia').value, 10),
            stock_minimo: parseInt(document.getElementById('prodMinimo').value, 10)
        };

        const res = await fetch('http://localhost:3000/api/productos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevo)
        });
        const datos = await res.json();

        if (datos.exito) {
            cerrarModalProducto();
            document.getElementById('formNuevoProducto').reset();
            cargarInventario();
        } else {
            alert(datos.mensaje);
        }
    });
});

let soloStockBajo = false;

window.filtrarStockBajo = function () {
    soloStockBajo = !soloStockBajo;
    const card = document.getElementById('cardStockBajo');

    if (soloStockBajo) {
        card.classList.add('ring-2', 'ring-red-500', 'bg-red-50');
        const filtrados = listaProductos.filter(p => p.existencia <= p.stock_minimo);
        renderizarTabla(filtrados, false); // false = no sobrescribir los KPIs superiores
    } else {
        card.classList.remove('ring-2', 'ring-red-500', 'bg-red-50');
        renderizarTabla(listaProductos, true);
    }
};

function mostrarSkeletonInventario() {
    const tbody = document.getElementById('tablaInventario');
    let filas = '';
    for (let i = 0; i < 5; i++) {
        filas += `
            <tr class="animate-pulse">
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-24"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-48"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-20"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-16 ml-auto"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-10 mx-auto"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-10 mx-auto"></div></td>
                <td class="p-4"><div class="h-6 bg-slate-200 rounded-full w-24 mx-auto"></div></td>
            </tr>
        `;
    }
    tbody.innerHTML = filas;
}

async function cargarInventario() {
    mostrarSkeletonInventario();
    const res = await fetch('http://localhost:3000/api/productos');
    listaProductos = await res.json();
    renderizarTabla(listaProductos);
}

function renderizarTabla(productos) {
    const tbody = document.getElementById('tablaInventario');
    tbody.innerHTML = '';

    let stockBajoCount = 0;
    let valorTotal = 0;

    productos.forEach(p => {
        const esBajo = p.existencia <= p.stock_minimo;
        if (esBajo) stockBajoCount++;
        valorTotal += parseFloat(p.precio_venta) * p.existencia;

        tbody.innerHTML += `
            <tr class="${esBajo ? 'bg-red-50 hover:bg-red-100/70' : 'hover:bg-slate-50'} transition-colors">
                <td class="p-4 font-mono text-sm text-slate-600">${p.codigo_barras || '-'}</td>
                <td class="p-4 font-semibold text-slate-800">${p.nombre}</td>
                <td class="p-4 text-sm text-slate-500">${p.categoria || 'General'}</td>
                <td class="p-4 text-right font-bold text-slate-700">$ ${parseFloat(p.precio_venta).toFixed(2)}</td>
                <td class="p-4 text-center font-extrabold ${esBajo ? 'text-red-600' : 'text-slate-800'}">${p.existencia}</td>
                <td class="p-4 text-center text-slate-500">${p.stock_minimo}</td>
                <td class="p-4 text-center flex items-center justify-center gap-2">
                    ${esBajo
                        ? '<span class="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">STOCK BAJO</span>'
                        : '<span class="bg-green-100 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full">ÓPTIMO</span>'}
                    <button onclick="resurtirProducto(${p.id_producto}, '${p.nombre}')" class="bg-blue-100 hover:bg-blue-200 text-blue-700 text-xs font-bold px-3 py-1 rounded-lg cursor-pointer">+ Resurtir</button>
                </td>
            </tr>
        `;
    });

    document.getElementById('kpiTotalArticulos').innerText = productos.length;
    document.getElementById('kpiStockBajo').innerText = stockBajoCount;
    document.getElementById('kpiValorInventario').innerText = `$ ${valorTotal.toFixed(2)}`;
}

function pedirCantidadModal(mensaje, valorDefecto = '10') {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:sans-serif;';

        overlay.innerHTML = `
            <div style="background:#fff;padding:24px;border-radius:16px;width:360px;max-width:90%;box-shadow:0 20px 40px rgba(0,0,0,0.25);">
                <p id="lblModalMensaje" style="margin:0 0 14px;font-size:15px;font-weight:700;color:#1e293b;"></p>
                <input id="inputModalCantidad" type="number" min="1" value="${valorDefecto}"
                    style="width:100%;box-sizing:border-box;padding:10px 12px;font-size:16px;border:2px solid #cbd5e1;border-radius:10px;outline:none;margin-bottom:18px;">
                <div style="display:flex;justify-content:flex-end;gap:10px;">
                    <button id="btnModalCancelar" type="button"
                        style="padding:9px 16px;border:none;border-radius:10px;background:#e2e8f0;color:#334155;font-weight:700;cursor:pointer;">Cancelar</button>
                    <button id="btnModalAceptar" type="button"
                        style="padding:9px 16px;border:none;border-radius:10px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer;">Aceptar</button>
                </div>
            </div>
        `;

        overlay.querySelector('#lblModalMensaje').textContent = mensaje;
        document.body.appendChild(overlay);

        const input = overlay.querySelector('#inputModalCantidad');
        input.focus();
        input.select();

        const cerrar = (valor) => {
            overlay.remove();
            resolve(valor);
        };

        overlay.querySelector('#btnModalAceptar').onclick = () => cerrar(input.value);
        overlay.querySelector('#btnModalCancelar').onclick = () => cerrar(null);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') cerrar(input.value);
            if (e.key === 'Escape') cerrar(null);
        });
    });
}

window.resurtirProducto = async function (id, nombre) {
    const cant = await pedirCantidadModal(`¿Cuántas unidades nuevas ingresan de "${nombre}"?`, '10');
    if (!cant || isNaN(cant) || parseInt(cant, 10) <= 0) return;

    const id_usuario = parseInt(sessionStorage.getItem('idLogueado'), 10) || 1;
    try {
        const res = await fetch(`http://localhost:3000/api/productos/${id}/stock`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cantidad_sumar: parseInt(cant, 10), id_usuario })
        });
        const datos = await res.json();
        if (datos.exito) {
            cargarInventario();
        } else {
            alert(datos.mensaje || 'No se pudo actualizar el stock.');
        }
    } catch (error) {
        console.error('Error al resurtir producto:', error);
        alert('Error de conexión al intentar resurtir el producto.');
    }
};

window.abrirModalProducto = () => document.getElementById('modalProducto').classList.remove('hidden');
window.cerrarModalProducto = () => document.getElementById('modalProducto').classList.add('hidden');
window.cerrarSesion = () => { sessionStorage.clear(); window.location.href = 'login.html'; };