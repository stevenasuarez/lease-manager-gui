import React, { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import { downloadContractDocument, fetchContractDocument } from '../utils/contractDocument';
import './ContractPreview.css';

// Ventana de solo lectura que muestra el .docx de un contrato.
function ContractPreview({ contractId, onClose }) {
    const containerRef = useRef(null);
    const [documentBlob, setDocumentBlob] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const loadDocument = async () => {
            try {
                const blob = await fetchContractDocument(contractId);
                if (cancelled) return;
                setDocumentBlob(blob);
                await renderAsync(blob, containerRef.current, undefined, {
                    inWrapper: true,
                    ignoreLastRenderedPageBreak: true,
                });
            } catch (err) {
                if (!cancelled) {
                    console.error('Error al mostrar el contrato:', err);
                    setError(err.message);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadDocument();
        return () => {
            cancelled = true;
        };
    }, [contractId]);

    return (
        <div className="contract-preview-overlay" role="dialog" aria-modal="true" aria-labelledby="contract-preview-title">
            <div className="contract-preview-modal">
                <div className="contract-preview-header">
                    <h3 id="contract-preview-title">Contrato {contractId} (solo lectura)</h3>
                </div>
                <div className="contract-preview-body">
                    {loading && <p className="contract-preview-status">Cargando contrato...</p>}
                    {error && <p className="contract-preview-status contract-preview-error">❌ {error}</p>}
                    <div ref={containerRef} data-testid="contract-preview-document" />
                </div>
                <div className="contract-preview-footer">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!documentBlob}
                        onClick={() => downloadContractDocument(documentBlob, contractId)}
                    >
                        Descargar
                    </button>
                    <button type="button" className="btn btn-primary" onClick={onClose}>Cerrar</button>
                </div>
            </div>
        </div>
    );
}

export default ContractPreview;
