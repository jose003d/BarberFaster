import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faChevronLeft, faChevronRight, faClock, faMoneyBillWave, faScissors } from '@fortawesome/free-solid-svg-icons';
import DatePicker, { registerLocale } from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import es from 'date-fns/locale/es';
import './Agenda.css';
import ProfileCard from '../components/ProfileCard.jsx';
import BarberoDetalleModal from '../../barberos/components/BarberoDetalleModal.jsx';
import Stepper, { Step } from '../components/Stepper.jsx';
import TimeSlotGrid from '../components/TimeSlotGrid.jsx';
import WompiCheckoutButton, { construirUrlCheckoutWompi } from '../components/WompiCheckoutButton.jsx';
import {
  codigoValido,
  documentoValido,
  limpiarCodigo,
  limpiarDocumento,
  MENSAJE_DOCUMENTO_INVALIDO,
  propsInputCodigo,
  propsInputDocumento,
} from '../../../shared/utils/validacionesColombia.js';
import { getAvailableTimeSlots } from '../utils/timeSlotUtils.js';
import { actualizarTelefono, telefonoListo } from '../../../shared/utils/telefonoOculto.js';
import logoBarberFaster from '../../../assets/logo-barberfaster.png';

import { BASE_URL, buscarClientePorDni } from '../../../shared/services/api.js';
import { obtenerBarberiaActivaId as obtenerBarberiaActivaSesion } from '../../../shared/services/barberiaActiva.js';
const CLIENT_SESSION_KEY = 'barberfaster_cliente_session';
const CLIENT_SESSION_EXPIRY_KEY = 'barberfaster_cliente_session_expira_en';

registerLocale('es', es);

// Convierte respuestas del backend y prepara mensajes y formatos usados en la reserva.
const leerRespuestaJson = async (response) => {
  const contenido = await response.text();
  try {
    return JSON.parse(contenido);
  } catch {
    throw new Error(`El servidor no devolvió JSON válido (HTTP ${response.status}). Revisa la configuración de Apache/PHP.`);
  }
};

const mensajeErrorCodigoWhatsapp = (data, status) => {
  if (data.codigo_error === 'credenciales_no_configuradas') {
    return 'El envío de códigos por WhatsApp no está disponible en este momento. Intenta más tarde o contacta a la barbería.';
  }
  if (data.codigo_error === 'curl_no_disponible') {
    return 'PHP no tiene habilitada la extensión cURL. Actívala en php.ini y reinicia Apache.';
  }
  if (data.codigo_error === 'error_proveedor') {
    if (data.http_code === 401 || data.http_code === 403) {
      return 'No se pudo enviar el código por WhatsApp. Intenta más tarde o contacta a la barbería.';
    }
    if (data.http_code === 0) {
      return 'No se pudo conectar con Wuapi. Revisa la conexión del servidor a Internet.';
    }
    if (data.http_code === 404 && data.codigo_proveedor === 'not_found') {
      return 'Wuapi no encuentra ese Account ID para esta API key. Verifica que el ID sea de la cuenta correcta y que la API key tenga acceso a esa cuenta/proyecto.';
    }
    if (data.http_code === 404) {
      return 'Wuapi respondió 404. Verifica el Account ID y que la API key tenga acceso a esa cuenta/proyecto.';
    }
    return `Wuapi rechazó el envío (HTTP ${data.http_code || status}). Revisa la cuenta, el destinatario y el estado del servicio.`;
  }
  return data.mensaje || 'No se pudo enviar el código por WhatsApp.';
};

const formatearFechaLocal = (date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

// El orden coincide con Date.getDay(): domingo es 0 y sábado es 6.
const DIAS_SEMANA = ['DOMINGO', 'LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO'];

const obtenerUrlFotoBarbero = (foto) => {
  if (!foto) return '';
  if (/^https?:\/\//i.test(foto)) return foto;
  if (/^\/.*\/backend\/barberos\/foto\.php(?:\?|$)/i.test(foto)) return foto;
  const ruta = foto.replace(/^\/+/, '').replace(/^uploads\//, '');
  return `${BASE_URL}/uploads/${ruta.split('/').map(encodeURIComponent).join('/')}`;
};

export default function Agenda({ reservaPublica = false }) {
  // Estado del flujo, personal, servicios, disponibilidad, fecha y datos del cliente.
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pasoActual, setPasoActual] = useState(1);

  const [barberos, setBarberos] = useState([]);
  const [barberoSeleccionado, setBarberoSeleccionado] = useState(null);
  // Barbero cuyo perfil se muestra en la ventana de detalle antes de elegirlo.
  const [barberoDetalle, setBarberoDetalle] = useState(null);
  const cerrarDetalleBarbero = useCallback(() => setBarberoDetalle(null), []);
  const [servicios, setServicios] = useState([]);
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState([]);
  const [citasOcupadas, setCitasOcupadas] = useState([]);
  const [cargandoOcupaciones, setCargandoOcupaciones] = useState(false);
  const [errorOcupaciones, setErrorOcupaciones] = useState('');

  // Horario configurado de la barbería
  const [horarioBarberia, setHorarioBarberia] = useState({
    apertura: '08:00',
    cierre: '19:00',
    diasTrabajo: DIAS_SEMANA,
  });
  const [horarioCargado, setHorarioCargado] = useState(false);
  const [errorHorario, setErrorHorario] = useState('');

  // Fechas
  const [fechaObjeto, setFechaObjeto] = useState(new Date());
  const [fechaSeleccionada, setFechaSeleccionada] = useState(
    formatearFechaLocal(new Date())
  );

  const [horaSeleccionada, setHoraSeleccionada] = useState('');

  // Modales
  const [mostrarModalCita, setMostrarModalCita] = useState(false);

  // Formulario cliente
  const [dniCliente, setDniCliente] = useState('');
  const [nombreCliente, setNombreCliente] = useState('');
  const [telefonoCliente, setTelefonoCliente] = useState('');
  const [codigoTelefono, setCodigoTelefono] = useState('');
  const [telefonoVerificado, setTelefonoVerificado] = useState(null);
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [verificandoTelefono, setVerificandoTelefono] = useState(false);
  const [mensajeVerificacion, setMensajeVerificacion] = useState(null);
  const [validandoSesionCliente, setValidandoSesionCliente] = useState(
    () => Boolean(localStorage.getItem(CLIENT_SESSION_KEY))
  );

  const invalidarVerificacionCliente = () => {
    setTelefonoVerificado(null);
    setCodigoEnviado(false);
    setCodigoTelefono('');
    setMensajeVerificacion(null);
    localStorage.removeItem(CLIENT_SESSION_KEY);
    localStorage.removeItem(CLIENT_SESSION_EXPIRY_KEY);
  };

  // Al escribir un documento válido busca el registro del cliente: si existe, completa
  // el nombre y el teléfono (oculto salvo los 4 últimos dígitos); si no, avisa que se
  // creará un cliente nuevo al reservar.
  const [busquedaCliente, setBusquedaCliente] = useState(null);
  useEffect(() => {
    if (validandoSesionCliente || telefonoVerificado?.sesion || !documentoValido(dniCliente)) {
      setBusquedaCliente(null);
      return undefined;
    }
    let activa = true;
    setBusquedaCliente({ estado: 'buscando' });
    const temporizador = window.setTimeout(async () => {
      try {
        const resultado = await buscarClientePorDni(dniCliente);
        if (!activa) return;
        if (!resultado.encontrado || !resultado.datos) {
          setBusquedaCliente({ estado: 'nuevo' });
          return;
        }
        // El servidor entrega el teléfono oculto (••••••4567): se autorrellena así y,
        // al pedir el código, el servidor lo envía al número registrado.
        setNombreCliente(resultado.datos.nombre || '');
        if (resultado.datos.telefono_oculto) setTelefonoCliente(resultado.datos.telefono_oculto);
        setBusquedaCliente({ estado: 'encontrado' });
      } catch {
        if (activa) setBusquedaCliente(null);
      }
    }, 400);
    return () => {
      activa = false;
      window.clearTimeout(temporizador);
    };
  }, [dniCliente, validandoSesionCliente, telefonoVerificado?.sesion]);

  const [mensaje, setMensaje] = useState(null);
  // Ventana de éxito que se muestra al confirmar la cita.
  const [citaAgendada, setCitaAgendada] = useState(null);
  const [pagoPendiente, setPagoPendiente] = useState(null);
  const [procesandoReserva, setProcesandoReserva] = useState(false);
  const [metodoPago, setMetodoPago] = useState('WOMPI');
  const [pagoEnLineaDisponible, setPagoEnLineaDisponible] = useState(null);
  const [verificandoPago, setVerificandoPago] = useState(false);
  const idBarberiaEnlace = searchParams.get('barberia');
  const esReservaPublica = reservaPublica;
  const barberiaPublicaValida = Boolean(
    idBarberiaEnlace && /^\d+$/.test(idBarberiaEnlace) && Number(idBarberiaEnlace) > 0
  );
  const [nombreBarberia, setNombreBarberia] = useState('');
  const idTransaccionRetorno = searchParams.get('id');

  // Reutiliza una sesión de cliente ya validada desde el perfil o una reserva previa.
  useEffect(() => {
    const token = localStorage.getItem(CLIENT_SESSION_KEY);
    if (!token) {
      setValidandoSesionCliente(false);
      return undefined;
    }

    const controller = new AbortController();
    fetch(`${BASE_URL}/clientes/perfil.php`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || data.status !== 'success' || !data.cliente) {
          const error = new Error(data.mensaje || 'No se pudo validar la sesión del cliente.');
          error.status = response.status;
          throw error;
        }
        if (controller.signal.aborted) return;

        const telefonoCompleto = String(data.cliente.telefono || '').replace(/\D/g, '');
        const telefonoNacional = telefonoCompleto.startsWith('57') && telefonoCompleto.length > 10
          ? telefonoCompleto.slice(2)
          : telefonoCompleto;
        setDniCliente(data.cliente.dni || '');
        setNombreCliente(data.cliente.nombre || '');
        setTelefonoCliente(telefonoNacional);
        setTelefonoVerificado({ numero: telefonoNacional, ticket: null, sesion: true });
        setMensajeVerificacion({
          tipo: 'success',
          texto: 'Sesión activa: no necesitas verificar el teléfono nuevamente.',
        });
        localStorage.setItem(CLIENT_SESSION_EXPIRY_KEY, String(data.sesion_expira_en));
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        const sesionVencida = error.status === 401;
        if (sesionVencida) {
          localStorage.removeItem(CLIENT_SESSION_KEY);
          localStorage.removeItem(CLIENT_SESSION_EXPIRY_KEY);
        }
        setTelefonoVerificado(null);
        setMensajeVerificacion({
          tipo: 'error',
          texto: sesionVencida
            ? 'La sesión del cliente venció. Verifica nuevamente tu teléfono por WhatsApp.'
            : 'No se pudo validar la sesión. Ingresa tus datos y verifica tu teléfono por WhatsApp para continuar.',
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setValidandoSesionCliente(false);
      });

    return () => controller.abort();
  }, []);

  // ==========================================
  // FUNCIONES AUXILIARES
  // ==========================================
  const formatearHoraLimpiaStr = (time24) => {
    if (!time24) return '';
    // Formato de 12 horas igual al de la lista de turnos: "1:00 p.m.".
    const [hh, mm] = time24.split(':').map(Number);
    return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'a.m.' : 'p.m.'}`;
  };

  const formatearFechaCabecera = (strFecha) => {
    if (!strFecha) return '';
    const [anio, mes, dia] = strFecha.split('-');
    const fechaObj = new Date(anio, mes - 1, dia);
    return fechaObj.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const obtenerBarberiaActivaId = () => {
    if (esReservaPublica) {
      return idBarberiaEnlace && /^\d+$/.test(idBarberiaEnlace)
        ? Number(idBarberiaEnlace)
        : null;
    }
    return obtenerBarberiaActivaSesion();
  };

  // Carga el horario general y el nombre del local asociado a la reserva.
  useEffect(() => {
    const idBarberia = obtenerBarberiaActivaId();
    if (!idBarberia) {
      setErrorHorario('Selecciona primero una barbería para continuar.');
      setHorarioCargado(true);
      return;
    }
    fetch(`${BASE_URL}/barberias/perfil.php?id_barberia=${idBarberia}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || data.status !== 'success' || !data.data) {
          throw new Error(data.mensaje || 'No se pudo cargar el horario de atención.');
        }
        setNombreBarberia(data.data.nombre || 'Barbería seleccionada');
        const pagoEnLinea = Boolean(data.data.pago_en_linea);
        setPagoEnLineaDisponible(pagoEnLinea);
        if (!pagoEnLinea) setMetodoPago('LOCAL');
        const apertura = data.data.hora_apertura?.substring(0, 5);
        const cierre = data.data.hora_cierre?.substring(0, 5);
        if (!apertura || !cierre) throw new Error('El horario de atención no está configurado.');
        const diasTrabajo = Array.isArray(data.data.dias_trabajo) ? data.data.dias_trabajo : DIAS_SEMANA;
        setHorarioBarberia({ apertura, cierre, diasTrabajo });
        // Si hoy no se trabaja, inicia la reserva en el próximo día permitido.
        const fechaActual = new Date(`${fechaSeleccionada}T12:00:00`);
        if (!diasTrabajo.includes(DIAS_SEMANA[fechaActual.getDay()])) {
          for (let diasAdelante = 1; diasAdelante <= 7; diasAdelante += 1) {
            const siguienteFecha = new Date(fechaActual);
            siguienteFecha.setDate(fechaActual.getDate() + diasAdelante);
            if (diasTrabajo.includes(DIAS_SEMANA[siguienteFecha.getDay()])) {
              setFechaObjeto(siguienteFecha);
              setFechaSeleccionada(formatearFechaLocal(siguienteFecha));
              break;
            }
          }
        }
      })
      .catch((error) => setErrorHorario(error.message || 'No se pudo cargar el horario de atención.'))
      .finally(() => setHorarioCargado(true));
  }, []);

  // Carga los barberos registrados para la barbería seleccionada.
  const cargarBarberos = useCallback(() => {
    const idBarberia = obtenerBarberiaActivaId();
    if (!idBarberia) return Promise.resolve();
    return fetch(`${BASE_URL}/barberos/listar_barberos.php?id_barberia=${encodeURIComponent(idBarberia)}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        const lista = Array.isArray(data) ? data : data.barberos || data.datos || [];
        setBarberos(lista);
        setBarberoSeleccionado((current) => (
          current
            ? lista.find((barbero) => String(barbero.id_barbero || barbero.id) === String(current.id_barbero || current.id)) || current
            : current
        ));
      })
      .catch(() => setMensaje({ tipo: 'error', texto: 'No se pudieron cargar los barberos.' }));
  }, []);

  // Refresca las tarjetas si la foto del barbero cambia mientras Agenda está abierta.
  useEffect(() => {
    cargarBarberos();
    window.addEventListener('barberfaster-profile-photo-updated', cargarBarberos);
    return () => window.removeEventListener('barberfaster-profile-photo-updated', cargarBarberos);
  }, [cargarBarberos]);

  // Selecciona un profesional, consulta sus servicios y avanza al segundo paso.
  const seleccionarBarberoYAvanzar = (b) => {
    setBarberoSeleccionado(b);
    const idBarbero = b.id_barbero || b.id;

    fetch(`${BASE_URL}/servicios/servicios_por_barbero.php?id_barbero=${idBarbero}`)
      .then((res) => res.json())
      .then((data) => {
        const lista = Array.isArray(data) ? data : data.servicios || data.datos || [];
        setServicios(lista);
        if (lista.length > 0) {
          const idInicial = String(lista[0].id_servicio || lista[0].id);
          setServiciosSeleccionados([idInicial]);
        } else {
          setServiciosSeleccionados([]);
        }
        setPasoActual(2);
      })
      .catch(() => {
        setServicios([]);
        setPasoActual(2);
      });
  };

  // Consulta las citas ocupadas y mantiene la disponibilidad del día actualizada.
  const cargarCitasOcupadas = useCallback(async (signal) => {
    if (!barberoSeleccionado) return;
    const idBarbero = barberoSeleccionado.id_barbero || barberoSeleccionado.id;

    setCargandoOcupaciones(true);
    setErrorOcupaciones('');
    try {
      const query = new URLSearchParams({ id_barbero: idBarbero, fecha: fechaSeleccionada });
      const response = await fetch(`${BASE_URL}/agenda/listar_ocupaciones.php?${query}`, {
        signal,
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok || data.status !== 'success' || !Array.isArray(data.datos)) {
        throw new Error(data.mensaje || 'No se pudieron consultar las citas ocupadas.');
      }
      setCitasOcupadas(data.datos);
    } catch (error) {
      if (error.name === 'AbortError') return;
      setCitasOcupadas([]);
      setErrorOcupaciones(error.message || 'No se pudieron consultar las citas ocupadas.');
    } finally {
      if (!signal?.aborted) setCargandoOcupaciones(false);
    }
  }, [barberoSeleccionado, fechaSeleccionada]);

  useEffect(() => {
    if (!idTransaccionRetorno) return undefined;
    const controller = new AbortController();
    setVerificandoPago(true);

    const idBarberiaPago = idBarberiaEnlace || obtenerBarberiaActivaSesion();
    if (!idBarberiaPago) {
      setVerificandoPago(false);
      setMensaje({ tipo: 'error', texto: 'No se pudo identificar la barbería para verificar el pago.' });
      return () => controller.abort();
    }
    fetch(`${BASE_URL}/wompi/verificar_pago.php?id=${encodeURIComponent(idTransaccionRetorno)}&barberia=${encodeURIComponent(idBarberiaPago)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        const data = await leerRespuestaJson(response);
        if (!response.ok || data.status !== 'success') {
          throw new Error(data.mensaje || 'No se pudo verificar el pago.');
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (data.estado_pago === 'APPROVED') {
          setMensaje(null);
          setCitaAgendada({ detalle: '¡Pago aprobado! Tu cita quedó confirmada.' });
        } else if (data.estado_pago === 'PENDING') {
          setMensaje({ tipo: 'warning', texto: 'El pago sigue pendiente. La cita no está confirmada; el horario se retiene hasta completar los 10 minutos.' });
        } else if (data.estado_pago === 'LATE_APPROVED') {
          setMensaje({ tipo: 'error', texto: 'El pago se aprobó después de vencer la reserva. La cita no quedó confirmada; contacta a la barbería para revisar el pago.' });
        } else {
          setMensaje({ tipo: 'error', texto: 'El pago no fue aprobado y la reserva se canceló. Puedes elegir otro horario e intentarlo nuevamente.' });
        }
        cargarCitasOcupadas();
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setMensaje({ tipo: 'error', texto: error.message || 'No se pudo verificar el pago.' });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setVerificandoPago(false);
      });

    return () => controller.abort();
  }, [idTransaccionRetorno, cargarCitasOcupadas]);

  useEffect(() => {
    const controller = new AbortController();
    setCitasOcupadas([]);
    cargarCitasOcupadas(controller.signal);
    return () => controller.abort();
  }, [cargarCitasOcupadas]);

  useEffect(() => {
    if (pasoActual !== 3 || !barberoSeleccionado) return undefined;

    const actualizarDisponibilidad = () => {
      if (document.visibilityState === 'visible') cargarCitasOcupadas();
    };
    const intervalo = window.setInterval(actualizarDisponibilidad, 15000);
    window.addEventListener('focus', actualizarDisponibilidad);
    document.addEventListener('visibilitychange', actualizarDisponibilidad);

    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', actualizarDisponibilidad);
      document.removeEventListener('visibilitychange', actualizarDisponibilidad);
    };
  }, [barberoSeleccionado, cargarCitasOcupadas, pasoActual]);

  // Actualiza la selección de servicios y deriva duración, precio y turnos libres.
  const handleToggleServicio = (idServicioStr) => {
    setHoraSeleccionada('');
    setServiciosSeleccionados((prev) => {
      if (prev.includes(idServicioStr)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== idServicioStr);
      } else {
        return [...prev, idServicioStr];
      }
    });
  };

  const duracionTotalMinutos = servicios
    .filter((s) => serviciosSeleccionados.includes(String(s.id_servicio || s.id)))
    .reduce((acc, curr) => acc + parseInt(curr.duracion_minutos || curr.duracion || 30, 10), 0);

  const serviciosElegidos = useMemo(
    () => servicios.filter((servicio) => serviciosSeleccionados.includes(String(servicio.id_servicio || servicio.id))),
    [servicios, serviciosSeleccionados]
  );

  const precioTotal = servicios
    .filter((s) => serviciosSeleccionados.includes(String(s.id_servicio || s.id)))
    .reduce((acc, curr) => acc + parseFloat(curr.precio || 0), 0);

  const horariosDisponibles = useMemo(
    () => getAvailableTimeSlots({
      openingTime: horarioBarberia.apertura,
      closingTime: horarioBarberia.cierre,
      durationMinutes: duracionTotalMinutos,
      appointments: citasOcupadas,
      date: fechaSeleccionada,
    }),
    [horarioBarberia, duracionTotalMinutos, citasOcupadas, fechaSeleccionada]
  );
  const horarioElegido = horariosDisponibles.find(
    (slot) => slot.hora_inicio.slice(0, 5) === horaSeleccionada
  );
  const estadoDisponibilidad = horarioElegido
    ? {
        disponible: true,
        horaInicioStr: horarioElegido.hora_inicio.slice(0, 5),
        horaFinStr: horarioElegido.hora_fin.slice(0, 5),
      }
    : { disponible: false };

  useEffect(() => {
    if (!horaSeleccionada || horariosDisponibles.some((slot) => slot.hora_inicio.slice(0, 5) === horaSeleccionada)) return;

    setHoraSeleccionada('');
    setMensaje({ tipo: 'error', texto: 'Ese horario acaba de ocuparse. Elige otro horario disponible.' });
  }, [horaSeleccionada, horariosDisponibles]);

  const handleFechaChange = (date) => {
    if (!date) return;
    setFechaObjeto(date);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    setFechaSeleccionada(`${yyyy}-${mm}-${dd}`);
    setHoraSeleccionada('');
  };

  // Valida el horario antes de abrir el formulario de confirmación.
  const handleAbrirModalConfirmacion = () => {
    if (!estadoDisponibilidad.disponible) {
      setMensaje({ tipo: 'error', texto: 'Selecciona una hora válida dentro del horario disponible.' });
      return;
    }
    setMensaje(null);
    setMostrarModalCita(true);
  };

  // Envía un código de verificación al teléfono antes de aceptar la reserva.
  const solicitarCodigoTelefono = async () => {
    if (!documentoValido(dniCliente)) {
      setMensajeVerificacion({ tipo: 'error', texto: MENSAJE_DOCUMENTO_INVALIDO });
      return;
    }
    if (!nombreCliente.trim()) {
      setMensajeVerificacion({ tipo: 'error', texto: 'Ingresa tu nombre antes de verificar el teléfono.' });
      return;
    }

    if (!telefonoListo(telefonoCliente)) {
      setMensajeVerificacion({ tipo: 'error', texto: 'Ingresa un celular colombiano de 10 dígitos.' });
      return;
    }

    setTelefonoVerificado(null);
    setCodigoEnviado(false);
    setCodigoTelefono('');
    setMensajeVerificacion(null);
    setVerificandoTelefono(true);
    try {
      const response = await fetch(`${BASE_URL}/verificacion/solicitar.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Con la cédula, el servidor comprueba que el teléfono sea el registrado y, si
        // está oculto (••••••4567), envía el código al número completo.
        body: JSON.stringify({
          telefono: `+57${telefonoCliente}`,
          dni_cliente: dniCliente.trim(),
          nombre_cliente: nombreCliente.trim(),
        }),
      });
      const data = await leerRespuestaJson(response);
      if (!response.ok || data.status !== 'success') {
        throw new Error(mensajeErrorCodigoWhatsapp(data, response.status));
      }
      setCodigoEnviado(true);
      setMensajeVerificacion({ tipo: 'success', texto: 'Te enviamos un código por WhatsApp. Vence en 5 minutos.' });
    } catch (error) {
      setMensajeVerificacion({ tipo: 'error', texto: error.message || 'No se pudo enviar el código por WhatsApp.' });
    } finally {
      setVerificandoTelefono(false);
    }
  };

  // Comprueba el código recibido y conserva el ticket de verificación del backend.
  const verificarCodigoTelefono = async () => {
    if (!/^\d{6}$/.test(codigoTelefono)) {
      setMensajeVerificacion({ tipo: 'error', texto: 'Ingresa el código de 6 dígitos recibido por WhatsApp.' });
      return;
    }

    setVerificandoTelefono(true);
    setMensajeVerificacion(null);
    try {
      const response = await fetch(`${BASE_URL}/verificacion/verificar.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telefono: `+57${telefonoCliente}`,
          codigo: codigoTelefono,
          dni_cliente: dniCliente.trim(),
          nombre_cliente: nombreCliente.trim(),
        }),
      });
      const data = await leerRespuestaJson(response);
      if (!response.ok || data.status !== 'success' || !data.ticket_verificacion) {
        throw new Error(data.mensaje || 'No se pudo verificar el código.');
      }
      if (data.sesion_cliente) {
        localStorage.setItem(CLIENT_SESSION_KEY, data.sesion_cliente);
        if (data.sesion_expira_en) {
          localStorage.setItem(CLIENT_SESSION_EXPIRY_KEY, String(data.sesion_expira_en));
        }
      }
      setTelefonoVerificado({
        numero: telefonoCliente,
        ticket: data.ticket_verificacion,
        sesion: Boolean(data.sesion_cliente),
      });
      setMensajeVerificacion({ tipo: 'success', texto: 'Teléfono verificado. Ya puedes confirmar la cita.' });
    } catch (error) {
      setTelefonoVerificado(null);
      setMensajeVerificacion({ tipo: 'error', texto: error.message || 'No se pudo verificar el código.' });
    } finally {
      setVerificandoTelefono(false);
    }
  };

  // Valida cliente, horario y teléfono; luego crea la cita y limpia el formulario.
  const handleAgendarCita = (e) => {
    e.preventDefault();

    // Solo se paga en línea si la barbería tiene su cuenta de Wompi activa.
    if (metodoPago === 'WOMPI' && pagoEnLineaDisponible !== true) {
      if (pagoEnLineaDisponible === false) setMetodoPago('LOCAL');
      setMensaje({
        tipo: 'error',
        texto: pagoEnLineaDisponible === false
          ? 'Esta barbería aún no recibe pagos en línea. Elige pagar en el local.'
          : 'Espera a que carguen las opciones de pago de la barbería.',
      });
      return;
    }

    if (!documentoValido(dniCliente)) {
      setMensajeVerificacion({ tipo: 'error', texto: MENSAJE_DOCUMENTO_INVALIDO });
      return;
    }
    if (!nombreCliente.trim()) {
      setMensaje({ tipo: 'error', texto: 'Ingresa tu nombre para reservar.' });
      return;
    }

    if (!estadoDisponibilidad.disponible) {
      setMensaje({ tipo: 'error', texto: 'La hora seleccionada no está disponible.' });
      return;
    }

    if (!telefonoVerificado || telefonoVerificado.numero !== telefonoCliente) {
      setMensajeVerificacion({ tipo: 'error', texto: 'Verifica tu teléfono antes de confirmar la cita.' });
      return;
    }

    const tokenSesion = telefonoVerificado.sesion
      ? localStorage.getItem(CLIENT_SESSION_KEY)
      : null;
    if (telefonoVerificado.sesion && !tokenSesion) {
      setTelefonoVerificado(null);
      setMensajeVerificacion({
        tipo: 'error',
        texto: 'No encontramos tu sesión activa. Verifica nuevamente tu teléfono por WhatsApp.',
      });
      return;
    }
    const payload = {
      id_barberia: obtenerBarberiaActivaId(),
      id_barbero: barberoSeleccionado.id_barbero || barberoSeleccionado.id,
      fecha: fechaSeleccionada,
      hora_inicio: `${estadoDisponibilidad.horaInicioStr}:00`,
      servicios: serviciosSeleccionados.map((id) => parseInt(id, 10)),
      dni_cliente: dniCliente,
      nombre_cliente: nombreCliente,
      telefono_cliente: telefonoCliente ? `+57${telefonoCliente}` : '',
      ticket_verificacion: telefonoVerificado.ticket,
      notas: `${nombreCliente}${telefonoCliente ? ` - Teléfono: +57${telefonoCliente}` : ''}`,
      metodo_pago: metodoPago,
    };

    setProcesandoReserva(true);
    setMensaje(null);
    setPagoPendiente(null);
    fetch(`${BASE_URL}/agenda/agendar_cita.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenSesion ? { Authorization: `Bearer ${tokenSesion}` } : {}),
      },
      body: JSON.stringify(payload),
    })
      .then(async (response) => ({
        httpStatus: response.status,
        data: await response.json(),
      }))
      .then(({ httpStatus, data: resData }) => {
        const reservaCreada = resData.success || resData.status === 'success';
        const pagoEnLocal = reservaCreada && resData.metodo_pago === 'LOCAL';
        if (reservaCreada && (resData.pago || pagoEnLocal)) {
          let sesionActiva = tokenSesion;
          if (resData.sesion_cliente) {
            localStorage.setItem(CLIENT_SESSION_KEY, resData.sesion_cliente);
            if (resData.sesion_expira_en) {
              localStorage.setItem(CLIENT_SESSION_EXPIRY_KEY, String(resData.sesion_expira_en));
            }
            sesionActiva = resData.sesion_cliente;
          }
          if (pagoEnLocal) {
            // Se libera la hora elegida antes de recargar la agenda: si no, al verse
            // ocupada por esta misma cita saldría el aviso de "horario ocupado".
            setCitaAgendada({
              barbero: barberoSeleccionado?.nombre || '',
              fecha: formatearFechaCabecera(fechaSeleccionada),
              hora: formatearHoraLimpiaStr(estadoDisponibilidad.horaInicioStr),
              detalle: resData.mensaje || 'Pagas en la barbería el día de tu cita.',
            });
            setHoraSeleccionada('');
            setMensaje(null);
          } else {
            setPagoPendiente(resData.pago);
            setMensaje({ tipo: 'warning', texto: 'Te estamos llevando a Wompi para completar el pago...' });
          }
          setMostrarModalCita(false);
          setCodigoTelefono('');
          setCodigoEnviado(false);
          setMensajeVerificacion(null);
          setTelefonoVerificado(sesionActiva
            ? { numero: telefonoCliente, ticket: null, sesion: true }
            : null);
          
          cargarCitasOcupadas();
          if (!pagoEnLocal) {
            window.location.assign(construirUrlCheckoutWompi(resData.pago));
          }
        } else {
          if (tokenSesion && httpStatus === 403) {
            localStorage.removeItem(CLIENT_SESSION_KEY);
            localStorage.removeItem(CLIENT_SESSION_EXPIRY_KEY);
            setTelefonoVerificado(null);
            setMensajeVerificacion({
              tipo: 'error',
              texto: 'La sesión venció. Verifica nuevamente tu teléfono por WhatsApp.',
            });
          }
          setMensaje({
            tipo: 'error',
            texto: resData.error || resData.mensaje || (resData.status === 'success'
              ? 'La reserva se creó, pero no se recibieron los datos de pago. Contacta a soporte antes de volver a reservar.'
              : 'Error al agendar cita.'),
          });
        }
      })
      .catch(() => setMensaje({ tipo: 'error', texto: 'Error de conexión con el servidor.' }))
      .finally(() => setProcesandoReserva(false));
  };

  // Renderiza los tres pasos de reserva y el modal con los datos de confirmación.
  return (
    <div className={`agenda-page${esReservaPublica ? ' agenda-page--fija' : ''}`}>
      <div className="agenda-topbar">
        {esReservaPublica && (
          <button className="booking-back-link btn-quiet" type="button" onClick={() => navigate('/')}>
            ← Cambiar barbería
          </button>
        )}
        <div className="agenda-header">
          <img className="agenda-brand-mark" src={logoBarberFaster} alt="BarberFaster" />
          <h1>Agenda <span className="agenda-brand-name">{nombreBarberia || 'BarberFaster'}</span></h1>
          <p>Reserva tu cita rápida en 3 sencillos pasos</p>
        </div>
      </div>

      {mensaje && <div className={`agenda-mensaje ${mensaje.tipo}`}>{mensaje.texto}</div>}

      {citaAgendada && (
        <CitaAgendadaModal cita={citaAgendada} onClose={() => setCitaAgendada(null)} />
      )}
      {verificandoPago && <p className="agenda-payment-status" role="status">Verificando el estado de tu pago...</p>}
      {pagoPendiente && (
        <section className="agenda-payment-panel" aria-labelledby="agenda-payment-title">
          <h2 id="agenda-payment-title">Completa tu pago para confirmar la cita</h2>
          <p>
            Total:{' '}
            <strong>
              {new Intl.NumberFormat('es-CO', {
                style: 'currency',
                currency: pagoPendiente.moneda || 'COP',
                maximumFractionDigits: 0,
              }).format(Number(pagoPendiente.monto_centavos) / 100)}
            </strong>
          </p>
          <p>Te estamos llevando a Wompi. Si no se abre en unos segundos, toca el botón.</p>
          <WompiCheckoutButton payment={pagoPendiente} />
        </section>
      )}

      <Stepper
        currentStep={pasoActual}
        onStepChange={setPasoActual}
        onFinalStepCompleted={handleAbrirModalConfirmacion}
        backButtonText="Anterior"
        nextButtonText={pasoActual === 1 ? 'Elige un barbero' : 'Elegir horario'}
        finalButtonText="Confirmar y reservar"
        disableStepIndicators
        hideNextButton={pasoActual === 1}
        canContinue={
          !pagoPendiente
            && !procesandoReserva
            && (pasoActual === 2
            ? serviciosSeleccionados.length > 0
            : pasoActual === 3
              ? estadoDisponibilidad.disponible
                && horarioCargado
                && !errorHorario
                && !cargandoOcupaciones
                && !errorOcupaciones
              : false)
        }
      >
      {/* Paso 1: selección del profesional que atenderá la cita. */}
      <Step label="Barbero">
        <div>
          <h2 className="booking-step-title">¿Con quién te deseas atender hoy?</h2>
          {esReservaPublica && !barberiaPublicaValida ? (
            <div role="alert" className="booking-step-alert">
              <p>Primero elige una barbería para consultar sus barberos y horarios.</p>
              <Link to="/">Ver barberías disponibles</Link>
            </div>
          ) : barberos.length === 0 ? (
            <p role="status" className="booking-step-empty">
              No hay barberos disponibles en esta barbería por el momento.
            </p>
          ) : (
          <div className="barber-profile-grid">
            {barberos.map((b) => (
              <ProfileCard
                key={b.id_barbero || b.id}
                className={String(barberoSeleccionado?.id_barbero || barberoSeleccionado?.id) === String(b.id_barbero || b.id) ? 'selected' : ''}
                name={[b.nombre || b.nombre_barbero, b.apellido].filter(Boolean).join(' ')}
                title={b.especialidad || 'Especialista en barbería'}
                contactText="Agendar"
                secondaryText="Ver perfil"
                avatarUrl={obtenerUrlFotoBarbero(b.foto)}
                rating={Number(b.calificacion_promedio)}
                ratingCount={Number(b.cantidad_calificaciones)}
                onContactClick={() => seleccionarBarberoYAvanzar(b)}
                onSecondaryClick={() => setBarberoDetalle(b)}
              />
            ))}
          </div>
          )}
          {barberoDetalle && (
            <BarberoDetalleModal
              barbero={barberoDetalle}
              fotoUrl={obtenerUrlFotoBarbero(barberoDetalle.foto)}
              onCerrar={cerrarDetalleBarbero}
              onElegir={() => {
                const elegido = barberoDetalle;
                setBarberoDetalle(null);
                seleccionarBarberoYAvanzar(elegido);
              }}
            />
          )}
        </div>
      </Step>

      {/* Paso 2: selección de servicios y cálculo de duración y precio. */}
      <Step label="Servicios">
        {barberoSeleccionado ? (
        <div className="booking-services">
          <div className="booking-services-heading">
            <h2>Servicios de {barberoSeleccionado.nombre}</h2>
            <p>Marca los servicios que deseas realizarte.</p>
          </div>

          <div className="booking-services-list">
            {servicios.length === 0 ? (
              <p className="booking-step-empty">Este barbero no tiene servicios asignados actualmente.</p>
            ) : (
              servicios.map((s) => {
                const idStr = String(s.id_servicio || s.id);
                const estaChequeado = serviciosSeleccionados.includes(idStr);

                return (
                  <label
                    key={idStr}
                    className={`booking-service-option${estaChequeado ? ' is-selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={estaChequeado}
                      onChange={() => handleToggleServicio(idStr)}
                    />
                    <div>
                      <strong>{s.nombre}</strong>
                      <div className="booking-service-details">{s.duracion_minutos || 30} min · ${Number(s.precio).toLocaleString('es-CO')}</div>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <div className="booking-services-total">
            <span>Duración total: <strong>{duracionTotalMinutos} min</strong></span>
            <span className="booking-services-price">Total: ${precioTotal.toLocaleString('es-CO')}</span>
          </div>
        </div>
        ) : (
          <p role="status">Selecciona un barbero para consultar sus servicios.</p>
        )}
      </Step>

      {/* Paso 3: consulta de disponibilidad y elección de fecha y hora. */}
      <Step label="Horario">
        {barberoSeleccionado ? (
          <div className="booking-schedule-card">
            <section className="booking-selection-summary" aria-label="Resumen de tu cita">
              <div className="booking-selection-heading">
                <h2>Tu cita con {barberoSeleccionado.nombre}</h2>
              </div>
              <div className="booking-selected-services" aria-label="Servicios seleccionados">
                {serviciosElegidos.map((servicio) => (
                  <span className="booking-selected-service" key={servicio.id_servicio || servicio.id}>
                    <FontAwesomeIcon icon={faScissors} aria-hidden="true" />
                    {servicio.nombre}
                  </span>
                ))}
              </div>
              <div className="booking-selection-totals">
                <span><small>Duración</small><strong>{duracionTotalMinutos} min</strong></span>
                <span><small>Total</small><strong>${precioTotal.toLocaleString('es-CO')}</strong></span>
              </div>
            </section>

            <div className="booking-date-time-layout">
              <section className="booking-calendar-column" aria-label="Selecciona el día">
                <div className="date-picker-wrapper booking-calendar-panel">
                  {/* Impide elegir fechas que la barbería configuró como cerradas. */}
                  <DatePicker
                    selected={fechaObjeto}
                    onChange={handleFechaChange}
                    inline
                    locale="es"
                    minDate={new Date()}
                    filterDate={(date) => horarioBarberia.diasTrabajo.includes(DIAS_SEMANA[date.getDay()])}
                    calendarClassName="booking-inline-calendar"
                    renderCustomHeader={({
                      monthDate,
                      decreaseMonth,
                      increaseMonth,
                      prevMonthButtonDisabled,
                      nextMonthButtonDisabled,
                    }) => {
                      // La cabecera muestra el día elegido; el mes solo aparece si se está viendo otro.
                      const fechaTexto = formatearFechaCabecera(fechaSeleccionada);
                      const viendoOtroMes = fechaObjeto
                        && (monthDate.getMonth() !== fechaObjeto.getMonth()
                          || monthDate.getFullYear() !== fechaObjeto.getFullYear());
                      return (
                        <div className="booking-calendar-header">
                          <button
                            type="button"
                            className="booking-calendar-nav btn-quiet"
                            onClick={decreaseMonth}
                            disabled={prevMonthButtonDisabled}
                            aria-label="Mes anterior"
                          >
                            <FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" />
                          </button>
                          <div className="booking-calendar-title" aria-live="polite">
                            <strong>{fechaTexto.charAt(0).toUpperCase() + fechaTexto.slice(1)}</strong>
                            {viendoOtroMes && (
                              <small>
                                Viendo {monthDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                              </small>
                            )}
                          </div>
                          <button
                            type="button"
                            className="booking-calendar-nav btn-quiet"
                            onClick={increaseMonth}
                            disabled={nextMonthButtonDisabled}
                            aria-label="Mes siguiente"
                          >
                            <FontAwesomeIcon icon={faChevronRight} aria-hidden="true" />
                          </button>
                        </div>
                      );
                    }}
                  />
                </div>
              </section>

              <section className="booking-time-column" aria-label="Horarios disponibles">
                <div className="booking-column-heading">
                  <div>
                    <h3>Elige la hora</h3>
                    <p>
                      Atención {formatearHoraLimpiaStr(horarioBarberia.apertura)}–{formatearHoraLimpiaStr(horarioBarberia.cierre)}
                      {' · '}Turnos de {duracionTotalMinutos} min
                    </p>
                  </div>
                </div>
                {errorHorario ? (
                  <p className="time-slot-error" role="alert">{errorHorario}</p>
                ) : errorOcupaciones ? (
                  <p className="time-slot-error" role="alert">{errorOcupaciones}</p>
                ) : (
                  <TimeSlotGrid
                    slots={horariosDisponibles}
                    selectedTime={horaSeleccionada}
                    onSelect={setHoraSeleccionada}
                    isLoading={!horarioCargado || cargandoOcupaciones}
                  />
                )}

                {estadoDisponibilidad.disponible && (
                  <div className="booking-selected-time" role="status">
                    <span>Horario seleccionado</span>
                    <strong>
                      {formatearHoraLimpiaStr(estadoDisponibilidad.horaInicioStr)}
                      {' – '}
                      {formatearHoraLimpiaStr(estadoDisponibilidad.horaFinStr)}
                    </strong>
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : (
          <p role="status">Selecciona un barbero y un servicio para consultar horarios.</p>
        )}
      </Step>
      </Stepper>

      {/* Modal final: datos del cliente y verificación del teléfono. */}
      {mostrarModalCita && (
        <div className="agenda-modal-backdrop" onClick={() => setMostrarModalCita(false)}>
          <div className="agenda-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <h3>Confirmar cita con {barberoSeleccionado?.nombre}</h3>
              <button
                className="modal-close btn-quiet"
                type="button"
                onClick={() => setMostrarModalCita(false)}
                aria-label="Cerrar"
              >
                &times;
              </button>
            </div>

            <div className="booking-confirmation-summary">
              <p>
                <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />{" "}
                <strong>{formatearFechaCabecera(fechaSeleccionada)}</strong>
              </p>
              <p>
                <FontAwesomeIcon icon={faClock} aria-hidden="true" />{" "}
                <strong>{formatearHoraLimpiaStr(estadoDisponibilidad.horaInicioStr)} a {formatearHoraLimpiaStr(estadoDisponibilidad.horaFinStr)}</strong> ({duracionTotalMinutos} min)
              </p>
              <p>
                <FontAwesomeIcon icon={faMoneyBillWave} aria-hidden="true" />{" "}
                Total a pagar: ${precioTotal.toLocaleString('es-CO')}
              </p>
            </div>

            <form onSubmit={handleAgendarCita} className="appointment-form">
              {validandoSesionCliente && (
                <p className="phone-verification-status" role="status">
                  Validando tu sesión de cliente...
                </p>
              )}
              <div className="form-group">
                <label>Documento (cédula)</label>
                <input
                  type="text"
                  placeholder="Ej. 1001234567"
                  value={dniCliente}
                  onChange={(e) => {
                    setDniCliente(limpiarDocumento(e.target.value));
                    invalidarVerificacionCliente();
                  }}
                  {...propsInputDocumento}
                  aria-invalid={dniCliente !== '' && !documentoValido(dniCliente)}
                  required
                  disabled={validandoSesionCliente}
                />
                {dniCliente !== '' && !documentoValido(dniCliente) && (
                  <small className="field-error" role="alert">{MENSAJE_DOCUMENTO_INVALIDO}</small>
                )}
                {busquedaCliente?.estado === 'buscando' && (
                  <small className="client-lookup-status" role="status">Buscando tu registro...</small>
                )}
                {busquedaCliente?.estado === 'encontrado' && (
                  <small className="client-lookup-status success" role="status">
                    Encontramos tu registro y completamos tus datos.
                  </small>
                )}
                {busquedaCliente?.estado === 'nuevo' && (
                  <small className="client-lookup-status" role="status">
                    No tienes registro aún: completa tus datos y lo crearemos al reservar.
                  </small>
                )}
              </div>

              <div className="form-group">
                <label>Nombre completo</label>
                <input
                  type="text"
                  placeholder="Tu nombre y apellido"
                  value={nombreCliente}
                  onChange={(e) => {
                    setNombreCliente(e.target.value);
                    invalidarVerificacionCliente();
                  }}
                  required
                  disabled={validandoSesionCliente}
                />
              </div>

              <div className="form-group">
                <label>Teléfono de contacto</label>
                <div className="phone-input-group">
                  <span className="phone-country-code" aria-hidden="true">+57</span>
                  <input
                    id="telefono-cliente"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="3000000000"
                    aria-label="Número de teléfono, sin código de país"
                    value={telefonoCliente}
                    onChange={(e) => {
                      const numero = actualizarTelefono(telefonoCliente, e.target.value);
                      setTelefonoCliente(numero);
                      if (numero !== telefonoVerificado?.numero) invalidarVerificacionCliente();
                    }}
                    required
                    disabled={verificandoTelefono || validandoSesionCliente}
                  />
                </div>
                {telefonoVerificado?.numero === telefonoCliente ? (
                  <p className="phone-verification-status success" role="status">
                    Teléfono verificado por WhatsApp.
                  </p>
                ) : (
                  <button
                    type="button"
                    className="phone-verification-button"
                    onClick={solicitarCodigoTelefono}
                    disabled={verificandoTelefono || validandoSesionCliente || telefonoCliente.length !== 10}
                  >
                    {verificandoTelefono ? 'Procesando...' : codigoEnviado ? 'Enviar otro código' : 'Enviar código por WhatsApp'}
                  </button>
                )}
              </div>

              {codigoEnviado && telefonoVerificado?.numero !== telefonoCliente && (
                <div className="form-group">
                  <label htmlFor="codigo-verificacion">Código de verificación</label>
                  <div className="phone-verification-row">
                    <input
                      id="codigo-verificacion"
                      type="text"
                      {...propsInputCodigo}
                      placeholder="000000"
                      value={codigoTelefono}
                      onChange={(e) => setCodigoTelefono(limpiarCodigo(e.target.value))}
                      required
                      disabled={validandoSesionCliente}
                    />
                    <button
                      type="button"
                      className="phone-verification-button"
                      onClick={verificarCodigoTelefono}
                      disabled={verificandoTelefono || validandoSesionCliente || !codigoValido(codigoTelefono)}
                    >
                      {verificandoTelefono ? 'Verificando...' : 'Verificar'}
                    </button>
                  </div>
                </div>
              )}
              {mensajeVerificacion && (
                <p className={`phone-verification-status ${mensajeVerificacion.tipo}`} role="status">
                  {mensajeVerificacion.texto}
                </p>
              )}

              <fieldset className="payment-method-group">
                <legend>¿Cómo quieres pagar?</legend>
                {/* El pago en línea solo se ofrece si la barbería configuró su propia cuenta de Wompi;
                    si no la tiene, la opción no se muestra y queda solo pagar en el local. */}
                {pagoEnLineaDisponible !== false && (
                <label
                  className={`payment-method-option${metodoPago === 'WOMPI' ? ' is-selected' : ''}${pagoEnLineaDisponible !== true ? ' is-disabled' : ''}`}
                >
                  <input
                    type="radio"
                    name="metodo_pago"
                    value="WOMPI"
                    checked={metodoPago === 'WOMPI'}
                    disabled={pagoEnLineaDisponible !== true}
                    onChange={() => setMetodoPago('WOMPI')}
                  />
                  <span>
                    <strong>Pagar en línea con Wompi</strong>
                    <small>
                      {pagoEnLineaDisponible === true
                        ? 'Tarjeta, PSE o Nequi. Te llevamos a pagar al confirmar.'
                        : 'Consultando opciones de pago...'}
                    </small>
                  </span>
                </label>
                )}
                <label className={`payment-method-option${metodoPago === 'LOCAL' ? ' is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="metodo_pago"
                    value="LOCAL"
                    checked={metodoPago === 'LOCAL'}
                    onChange={() => setMetodoPago('LOCAL')}
                  />
                  <span>
                    <strong>Pagar en el local</strong>
                    <small>Pagas en la barbería el día de tu cita.</small>
                  </span>
                </label>
              </fieldset>

              <div className="modal-actions">
                <button
                  className="booking-cancel-button btn-quiet"
                  type="button"
                  onClick={() => setMostrarModalCita(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="booking-confirm-button btn-primary"
                  disabled={procesandoReserva || validandoSesionCliente || !telefonoVerificado || telefonoVerificado.numero !== telefonoCliente || verificandoTelefono}
                >
                  {procesandoReserva
                    ? 'Procesando...'
                    : metodoPago === 'LOCAL' ? 'Confirmar cita' : 'Confirmar e ir a pagar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Ventana de confirmación tipo "alerta": avisa que la cita quedó agendada y lleva
// al perfil del cliente, donde puede cambiar el horario o revisar la fecha.
function CitaAgendadaModal({ cita, onClose }) {
  useEffect(() => {
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', cerrarConEscape);
    return () => document.removeEventListener('keydown', cerrarConEscape);
  }, [onClose]);

  return (
    <div className="cita-exito-fondo" onClick={onClose}>
      <div
        className="cita-exito"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cita-exito-titulo"
        aria-describedby="cita-exito-texto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cita-exito-icono" aria-hidden="true">
          <svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-17" /></svg>
        </div>
        <h2 id="cita-exito-titulo">¡Tu cita ha sido agendada con éxito!</h2>
        {cita.fecha && (
          <p className="cita-exito-resumen">
            {cita.barbero && <>Con <strong>{cita.barbero}</strong> · </>}
            <strong>{cita.fecha}</strong> a las <strong>{cita.hora}</strong>
          </p>
        )}
        <p id="cita-exito-texto">
          {cita.detalle} Si deseas cambiar el horario o verificar la fecha de tu cita, entra a la sección <strong>Mi perfil</strong>.
        </p>
        <div className="cita-exito-acciones">
          <Link className="btn btn-primary" to="/cliente" autoFocus>Ir a Mi perfil</Link>
          <button type="button" className="btn-quiet" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
