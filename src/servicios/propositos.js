const CLAVE = 'navidad-karla:propositos';

/** Lista de propósitos guardada en el navegador. `caja` es localStorage (o algo con su misma forma). */
export function crearPropositos(caja) {
  let lista = leer();
  let seGuarda = true;

  function leer() {
    try {
      const datos = JSON.parse(caja.getItem(CLAVE));
      return Array.isArray(datos) ? datos.filter((d) => typeof d?.texto === 'string') : [];
    } catch {
      return [];
    }
  }

  function guardar() {
    try {
      caja.setItem(CLAVE, JSON.stringify(lista));
      seGuarda = true;
    } catch {
      seGuarda = false; // modo privado o memoria llena: sigue funcionando hasta cerrar
    }
  }

  return {
    todos: () => [...lista],
    seGuarda: () => seGuarda,
    agregar(texto) {
      const limpio = texto.trim();
      if (!limpio) return false;
      lista = [...lista, { id: `${Date.now()}-${lista.length}`, texto: limpio, cumplido: false }];
      guardar();
      return true;
    },
    alternar(id) {
      lista = lista.map((p) => (p.id === id ? { ...p, cumplido: !p.cumplido } : p));
      guardar();
    },
    borrar(id) {
      lista = lista.filter((p) => p.id !== id);
      guardar();
    },
  };
}
