Una carpeta por recurso: <recurso>/route.js (GET listar, POST crear) y <recurso>/[id]/route.js (GET, PUT, DELETE).
Cada ruta solo llama a las funciones de src/modulos/<modulo>/consultas.js y devuelve JSON.
