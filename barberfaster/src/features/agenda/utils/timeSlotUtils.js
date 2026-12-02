const DEFAULT_SLOT_INTERVAL_MINUTES = 30;

// Cada turno mide exactamente lo que dura la cita (suma de los servicios elegidos):
// 15 min → 8:00, 8:15, 8:30…  45 min → 8:00, 8:45, 9:30…
// Debe coincidir con pasoTurnoMinutos() de backend/agenda/utilidades_horario.php.
const getSlotIntervalMinutes = (durationMinutes) =>
  Number.isInteger(durationMinutes) && durationMinutes > 0
    ? durationMinutes
    : DEFAULT_SLOT_INTERVAL_MINUTES;

// Convierte horas entre el formato HH:mm y minutos desde la medianoche.
const timeToMinutes = (time) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(String(time || ""));
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
};

const minutesToTime = (minutes, includeSeconds = false) => {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes >= 24 * 60) return null;
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
  const remainingMinutes = String(minutes % 60).padStart(2, "0");
  return `${hours}:${remainingMinutes}${includeSeconds ? ":00" : ""}`;
};

// Fecha (YYYY-MM-DD) y minuto del día en America/Bogota para un instante dado.
const getBogotaDateTime = (instant = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, value])
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
};

const getAppointmentTime =(appointment, field) => {
  const value = appointment?.[field] ?? appointment?.[field === "hora_inicio" ? "start" : "end"];
  if (!value) return null;
  return String(value).split(/[T ]/).pop();
};

// Genera los turnos libres según horario del local, duración y citas existentes.
const getAvailableTimeSlots = ({
  openingTime,
  closingTime,
  durationMinutes,
  appointments = [],
  date,
  intervalMinutes = getSlotIntervalMinutes(durationMinutes),
  now = new Date(),
}) => {
  const opening = timeToMinutes(openingTime);
  const closing = timeToMinutes(closingTime);
  if (
    opening === null ||
    closing === null ||
    closing <= opening ||
    !Number.isFinite(durationMinutes) ||
    durationMinutes <= 0 ||
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes <= 0
  ) {
    return [];
  }

  const occupiedRanges = appointments
    .map((appointment) => ({
      start: timeToMinutes(getAppointmentTime(appointment, "hora_inicio")),
      end: timeToMinutes(getAppointmentTime(appointment, "hora_fin")),
    }))
    .filter(({ start, end }) => start !== null && end !== null && end > start);

  // Se usa la hora de Colombia, igual que el servidor, aunque el celular del
  // cliente esté configurado en otra zona horaria.
  const bogota = getBogotaDateTime(now);
  const dateIsToday = date === bogota.date;
  const currentMinute = bogota.minutes;
  const slots = [];

  for (let start = opening; start + durationMinutes <= closing; start += intervalMinutes) {
    const end = start + durationMinutes;
    if (dateIsToday && start <= currentMinute) continue;

    const overlapsAppointment = occupiedRanges.some(
      (occupied) => start < occupied.end && end > occupied.start
    );
    if (!overlapsAppointment) {
      slots.push({
        hora_inicio: minutesToTime(start, true),
        hora_fin: minutesToTime(end, true),
      });
    }
  }

  return slots;
};

export { timeToMinutes, minutesToTime, getBogotaDateTime, getSlotIntervalMinutes, getAvailableTimeSlots };
