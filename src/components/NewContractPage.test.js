import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NewContractPage from './NewContractPage';
import { DRAFT_ERRORS } from '../utils/contractDraft';

jest.mock('docx-preview', () => ({ renderAsync: jest.fn().mockResolvedValue(undefined) }));

const needsInfo = {
    status: 'NEEDS_INFO',
    draft: {
        tenant: { name: 'Juan Pérez', idNumber: '1.070.977.204', idIssuePlace: null },
        apartment: { flatNumber: '302' },
        rentalFee: 'UN MILLON DOSCIENTOS MIL PESOS',
        rentalFeeNumber: '1.200.000',
        payDayNumber: '5',
        initialDateNumber: '1',
        initialMonth: 'FEBRUARY',
        initialYear: '2027',
    },
    questions: ['¿Cuántos meses dura el contrato?'],
    notes: ['Cuenta bancaria copiada de su contrato más reciente.'],
    missingFields: ['contractDurationInNumbers', 'tenant.idIssuePlace'],
};

const ready = {
    status: 'READY',
    draft: { ...needsInfo.draft, contractDurationInNumbers: '12' },
    questions: [],
    notes: [],
    missingFields: [],
};

// Simula el backend. draftAnswers son las respuestas de la IA, en orden.
const mockBackend = (draftAnswers) => {
    const queue = [...draftAnswers];
    globalThis.fetch = jest.fn((url) => {
        if (url.endsWith('/apartments/occupied/false')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve([{ id: 1, flatNumber: '302', inventory: 'COCINA' }]) });
        }
        if (url.endsWith('/contracts/draft-from-message')) {
            return queue.shift()();
        }
        return Promise.reject(new Error(`URL no esperada: ${url}`));
    });
};

const ok = (body) => () => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

const draftCalls = () => globalThis.fetch.mock.calls.filter(([url]) => url.endsWith('/draft-from-message'));

const openAndFill = async (text = 'Juan Pérez apto 302, 1.200.000, paga los 5') => {
    render(
        <MemoryRouter>
            <NewContractPage />
        </MemoryRouter>
    );
    await screen.findByRole('option', { name: /Apto: 302/ });
    fireEvent.click(screen.getByRole('button', { name: /Crear desde mensaje/ }));
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: 'Llenar con IA' }));
};

afterEach(() => {
    jest.clearAllMocks();
    delete globalThis.fetch;
});

test('el formulario manual sigue igual y el panel está cerrado al inicio', async () => {
    mockBackend([]);
    render(
        <MemoryRouter>
            <NewContractPage />
        </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /Crear desde mensaje/ })).toBeInTheDocument();
    expect(screen.queryByLabelText('Mensaje')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear Contrato' })).toBeInTheDocument();
    await screen.findByRole('option', { name: /Apto: 302/ });
});

test('"Llenar con IA" está desactivado si no hay mensaje', async () => {
    mockBackend([]);
    render(
        <MemoryRouter>
            <NewContractPage />
        </MemoryRouter>
    );
    await screen.findByRole('option', { name: /Apto: 302/ });
    fireEvent.click(screen.getByRole('button', { name: /Crear desde mensaje/ }));
    expect(screen.getByRole('button', { name: 'Llenar con IA' })).toBeDisabled();
});

test('muestra "Llenando…" y desactiva el botón mientras espera', async () => {
    let finish;
    mockBackend([() => new Promise((resolve) => { finish = resolve; })]);
    await openAndFill();

    expect(screen.getByRole('button', { name: 'Llenando…' })).toBeDisabled();
    expect(screen.getByText(/La IA está leyendo el mensaje/)).toBeInTheDocument();

    finish({ ok: true, json: () => Promise.resolve(ready) });
    expect(await screen.findByText(/Formulario llenado\. Revise/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Llenar con IA' })).toBeEnabled();
});

test('llena el formulario con el borrador y no guarda nada', async () => {
    mockBackend([ok(needsInfo)]);
    await openAndFill();

    await waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveValue('JUAN PÉREZ'));
    expect(screen.getByLabelText('Cédula')).toHaveValue('1.070.977.204');
    expect(screen.getByLabelText('Número apartamento')).toHaveValue('302');
    expect(screen.getByLabelText('Canon en números')).toHaveValue('1.200.000');
    expect(screen.getByLabelText('Día de pago')).toHaveValue('5');
    expect(screen.getByLabelText('Fecha de inicio')).toHaveValue('02/01/2027');

    // Solo se llamó a la IA; POST /contracts no se llamó.
    const posts = globalThis.fetch.mock.calls.filter(([url]) => url.endsWith('/contracts'));
    expect(posts).toHaveLength(0);
});

test('muestra campos que faltan, preguntas y notas en español', async () => {
    mockBackend([ok(needsInfo)]);
    await openAndFill();

    expect(await screen.findByText(/Formulario llenado en parte/)).toBeInTheDocument();
    expect(screen.getByText('Duración del contrato (meses)')).toBeInTheDocument();
    expect(screen.getByText('Lugar de expedición del documento')).toBeInTheDocument();
    expect(screen.getByLabelText('¿Cuántos meses dura el contrato?')).toBeInTheDocument();
    expect(screen.getByText(/Cuenta bancaria copiada/)).toBeInTheDocument();
});

test('envía de nuevo el mensaje original con las respuestas', async () => {
    mockBackend([ok(needsInfo), ok(ready)]);
    const text = 'Juan Pérez apto 302';
    await openAndFill(text);

    const answer = await screen.findByLabelText('¿Cuántos meses dura el contrato?');
    expect(screen.getByRole('button', { name: 'Enviar respuestas' })).toBeDisabled();
    fireEvent.change(answer, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar respuestas' }));

    await waitFor(() => expect(screen.getByLabelText('Duración contrato (En número)')).toHaveValue('12'));
    expect(JSON.parse(draftCalls()[1][1].body)).toEqual({
        message: text,
        followUp: [{ question: '¿Cuántos meses dura el contrato?', answer: '12' }],
    });
});

test('no borra lo que ella escribió a mano en un campo que la IA no trae', async () => {
    mockBackend([ok(needsInfo)]);
    render(
        <MemoryRouter>
            <NewContractPage />
        </MemoryRouter>
    );
    await screen.findByRole('option', { name: /Apto: 302/ });
    fireEvent.change(screen.getByLabelText('Lugar expedición documento'), { target: { value: 'BOGOTÁ' } });
    fireEvent.click(screen.getByRole('button', { name: /Crear desde mensaje/ }));
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Juan' } });
    fireEvent.click(screen.getByRole('button', { name: 'Llenar con IA' }));

    await waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveValue('JUAN PÉREZ'));
    expect(screen.getByLabelText('Lugar expedición documento')).toHaveValue('BOGOTÁ');
});

test('muestra un error amable si falta la clave de la API', async () => {
    mockBackend([() => Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({ error: 'AI_NOT_CONFIGURED' }) })]);
    await openAndFill();

    expect(await screen.findByRole('alert')).toHaveTextContent(DRAFT_ERRORS.AI_NOT_CONFIGURED);
    expect(screen.getByLabelText('Nombre')).toHaveValue('');
});

test('muestra un error amable si el servidor está apagado', async () => {
    mockBackend([() => Promise.reject(new TypeError('Failed to fetch'))]);
    await openAndFill();

    expect(await screen.findByRole('alert')).toHaveTextContent(DRAFT_ERRORS.SERVER_DOWN);
});

test('un canon de un millón de la IA se guarda como "UN MILLON DE PESOS"', async () => {
    const millon = { ...ready, draft: { ...ready.draft, rentalFee: 'UN MILLON DE PESOS', rentalFeeNumber: '1.000.000' } };
    mockBackend([ok(millon)]);
    const fetchDraft = globalThis.fetch;
    globalThis.fetch = jest.fn((url, options) =>
        url.endsWith('/contracts') && options && options.method === 'POST'
            ? Promise.resolve({ ok: true, headers: { get: () => null }, text: () => Promise.resolve('Contrato generado con éxito') })
            : fetchDraft(url, options)
    );
    await openAndFill();
    await waitFor(() => expect(screen.getByLabelText('Canon en letras (valor en miles de pesos)')).toHaveValue('UN MILLON DE PESOS'));

    fireEvent.click(screen.getByRole('button', { name: 'Crear Contrato' }));

    await screen.findByText(/Contrato generado con éxito/);
    const post = globalThis.fetch.mock.calls.find(([url, o]) => url.endsWith('/contracts') && o && o.method === 'POST');
    expect(JSON.parse(post[1].body).rentalFee).toBe('UN MILLON DE PESOS');
});
