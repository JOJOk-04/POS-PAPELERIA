let listaUsuarios = [];
let rolActual = '';

document.addEventListener('DOMContentLoaded', () => {
    const nombre = sessionStorage.getItem('usuarioLogueado');
    const rol = sessionStorage.getItem('rolLogueado');

    if (!nombre || !rol) {
        alert('Sesión no iniciada. Por favor ingresa desde http://localhost:3000/login.html');
        window.location.href = 'login.html';
        return;
    }

    rolActual = rol.toLowerCase();
    document.getElementById('lblAdminTop').innerText = `${rol}: ${nombre}`;

    // Botón Cerrar Sesión
    document.getElementById('btnCerrarSesion').addEventListener('click', () => {
        sessionStorage.clear();
        window.location.href = 'login.html';
    });

    // Ocultar botón Nuevo Usuario si no es admin
    const btnAbrirUsuario = document.getElementById('btnAbrirUsuario');
    if (!rolActual.includes('admin')) {
        btnAbrirUsuario.style.display = 'none';
    }

    // Eventos del Modal
    const modalUsuario = document.getElementById('modalUsuario');
    btnAbrirUsuario.addEventListener('click', () => modalUsuario.classList.remove('hidden'));
    document.getElementById('btnCerrarUsuario').addEventListener('click', () => modalUsuario.classList.add('hidden'));
    document.getElementById('btnCancelarUsuario').addEventListener('click', () => modalUsuario.classList.add('hidden'));

    // Buscador en vivo
    document.getElementById('filtroUsuario').addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        renderizarUsuarios(listaUsuarios.filter(u => u.nombre.toLowerCase().includes(q)));
    });

    // Guardar nuevo usuario
    document.getElementById('formNuevoUsuario').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nuevo = {
            nombre: document.getElementById('txtNombreUsuario').value.trim(),
            password_usuario: document.getElementById('txtPassUsuario').value.trim(),
            rol: document.getElementById('selectRolUsuario').value
        };

        try {
            const res = await fetch('http://localhost:3000/api/usuarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevo)
            });
            const datos = await res.json();

            if (datos.exito) {
                alert('✅ Usuario registrado con éxito');
                modalUsuario.classList.add('hidden');
                document.getElementById('formNuevoUsuario').reset();
                cargarUsuarios();
            } else {
                alert('Error: ' + (datos.mensaje || 'No se pudo guardar'));
            }
        } catch (error) {
            alert('Error de conexión con el servidor.');
        }
    });

    cargarUsuarios();
});

function mostrarSkeletonUsuarios() {
    const tbody = document.getElementById('tablaUsuarios');
    let filas = '';
    for (let i = 0; i < 4; i++) {
        filas += `
            <tr class="animate-pulse">
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-12"></div></td>
                <td class="p-4"><div class="h-4 bg-slate-200 rounded w-44"></div></td>
                <td class="p-4"><div class="h-6 bg-slate-200 rounded-full w-28 mx-auto"></div></td>
                <td class="p-4"><div class="h-5 bg-slate-200 rounded w-8 mx-auto"></div></td>
            </tr>
        `;
    }
    tbody.innerHTML = filas;
}

async function cargarUsuarios() {
    const tbody = document.getElementById('tablaUsuarios');
    try {
        const res = await fetch('http://localhost:3000/api/usuarios');
        const datos = await res.json();

        // Soporta tanto si el servidor devuelve un array directo como si devuelve { usuarios: [...] }
        listaUsuarios = Array.isArray(datos) ? datos : (datos.usuarios || []);

        document.getElementById('kpiTotalUsuarios').innerText = listaUsuarios.length;
        document.getElementById('kpiTotalCajeros').innerText = listaUsuarios.filter(u => u.rol.toLowerCase().includes('cajero')).length;
        document.getElementById('kpiTotalAdmins').innerText = listaUsuarios.filter(u => u.rol.toLowerCase().includes('admin')).length;

        renderizarUsuarios(listaUsuarios);
    } catch (error) {
        console.error('Error cargando usuarios:', error);
        tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-red-500">Error conectando con el servidor. Verifica que POSController.js esté corriendo.</td></tr>';
    }
}

function renderizarUsuarios(usuarios) {
    const tbody = document.getElementById('tablaUsuarios');
    tbody.innerHTML = '';

    if (usuarios.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-slate-400">No hay usuarios registrados.</td></tr>';
        return;
    }

    usuarios.forEach(u => {
        const esAdmin = u.rol.toLowerCase().includes('admin');
        const badgeRol = esAdmin
            ? `<span class="bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-semibold text-xs">👑 Administrador</span>`
            : `<span class="bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-semibold text-xs">Cajero</span>`;

        const accion = rolActual.includes('admin')
            ? `<button type="button" onclick="eliminarUsuario(${u.id_usuario}, '${u.nombre}')" class="text-red-500 hover:text-red-700 p-1 cursor-pointer" title="Eliminar">🗑️</button>`
            : `<span class="text-xs text-gray-400">Solo lectura</span>`;

        tbody.innerHTML += `
            <tr class="hover:bg-gray-50 transition-colors">
                <td class="p-4 text-slate-500 text-sm font-mono">#${String(u.id_usuario).padStart(3, '0')}</td>
                <td class="p-4 text-slate-800 font-bold">${u.nombre}</td>
                <td class="p-4 text-center">${badgeRol}</td>
                <td class="p-4 text-center">${accion}</td>
            </tr>
        `;
    });
}

window.eliminarUsuario = async function (id, nombre) {
    if (!confirm(`¿Seguro que deseas eliminar al usuario "${nombre}"?`)) return;

    try {
        const res = await fetch(`http://localhost:3000/api/usuarios/${id}`, { method: 'DELETE' });
        const datos = await res.json();
        if (datos.exito) {
            cargarUsuarios();
        } else {
            alert(datos.mensaje || 'No se pudo eliminar');
        }
    } catch (error) {
        alert('Error de conexión al eliminar usuario.');
    }
};
