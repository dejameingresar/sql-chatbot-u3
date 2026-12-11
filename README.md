# SQL Chatbot en lenguaje natural

Aplicación web que consulta y modifica una base SQL a partir de instrucciones en español o inglés. Curso **SI-783 Base de Datos II**, Actividad Grupal 01-U3.

## Qué hace

- Lista y filtra productos por categoría, stock o precio.
- Cuenta registros y calcula agregados (stock total, precio promedio, más caro/barato).
- Crea, actualiza y elimina productos.
- Muestra la sentencia SQL ejecutada y los parámetros.
- Interfaz de chat con ejemplos rápidos.

El parser convierte la frase a SQL con parámetros y ejecuta la consulta contra una base SQLite en memoria (`alasql`). No usa `eval` ni concatena valores del usuario en el SQL.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/` | Interfaz de chat |
| GET | `/api/chat` | Health check |
| POST | `/api/chat` | `{ "message": "..." }` o `{ "reset": true }` |

## Ejemplos

```
muéstrame los laptops
productos con stock menor a 10
cuántos productos hay
precio promedio
producto más caro
top 3 más caros
agrega producto Teclado HyperX categoria perifericos precio 79 stock 15
actualiza el stock de ThinkPad E14 a 20
elimina el producto JBL Charge 5
```

## Ejecución local

```bash
npm install
npm test
npm start
```

Abre `http://localhost:3000`.

## Despliegue

- Aplicación: https://sql-chatbot-u3.vercel.app/
- Video: https://youtu.be/R3xLRxuVRDc

Vercel detecta `index.html` como sitio estático y `api/chat.js` como función serverless. Cada push a `main` publica una versión nueva por la integración de Git.

## Estructura

```
api/chat.js       función serverless
lib/db.js         base SQLite en memoria y datos semilla
lib/parser.js     traducción de lenguaje natural a intención
lib/chat.js       ejecución SQL y respuestas
index.html        interfaz
tests/            pruebas del parser y del flujo
```
