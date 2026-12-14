const FONDO_INICIAL = 500.00;
let todasLasVentas = [];
let ventasEfectivoHoy = 0;
let ventasOtrosHoy = 0;

document.addEventListener('DOMContentLoaded', () => {
    const nombre = sessionStorage.getItem('usuarioLogueado');
    const rol = sessionStorage.getItem('rolLogueado');
    if (!nombre) return (window.location.href = 'login.html');
   

    document.getElementById('lblUsuarioTop').innerText = `${rol}: ${nombre}`;
    document.getElementById('lblCajeroCorte').innerText = `Cajero: ${nombre}`;
    document.getElementById('lblFechaHoy').innerText = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });

    cargarHistorial();

    document.getElementById('filtroFolio').addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        const filtradas = todasLasVentas.filter(v => v.folio.toLowerCase().includes(q));
        renderizarTablaVentas(filtradas);
    });
});

function mostrarSkeletonHistorial() {
    const tbody = document.getElementById('tablaHistorial');
    let filas = '';
    for (let i = 0; i < 5; i++) {
        filas += `
            <tr class="animate-pulse">
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-24"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-36"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-28"></div></td>
                <td class="p-4"><div class="h-6 bg-slate-200 rounded-full w-20 mx-auto"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-20 ml-auto"></div></td>
            </tr>
        `;
    }
    tbody.innerHTML = filas;
}

async function cargarHistorial() {
    mostrarSkeletonHistorial();
    const res = await fetch('http://localhost:3000/api/ventas');
    todasLasVentas = await res.json();

    const hoy = new Date();
    const hace7Dias = new Date();
    hace7Dias.setDate(hoy.getDate() - 7);

    let sumaDia = 0;
    let sumaSemana = 0;
    ventasEfectivoHoy = 0;
    ventasOtrosHoy = 0;

    todasLasVentas.forEach(v => {
        const fechaVenta = new Date(v.fecha_hora);
        const total = parseFloat(v.total);
        const esHoy = fechaVenta.toDateString() === hoy.toDateString();

        if (esHoy) {
            sumaDia += total;
            if (v.metodo_pago.toLowerCase() === 'efectivo') {
                ventasEfectivoHoy += total;
            } else {
                ventasOtrosHoy += total;
            }
        }
        if (fechaVenta >= hace7Dias) {
            sumaSemana += total;
        }
    });

    const totalEsperado = FONDO_INICIAL + ventasEfectivoHoy;

    document.getElementById('lblVentaDia').innerText = `$ ${sumaDia.toFixed(2)}`;
    document.getElementById('lblVentaSemana').innerText = `$ ${sumaSemana.toFixed(2)}`;
    document.getElementById('lblEfectivoCaja').innerText = `$ ${totalEsperado.toFixed(2)}`;

    renderizarTablaVentas(todasLasVentas);
}

function renderizarTablaVentas(ventas) {
    const tbody = document.getElementById('tablaHistorial');
    tbody.innerHTML = '';

    if (ventas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center text-slate-400">No hay ventas registradas aún.</td></tr>';
        return;
    }

    ventas.forEach(v => {
        const fechaFormateada = new Date(v.fecha_hora).toLocaleString('es-MX');
        tbody.innerHTML += `
            <tr class="hover:bg-slate-50 transition-colors">
                <td class="p-4 font-bold text-slate-800">${v.folio}</td>
                <td class="p-4 text-sm text-slate-500">${fechaFormateada}</td>
                <td class="p-4 text-sm font-medium text-slate-700">${v.cajero || 'Sistema'}</td>
                <td class="p-4 text-center">
                    <span class="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">${v.metodo_pago}</span>
                </td>
                <td class="p-4 text-right font-extrabold text-slate-800">$ ${parseFloat(v.total).toFixed(2)}</td>
            </tr>
        `;
    });
}

window.abrirModalCorte = function () {
    const esperado = FONDO_INICIAL + ventasEfectivoHoy;
    document.getElementById('corteVentasEfectivo').innerText = `$ ${ventasEfectivoHoy.toFixed(2)}`;
    document.getElementById('corteVentasOtros').innerText = `$ ${ventasOtrosHoy.toFixed(2)}`;
    document.getElementById('corteTotalEsperado').innerText = `$ ${esperado.toFixed(2)}`;
    document.getElementById('inputEfectivoFisico').value = '';
    document.getElementById('modalCorte').classList.remove('hidden');
};

window.cerrarModalCorte = () => document.getElementById('modalCorte').classList.add('hidden');

window.confirmarCorteCaja = function () {
    const fisico = parseFloat(document.getElementById('inputEfectivoFisico').value);
    if (isNaN(fisico)) return alert('Ingresa la cantidad de efectivo físico contado en caja.');

    const esperado = FONDO_INICIAL + ventasEfectivoHoy;
    const diferencia = fisico - esperado;
    const cajero = sessionStorage.getItem('usuarioLogueado') || 'Cajero';

    if (Math.abs(diferencia) < 0.01) {
        alert(`✅ CORTE CUADRADO PERFECTAMENTE\n\nSe generará el Ticket Z de cierre.`);
    } else if (diferencia < 0) {
        alert(`⚠️ FALTANTE EN CAJA: $${Math.abs(diferencia).toFixed(2)}\n\nSe generará el Ticket Z de cierre.`);
    } else {
        alert(`ℹ️ SOBRANTE EN CAJA: $${diferencia.toFixed(2)}\n\nSe generará el Ticket Z de cierre.`);
    }

    imprimirTicketCorteZ(ventasEfectivoHoy, ventasOtrosHoy, esperado, fisico, cajero);
    cerrarModalCorte();
};

function imprimirTicketCorteZ(efectivoVentas, otrosPagos, esperado, fisico, cajero) {
    const fechaActual = new Date().toLocaleString('es-MX');
    const diferencia = fisico - esperado;

    let mensajeDiferencia = 'CORTE CUADRADO EXACTO';
    if (diferencia > 0.009) mensajeDiferencia = `SOBRANTE EN CAJA: $${diferencia.toFixed(2)}`;
    else if (diferencia < -0.009) mensajeDiferencia = `FALTANTE EN CAJA: $${Math.abs(diferencia).toFixed(2)}`;

    const htmlTicketCorte = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Corte de Caja Z</title>
            <style>
                @page { margin: 0; size: 80mm auto; }
                body { 
                    font-family: 'Courier New', Courier, monospace; 
                    width: 72mm; margin: 0 auto; padding: 4mm;
                    font-size: 12px; color: black; text-align: center;
                }
                .bold { font-weight: bold; }
                .linea { border-bottom: 1px dashed black; margin: 8px 0; }
                .izquierda { text-align: left; }
                .fila { display: flex; justify-content: space-between; margin: 3px 0; }
                .alerta { border: 1px solid black; padding: 5px; margin-top: 10px; font-weight: bold; }
            </style>
        </head>
        <body>
            <h2 style="margin-bottom: 2px;">PAPELERÍA CHOPO</h2>
            <p style="margin-top: 0; font-size: 10px;">REPORTE DE CORTE DE CAJA Z</p>
            <div class="linea"></div>
            
            <div class="izquierda" style="font-size: 11px;">
                <p>Fecha: ${fechaActual}<br>Cajero: ${cajero}</p>
            </div>
            
            <div class="linea"></div>
            <p class="bold izquierda">INGRESOS DEL DÍA</p>
            
            <div class="fila"><span>Fondo Inicial:</span><span>$${FONDO_INICIAL.toFixed(2)}</span></div>
            <div class="fila"><span>Ventas (Efectivo):</span><span>$${efectivoVentas.toFixed(2)}</span></div>
            <div class="fila"><span>Ventas (Tarjeta/Trans):</span><span>$${otrosPagos.toFixed(2)}</span></div>
            
            <div class="linea"></div>
            <div class="fila bold" style="font-size: 14px;">
                <span>TOTAL ESPERADO:</span>
                <span>$${esperado.toFixed(2)}</span>
            </div>
            
            <div class="linea"></div>
            <p class="bold izquierda">ARQUEO FÍSICO</p>
            <div class="fila"><span>Efectivo Contado:</span><span>$${fisico.toFixed(2)}</span></div>
            
            <div class="alerta">
                ${mensajeDiferencia}
            </div>
            
            <div class="linea"></div>
            <br><br>
            <p>_______________________</p>
            <p style="font-size: 10px;">Firma Cajero</p>
        </body>
        </html>
    `;

    const ventanaImpresion = window.open('', '_blank', 'width=400,height=600');
    ventanaImpresion.document.write(htmlTicketCorte);
    ventanaImpresion.document.close();
    ventanaImpresion.focus();

    setTimeout(() => {
        ventanaImpresion.print();
        ventanaImpresion.close();
    }, 500);
}

window.cerrarSesion = () => { sessionStorage.clear(); window.location.href = 'login.html'; };