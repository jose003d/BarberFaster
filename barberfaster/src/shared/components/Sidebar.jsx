import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import logoBarberFaster from "../../assets/logo-barberfaster.png";
import { cerrarSesion } from "../../features/auth/auth.js";
import {
  faUsers,
  faCalendarDays,
  faGaugeHigh,
  faStore,
  faUserTie,
  faRightFromBracket,
  faCreditCard,
  faClipboardList,
  faAddressBook,
  faScissors,
  faEllipsis,
  faChevronDown
} from "@fortawesome/free-solid-svg-icons";

function obtenerAtiendeGuardado() {
  try {
    return Boolean(JSON.parse(localStorage.getItem("user") || "null")?.atiende_clientes);
  } catch {
    return false;
  }
}

function obtenerRolGuardado() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null")?.rol || null;
  } catch (error) {
    console.error("No se pudo leer el rol guardado:", error);
    return null;
  }
}

// Barra de navegación superior fija: los enlaces del panel siempre visibles.
function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [usuarioRol, setUsuarioRol] = useState(obtenerRolGuardado);
  const [atiendeClientes, setAtiendeClientes] = useState(obtenerAtiendeGuardado);
  const [logoutError, setLogoutError] = useState("");

  // Escucha cambios de rol y sincroniza el menú con la sesión.
  useEffect(() => {
    const syncRole = () => {
      setUsuarioRol(obtenerRolGuardado());
      setAtiendeClientes(obtenerAtiendeGuardado());
    };
    window.addEventListener("barberfaster-role-change", syncRole);
    window.addEventListener("storage", syncRole);
    return () => {
      window.removeEventListener("barberfaster-role-change", syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, []);

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await cerrarSesion();
    } catch (error) {
      setLogoutError(error.message || "No se pudo cerrar la sesión. Inténtalo de nuevo.");
      return;
    }

    localStorage.removeItem("user");
    localStorage.removeItem("erpbarber_auth");
    window.dispatchEvent(new Event("barberfaster-role-change"));
    navigate("/login", { replace: true });
  };

  // Construye las opciones de navegación apropiadas al rol activo.
  const menuItems = usuarioRol === "BARBERO"
    ? [
        { label: "Mi perfil de barbero", to: "/barbero", icon: faScissors },
        { label: "Mi cuenta", to: "/perfil", icon: faUserTie }
      ]
    : usuarioRol === "SUPERADMIN"
      // El superadmin solo administra la plataforma, nunca la operación de una barbería.
      ? [
        { label: "Resumen", to: "/superadmin", icon: faGaugeHigh },
        { label: "Solicitudes", to: "/superadmin/solicitudes", icon: faClipboardList },
        { label: "Barberías", to: "/superadmin/barberias", icon: faStore },
        { label: "Clientes", to: "/superadmin/clientes", icon: faAddressBook }
      ]
      : [
          { label: "Métricas", to: "/dashboard?section=metricas", icon: faGaugeHigh, section: "metricas" },
          { label: "Personal", to: "/personal", icon: faUsers },
          { label: "Agenda", to: "/dashboard?section=agenda", icon: faCalendarDays, section: "agenda" },
          { label: "Establecimiento", to: "/dashboard?section=perfil", icon: faStore, section: "perfil" },
          { label: "Pagos en línea", to: "/dashboard?section=pagos", icon: faCreditCard, section: "pagos" },
          // El administrador que también atiende tiene su propio perfil de barbero.
          ...(atiendeClientes ? [{ label: "Mi perfil de barbero", to: "/barbero", icon: faScissors }] : []),
          { label: "Mi cuenta", to: "/perfil", icon: faUserTie }
        ];
  // Un enlace está activo si coincide la ruta (y la sección del panel, si tiene).
  const esActivo = ({ to, section }) => (section
    ? location.pathname === "/dashboard" && new URLSearchParams(location.search).get("section") === section
    : location.pathname === to);

  // Cuántos enlaces caben en la barra; los demás van al menú «Más».
  const listaRef = useRef(null);
  const medidaRef = useRef(null);
  const masRef = useRef(null);
  const [visibles, setVisibles] = useState(menuItems.length);
  const [masAbierto, setMasAbierto] = useState(false);
  const claveMenu = menuItems.map((item) => item.to).join("|");

  useLayoutEffect(() => {
    const lista = listaRef.current;
    const medida = medidaRef.current;
    if (!lista || !medida) return undefined;

    const calcular = () => {
      const estilo = getComputedStyle(lista);
      // 12px de holgura por redondeos y estilos propios del botón «Más».
      const disponible = lista.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight) - 12;
      const anchos = [...medida.querySelectorAll("[data-medida-item]")].map((el) => el.getBoundingClientRect().width);
      const anchoMas = medida.querySelector("[data-medida-mas]")?.getBoundingClientRect().width || 0;
      const gap = parseFloat(estilo.columnGap) || 0;
      const total = anchos.reduce((suma, ancho, i) => suma + ancho + (i ? gap : 0), 0);
      if (total <= disponible) {
        setVisibles(anchos.length);
        return;
      }
      let usado = anchoMas;
      let cuantos = 0;
      while (cuantos < anchos.length && usado + gap + anchos[cuantos] <= disponible) {
        usado += gap + anchos[cuantos];
        cuantos += 1;
      }
      setVisibles(cuantos);
    };

    calcular();
    // Se recalcula al cambiar el ancho de la ventana y cuando terminan de cargar las fuentes.
    const observador = new ResizeObserver(calcular);
    observador.observe(lista);
    medida.querySelectorAll(":scope > li").forEach((li) => observador.observe(li));
    return () => observador.disconnect();
  }, [claveMenu]);

  // El menú «Más» se cierra al navegar, al pulsar fuera o con Escape.
  useEffect(() => {
    setMasAbierto(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!masAbierto) return undefined;
    const alPulsarFuera = (event) => {
      if (masRef.current && !masRef.current.contains(event.target)) setMasAbierto(false);
    };
    const alPulsarTecla = (event) => {
      if (event.key === "Escape") setMasAbierto(false);
    };
    document.addEventListener("mousedown", alPulsarFuera);
    document.addEventListener("keydown", alPulsarTecla);
    return () => {
      document.removeEventListener("mousedown", alPulsarFuera);
      document.removeEventListener("keydown", alPulsarTecla);
    };
  }, [masAbierto]);

  const itemsVisibles = menuItems.slice(0, visibles);
  const itemsOcultos = menuItems.slice(visibles);
  const activoOculto = itemsOcultos.some(esActivo);
  const estadoEnlace = (to) => (to === "/perfil"
    ? { returnTo: `${location.pathname}${location.search}${location.hash}` }
    : undefined);

  const homePath = usuarioRol === "SUPERADMIN"
    ? "/superadmin"
    : usuarioRol === "BARBERO"
      ? "/barbero"
      : "/dashboard";

  return (
    <header className="top-nav">
      <NavLink className="top-nav-brand" to={homePath} aria-label="BarberFaster, inicio">
        <img src={logoBarberFaster} alt="BarberFaster" className="top-nav-logo" />
      </NavLink>

      <nav
        className="top-nav-list-wrap"
        aria-label={usuarioRol === "BARBERO" ? "Menú de barbero" : usuarioRol === "SUPERADMIN" ? "Menú de la plataforma" : "Menú de administración"}
        style={{ display: "contents" }}
      >
        <ul className="top-nav-list" ref={listaRef}>
          {itemsVisibles.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                state={estadoEnlace(item.to)}
                end
                className={() => `top-nav-link${esActivo(item) ? " active" : ""}`}
              >
                <FontAwesomeIcon icon={item.icon} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
          {itemsOcultos.length > 0 && (
            <li className="top-nav-more" ref={masRef}>
              <button
                type="button"
                className={`top-nav-link top-nav-more-button${activoOculto ? " active" : ""}`}
                aria-expanded={masAbierto}
                aria-haspopup="true"
                onClick={() => setMasAbierto((abierto) => !abierto)}
              >
                <FontAwesomeIcon icon={faEllipsis} aria-hidden="true" />
                <span>Más</span>
                <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className="top-nav-more-chevron" />
              </button>
              {masAbierto && (
                <ul className="top-nav-more-menu">
                  {itemsOcultos.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        state={estadoEnlace(item.to)}
                        end
                        className={() => `top-nav-more-link${esActivo(item) ? " active" : ""}`}
                      >
                        <FontAwesomeIcon icon={item.icon} aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )}
        </ul>
      </nav>

      {/* Copia invisible solo para medir cuánto ocupa cada enlace. */}
      <ul className="top-nav-list top-nav-measure" ref={medidaRef} aria-hidden="true">
        {menuItems.map((item) => (
          <li key={item.to} data-medida-item>
            <span className="top-nav-link">
              <FontAwesomeIcon icon={item.icon} />
              <span>{item.label}</span>
            </span>
          </li>
        ))}
        <li data-medida-mas>
          <span className="top-nav-link top-nav-more-button">
            <FontAwesomeIcon icon={faEllipsis} />
            <span>Más</span>
            <FontAwesomeIcon icon={faChevronDown} className="top-nav-more-chevron" />
          </span>
        </li>
      </ul>

      <div className="top-nav-actions">
        <button className="top-nav-logout btn-quiet" type="button" onClick={handleLogout} aria-label="Cerrar sesión">
          <FontAwesomeIcon icon={faRightFromBracket} aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </div>
      {logoutError && <p className="top-nav-error" role="alert">{logoutError}</p>}
    </header>
  );
}

export default Sidebar;
