// El editor se conecta solo al servidor local de desarrollo. No se incluye en dist.
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const archivos = new Map([
  ['/editar/textos', 'src/config/textos.json'],
  ['/editar/recuerdos', 'src/datos/recuerdos.json'],
]);

export function validarEdicion(original, nuevo, fotos = false) {
  if (typeof original === 'string') return typeof nuevo === 'string' && !!nuevo.trim();
  if (original === null || typeof original !== 'object') return original === nuevo;
  if (!nuevo || typeof nuevo !== 'object' || Array.isArray(original) !== Array.isArray(nuevo)) return false;
  const campos = Object.keys(original);
  return campos.length === Object.keys(nuevo).length && campos.every(campo => {
    if (fotos && !Array.isArray(original) && !['titulo','mensaje'].includes(campo)) {
      return JSON.stringify(original[campo]) === JSON.stringify(nuevo[campo]);
    }
    if (fotos && campo === 'mensaje') return typeof nuevo[campo] === 'string';
    return Object.hasOwn(nuevo, campo) && validarEdicion(original[campo], nuevo[campo], fotos);
  });
}

export function editorLocal() {
  return {
    name: 'editor-de-recuerdos',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const ruta = req.url;
        if (ruta !== '/editar' && !archivos.has(ruta)) return next();
        const responder = (codigo, texto) => {
          res.statusCode = codigo;
          res.end(texto);
        };
        res.setHeader('Cache-Control','no-store');
        res.setHeader('X-Frame-Options','DENY');
        const host = req.headers.host;
        if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
            !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) return responder(403,'Solo en este equipo');
        try {
          if (ruta === '/editar' && req.method === 'GET') {
            res.setHeader('Content-Type','text/html; charset=utf-8');
            return responder(200,readFileSync(new URL('./editor.html',import.meta.url)));
          }
          if (!archivos.has(ruta)) return responder(405,'Método no permitido');
          const archivo = resolve(server.config.root,archivos.get(ruta));
          if (req.method === 'GET') {
            res.setHeader('Content-Type','application/json; charset=utf-8');
            return responder(200,readFileSync(archivo));
          }
          if (req.method !== 'POST' || req.headers.origin !== 'http://'+host ||
              req.headers['content-type'] !== 'application/json') return responder(403,'Solicitud no válida');
          let cuerpo = '';
          req.setEncoding('utf8');
          for await (const bloque of req) {
            cuerpo += bloque;
            if (cuerpo.length > 500000) return responder(413,'El texto es demasiado largo.');
          }
          const { anterior, nuevo } = JSON.parse(cuerpo);
          const actual = readFileSync(archivo,'utf8');
          if (JSON.stringify(JSON.parse(actual)) !== JSON.stringify(anterior)) {
            return responder(409,'El archivo cambió en otra ventana. Copia tus cambios y recarga la página.');
          }
          if (!validarEdicion(anterior,nuevo,ruta.endsWith('/recuerdos'))) {
            return responder(400,'Revisa que los títulos y las frases tengan texto.');
          }
          const respaldo = resolve(server.config.root,'output/respaldo');
          mkdirSync(respaldo,{recursive:true});
          writeFileSync(resolve(respaldo,ruta.split('/').pop()+'-'+Date.now()+'.json'),actual);
          writeFileSync(archivo+'.tmp',JSON.stringify(nuevo,null,2)+'\n');
          renameSync(archivo+'.tmp',archivo);
          responder(200,'Guardado');
        } catch {
          responder(500,'No se pudo abrir o guardar el archivo. Revisa el JSON y los permisos.');
        }
      });
    },
  };
}
