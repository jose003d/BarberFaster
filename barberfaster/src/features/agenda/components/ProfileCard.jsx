import { useEffect, useRef, useState } from 'react';
import './ProfileCard.css';

const initialsFromName = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('es');

// Tarjeta interactiva de barbero con foto, información y efecto 3D opcional.
export default function ProfileCard({
  name = 'Barbero',
  title = 'Especialista en barbería',
  contactText = 'Elegir barbero',
  avatarUrl = '',
  rating,
  ratingCount = 0,
  showUserInfo = true,
  enableTilt = true,
  onContactClick,
  secondaryText = '',
  onSecondaryClick,
  behindGlowColor = 'rgba(43, 207, 206, 0.38)',
  innerGradient = 'linear-gradient(145deg, #dff7f6 0%, #b8eeee 100%)',
  className = '',
}) {
  const wrapperRef = useRef(null);
  const [avatarError, setAvatarError] = useState(false);
  const cardName = name || 'Barbero';

  // Reintenta cargar la imagen cuando cambia su URL después de una actualización.
  useEffect(() => {
    setAvatarError(false);
  }, [avatarUrl]);

  // Ajusta inclinación, brillo y reflejo según la posición del cursor.
  const handlePointerMove = (event) => {
    if (!enableTilt || event.pointerType !== 'mouse' || !wrapperRef.current) return;
    const bounds = wrapperRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;

    wrapperRef.current.style.setProperty('--pointer-x', `${x * 100}%`);
    wrapperRef.current.style.setProperty('--pointer-y', `${y * 100}%`);
    wrapperRef.current.style.setProperty('--rotate-x', `${(0.5 - y) * 10}deg`);
    wrapperRef.current.style.setProperty('--rotate-y', `${(x - 0.5) * 12}deg`);
    wrapperRef.current.style.setProperty('--card-opacity', '1');
  };

  // Restablece la perspectiva y el reflejo al salir del área de la tarjeta.
  const handlePointerLeave = () => {
    if (!wrapperRef.current) return;
    wrapperRef.current.style.setProperty('--rotate-x', '0deg');
    wrapperRef.current.style.setProperty('--rotate-y', '0deg');
    wrapperRef.current.style.setProperty('--card-opacity', '0');
  };

  // Muestra la foto o iniciales, datos del profesional y acción de contacto.
  return (
    <div
      ref={wrapperRef}
      className={`pc-card-wrapper ${className}`.trim()}
      style={{ '--behind-glow-color': behindGlowColor, '--inner-gradient': innerGradient }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="pc-behind" aria-hidden="true" />
      <div className="pc-card-shell">
        <article className="pc-card">
          <div className="pc-inside">
            <div className="pc-shine" aria-hidden="true" />
            <div className="pc-glare" aria-hidden="true" />
            <div className="pc-avatar-content">
              {avatarUrl && !avatarError ? (
                <img
                  className="avatar"
                  src={avatarUrl}
                  alt={`Foto de ${cardName}`}
                  loading="lazy"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <div className="pc-avatar-placeholder" aria-hidden="true">
                  <span>{initialsFromName(cardName)}</span>
                </div>
              )}
            </div>
            {showUserInfo && (
              <div className="pc-user-info">
                <div className="pc-user-details">
                  {rating !== undefined ? (
                    <div
                      className="pc-mini-rating"
                      aria-label={ratingCount > 0 ? `Promedio de ${rating} de 5 estrellas` : 'Sin calificaciones'}
                      title={ratingCount > 0 ? `${ratingCount} calificaciones` : 'Sin calificaciones'}
                    >
                      <svg
                        className="pc-rating-star"
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
                      </svg>
                      <span>{ratingCount > 0 ? Number(rating).toFixed(1) : 'Nuevo'}</span>
                    </div>
                  ) : avatarUrl && !avatarError ? (
                    <div className="pc-mini-avatar" aria-hidden="true">
                      <img src={avatarUrl} alt="" loading="lazy" />
                    </div>
                  ) : null}
                  <div className="pc-user-text">
                    <span className="pc-name">{cardName}</span>
                    <span className="pc-specialty">{title || 'Especialista en barbería'}</span>
                  </div>
                </div>
                <div className="pc-actions">
                  <button
                    className="pc-contact-btn btn-primary"
                    onClick={onContactClick}
                    type="button"
                    aria-label={`${contactText}: ${cardName}`}
                  >
                    {contactText}
                  </button>
                  {secondaryText && onSecondaryClick && (
                    <button
                      className="pc-contact-btn pc-secondary-btn btn-secondary"
                      onClick={onSecondaryClick}
                      type="button"
                      aria-label={`${secondaryText}: ${cardName}`}
                    >
                      {secondaryText}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
