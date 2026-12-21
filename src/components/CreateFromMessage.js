import React, { useState } from 'react';
import './CreateFromMessage.css';
import { requestContractDraft, draftToFormValues, missingFieldLabel } from '../utils/contractDraft';

// Panel "Crear desde mensaje": ella pega notas o un chat de WhatsApp, la IA
// prepara un borrador y con onDraft se llena el formulario de abajo.
// No guarda nada: el contrato se crea con el botón "Crear Contrato" de siempre.
function CreateFromMessage({ onDraft }) {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    // Última respuesta del backend: preguntas, notas y campos que faltan.
    const [result, setResult] = useState(null);
    // Respuestas que ella escribe a las preguntas actuales (una por pregunta).
    const [answers, setAnswers] = useState([]);
    // Preguntas y respuestas de rondas anteriores, para no perder el contexto.
    const [history, setHistory] = useState([]);

    const askAi = async (followUp) => {
        setLoading(true);
        setError('');
        try {
            const response = await requestContractDraft(message.trim(), followUp);
            onDraft(draftToFormValues(response.draft));
            setResult(response);
            setAnswers((response.questions || []).map(() => ''));
            setHistory(followUp);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    // "Llenar con IA": empieza de cero con el mensaje.
    const handleFill = () => askAi([]);

    // "Enviar respuestas": mensaje original + todas las respuestas hasta ahora.
    const handleSendAnswers = () => {
        const newAnswers = (result.questions || [])
            .map((question, i) => ({ question, answer: answers[i].trim() }))
            .filter((item) => item.answer !== '');
        askAi([...history, ...newAnswers]);
    };

    if (!open) {
        return (
            <div className="from-message">
                <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
                    ✨ Crear desde mensaje
                </button>
            </div>
        );
    }

    const questions = (result && result.questions) || [];
    const missing = (result && result.missingFields) || [];
    const notes = (result && result.notes) || [];
    const hasAnswer = answers.some((a) => a.trim() !== '');

    return (
        <section className="from-message from-message-panel">
            <div className="from-message-header">
                <h2>✨ Crear desde mensaje</h2>
                <button
                    type="button"
                    className="from-message-close"
                    aria-label="Cerrar Crear desde mensaje"
                    onClick={() => setOpen(false)}
                >
                    ✕
                </button>
            </div>
            <p className="from-message-help">
                Pegue aquí sus notas o el chat de WhatsApp con los datos del inquilino. La IA llena el
                formulario de abajo; nada se guarda hasta que usted revise y haga clic en "Crear Contrato".
            </p>

            <label htmlFor="from-message-text">Mensaje</label>
            <textarea
                id="from-message-text"
                rows={6}
                value={message}
                readOnly={loading}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ej: Juan Pérez cc 1.070.977.204 de Facatativá, apto 302 desde el 1 de febrero, 1.200.000, paga los 5"
            />

            <div className="from-message-actions">
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleFill}
                    disabled={loading || message.trim() === ''}
                >
                    {loading ? 'Llenando…' : 'Llenar con IA'}
                </button>
            </div>

            {loading && (
                <p className="from-message-loading" role="status">
                    ⏳ La IA está leyendo el mensaje. Esto puede tardar unos segundos…
                </p>
            )}

            {error && (
                <p className="from-message-error" role="alert">
                    ❌ {error}
                </p>
            )}

            {result && !loading && (
                <div className="from-message-result">
                    {result.status === 'READY' ? (
                        <p className="from-message-ready">
                            ✅ Formulario llenado. Revise los datos abajo y haga clic en "Crear Contrato".
                        </p>
                    ) : (
                        <p className="from-message-needs">
                            ✏️ Formulario llenado en parte. Falta información:
                        </p>
                    )}

                    {missing.length > 0 && (
                        <div className="from-message-missing">
                            <strong>Datos que faltan</strong> (escríbalos en el formulario o en las respuestas):
                            <ul>
                                {missing.map((field) => (
                                    <li key={field}>{missingFieldLabel(field)}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {questions.length > 0 && (
                        <div className="from-message-questions">
                            <strong>Preguntas de la IA</strong>
                            {questions.map((question, i) => (
                                <div className="from-message-question" key={question}>
                                    <label htmlFor={`from-message-answer-${i}`}>{question}</label>
                                    <input
                                        id={`from-message-answer-${i}`}
                                        type="text"
                                        value={answers[i] || ''}
                                        onChange={(e) =>
                                            setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))
                                        }
                                        placeholder="Su respuesta"
                                    />
                                </div>
                            ))}
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={handleSendAnswers}
                                disabled={loading || !hasAnswer}
                            >
                                Enviar respuestas
                            </button>
                        </div>
                    )}

                    {notes.length > 0 && (
                        <ul className="from-message-notes">
                            {notes.map((note) => (
                                <li key={note}>ℹ️ {note}</li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </section>
    );
}

export default CreateFromMessage;
