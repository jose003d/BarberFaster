import { useEffect, useRef, useState } from "react";
import PeekRating from "./PeekRating.jsx";
import "./CalificarServicioModal.css";

// Ventana para calificar el servicio de una cita que ya terminó.
// Se abre sola al entrar al perfil si hay citas sin calificar, o desde el botón
// "Calificar servicio" de cada tarjeta. "Ahora no" la cierra sin guardar nada.
export default function CalificarServicioModal({ cita, guardando, onEnviar, onCerrar }) {
  const [valor, setValor] = useState(0);
  const tituloId = `calificar-servicio-${cita.id_cita}`;
  const ventana = useRef(null);

  useEffect(() => {
    setValor(0);
  }, [cita.id_cita]);

  useEffect(() => {
    const anterior = document.activeElement;
    ventana.current?.focus();
    const alPresionar = (event) => {
      if (event.key === "Escape" && !guardando) onCerrar();
    };
    document.addEventListener("keydown", alPresionar);
    return () => {
      document.removeEventListener("keydown", alPresionar);
      if (anterior instanceof HTMLElement) anterior.focus();
    };
  }, [guardando, onCerrar]);

  const enviar = (event) => {
    event.preventDefault();
    if (valor >= 1 && valor <= 5) onEnviar(cita.id_cita, valor);
  };

  return (
    <div
      className="rating-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !guardando) onCerrar();
      }}
    >
      <form
        className="rating-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        ref={ventana}
        onSubmit={enviar}
      >
        <p className="rating-modal-kicker">Tu cita terminó</p>
        <h2 id={tituloId}>¿Cómo te fue con {cita.nombre_barbero}?</h2>
        <p className="rating-modal-detail">
          {cita.servicios_nombres || "Servicio de barbería"} · {cita.nombre_barberia}
        </p>

        <fieldset disabled={guardando}>
          <legend>Califica el servicio de 1 a 5 estrellas</legend>
          <PeekRating
            value={valor}
            onChange={(nuevo) => setValor(Number(nuevo) || 0)}
            count={5}
            shape="star"
            labels={["Mala", "Regular", "Buena", "Muy buena", "Excelente"]}
            activeColor="var(--bf-star)"
            idleColor="#d3dcdc"
            size={40}
            lift={7}
            magnify={1.15}
            riseDuration={320}
            popScale={1.3}
            showTip
            allowClear
            disabled={guardando}
            ariaLabel={`Califica a ${cita.nombre_barbero} de 1 a 5 estrellas`}
          />
        </fieldset>

        <div className="rating-modal-actions">
          <button className="btn-quiet" type="button" onClick={onCerrar} disabled={guardando}>
            Ahora no
          </button>
          <button className="btn-primary" type="submit" disabled={guardando || !valor}>
            {guardando ? "Guardando..." : "Enviar calificación"}
          </button>
        </div>
      </form>
    </div>
  );
}
