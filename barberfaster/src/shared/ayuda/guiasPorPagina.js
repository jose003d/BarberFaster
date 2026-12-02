// Contenido del botón de ayuda: una guía por cada página del proyecto.
// Cada guía tiene un resumen, los pasos para usar la página y preguntas frecuentes.
// Si agregas una página nueva, agrega aquí su guía y su ruta en `obtenerGuia`.

const GUIAS = {
  inicio: {
    titulo: "Buscar barbería y reservar",
    resumen: "Aquí encuentras las barberías disponibles y reservas tu cita sin crear una cuenta.",
    pasos: [
      { titulo: "Busca una barbería", texto: "Escribe el nombre o la calle en «¿Qué barbería buscas?» y pulsa Buscar. También puedes filtrar por ciudad en la lista." },
      { titulo: "Mira sus detalles", texto: "Toca una barbería para ver sus fotos, su dirección en el mapa y los barberos que atienden." },
      { titulo: "Reserva", texto: "Desde el detalle de la barbería entra a reservar: eliges barbero, servicios y hora." },
      { titulo: "Revisa tus citas", texto: "En «Mi perfil» (arriba) puedes ver, cambiar de horario o cancelar las citas que ya reservaste." },
    ],
    preguntas: [
      { pregunta: "¿Necesito crear una cuenta para reservar?", respuesta: "No. Solo te pedimos tu cédula, tu nombre y tu teléfono, y verificamos el número con un código por WhatsApp." },
      { pregunta: "No aparece la barbería que busco", respuesta: "Revisa que el filtro de ciudad esté en «Todas las ciudades» y prueba buscando solo una parte del nombre o de la calle. Si aún no aparece, puede que esa barbería no esté registrada en BarberFaster." },
      { pregunta: "¿Cómo pago mi cita?", respuesta: "Al confirmar eliges: pagar en línea con Wompi o pagar en el local el día de tu cita (si la barbería tiene activo el pago en línea)." },
      { pregunta: "Tengo una barbería, ¿cómo la uno?", respuesta: "Baja en esta página hasta la sección para negocios y pulsa «Solicitar mi barbería». El equipo de BarberFaster revisa la solicitud." },
    ],
  },

  login: {
    titulo: "Iniciar sesión",
    resumen: "Acceso para administradores y barberos de una barbería. Los clientes no necesitan iniciar sesión aquí.",
    pasos: [
      { titulo: "Escribe tu documento o correo", texto: "Usa el número de documento o el correo con el que te registraron en la barbería." },
      { titulo: "Escribe tu contraseña", texto: "Pulsa «Mostrar» si quieres ver lo que escribiste para revisar que no haya errores." },
      { titulo: "Pulsa «Iniciar sesión»", texto: "Entrarás a tu panel: el administrador ve el panel de control y el barbero ve su agenda del día." },
    ],
    preguntas: [
      { pregunta: "Es mi primera vez, ¿cuál es mi contraseña?", respuesta: "Si te registró tu barbería, tu contraseña temporal es tu número de documento. Al entrar el sistema te pedirá crear una nueva." },
      { pregunta: "Olvidé mi contraseña", respuesta: "Pulsa «¿Olvidaste tu contraseña?», escribe tu correo y te enviaremos un código de 6 dígitos. Escribe el código y elige una contraseña nueva de al menos 8 caracteres." },
      { pregunta: "No me llega el código al correo", respuesta: "Revisa la carpeta de spam o correo no deseado y confirma que escribiste el mismo correo con el que te registraron. Si sigue sin llegar, pide al administrador de tu barbería que revise tu correo." },
      { pregunta: "Soy cliente, ¿dónde veo mis citas?", respuesta: "Los clientes no entran por aquí. Ve al inicio y pulsa «Mi perfil»: te verificamos con un código por WhatsApp." },
    ],
  },

  solicitarBarberia: {
    titulo: "Unir mi barbería",
    resumen: "Envía los datos de tu negocio al equipo de BarberFaster. Si se aprueba, se crea el acceso de administrador.",
    pasos: [
      { titulo: "Datos de la barbería", texto: "Escribe el nombre del negocio, la dirección, la ciudad y el teléfono de la barbería." },
      { titulo: "Datos del administrador", texto: "Escribe el documento, el nombre completo, el teléfono y el correo de quien va a administrar la barbería." },
      { titulo: "Envía la solicitud", texto: "El equipo de BarberFaster la revisa. Cuando la aprueben, llegará al correo del administrador una contraseña temporal para entrar." },
    ],
    preguntas: [
      { pregunta: "¿Cuánto tarda la aprobación?", respuesta: "Depende de la revisión del equipo de BarberFaster. Te avisaremos al correo del administrador que escribiste." },
      { pregunta: "¿Con qué entro cuando me aprueben?", respuesta: "Con tu documento o correo y la contraseña temporal que te llega. Al entrar por primera vez el sistema te pedirá crear una contraseña nueva." },
      { pregunta: "Me equivoqué en un dato", respuesta: "Puedes enviar la solicitud de nuevo con los datos correctos, o corregirlos más adelante desde el panel de administración." },
    ],
  },

  reservar: {
    titulo: "Reservar una cita",
    resumen: "Reserva en 3 pasos: barbero, servicios y horario. Al final confirmas tus datos y eliges cómo pagar.",
    pasos: [
      { titulo: "Elige el barbero", texto: "Pulsa «Agendar» en la tarjeta del barbero. Con «Ver perfil» ves sus fotos y su portafolio antes de decidir." },
      { titulo: "Marca los servicios", texto: "Selecciona uno o varios servicios. Abajo verás la duración total y el precio total. Luego pulsa «Elegir horario»." },
      { titulo: "Elige día y hora", texto: "En el calendario solo se pueden elegir los días que la barbería atiende. Luego toca una de las horas libres y pulsa «Confirmar y reservar»." },
      { titulo: "Confirma tus datos", texto: "Escribe tu cédula, tu nombre y tu teléfono. Pulsa «Enviar código por WhatsApp» y escribe el código de 6 dígitos que te llega." },
      { titulo: "Elige cómo pagar", texto: "«Pagar en línea con Wompi» te lleva a pagar ahora; «Pagar en el local» deja la cita confirmada y pagas al llegar." },
    ],
    preguntas: [
      { pregunta: "No me llega el código de WhatsApp", respuesta: "Revisa que el número tenga 10 dígitos y sea el de tu WhatsApp. El código vence en 5 minutos; pulsa «Enviar otro código» si ya pasó ese tiempo." },
      { pregunta: "No aparecen horas disponibles", respuesta: "Ese día el barbero ya está ocupado o no atiende. Prueba otro día en el calendario o elige otro barbero." },
      { pregunta: "Pagué con Wompi, ¿mi cita está confirmada?", respuesta: "Sí, cuando Wompi aprueba el pago la cita se confirma sola. Si no completas el pago en 10 minutos, el turno se libera." },
      { pregunta: "¿Puedo cambiar o cancelar después?", respuesta: "Sí. Desde «Mi perfil» en el inicio puedes cambiar el horario o cancelar la cita." },
      { pregunta: "Me equivoqué de barbero o servicio", respuesta: "Usa el botón «Anterior» para volver al paso que quieres cambiar." },
    ],
  },

  agendaAdmin: {
    titulo: "Agendar una cita",
    resumen: "Desde aquí puedes reservar una cita a nombre de un cliente, con el mismo proceso que usan los clientes.",
    pasos: [
      { titulo: "Elige el barbero", texto: "Pulsa «Agendar» en la tarjeta del barbero que va a atender." },
      { titulo: "Marca los servicios", texto: "Selecciona los servicios que pidió el cliente y pulsa «Elegir horario»." },
      { titulo: "Elige día y hora", texto: "Escoge un día que la barbería atiende y una hora libre. Pulsa «Confirmar y reservar»." },
      { titulo: "Datos del cliente", texto: "Escribe la cédula, el nombre y el teléfono del cliente. Se le enviará un código por WhatsApp para verificar su número." },
    ],
    preguntas: [
      { pregunta: "¿Dónde veo las citas ya agendadas?", respuesta: "En el menú «Agenda» del panel ves los próximos turnos de cada barbero y su historial." },
      { pregunta: "No aparece un barbero", respuesta: "Solo aparecen los barberos activos con servicios asignados. Revísalo en «Personal»." },
    ],
  },

  metricas: {
    titulo: "Métricas del negocio",
    resumen: "Un resumen de cómo va tu barbería, calculado con las citas reales.",
    pasos: [
      { titulo: "Elige el período", texto: "Arriba a la derecha cambia entre «Hoy», «7 días», «Este mes» y «30 días»." },
      { titulo: "Lee las tarjetas", texto: "Ingresos atendidos, número de citas, ticket promedio (lo que deja cada cita en promedio), clientes, cancelaciones y calificación." },
      { titulo: "Mira el detalle", texto: "Más abajo verás las citas por día, el desempeño de cada barbero y los servicios más pedidos." },
    ],
    preguntas: [
      { pregunta: "¿Por qué los ingresos salen en cero?", respuesta: "Solo se suman las citas atendidas (completadas). Las citas pendientes o canceladas no cuentan como ingreso." },
      { pregunta: "¿Qué son las notificaciones de reservas y pagos?", respuesta: "Es la lista de avisos recientes: reservas nuevas y pagos en línea recibidos." },
      { pregunta: "¿Qué es el ticket promedio?", respuesta: "Es el valor promedio que deja cada cita atendida en el período elegido." },
    ],
  },

  agendaGeneral: {
    titulo: "Agenda general",
    resumen: "Los próximos turnos de cada barbero de tu barbería, en un solo lugar.",
    pasos: [
      { titulo: "Revisa los próximos turnos", texto: "Cada barbero tiene su tarjeta con los turnos que vienen: cliente, servicio, día, hora y estado." },
      { titulo: "Consulta el historial", texto: "Pulsa «Ver historial de barbero» para ver sus citas pasadas. Pulsa «Ocultar historial» para cerrarlo." },
    ],
    preguntas: [
      { pregunta: "¿Qué significa cada estado?", respuesta: "PENDIENTE: esperando el pago en línea. CONFIRMADA: la cita está reservada. COMPLETADA: ya se atendió. CANCELADA: el cliente o la barbería la canceló." },
      { pregunta: "Un barbero no aparece", respuesta: "Aquí solo salen los barberos activos. Revisa su estado en «Personal»." },
      { pregunta: "¿Cómo agendo una cita para un cliente?", respuesta: "Comparte el enlace de reservas de tu barbería con el cliente, o agéndala tú mismo desde la página de reservas." },
    ],
  },

  establecimiento: {
    titulo: "Información del establecimiento",
    resumen: "Lo que configures aquí es lo que ven los clientes cuando buscan tu barbería y reservan.",
    pasos: [
      { titulo: "Descripción y dirección", texto: "Escribe una descripción corta de tu barbería y la dirección física." },
      { titulo: "Ubicación en Google Maps", texto: "En Google Maps busca tu local, pulsa «Compartir» → «Insertar un mapa» y pega el enlace aquí. Abajo verás la vista previa." },
      { titulo: "Horario y días de trabajo", texto: "Indica la hora de apertura y de cierre, y marca los días en que recibes reservas. Los clientes solo podrán reservar en esos días y horas." },
      { titulo: "Fotos", texto: "Opcional: sube de 1 a 8 fotos JPG, PNG o WebP (máximo 5 MB cada una). Si subes varias, se alternan solas." },
      { titulo: "Guarda", texto: "Pulsa «Guardar Perfil de Barbería» al final para que los cambios se publiquen." },
    ],
    preguntas: [
      { pregunta: "El mapa no se ve", respuesta: "Usa el enlace de «Insertar un mapa» de Google Maps o un enlace compartido del lugar. Un enlace de búsqueda general no funciona." },
      { pregunta: "Los clientes no pueden reservar un día", respuesta: "Revisa que ese día esté marcado en «Días de trabajo» y que el horario de apertura y cierre sea correcto." },
      { pregunta: "Una foto no sube", respuesta: "Revisa que sea JPG, PNG o WebP y que pese menos de 5 MB. El máximo son 8 fotos." },
    ],
  },

  pagos: {
    titulo: "Pagos en línea (Wompi)",
    resumen: "Conecta tu cuenta de Wompi para que tus clientes paguen al reservar y el dinero llegue directo a tu cuenta.",
    pasos: [
      { titulo: "Abre la guía detallada", texto: "Pulsa «¿Cómo activo los pagos en línea?» en este panel para ver paso a paso dónde están tus llaves de Wompi." },
      { titulo: "Pega las 4 llaves", texto: "Llave pública, llave privada, secreto de integridad y secreto de eventos, todas de producción." },
      { titulo: "Registra la URL de eventos", texto: "Pulsa «Copiar URL» y pégala en Wompi > Desarrolladores, en «URL de eventos»." },
      { titulo: "Guarda", texto: "Pulsa «Guardar llaves». Si todo está bien, el estado cambia a «Activo»." },
    ],
    preguntas: [
      { pregunta: "Me dice que una llave no es de producción", respuesta: "En Wompi cambia el modo a «Producción» (no pruebas). Las llaves correctas empiezan por pub_prod_, prv_prod_, prod_integrity_ y prod_events_." },
      { pregunta: "¿Puedo dejar de ofrecer el pago en línea?", respuesta: "Sí. Desmarca «Ofrecer pago en línea a los clientes» y guarda. Tus clientes solo podrán pagar en el local." },
      { pregunta: "¿Es seguro guardar mis llaves aquí?", respuesta: "Sí. La llave privada y los secretos se guardan cifrados y nadie puede verlos, ni siquiera desde este panel." },
    ],
  },

  personal: {
    titulo: "Personal y servicios",
    resumen: "Registra a los barberos de tu local, crea el catálogo de servicios y asigna qué servicios hace cada barbero.",
    pasos: [
      { titulo: "Agrega un barbero", texto: "Pulsa «+ Agregar barbero», escribe su documento, nombre, correo y teléfono, y pulsa «Guardar Barbero». Su documento será su contraseña inicial." },
      { titulo: "Crea los servicios", texto: "En «Catálogo de Servicios Generales» agrega cada servicio con su nombre, precio y duración." },
      { titulo: "Asigna servicios", texto: "En la fila de cada barbero pulsa el botón de servicios, marca los que hace y pulsa «Guardar Asignaciones». Sin servicios asignados no aparece para reservar." },
      { titulo: "¿Tú también atiendes?", texto: "Activa «Yo también atiendo clientes» para aparecer como barbero con tu misma cuenta, y luego asígnate tus servicios." },
    ],
    preguntas: [
      { pregunta: "Un barbero no aparece al reservar", respuesta: "Revisa que tenga al menos un servicio asignado con el botón de servicios de su fila." },
      { pregunta: "¿Con qué entra el barbero la primera vez?", respuesta: "Con su documento o correo, y su número de documento como contraseña. El sistema le pedirá crear una nueva." },
      { pregunta: "¿Qué pasa si desactivo un servicio?", respuesta: "Deja de ofrecerse para nuevas reservas. Las citas que ya estaban reservadas no se pierden." },
      { pregunta: "¿Cómo edito o elimino a un barbero?", respuesta: "Usa los íconos de editar (lápiz) o eliminar (papelera) en la fila del barbero." },
    ],
  },

  usuarios: {
    titulo: "Usuarios de la barbería",
    resumen: "Administra las cuentas de acceso de tu barbería: barberos y administradores.",
    pasos: [
      { titulo: "Agrega personal", texto: "Pulsa «+ Agregar personal», llena sus datos y elige el rol: Barbero o Administrador." },
      { titulo: "Edita sus datos", texto: "Pulsa el ícono de editar en la fila de la persona para cambiar su nombre, correo, teléfono o rol." },
      { titulo: "Desactiva o reactiva", texto: "Con el botón de estado desactivas a alguien que ya no trabaja contigo. Usa «Ver inactivos» para encontrarlo y reactivarlo." },
    ],
    preguntas: [
      { pregunta: "¿Qué diferencia hay entre Barbero y Administrador?", respuesta: "El barbero solo ve su agenda y su perfil. El administrador maneja todo: métricas, personal, agenda, establecimiento y pagos." },
      { pregunta: "Desactivé a alguien por error", respuesta: "Pulsa «Ver inactivos», búscalo y pulsa el botón para reactivarlo." },
      { pregunta: "¿Para qué está la página «Personal»?", respuesta: "En «Personal» asignas los servicios que hace cada barbero. Aquí solo manejas las cuentas de acceso." },
    ],
  },

  cuenta: {
    titulo: "Mi cuenta",
    resumen: "Tus datos de acceso y el cambio de contraseña.",
    pasos: [
      { titulo: "Revisa tus datos", texto: "Arriba ves tu nombre, correo y teléfono registrados." },
      { titulo: "Cambia tu contraseña", texto: "Escribe tu contraseña actual, la nueva (mínimo 8 caracteres) y repítela. Luego guarda." },
    ],
    preguntas: [
      { pregunta: "¿Cuál es mi contraseña actual si es mi primera vez?", respuesta: "Si te registró tu barbería, es tu número de documento." },
      { pregunta: "Mis datos están mal", respuesta: "Pide al administrador de tu barbería que los corrija en «Usuarios»." },
      { pregunta: "No recuerdo mi contraseña actual", respuesta: "Cierra sesión y en la pantalla de inicio pulsa «¿Olvidaste tu contraseña?» para recibir un código en tu correo." },
    ],
  },

  barbero: {
    titulo: "Mi perfil de barbero",
    resumen: "Tu agenda del día en vivo y el perfil que ven los clientes cuando te eligen.",
    pasos: [
      { titulo: "Agenda del día", texto: "Ves a quién atiendes ahora, quién sigue y cuánto falta. La lista se actualiza sola; el punto de arriba indica si estás «En vivo»." },
      { titulo: "Activa el sonido", texto: "Pulsa «Activar sonido» para que suene un aviso cuando entra una cita nueva." },
      { titulo: "Cambia de día", texto: "Usa las flechas ‹ ›, el botón «Hoy» o el calendario para ver tus citas de los próximos días." },
      { titulo: "Mis fotos y descripción", texto: "En esa pestaña sube tu foto, escribe una descripción y agrega fotos de tus mejores cortes al portafolio." },
    ],
    preguntas: [
      { pregunta: "¿Qué es «Esperando pago en línea»?", respuesta: "Citas de clientes que eligieron pagar con Wompi y aún no terminan. Se confirman solas al pagar; si no pagan en 10 minutos, se liberan." },
      { pregunta: "No puedo ver los días pasados", respuesta: "Aquí solo se ven las citas de hoy en adelante. El historial lo consulta el administrador en «Agenda»." },
      { pregunta: "Dice «Sin conexión»", respuesta: "Revisa el internet del dispositivo. Cuando vuelva la conexión la agenda se actualiza sola." },
      { pregunta: "¿Cómo llamo a un cliente?", respuesta: "Toca el número de teléfono que aparece en su cita." },
    ],
  },

  cliente: {
    titulo: "Mi perfil y mis citas",
    resumen: "Consulta tus citas, cámbialas de horario, cancélalas o califica a tu barbero.",
    pasos: [
      { titulo: "Escribe tus datos", texto: "Pon tu cédula, tu nombre y el teléfono con el que reservaste." },
      { titulo: "Verifica por WhatsApp", texto: "Pulsa «Enviar código por WhatsApp», escribe el código de 6 dígitos y pulsa «Verificar y entrar». La sesión dura 30 minutos." },
      { titulo: "Administra tus citas", texto: "En cada cita confirmada puedes elegir otro de los «Turnos libres» para cambiar la hora, o pulsar «Cancelar cita»." },
      { titulo: "Califica", texto: "Cuando tu cita ya fue atendida, elige de 1 a 5 estrellas y pulsa «Enviar calificación»." },
    ],
    preguntas: [
      { pregunta: "No me llega el código", respuesta: "Revisa que el teléfono sea el mismo con el que reservaste y que tenga WhatsApp. Pulsa «Enviar otro código» si pasaron unos minutos." },
      { pregunta: "No veo mi cita", respuesta: "Revisa que la cédula sea la misma que usaste al reservar." },
      { pregunta: "¿Por qué no puedo cancelar una cita?", respuesta: "Solo se pueden cambiar o cancelar las citas pendientes o confirmadas. Las atendidas o canceladas ya no se pueden modificar." },
      { pregunta: "Quiero reservar otra cita", respuesta: "Pulsa «Buscar barbería» para volver al inicio y elegir una barbería." },
    ],
  },

  superadminResumen: {
    titulo: "Panel de la plataforma",
    resumen: "Vista general de la red BarberFaster: barberías, clientes y solicitudes pendientes.",
    pasos: [
      { titulo: "Revisa las tarjetas", texto: "Cada tarjeta muestra un total. Tócala para ir a esa sección." },
      { titulo: "Atiende las solicitudes", texto: "Abajo ves las solicitudes por revisar. Pulsa «Ver todas» para aprobarlas o rechazarlas." },
    ],
    preguntas: [
      { pregunta: "¿Puedo manejar la agenda de una barbería?", respuesta: "No. La operación diaria (agenda, personal, servicios y pagos) la maneja el administrador de cada barbería." },
    ],
  },

  superadminSolicitudes: {
    titulo: "Solicitudes de barberías",
    resumen: "Barberías que pidieron unirse a BarberFaster.",
    pasos: [
      { titulo: "Revisa los datos", texto: "Cada solicitud muestra el negocio, el administrador, su documento y su contacto." },
      { titulo: "Aprueba o rechaza", texto: "«Aprobar y crear acceso» activa la barbería y envía al administrador una contraseña temporal por correo. «Rechazar» descarta la solicitud." },
    ],
    preguntas: [
      { pregunta: "Aparece una «contraseña temporal de respaldo»", respuesta: "El correo no se pudo enviar. Comparte esa contraseña con el administrador por un canal seguro y pídele que la cambie al entrar." },
    ],
  },

  superadminBarberias: {
    titulo: "Gestión de barberías",
    resumen: "Todas las barberías de la plataforma.",
    pasos: [
      { titulo: "Agrega una barbería", texto: "Pulsa «+ Agregar barbería» y llena nombre, ciudad, teléfono, dirección y horario." },
      { titulo: "Edita", texto: "Pulsa el ícono de editar en la fila de la barbería." },
      { titulo: "Desactiva o reactiva", texto: "Mueve una barbería a la papelera para ocultarla a los clientes. Pulsa «Papelera» para verla y reactivarla." },
    ],
    preguntas: [
      { pregunta: "¿Qué pasa al mover una barbería a la papelera?", respuesta: "Deja de aparecer para los clientes. Puedes reactivarla desde «Papelera» cuando quieras." },
    ],
  },

  superadminClientes: {
    titulo: "Clientes de la plataforma",
    resumen: "Directorio de todos los clientes que han reservado en cualquier barbería.",
    pasos: [
      { titulo: "Busca un cliente", texto: "Escribe su nombre o número de documento en «Buscar cliente»." },
      { titulo: "Edita o desactiva", texto: "Usa los íconos de la fila para editar sus datos o moverlo a la papelera." },
    ],
    preguntas: [
      { pregunta: "Desactivé un cliente por error", respuesta: "Abre la papelera, búscalo y reactívalo." },
    ],
  },

  general: {
    titulo: "Ayuda",
    resumen: "Estas son las preguntas más comunes sobre BarberFaster.",
    pasos: [
      { titulo: "Usa el menú", texto: "El menú de arriba te lleva a cada sección. La que tiene el color resaltado es en la que estás." },
      { titulo: "Busca este botón", texto: "En cada página este botón de ayuda te explica lo que puedes hacer en ella." },
    ],
    preguntas: [
      { pregunta: "Estoy perdido, ¿cómo vuelvo al inicio?", respuesta: "Toca el logo de BarberFaster arriba a la izquierda." },
    ],
  },
};

const SECCIONES_PANEL = { metricas: "metricas", agenda: "agendaGeneral", perfil: "establecimiento", pagos: "pagos" };

// Elige la guía según la ruta actual (y la sección, en el panel de control).
export function obtenerGuia(pathname, search) {
  const ruta = pathname.replace(/\/+$/, "") || "/";

  if (ruta === "/dashboard") {
    const seccion = new URLSearchParams(search).get("section");
    return GUIAS[SECCIONES_PANEL[seccion] || "establecimiento"];
  }

  const porRuta = {
    "/": "inicio",
    "/seleccionar-barberia": "inicio",
    "/login": "login",
    "/solicitar-barberia": "solicitarBarberia",
    "/reservar": "reservar",
    "/agenda": "agendaAdmin",
    "/personal": "personal",
    "/usuarios": "usuarios",
    "/perfil": "cuenta",
    "/cambiar-contrasena": "cuenta",
    "/barbero": "barbero",
    "/cliente": "cliente",
    "/superadmin": "superadminResumen",
    "/superadmin/solicitudes": "superadminSolicitudes",
    "/superadmin/barberias": "superadminBarberias",
    "/superadmin/clientes": "superadminClientes",
  };

  return GUIAS[porRuta[ruta]] || GUIAS.general;
}
