import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../../shared/services/api.js';
import { limpiarTelefono, propsInputTelefono } from '../../../shared/utils/validacionesColombia.js';

// Formulario modal para registrar un local o actualizar los datos existentes.
export const BarberiaModal = ({ isOpen, onClose, barberiaEditar, onSuccess }) => {
  // Estado del formulario para guardar los datos de la barbería.
  const [form, setForm] = useState({
    nombre: '',
    direccion: '',
    telefono: '',
    ciudad: '',
    hora_apertura: '08:00',
    hora_cierre: '20:00'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Sincroniza los campos con el local editado o los valores iniciales de alta.
  useEffect(() => {
    if (barberiaEditar) {
      setForm({
        nombre: barberiaEditar.nombre || '',
        direccion: barberiaEditar.direccion || '',
        telefono: limpiarTelefono(barberiaEditar.telefono),
        ciudad: barberiaEditar.ciudad || '',
        hora_apertura: barberiaEditar.hora_apertura || '08:00',
        hora_cierre: barberiaEditar.hora_cierre || '20:00'
      });
    } else {
      setForm({
        nombre: '',
        direccion: '',
        telefono: '',
        ciudad: '',
        hora_apertura: '08:00',
        hora_cierre: '20:00'
      });
    }
  }, [barberiaEditar, isOpen]);

  if (!isOpen) return null;

  // Envía el formulario al endpoint correspondiente y notifica el resultado.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = barberiaEditar ? 'barberias/editarb.php' : 'barberias/crearb.php';
    
    const payload = barberiaEditar
      ? { id_barberia: barberiaEditar.id_barberia, ...form }
      : form;

    const res = await apiFetch(endpoint, {
      method: 'POST',
      body: payload
    });

    setLoading(false);

    if (res && res.status !== 'error') {
      onSuccess && onSuccess();
      onClose();
    } else {
      setError(res?.mensaje || 'Error al procesar la barbería.');
    }
  };

  // Presenta los datos del local, horarios de atención y acciones del formulario.
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(14, 59, 64, 0.62)',
      backdropFilter: 'blur(3px)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999,
      animation: 'fadeInOverlay 0.25s ease-out forwards'
    }}>
      <style>{`
        @keyframes fadeInOverlay { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleUpModal { from { opacity: 0; transform: scale(0.92) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .erp-modal-input {
          width: 100%;
          padding: 10px 14px;
          background-color: #ffffff;
          border: 2px solid var(--bf-black);
          color: var(--bf-text);
          border-radius: 0;
          font-size: 0.95rem;
          box-sizing: border-box;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .erp-modal-input:focus {
          border-color: var(--bf-cyan-ink);
          box-shadow: 4px 4px 0 var(--bf-cyan);
        }
      `}</style>

      <div style={{
        backgroundColor: '#ffffff',
        padding: '30px',
        borderRadius: 0,
        width: '100%',
        maxWidth: '480px',
        border: '3px solid var(--bf-black)',
        boxShadow: '10px 10px 0 var(--bf-black)',
        boxSizing: 'border-box',
        animation: 'scaleUpModal 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--bf-line)', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, color: 'var(--bf-black)', fontSize: '1.35rem', fontWeight: '800', letterSpacing: '-0.02em' }}>
            {barberiaEditar ? 'Editar Barbería' : 'Registrar Barbería'}
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--bf-muted)' }}>✕</button>
        </div>

        {error && <div style={{ color: 'var(--bf-danger)', marginBottom: '15px', fontSize: '0.9rem', background: 'var(--bf-danger-wash)', padding: '10px', borderRadius: 0, border: '1px solid var(--bf-danger-line)' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Nombre del Local:</label>
            <input type="text" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: BarberFaster Central" required className="erp-modal-input" />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Ciudad:</label>
              <input type="text" value={form.ciudad} onChange={e => setForm({ ...form, ciudad: e.target.value })} placeholder="Ej: Sonsón" className="erp-modal-input" />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Teléfono:</label>
              <input value={form.telefono} onChange={e => setForm({ ...form, telefono: limpiarTelefono(e.target.value) })} {...propsInputTelefono} required className="erp-modal-input" />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Dirección:</label>
            <input type="text" value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} placeholder="Ubicación física" className="erp-modal-input" />
          </div>

          {/* ASIGNACIÓN DE HORARIOS */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Hora de Apertura:</label>
              <input type="time" value={form.hora_apertura} onChange={e => setForm({ ...form, hora_apertura: e.target.value })} required className="erp-modal-input" />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Hora de Cierre:</label>
              <input type="time" value={form.hora_cierre} onChange={e => setForm({ ...form, hora_cierre: e.target.value })} required className="erp-modal-input" />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={onClose} disabled={loading} style={{ padding: '10px 18px', background: 'var(--bf-paper)', color: 'var(--bf-on-action)', border: '2px solid var(--bf-black)', borderRadius: 0, cursor: 'pointer', fontWeight: '500' }}>Cancelar</button>
            <button type="submit" disabled={loading} style={{ padding: '10px 20px', background: '#2bcfce', color: 'var(--bf-on-action)', border: '2px solid var(--bf-black)', borderRadius: 0, cursor: 'pointer', fontWeight: '600', fontFamily: 'var(--font-ui)' }}>
              {loading ? 'Guardando...' : (barberiaEditar ? 'Guardar Cambios' : 'Registrar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};