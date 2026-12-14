const electronInstaller = require('electron-winstaller');
const path = require('path');

async function generarExe() {
    try {
        console.log('Generando instalador .exe único (puede tardar 1-2 minutos)...');
        await electronInstaller.createWindowsInstaller({
            appDirectory: path.join(__dirname, 'dist/PapeleriaChopoPOS-win32-x64'),
            outputDirectory: path.join(__dirname, 'instalador-final'),
            authors: 'Papeleria Chopo',
            exe: 'PapeleriaChopoPOS.exe',
            setupExe: 'Instalador_PapeleriaChopo_POS.exe',
            noMsi: true
        });
        console.log('¡Listo! Tu archivo único está en la carpeta instalador-final/');
    } catch (e) {
        console.error('Error:', e.message);
    }
}
generarExe();