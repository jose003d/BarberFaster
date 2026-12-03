// src/components/ClienteModal.jsx
import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../../shared/services/api.js';
import { documentoValido, limpiarDocumento, limpiarTelefono, MENSAJE_DOCUMENTO_INVALIDO, propsInputDocumento, propsInputTelefono } from '../../../shared/utils/validacionesColombia.js';

// Formulario modal para registrar un cliente o actualizar sus datos de contacto.
export const ClienteModal = ({ isOpen, onClose, clienteEditar, onSuccess }) => {
  // Conserva los campos del cliente junto con los estados de envío y error.
  const [form, setForm] = useState({
    dni: '',
    nombre: '',
    apellido: '',
    telefono: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Precarga los datos seleccionados para editar o limpia el formulario para alta.
  useEffect(() => {
    if (clienteEditar) {
      setForm({
        dni: clienteEditar.dni || clienteEditar.id_cliente || '',
        nombre: clienteEditar.nombre || '',
        apellido: clienteEditar.apellido || '',
        telefono: limpiarTelefono(clienteEditar.telefono)
      });
    } else {
      setForm({ 
        dni: '', 
        nombre: '', 
        apellido: '', 
        telefono: ''
      });
    }
  }, [clienteEditar, isOpen]);

  if (!isOpen) return null;

  // Envía los datos al endpoint de creación o actualización del cliente.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clienteEditar && !documentoValido(form.dni)) {
      setError(MENSAJE_DOCUMENTO_INVALIDO);
      return;
    }
    setLoading(true);
    setError('');

    const endpoint = clienteEditar ? 'clientes/editarc.php' : 'clientes/crearc.php';
    
    const payload = {
      dni: form.dni,
      nombre: form.nombre,
      apellido: form.apellido,
      telefono: form.telefono
    };

    const res = await apiFetch(endpoint, {
      method: 'POST',
      body: payload
    });

    setLoading(false);

    if (res && res.status !== 'error') {
      onSuccess && onSuccess();
      onClose();
    } else {
      setError(res?.mensaje || 'Error al procesar el cliente.');
    }
  };

  // Dibuja el modal con los campos de identidad y contacto del cliente.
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
        @keyframes fadeInOverlay {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleUpModal {
          from { opacity: 0; transform: scale(0.92) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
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
        .erp-modal-input:disabled {
          background-color: var(--bf-surface);
          color: var(--bf-disabled);
          cursor: not-allowed;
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
            {clienteEditar ? 'Editar Cliente' : 'Registrar Cliente'}
          </h3>
          <button 
            type="button" 
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--bf-muted)', padding: '4px' }}
          >
            ✕
          </button>
        </div>

        {error && <div style={{ color: 'var(--bf-danger)', marginBottom: '15px', fontSize: '0.9rem', background: 'var(--bf-danger-wash)', padding: '10px', borderRadius: 0, border: '1px solid var(--bf-danger-line)' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>DNI / Cédula (Clave Principal):</label>
            <input 
              type="text"
              {...(clienteEditar ? {} : propsInputDocumento)}
              value={form.dni} 
              onChange={e => setForm({ ...form, dni: limpiarDocumento(e.target.value) })}
              placeholder="Número de documento único"
              required 
              disabled={Boolean(clienteEditar)}
              className="erp-modal-input"
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Nombre:</label>
              <input 
                type="text" 
                value={form.nombre} 
                onChange={e => setForm({ ...form, nombre: e.target.value })} 
                placeholder="Nombre"
                required 
                className="erp-modal-input"
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Apellido:</label>
              <input 
                type="text" 
                value={form.apellido} 
                onChange={e => setForm({ ...form, apellido: e.target.value })} 
                placeholder="Apellido"
                className="erp-modal-input"
              />
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', color: 'var(--bf-text)', fontSize: '0.9rem' }}>Teléfono:</label>
            <input
              value={form.telefono}
              onChange={e => setForm({ ...form, telefono: limpiarTelefono(e.target.value) })}
              {...propsInputTelefono}
              required
              className="erp-modal-input"
            />
          </div>


          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button 
              type="button" 
              onClick={onClose} 
              disabled={loading} 
              style={{ padding: '10px 18px', background: 'var(--bf-paper)', color: 'var(--bf-on-action)', border: '2px solid var(--bf-black)', borderRadius: 0, cursor: 'pointer', fontWeight: '500', fontSize: '0.95rem', transition: 'background 0.2s' }}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              disabled={loading} 
              style={{ padding: '10px 20px', background: 'var(--bauhaus-cyan)', color: 'var(--bauhaus-ink)', border: '2px solid var(--bauhaus-ink)', borderRadius: 0, cursor: 'pointer', fontWeight: '600', fontFamily: 'var(--font-ui)', fontSize: '0.95rem', transition: 'background 0.2s' }}
            >
              {loading ? 'Guardando...' : (clienteEditar ? 'Guardar Cambios' : 'Registrar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};export default ClienteModal;