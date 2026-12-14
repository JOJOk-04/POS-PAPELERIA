const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const http = require('http');

let ventanaPrincipal;

// 1. Arrancar el servidor Express con captura de errores
try {
    require('./src/controlador/POSController');
} catch (error) {
    app.whenReady().then(() => {
        dialog.showErrorBox('Error al iniciar servidor interno', error.stack || error.message);
        app.quit();
    });
}

function esperarServidorYMostrar(url, intentos = 20) {
    http.get(url, () => {
        ventanaPrincipal.loadURL(url);
        ventanaPrincipal.show();
    }).on('error', () => {
        if (intentos > 0) {
            setTimeout(() => esperarServidorYMostrar(url, intentos - 1), 300);
        } else {
            dialog.showErrorBox('Error de conexión', 'El servidor interno (puerto 3000) no respondió a tiempo.');
        }
    });
}

function crearVentana() {
    ventanaPrincipal = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 1024,
        minHeight: 700,
        show: false, // Se mantiene oculta hasta que el login esté listo (evita pantalla blanca)
        autoHideMenuBar: true,
        title: 'Papelería Chopo - Punto de Venta',
        icon: path.join(__dirname, 'vista/img/logo.ico'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    esperarServidorYMostrar('http://localhost:3000/login.html');

    ventanaPrincipal.on('closed', () => {
        ventanaPrincipal = null;
    });
}

app.whenReady().then(crearVentana);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});