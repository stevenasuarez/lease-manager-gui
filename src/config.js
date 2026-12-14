// Dirección del backend. Se define en un solo lugar para no repetirla en cada pantalla.
// Por defecto es http://localhost:8080. Para usar otra, cree un archivo .env.local
// con REACT_APP_API_URL=http://otra-direccion:puerto y reinicie "npm start".
export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';
