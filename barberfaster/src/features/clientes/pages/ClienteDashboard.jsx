import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { buscarClientePorDni } from "../../../shared/services/api.js";
import PeekRating from "../components/PeekRating.jsx";
import ReprogramarCita from "../components/ReprogramarCita.jsx";
import CalificarServicioModal from "../components/CalificarServicioModal.jsx";
import "./ClienteDashboard.css";
import logoBarberFaster from "../../../assets/logo-barberfaster.png";
import {
  codigoValido,
  documentoValido,
  limpiarCodigo,
  limpiarDocumento,
  MENSAJE_CODIGO_INVALIDO,
  MENSAJE_DOCUMENTO_INVALIDO,
  propsInputCodigo,
  propsInputDocumento,
} from "../../../shared/utils/validacionesColombia.js";

import { BASE_URL } from "../../../shared/services/api.js";
const CLIENT_SESSION_KEY = "barberfaster_cliente_session";
const CLIENT_SESSION_EXPIRY_KEY = "barberfaster_cliente_session_expira_en";
const CALIFICACIONES_OMITIDAS_KEY = "barberfaster_calificaciones_omitidas";

// Citas cuya ventana de calificación el cliente cerró con "Ahora no": no se le vuelve
// a abrir sola, pero sigue teniendo el botón "Calificar servicio" en la tarjeta.
function leerOmitidas() {
  try {
    const lista = JSON.parse(localStorage.getItem(CALIFICACIONES_OMITIDAS_KEY) || "[]");
    return Array.isArray(lista) ? lista.map(String) : [];
  } catch {
    return [];
  }
}

function guardarOmitida(idCita) {
  const lista = leerOmitidas();
  if (!lista.includes(String(idCita))) {
    localStorage.setItem(CALIFICACIONES_OMITIDAS_KEY, JSON.stringify([...lista, String(idCita)].slice(-50)));
  }
}

function pendienteDeCalificar(cita) {
  return Boolean(cita.calificable) && !cita.calificacion;
}

async function leerRespuesta(response) {
  const data = await response.json();
  if (!response.ok || data.status !== "success") {
    throw new Error(data.mensaje || "No se pudo completar la solicitud.");
  }
  return data;
}

async function obtenerPerfil(token) {
  const response = await fetch(`${BASE_URL}/clientes/perfil.php`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return leerRespuesta(response);
}

async function obtenerCitas(token) {
  const response = await fetch(`${BASE_URL}/citas/listar_cliente.php`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return leerRespuesta(response);
}

function horaParaCampo(hora) {
  return String(hora || "").slice(0, 5);
}

function formatearFecha(fecha) {
  const [anio, mes, dia] = String(fecha).slice(0, 10).split("-");
  return new Date(Number(anio), Number(mes) - 1, Number(dia)).toLocaleDateString("es-CO", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ClienteDashboard() {
  const [nombre, setNombre] = useState("");
  const [dni, setDni] = useState("");
  const [telefono, setTelefono] = useState("");
  const [codigo, setCodigo] = useState("");
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [cliente, setCliente] = useState(null);
  const [citas, setCitas] = useState([]);
  const [calificandoCita, setCalificandoCita] = useState(null);
  const [citaPorCalificar, setCitaPorCalificar] = useState(null);
  const [token, setToken] = useState("");
  const [sesionExpiraEn, setSesionExpiraEn] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const dniActual = useRef("");

  const cargarDatosCliente = useCallback(async (sesion) => {
    setCargando(true);
    setError("");
    try {
      const [perfil, historial] = await Promise.all([
        obtenerPerfil(sesion),
        obtenerCitas(sesion),
      ]);
      setToken(sesion);
      setCliente(perfil.cliente);
      setSesionExpiraEn(Number(perfil.sesion_expira_en));
      setCitas(historial.datos || []);
      // Al entrar, ofrece calificar la cita terminada más reciente que falte.
      const omitidas = leerOmitidas();
      setCitaPorCalificar((historial.datos || []).find(
        (cita) => pendienteDeCalificar(cita) && !omitidas.includes(String(cita.id_cita))
      ) || null);
      localStorage.setItem(CLIENT_SESSION_KEY, sesion);
      localStorage.setItem(CLIENT_SESSION_EXPIRY_KEY, String(perfil.sesion_expira_en));
      setNombre("");
      setDni("");
      setTelefono("");
      setCodigo("");
      setCodigoEnviado(false);
    } catch (loadError) {
      localStorage.removeItem(CLIENT_SESSION_KEY);
      localStorage.removeItem(CLIENT_SESSION_EXPIRY_KEY);
      setToken("");
      setCliente(null);
      setSesionExpiraEn(null);
      setCitas([]);
      setCitaPorCalificar(null);
      setError(loadError.message || "No se pudo cargar el perfil del cliente.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const sesionGuardada = localStorage.getItem(CLIENT_SESSION_KEY);
    if (sesionGuardada) cargarDatosCliente(sesionGuardada);
  }, [cargarDatosCliente]);

  const buscarDatosCliente = async () => {
    const documento = dni.trim();
    if (!documento) return;
    if (!documentoValido(documento)) {
      setError(MENSAJE_DOCUMENTO_INVALIDO);
      return;
    }

    setBuscandoCliente(true);
    setError("");
    setAviso("");
    try {
      const resultado = await buscarClientePorDni(documento);
      if (dniActual.current.trim() !== documento) return;

      if (!resultado.encontrado || !resultado.datos) {
        setAviso("No encontramos ese documento. Completa tus datos para continuar.");
        return;
      }

      // El servidor no entrega el teléfono completo (sería visible para cualquiera que
      // conozca la cédula): el cliente lo escribe y se comprueba con el código.
      const clienteExistente = resultado.datos;
      const finalTelefono = String(clienteExistente.telefono_oculto || "").slice(-2);

      setNombre(clienteExistente.nombre || "");
      setAviso(finalTelefono
        ? `Encontramos tu perfil. Escribe el teléfono que registraste (termina en ${finalTelefono}).`
        : "Encontramos tu perfil. Escribe el teléfono que registraste.");
    } catch (lookupError) {
      if (dniActual.current.trim() === documento) {
        setError(lookupError.message || "No se pudieron consultar los datos del cliente.");
      }
    } finally {
      if (dniActual.current.trim() === documento) setBuscandoCliente(false);
    }
  };

  useEffect(() => {
    if (!cliente || !sesionExpiraEn) return undefined;
    const milisegundosRestantes = (sesionExpiraEn * 1000) - Date.now();
    const temporizador = window.setTimeout(() => {
      localStorage.removeItem(CLIENT_SESSION_KEY);
      localStorage.removeItem(CLIENT_SESSION_EXPIRY_KEY);
      setToken("");
      setCliente(null);
      setSesionExpiraEn(null);
      setCitas([]);
      setError("Tu sesión de 30 minutos venció. Verifica nuevamente tu WhatsApp para continuar.");
    }, Math.max(milisegundosRestantes, 0));
    return () => window.clearTimeout(temporizador);
  }, [cliente, sesionExpiraEn]);

  const solicitarCodigo = async (event) => {
    event.preventDefault();
    setError("");
    setAviso("");
    if (!documentoValido(dni)) {
      setError(MENSAJE_DOCUMENTO_INVALIDO);
      return;
    }
    if (!nombre.trim() || nombre.length > 100) {
      setError("Ingresa tu nombre (máximo 100 caracteres).");
      return;
    }
    if (!/^\d{10}$/.test(telefono)) {
      setError("Ingresa un número celular colombiano de 10 dígitos.");
      return;
    }

    setCargando(true);
    try {
      const response = await fetch(`${BASE_URL}/verificacion/solicitar.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefono: `+57${telefono}`,
          dni_cliente: dni.trim(),
          nombre_cliente: nombre.trim(),
        }),
      });
      const data = await leerRespuesta(response);
      setCodigoEnviado(true);
      setAviso(data.mensaje || "Enviamos un código a tu WhatsApp. Vence en 5 minutos.");
    } catch (requestError) {
      setError(requestError.message || "No se pudo enviar el código por WhatsApp.");
    } finally {
      setCargando(false);
    }
  };

  const verificarCodigo = async (event) => {
    event.preventDefault();
    setError("");
    setAviso("");
    if (!codigoValido(codigo)) {
      setError(MENSAJE_CODIGO_INVALIDO);
      return;
    }

    setCargando(true);
    try {
      const response = await fetch(`${BASE_URL}/verificacion/verificar.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefono: `+57${telefono}`,
          codigo,
          dni_cliente: dni.trim(),
          nombre_cliente: nombre.trim(),
        }),
      });
      const data = await leerRespuesta(response);
      if (!data.sesion_cliente) {
        throw new Error("No se pudo iniciar la sesión del cliente. Inténtalo nuevamente.");
      }
      localStorage.setItem(CLIENT_SESSION_KEY, data.sesion_cliente);
      if (data.sesion_expira_en) {
        localStorage.setItem(CLIENT_SESSION_EXPIRY_KEY, String(data.sesion_expira_en));
      }
      await cargarDatosCliente(data.sesion_cliente);
    } catch (requestError) {
      setError(requestError.message || "No se pudo verificar el código.");
    } finally {
      setCargando(false);
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem(CLIENT_SESSION_KEY);
    localStorage.removeItem(CLIENT_SESSION_EXPIRY_KEY);
    setToken("");
    setCliente(null);
    setSesionExpiraEn(null);
    setCitas([]);
    setCitaPorCalificar(null);
    setError("");
    setAviso("");
  };

  const cancelarCita = async (idCita) => {
    if (!window.confirm("¿Seguro que quieres cancelar esta cita?")) return;
    setError("");
    setAviso("");
    try {
      const response = await fetch(`${BASE_URL}/citas/cancelar_cliente.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id_cita: idCita }),
      });
      const data = await leerRespuesta(response);
      setAviso(data.mensaje);
      const historial = await obtenerCitas(token);
      setCitas(historial.datos || []);
    } catch (requestError) {
      setError(requestError.message || "No se pudo cancelar la cita.");
    }
  };

  // Tras mover una cita, muestra el aviso y recarga la lista.
  const alReprogramar = async (mensaje) => {
    setError("");
    setAviso(mensaje);
    try {
      const historial = await obtenerCitas(token);
      setCitas(historial.datos || []);
    } catch (requestError) {
      setError(requestError.message || "No se pudieron recargar tus citas.");
    }
  };

  const cerrarCalificacion = useCallback(() => {
    setCitaPorCalificar((actual) => {
      if (actual) guardarOmitida(actual.id_cita);
      return null;
    });
  }, []);

  const calificarBarbero = async (idCita, calificacion) => {
    setError("");
    setAviso("");
    if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
      setError("Selecciona de 1 a 5 estrellas para calificar el servicio.");
      return;
    }

    setCalificandoCita(idCita);
    try {
      const response = await fetch(`${BASE_URL}/resenas/crearr.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id_cita: idCita,
          calificacion,
          sesion_cliente: token,
        }),
      });
      const data = await leerRespuesta(response);
      setCitas((actuales) => actuales.map((cita) => (
        cita.id_cita === idCita ? { ...cita, calificacion, calificable: false } : cita
      )));
      setCitaPorCalificar(null);
      setAviso(data.mensaje || "Gracias por calificar a tu barbero.");
    } catch (ratingError) {
      setCitaPorCalificar(null);
      setError(ratingError.message || "No se pudo guardar la calificación.");
    } finally {
      setCalificandoCita(null);
    }
  };

  return (
    <main className="client-profile-page">
      <header className="client-profile-nav">
        <Link to="/" className="client-profile-brand" aria-label="BarberFaster, ir al inicio"><img src={logoBarberFaster} alt="" draggable="false" /></Link>
        <nav aria-label="Navegación de cliente">
          <Link to="/" className="client-profile-nav-back">Volver al inicio</Link>
          {cliente && <button className="btn-quiet" type="button" onClick={cerrarSesion}>Cerrar sesión</button>}
        </nav>
      </header>

      <section className="client-profile-content">
        {!cliente ? (
          <div className="client-auth-card">
            <div className="client-auth-intro">
            <h1>Tu perfil y tus citas</h1>
            <p className="client-profile-intro">
              Confirma los datos con los que reservaste y verificaremos tu número por WhatsApp.
              La sesión será válida durante 30 minutos.
            </p>
            </div>
            <form onSubmit={codigoEnviado ? verificarCodigo : solicitarCodigo}>
              <label>
                DNI / cédula
                <input
                  value={dni}
                  onChange={(event) => {
                    const nuevoDni = limpiarDocumento(event.target.value);
                    dniActual.current = nuevoDni;
                    setDni(nuevoDni);
                    setBuscandoCliente(false);
                    setAviso("");
                  }}
                  onBlur={buscarDatosCliente}
                  required
                  {...propsInputDocumento}
                  disabled={codigoEnviado}
                />
              </label>
              {buscandoCliente && <p className="client-profile-message" role="status">Consultando tus datos...</p>}
              <label>
                Nombre completo
                <input value={nombre} onChange={(event) => setNombre(event.target.value)} required maxLength={100} autoComplete="name" disabled={codigoEnviado} />
              </label>
              <label>
                Teléfono asociado a la cuenta
                <div className="client-phone-field">
                  <span>+57</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={telefono}
                    onChange={(event) => setTelefono(event.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                    maxLength={10}
                    autoComplete="tel-national"
                    placeholder="3000000000"
                    disabled={codigoEnviado}
                  />
                </div>
              </label>
              {codigoEnviado && (
                <label>
                  Código de WhatsApp
                  <input
                    value={codigo}
                    onChange={(event) => setCodigo(limpiarCodigo(event.target.value))}
                    required
                    {...propsInputCodigo}
                    placeholder="000000"
                  />
                </label>
              )}
              {error && <p className="client-profile-message error" role="alert">{error}</p>}
              {aviso && <p className="client-profile-message success" role="status">{aviso}</p>}
              <button className="client-profile-submit btn-primary" type="submit" disabled={cargando || buscandoCliente}>
                {cargando ? "Procesando..." : codigoEnviado ? "Verificar y entrar" : "Enviar código por WhatsApp"}
              </button>
              {codigoEnviado && (
                <>
                  <button className="client-profile-resend" type="button" onClick={solicitarCodigo} disabled={cargando}>
                    Enviar otro código
                  </button>
                  <button
                    className="client-profile-resend"
                    type="button"
                    onClick={() => {
                      setCodigoEnviado(false);
                      setCodigo("");
                      setAviso("");
                      setError("");
                    }}
                    disabled={cargando}
                  >
                    Cambiar mis datos
                  </button>
                </>
              )}
            </form>
          </div>
        ) : (
          <>
            <div className="client-profile-heading">
              <div>
                <h1>Hola, {cliente.nombre}</h1>
                <p>
                  Sesión verificada por WhatsApp · vence a las{" "}
                  {new Date(sesionExpiraEn * 1000).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <Link to="/" className="client-profile-back">Buscar barbería</Link>
            </div>

            {error && <p className="client-profile-message error" role="alert">{error}</p>}
            {aviso && <p className="client-profile-message success" role="status">{aviso}</p>}

            <section className="client-details-card" aria-label="Datos del perfil">
              <div><span>DNI / cédula</span><strong>{cliente.dni}</strong></div>
              <div><span>Nombre</span><strong>{cliente.nombre}</strong></div>
              <div><span>Teléfono verificado</span><strong>{cliente.telefono}</strong></div>
            </section>

            <section className="client-appointments" aria-labelledby="client-appointments-title">
              <div className="client-appointments-heading">
                <div>
                  <h2 id="client-appointments-title">Citas agendadas</h2>
                </div>
                <span>{citas.length} {citas.length === 1 ? "cita" : "citas"}</span>
              </div>

              {citas.length === 0 ? (
                <div className="client-empty-state">
                  <p>Aún no tienes citas registradas.</p>
                  <Link to="/">Encuentra una barbería</Link>
                </div>
              ) : (
                <div className="client-appointment-list">
                  {citas.map((cita) => {
                    const administrable = ["PENDIENTE", "CONFIRMADA"].includes(cita.estado) && !cita.finalizada;
                    const estadoVisible = cita.estado === "CONFIRMADA" && cita.finalizada ? "FINALIZADA" : cita.estado;
                    return (
                      <article className="client-appointment-card" key={cita.id_cita}>
                        <div className="client-appointment-info">
                          <div className="client-appointment-title">
                            <h3>{cita.nombre_barberia}</h3>
                            <span className={`client-appointment-status ${administrable ? "pending" : "other"}`}>
                              {estadoVisible}
                            </span>
                          </div>
                          <p>{cita.servicios_nombres || "Servicio de barbería"}</p>
                          <p>Barbero: {cita.nombre_barbero}</p>
                          <p className="client-appointment-date">
                            {formatearFecha(cita.fecha)} · {horaParaCampo(cita.hora_inicio)}–{horaParaCampo(cita.hora_fin)}
                          </p>
                        </div>
                        {administrable && (
                          <div className="client-appointment-actions">
                            <ReprogramarCita
                              cita={cita}
                              token={token}
                              onReprogramada={alReprogramar}
                              onError={(mensaje) => { setAviso(""); setError(mensaje); }}
                            />
                            <div className="client-appointment-buttons">
                              <button className="client-cancel-button" type="button" onClick={() => cancelarCita(cita.id_cita)}>Cancelar cita</button>
                            </div>
                          </div>
                        )}
                        {cita.calificacion ? (
                          <div className="client-rating-result" aria-label={`Calificaste el servicio con ${cita.calificacion} de 5 estrellas`}>
                            <PeekRating
                              value={Number(cita.calificacion)}
                              count={5}
                              shape="star"
                              activeColor="#ec9b00"
                              idleColor="#d3dcdc"
                              size={24}
                              lift={0}
                              showTip={false}
                              readOnly
                              ariaLabel={`Calificación de ${cita.calificacion} de 5 estrellas`}
                            />
                            <strong>Calificaste a {cita.nombre_barbero}</strong>
                          </div>
                        ) : pendienteDeCalificar(cita) && (
                          <button
                            className="btn-primary client-rate-button"
                            type="button"
                            onClick={() => setCitaPorCalificar(cita)}
                            disabled={calificandoCita === cita.id_cita}
                          >
                            Calificar servicio
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </section>

      {cliente && citaPorCalificar && (
        <CalificarServicioModal
          cita={citaPorCalificar}
          guardando={calificandoCita === citaPorCalificar.id_cita}
          onEnviar={calificarBarbero}
          onCerrar={cerrarCalificacion}
        />
      )}
    </main>
  );
}
