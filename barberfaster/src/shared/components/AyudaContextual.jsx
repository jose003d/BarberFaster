import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleQuestion, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { obtenerGuia } from "../ayuda/guiasPorPagina.js";
import "./AyudaContextual.css";

// Quita tildes y mayúsculas para que la búsqueda encuentre "cancelar" aunque escriban "Cancelár".
const normalizar = (texto) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// En la página principal la ayuda va dentro del navbar; en las demás, flotante abajo a la derecha.
const RUTAS_CON_AYUDA_EN_NAVBAR = ["/", "/seleccionar-barberia"];

// Botón «Necesito ayuda» presente en todas las páginas. Reconoce la página
// actual (ruta y sección del panel) y muestra su guía paso a paso y sus preguntas frecuentes.
// `enNavbar` lo dibuja como botón del navbar en lugar de flotante.
export default function AyudaContextual({ enNavbar = false }) {
  const { pathname, search } = useLocation();
  const ayudaVaEnNavbar = RUTAS_CON_AYUDA_EN_NAVBAR.includes(pathname.replace(/(.)\/+$/, "$1"));
  const guia = useMemo(() => obtenerGuia(pathname, search), [pathname, search]);
  const [abierta, setAbierta] = useState(false);
  const [consulta, setConsulta] = useState("");
  const botonRef = useRef(null);
  const cerrarRef = useRef(null);

  // Al cambiar de página se cierra la ayuda y se limpia la búsqueda.
  useEffect(() => {
    setAbierta(false);
    setConsulta("");
  }, [pathname, search]);

  useEffect(() => {
    if (!abierta) return undefined;
    cerrarRef.current?.focus();
    const cerrarConEscape = (event) => {
      if (event.key === "Escape") cerrar();
    };
    document.addEventListener("keydown", cerrarConEscape);
    return () => document.removeEventListener("keydown", cerrarConEscape);
  }, [abierta]);

  function cerrar() {
    setAbierta(false);
    setConsulta("");
    botonRef.current?.focus();
  }

  const termino = normalizar(consulta.trim());
  const coincide = (...textos) => !termino || textos.some((texto) => normalizar(texto).includes(termino));
  const pasos = guia.pasos.filter((paso) => coincide(paso.titulo, paso.texto));
  const preguntas = guia.preguntas.filter((item) => coincide(item.pregunta, item.respuesta));
  const sinResultados = termino && pasos.length === 0 && preguntas.length === 0;

  // El botón flotante no se muestra donde la ayuda ya está en el navbar.
  if (!enNavbar && ayudaVaEnNavbar) return null;

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        className={enNavbar ? "btn-quiet btn-sm ayuda-navbar" : "btn-quiet ayuda-flotante"}
        onClick={() => setAbierta(true)}
        aria-haspopup="dialog"
        aria-expanded={abierta}
        aria-label={`Necesito ayuda: ${guia.titulo}`}
      >
        <FontAwesomeIcon icon={faCircleQuestion} aria-hidden="true" />
        <span>Ayuda</span>
      </button>

      {abierta && (
        <div className="ayuda-fondo" onClick={cerrar}>
          <div
            className="ayuda-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ayuda-titulo"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="ayuda-encabezado">
              <div>
                <p className="ayuda-ubicacion">Estás en</p>
                <h2 id="ayuda-titulo">{guia.titulo}</h2>
              </div>
              <button ref={cerrarRef} type="button" className="btn-quiet ayuda-cerrar" onClick={cerrar} aria-label="Cerrar ayuda">×</button>
            </header>

            <p className="ayuda-resumen">{guia.resumen}</p>

            <label className="ayuda-buscador">
              <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" />
              <span className="ayuda-oculto">Buscar en la ayuda</span>
              <input
                type="search"
                value={consulta}
                onChange={(event) => setConsulta(event.target.value)}
                placeholder="Escribe tu duda, por ejemplo: código, pagar, cancelar…"
              />
            </label>

            {sinResultados && (
              <p className="ayuda-vacio" role="status">
                No encontramos nada sobre «{consulta.trim()}» en esta página. Prueba con otra palabra o revisa los pasos completos borrando la búsqueda.
              </p>
            )}

            {pasos.length > 0 && (
              <section aria-labelledby="ayuda-pasos-titulo">
                <h3 id="ayuda-pasos-titulo" className="ayuda-subtitulo">Qué puedes hacer aquí</h3>
                <ol className="ayuda-pasos">
                  {pasos.map((paso) => (
                    <li key={paso.titulo}>
                      <strong>{paso.titulo}</strong>
                      <span>{paso.texto}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {preguntas.length > 0 && (
              <section aria-labelledby="ayuda-preguntas-titulo">
                <h3 id="ayuda-preguntas-titulo" className="ayuda-subtitulo">Preguntas frecuentes</h3>
                <div className="ayuda-preguntas">
                  {preguntas.map((item) => (
                    // Con una búsqueda activa las respuestas se muestran abiertas.
                    <details key={item.pregunta} open={Boolean(termino)}>
                      <summary>{item.pregunta}</summary>
                      <p>{item.respuesta}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            <div className="ayuda-acciones">
              <button type="button" className="btn-primary" onClick={cerrar}>Entendido</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
