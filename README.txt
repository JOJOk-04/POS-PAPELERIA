# 🖍️ Papelería Chopo — Sistema de Punto de Venta e Inventario (POS)

**Papelería Chopo POS** es una aplicación de escritorio de Punto de Venta, control de inventario y auditoría financiera desarrollada bajo el patrón **Modelo-Vista-Controlador (MVC)** para la operación diaria de la **Papelería Chopo**. Integra un servidor local en Node.js empaquetado con **Electron.js** y sincronización en tiempo real con una base de datos relacional en la nube (**TiDB Cloud / MySQL**).

---

## ✨ Características Principales

- **Acceso seguro y control por roles (RBAC):** Inicio de sesión validado contra la base de datos sin auto-registro público. Restringe al rol **Cajero** únicamente al Punto de Venta y otorga control total al **Administrador** sobre inventario, cortes de caja y personal.
- **Punto de Venta (POS):** Escaneo de códigos de barras o búsqueda manual, carrito dinámico, accesos rápidos de mostrador (*Copias B/N*, *Copias Color*, *Escáner*), cálculo automático de cambio y transacciones ACID que descuentan existencias al instante.
- **Gestión de Inventario y Alertas:** Altas, bajas y modificaciones del catálogo con alertas visuales en rojo cuando un artículo alcanza o cae por debajo de su `stock_minimo`, además de bloqueo automático para evitar ventas sin existencias.
- **Historial de Ventas y Corte de Caja Z:** Consulta auditable de tickets vendidos y herramienta de arqueo físico que compara el efectivo contado contra el total esperado, detectando cuadre exacto, sobrante o faltante.
- **Gestión de Usuarios:** Panel exclusivo para administradores con indicadores de plantilla (*Total Usuarios*, *Cajeros Activos* y *Administradores*) para registrar empleados y asignar o revocar permisos.
- **Aplicación de Escritorio Nativa (.exe):** Empaquetada con Electron.js para abrirse en una ventana independiente sin depender de navegadores externos ni instalaciones locales de MySQL.

---

## 🛠️ Tecnologías Utilizadas

- **Frontend:** HTML5, JavaScript (ES6) y Tailwind CSS v4 (`@tailwindcss/cli`)
- **Backend:** Node.js + Express.js (API REST en puerto `3000`) + CORS
- **Base de Datos:** TiDB Cloud / MySQL (`DB_PapeleriaChopo`, esquema relacional de 8 tablas) conectado vía `mysql2/promise` con SSL (`TLSv1.2`)
- **Empaquetado de Escritorio:** Electron.js, `@electron/packager` y `electron-winstaller`

---

## 🚀 Cómo instalar e iniciar el proyecto

### Opción 1: Ejecutar directamente en Windows (Sin instalar Node.js ni MySQL)

- **Ejecutable directo / portable (recomendado si el instalador falla):** Descomprime la carpeta `dist\PapeleriaChopoPOS-win32-x64` y abre `PapeleriaChopoPOS.exe` sin sacar el archivo de esa carpeta, ya que requiere las librerías (`.dll`) y recursos contiguos para arrancar.
- **Instalador automático (Setup):** Ejecuta `instalador-final\Instalador_PapeleriaChopo_POS.exe`. Si Windows SmartScreen muestra una advertencia, haz clic en **"Más información"** → **"Ejecutar de todas formas"**; al finalizar se creará un acceso directo en el Escritorio.

---

### Opción 2: Correrlo localmente desde el código fuente

#### Requisitos previos
- Tener instalado [Node.js](https://nodejs.org/) (v18 LTS o superior recomendada) y NPM.
- Tener instalado [Git](https://git-scm.com/).
- Contar con conexión a internet para enlazar con la base de datos en la nube.

#### Pasos para correrlo

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/TU_USUARIO/PapeleriaChopo_POS.git](https://github.com/TU_USUARIO/PapeleriaChopo_POS.git)
   cd PapeleriaChopo_POS
   ```

2. **Instalar las dependencias del proyecto:**
   ```bash
   npm install
   ```

3. **Iniciar la aplicación de escritorio (Electron):**
   ```bash
   npm start
   ```
   *(Este comando levanta automáticamente el servidor Express en el puerto `3000` en segundo plano y abre la ventana nativa directamente en el Login).*

4. **Comandos opcionales de desarrollo y compilación:**
   - Compilar cambios de estilos en Tailwind CSS en tiempo real:
     ```bash
     npx @tailwindcss/cli -i ./vista/input.css -o ./vista/output.css --watch
     ```
   - Encender únicamente el servidor backend para abrirlo en navegador (`http://localhost:3000/login.html`):
     ```bash
     node src/controlador/POSController.js
     ```
   - Empaquetar la aplicación portable en `.exe` (carpeta `dist/`):
     ```bash
     npm run build
     ```

---

## 🧪 Cómo probar el sistema

1. **Iniciar sesión:**
   - El sistema no cuenta con auto-registro por seguridad. Utiliza las credenciales de prueba con rol de **Administrador**:
     - **Usuario:** `Jorge Guevara`
     - **Contraseña:** `1234`
2. **Realizar una venta de prueba en el Punto de Venta:**
   - En la barra de búsqueda o escáner, escribe el código de barras `7501234567890` (*Cuaderno Profesional Scribe Raya 100h* — `$35.00`) y presiona `Enter`.
   - Ingresa `50` en **Efectivo Recibido** y presiona **Confirmar** para verificar el cálculo del cambio (`$15.00`) y el descuento automático en el inventario.
3. **Explorar los módulos administrativos:**
   - **Inventario:** Registra un artículo nuevo y verifica las alertas visuales en rojo para productos con stock bajo.
   - **Historial / Ventas:** Consulta las ventas registradas y realiza un **Corte de Caja Z** ingresando el efectivo físico.
   - **Usuarios:** Crea un usuario nuevo con el rol **Cajero**, cierra sesión e inicia con esa cuenta para comprobar que los módulos administrativos quedan restringidos.

> **Nota sobre la base de datos:** El proyecto está preconfigurado para conectarse en tiempo real a **TiDB Cloud** (compatible con MySQL, base de datos `DB_PapeleriaChopo`), por lo que requiere conexión a internet para iniciar sesión y operar. Si deseas correrlo localmente con XAMPP o MySQL Workbench, importa el script SQL de `DB_PapeleriaChopo` y actualiza las credenciales en `src/modelo/ConexionDB.js`.

---

## 📂 Estructura del Proyecto

```text
PapeleriaChopo_POS/
├── src/
│   ├── modelo/          # ConexionDB.js (Pool MySQL/TiDB), Producto.js, Venta.js, DetalleVenta.js, Usuario.js
│   └── controlador/     # POSController.js (Servidor Express, rutas /api/ y transacciones ACID)
├── vista/
│   ├── js/              # pos.js, inventario.js, historial.js, usuarios.js
│   ├── img/             # Logotipo e iconos (logo.png, logo.ico)
│   ├── fonts/           # Tipografía local (LuckiestGuy-Regular.ttf)
│   ├── login.html       # Pantalla de inicio de sesión
│   ├── index.html       # Punto de Venta (POS)
│   ├── inventario.html  # Gestión de mercancía y alertas de stock
│   ├── historial.html   # Historial de ventas y Corte de Caja Z
│   ├── usuarios.html    # Administración de empleados y roles
│   ├── input.css        # Directivas fuente de Tailwind CSS
│   └── output.css       # Hoja de estilos compilada
├── main.js              # Punto de entrada de Electron.js (ventana de escritorio)
└── package.json         # Dependencias, scripts y configuración
```
