document.addEventListener('DOMContentLoaded', () => {
    const formLogin = document.getElementById('formLogin');
    const txtUsuario = document.getElementById('txtUsuario');
    const txtPassword = document.getElementById('txtPassword');
    const btnEntrar = document.getElementById('btnEntrar');
    const mensajeError = document.getElementById('mensajeError');

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        mensajeError.classList.add('hidden');

        const nombre = txtUsuario.value.trim();
        const password = txtPassword.value.trim();

        if (!nombre || !password) return;

        const textoOriginal = btnEntrar.innerHTML;
        btnEntrar.innerHTML = 'Verificando...';
        btnEntrar.disabled = true;

        try {
            const respuesta = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nombre, password })
            });

            const datos = await respuesta.json();

            if (datos.exito) {
                sessionStorage.setItem('idLogueado', datos.usuario.id_usuario);
                sessionStorage.setItem('usuarioLogueado', datos.usuario.nombre);
                sessionStorage.setItem('rolLogueado', datos.usuario.rol);
                window.location.href = 'index.html';
            } else {
                mensajeError.textContent = datos.mensaje || 'Usuario o contraseña incorrectos.';
                mensajeError.classList.remove('hidden');
                txtPassword.value = '';
                txtPassword.focus();
            }
        } catch (error) {
            mensajeError.textContent = 'No se pudo conectar con el servidor (verifica que POSController esté encendido).';
            mensajeError.classList.remove('hidden');
        } finally {
            btnEntrar.innerHTML = textoOriginal;
            btnEntrar.disabled = false;
        }
    });
});