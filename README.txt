# 🏪 POS - Papelería El Chopo

Sistema de Punto de Venta (POS) y gestión administrativa desarrollado para agilizar la operación diaria de mostrador, el control de inventario y los cortes de caja de una papelería.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-47848F?style=for-the-badge&logo=electron&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL%20%2F%20TiDB%20Cloud-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

## ✨ Características principales

* **Punto de Venta (POS):** Registro ágil de ventas en mostrador, cálculo automático de totales y cambio.
* **Control de Inventario y Alertas:** Administración de productos y alertas automáticas cuando el stock baja del mínimo establecido.
* **Corte de Caja:** Resumen y cierre de ingresos por turno para llevar control financiero diario.
* **Gestión de Usuarios y Roles:** Control de acceso diferenciado (administrador / cajero) para proteger funciones sensibles.
* **Base de Datos en la Nube:** Conexión segura mediante SSL/TLS a TiDB Cloud (compatible con MySQL).

## 🛠️ Tecnologías utilizadas

* **Frontend:** HTML5, Tailwind CSS, JavaScript
* **Backend:** Node.js, Express.js
* **Aplicación de escritorio:** Electron.js
* **Base de datos:** TiDB Cloud (MySQL) usando `mysql2/promise`
* **Seguridad y configuración:** Variables de entorno con `dotenv`

## 📸 Capturas de pantalla

> *(Reemplaza estas líneas con tus capturas de pantalla o un GIF de demostración)*

* **Inicio de sesión / Dashboard**

* **Módulo de Ventas (POS)**

* **Inventario y Alertas de Stock**

* **Corte de Caja**

## 🚀 Instalación y ejecución local

1. **Clona el repositorio:**
   ```bash
   git clone [https://github.com/JOJOk-04/POS-PAPELERIA.git](https://github.com/JOJOk-04/POS-PAPELERIA.git)
   cd POS-PAPELERIA
   ```

2. **Instala las dependencias:**
   ```bash
   npm install
   ```

3. **Configura las variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example` y coloca tus credenciales de conexión a la base de datos en la nube:
   ```env
   DB_HOST=tu_host_en_la_nube
   DB_PORT=4000
   DB_USER=tu_usuario
   DB_PASSWORD=tu_contraseña
   DB_NAME=DB_PapeleriaChopo
   ```

4. **Inicia la aplicación:**
   ```bash
   npm start
   ```

## 👨‍💻 Autor

**Jorge Joha Guevara Torres**  
GitHub: [@JOJOk-04](https://github.com/JOJOk-04)