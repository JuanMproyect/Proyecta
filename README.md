# PROYECTA – Estimación de la nota final para la asignación de tutorías

![ESTADO](https://img.shields.io/badge/ESTADO-COMPLETADO-brightgreen) ![React](https://img.shields.io/badge/React-v19-blue) ![Vite](https://img.shields.io/badge/Vite-v8-blue) ![React Router](https://img.shields.io/badge/React_Router-v7-blue) ![Bootstrap](https://img.shields.io/badge/Bootstrap-v5.3_%2B_React--Bootstrap-blue) ![Recharts](https://img.shields.io/badge/Recharts-v3-blue) ![Lenguaje](https://img.shields.io/badge/Lenguaje-JavaScript_%28JSX%29-blue) ![Firebase](https://img.shields.io/badge/Firebase-Hosting_%7C_Authentication_%7C_Firestore-blue) ![Base de Datos](https://img.shields.io/badge/Base_de_Datos-SQL_Server-blue) ![ETL](https://img.shields.io/badge/ETL-SSIS_%28Visual_Studio%29-blue) ![Modelo](https://img.shields.io/badge/Modelo-KNIME_%7C_Gradient_Boosted_Trees-blue) ![Tablero](https://img.shields.io/badge/Tablero-Power_BI-blue) ![Datos](https://img.shields.io/badge/Datos-Python_%28pandas%29-blue) ![IDE](https://img.shields.io/badge/IDE-Visual_Studio_Code_%7C_Visual_Studio-blue)

Aplicación web del proyecto final de **Ciencia de Datos II** (CEUTEC, San Pedro Sula).
Al cierre de la semana 5 (I Parcial) muestra la **nota final estimada** de cada estudiante en cada asignatura, marca a quienes están en riesgo de reprobar (nota estimada menor a 65) y permite **asignar tutorías** a tiempo.

> Universidad Horizonte es una institución ficticia; todos los datos son simulados y calibrados con reglamentos y cifras publicadas.

**Web publicada:** https://proyecta-ceutec.web.app

**Autor:** Juan Ramón Morel Madrid (62311926) · **Docente:** Ing. Naomy Zoey Ríos Reyes · **Sección:** 773

## Cómo se generan los datos que muestra la web

```
ProyectaOLTP (SQL Server) + Registro_Tutorias.xlsx
        │  ETL en SQL Server Integration Services (extraer, limpiar con 25 reglas, cargar)
        ▼
ProyectaDW (Data Warehouse en estrella)  →  dw.fact_matricula_sem5
        │  exportación
        ▼
KNIME: regresión lineal, Random Forest y Gradient Boosted Trees (entrenados con 2025, probados con 2026)
        │  predicciones_knime.csv  (modelo principal: Gradient Boosted Trees, MAE 5.53, R² 0.826)
        ▼
scripts/preparar_datos_web.py  →  public/data/*.json  →  esta web
```

La web publica las estimaciones del período (una "foto" al cierre de la semana 5). Las **tutorías asignadas** sí son en vivo: se guardan en **Cloud Firestore**.

## Pantallas

| Pantalla | Para qué sirve |
|---|---|
| Panel | Matrículas en riesgo, riesgo por área, histórico de no aprobación y secciones más críticas |
| Secciones | Todas las secciones del período, con filtros por área y modalidad |
| Sección | Cada estudiante con su barra de nota (puntos ganados, estimación ± error del modelo y línea de 65) |
| Estudiante | Detalle de la estimación y simulador "¿Qué pasa si…?" (tutorías y asistencia) |
| Tutorías | Cola priorizada, tutorías asignadas, tutores necesarios por área y descarga CSV |
| Cómo se estima | Comparación de los métodos (MAE, RMSE, R², detección) |

## Ejecutar en tu computadora

Requisitos: **Node.js 20.19 o más reciente** (`node -v`).

```
npm install
npm run dev
```

Abre http://localhost:5173. Sin archivo `.env`, la app funciona en **modo demostración** (cualquier correo entra y las tutorías se guardan solo en el navegador).

## Conectar Firebase y publicar

1. Crea un proyecto en https://console.firebase.google.com y activa **Authentication** (correo y contraseña) y **Cloud Firestore**.
2. Copia `.env.example` como `.env` y llénalo con la configuración de tu app web de Firebase.
3. Publica:

```
npm install -g firebase-tools
firebase login
firebase use --add
npm run deploy
```

La guía paso a paso está en `Guia_Paso6_Firebase_Web.docx`.

## Actualizar los datos

Después de volver a ejecutar el ETL y el workflow de KNIME:

```
python scripts/preparar_datos_web.py ..\03_EDA\datos public\data ..\04_Modelo_KNIME\resultados\predicciones_knime.csv
npm run deploy
```

(o doble clic en `PUBLICAR_DATOS.cmd`; requiere Python con pandas y scikit-learn).

## Estructura

```
public/data/          meta.json, secciones.json, estudiantes.json, historico.json
scripts/              preparar_datos_web.py (exportación del DW + predicciones de KNIME → JSON)
src/estado.jsx        carga de datos, sesión y tutorías (Firebase o modo demostración)
src/firebase.js       conexión con Firebase (lee el archivo .env)
src/components/ui.jsx barra de nota, reloj del período, insignias de riesgo
src/pages/            Panel, Secciones, Seccion, Estudiante, Tutorias, Modelo, Login
firebase.json         configuración de Hosting y Firestore
firestore.rules       solo usuarios con sesión leen y escriben tutorías
```
