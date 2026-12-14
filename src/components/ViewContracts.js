import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ContractPreview from './ContractPreview';
import "./ViewContract.css"
import { API_URL } from '../config';

// Pestañas para filtrar por estado del contrato (isActive).
const TABS = [
  { key: 'activos', label: 'Activos', matches: (c) => c.isActive },
  { key: 'terminados', label: 'Terminados', matches: (c) => !c.isActive },
  { key: 'todos', label: 'Todos', matches: () => true },
];

// "1500000" -> "$1.500.000". Si ya trae puntos u otro texto, solo agrega "$".
export const formatMoney = (value) => {
  if (value === null || value === undefined || value === '') return '';
  const text = String(value).trim();
  if (/^\d+$/.test(text)) {
    return `$${text.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }
  return text.startsWith('$') ? text : `$${text}`;
};

const formatDate = (day, month, year) =>
  day && month && year ? `${day}/${month}/${year}` : '';

// Ordena por apartamento: 101, 102, 201... (numérico cuando se puede).
const byFlat = (a, b) =>
  String(a.flatNumber ?? '').localeCompare(String(b.flatNumber ?? ''), 'es', { numeric: true });

const StatusBadge = ({ isActive }) => (
  <span className={`status-badge ${isActive ? 'status-active' : 'status-ended'}`}>
    {isActive ? 'Activo' : 'Terminado'}
  </span>
);

const ViewContracts = () => {
  const [contracts, setContracts] = useState([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('activos');
  const [selected, setSelected] = useState(null);       // contrato abierto en el panel
  const [extraDetail, setExtraDetail] = useState(null); // datos de /contractDetails/{id}
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const [terminating, setTerminating] = useState(false);
  const [message, setMessage] = useState(null);         // { type: 'ok' | 'error', text }

  const navigate = useNavigate();

  const fetchContracts = async () => {
    try {
      const response = await fetch(`${API_URL}/details`);
      const data = await response.json();
      setContracts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error al cargar los contratos: ", error);
      setMessage({ type: 'error', text: 'No se pudieron cargar los contratos. Revise que el servidor esté encendido.' });
    }
  };

  useEffect(() => {
    fetchContracts();
  }, []);

  // Al abrir el panel, trae cédula y lugar de expedición del arrendatario.
  useEffect(() => {
    if (!selected) return undefined;
    let cancelled = false;
    setExtraDetail(null);
    (async () => {
      try {
        const response = await fetch(`${API_URL}/contractDetails/${selected.id}`);
        const data = await response.json();
        if (!cancelled) setExtraDetail(data);
      } catch (error) {
        console.error("Error al cargar el detalle del contrato: ", error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selected]);

  // Cerrar panel o diálogo con la tecla Escape.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || previewId) return;
      if (confirmOpen) setConfirmOpen(false);
      else setSelected(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirmOpen, previewId]);

  const handleTerminateContract = async () => {
    const contract = selected;
    setTerminating(true);
    try {
      const response = await fetch(`${API_URL}/contracts/${contract.id}`, { method: 'DELETE' });
      if (response && response.ok === false) {
        throw new Error(`HTTP ${response.status}`);
      }
      setConfirmOpen(false);
      setSelected(null);
      setMessage({
        type: 'ok',
        text: `Contrato terminado. El apartamento ${contract.flatNumber} quedó disponible para arrendar.`,
      });
      await fetchContracts();
    } catch (error) {
      console.error('Error al terminar el contrato:', error);
      setConfirmOpen(false);
      setMessage({ type: 'error', text: 'No se pudo terminar el contrato. Intente de nuevo.' });
    } finally {
      setTerminating(false);
    }
  };

  const term = search.trim().toLowerCase();
  const matchesSearch = (c) =>
    !term ||
    String(c.tenantName ?? '').toLowerCase().includes(term) ||
    String(c.flatNumber ?? '').toLowerCase().includes(term);

  const currentTab = TABS.find((t) => t.key === tab);
  const rows = contracts.filter(currentTab.matches).filter(matchesSearch).sort(byFlat);

  const detail = { ...selected, ...(extraDetail || {}) };

  return (
    <div className="contracts-page">
      <h1>Contratos</h1>

      {message && (
        <div className={`contracts-message ${message.type === 'ok' ? 'is-ok' : 'is-error'}`} role="status">
          <span>{message.text}</span>
          <button type="button" className="contracts-message-close" aria-label="Cerrar mensaje" onClick={() => setMessage(null)}>✕</button>
        </div>
      )}

      <div className="contracts-toolbar">
        <label className="contracts-search">
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            aria-label="Buscar por apartamento o arrendatario"
            placeholder="Buscar por apartamento o arrendatario"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="contracts-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={tab === t.key ? 'is-on' : ''}
              onClick={() => setTab(t.key)}
            >
              {t.label} ({contracts.filter(t.matches).length})
            </button>
          ))}
        </div>
      </div>

      <table className="contracts-table">
        <thead>
          <tr>
            <th>Apartamento</th>
            <th>Arrendatario</th>
            <th className="num">Canon</th>
            <th>Vence</th>
            <th>Estado</th>
            <th><span className="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} className={selected && selected.id === c.id ? 'is-selected' : ''}>
              <td className="flat">{c.flatNumber}</td>
              <td>
                {c.tenantName}
                {c.tenantIdNumber && <div className="sub">C.C. {c.tenantIdNumber}</div>}
              </td>
              <td className="num">{formatMoney(c.rentalFeeNumber)}</td>
              <td>{formatDate(c.endDateNumber, c.endMonth, c.endYear)}</td>
              <td><StatusBadge isActive={c.isActive} /></td>
              <td className="actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-label={`Ver apartamento ${c.flatNumber}`}
                  onClick={() => setSelected(c)}
                >
                  Ver
                </button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="empty">
                {term ? 'Ningún contrato coincide con la búsqueda.' : 'No hay contratos en esta lista.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="contracts-count">
        Mostrando {rows.length} {rows.length === 1 ? 'contrato' : 'contratos'}
      </p>

      <div className="button-row">
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Volver</button>
      </div>

      {selected && (
        <>
          <div className="side-panel-shade" onClick={() => setSelected(null)} />
          <aside className="side-panel" role="dialog" aria-modal="true" aria-labelledby="side-panel-title">
            <div className="side-panel-header">
              <div>
                <h2 id="side-panel-title">Apartamento {detail.flatNumber}</h2>
                <StatusBadge isActive={detail.isActive} />
              </div>
              <button type="button" className="side-panel-close" aria-label="Cerrar" onClick={() => setSelected(null)}>✕</button>
            </div>

            <div className="side-panel-body">
              <h3>Arrendatario</h3>
              <dl>
                <dt>Nombre</dt><dd>{detail.tenantName}</dd>
                <dt>Cédula</dt><dd>{detail.tenantIdNumber || '—'}</dd>
                <dt>Expedida en</dt><dd>{detail.tenantIdIssuePlace || '—'}</dd>
                <dt># Inquilinos</dt><dd>{detail.numberOfTenantsInNumbers}</dd>
              </dl>

              <h3>Contrato</h3>
              <dl>
                <dt>Canon</dt><dd>{formatMoney(detail.rentalFeeNumber)}</dd>
                <dt>Día de pago</dt>
                <dd>
                  Día {detail.payDayNumber}
                  {detail.payLimitDayNumber ? ` (máximo día ${detail.payLimitDayNumber})` : ''}
                </dd>
                <dt>Duración</dt><dd>{detail.contractDuration ?? detail.contractDurationInNumbers} meses</dd>
                <dt>Inicio</dt><dd>{formatDate(detail.initialDateNumber, detail.initialMonth, detail.initialYear)}</dd>
                <dt>Vence</dt><dd>{formatDate(detail.endDateNumber, detail.endMonth, detail.endYear)}</dd>
                <dt>Firmado</dt><dd>{formatDate(detail.signingDayNumber, detail.signingMonth, detail.signingYear)}</dd>
              </dl>
            </div>

            <div className="side-panel-footer">
              <div className="side-panel-pair">
                <button type="button" className="btn btn-primary" onClick={() => setPreviewId(selected.id)}>Ver contrato</button>
                <button type="button" className="btn btn-secondary" onClick={() => navigate(`/contractDetails/${selected.id}`)}>Editar datos</button>
              </div>
              {selected.isActive && (
                <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
                  Terminar contrato y liberar apartamento
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      {confirmOpen && selected && (
        <>
          <div className="confirm-shade" />
          <div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">¿Terminar este contrato?</h2>
            <p><strong>Apartamento {selected.flatNumber}</strong> · {selected.tenantName}</p>
            <p>
              El contrato pasará a <strong>Terminados</strong> y el apartamento {selected.flatNumber} quedará{' '}
              <strong>disponible para arrendar</strong> en "Crear contrato".
            </p>
            <p className="confirm-note">Esta acción no se puede deshacer.</p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmOpen(false)} disabled={terminating}>Cancelar</button>
              <button type="button" className="btn btn-danger-solid" onClick={handleTerminateContract} disabled={terminating}>
                {terminating ? 'Terminando...' : 'Sí, terminar contrato'}
              </button>
            </div>
          </div>
        </>
      )}

      {previewId && <ContractPreview contractId={previewId} onClose={() => setPreviewId(null)} />}
    </div>
  );
};

export default ViewContracts;
