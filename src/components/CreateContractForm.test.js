import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CreateContractForm from './CreateContractForm';
import { renderAsync } from 'docx-preview';

// docx-preview necesita un navegador real; aquí solo verificamos que se llame.
jest.mock('docx-preview', () => ({ renderAsync: jest.fn().mockResolvedValue(undefined) }));

// Simula el backend: apartamentos, creación del contrato y documento.
const mockBackend = ({ location = '/contracts/44/document', documentOk = true } = {}) => {
    globalThis.fetch = jest.fn((url, options) => {
        if (url.endsWith('/apartments/occupied/false')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
        }
        if (url.endsWith('/contracts') && options && options.method === 'POST') {
            return Promise.resolve({
                ok: true,
                headers: { get: (name) => (name.toLowerCase() === 'location' ? location : null) },
                text: () => Promise.resolve('Contrato generado con éxito'),
            });
        }
        if (url.endsWith('/document')) {
            return documentOk
                ? Promise.resolve({ ok: true, blob: () => Promise.resolve(new Blob(['docx'])) })
                : Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({ message: 'Documento no encontrado' }) });
        }
        return Promise.reject(new Error(`URL no esperada: ${url}`));
    });
};

afterEach(() => {
    jest.clearAllMocks();
    delete globalThis.fetch;
});

const crearContrato = async () => {
    render(
        <MemoryRouter>
            <CreateContractForm />
        </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana Gómez' } });
    fireEvent.change(screen.getByLabelText(/Canon en letras/), { target: { value: 'NOVECIENTOS' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Contrato' }));
    await screen.findByText('✅ Contrato generado con éxito');
};

test('muestra el mensaje de éxito en la página con el resumen y "Ver contrato"', async () => {
    mockBackend();
    await crearContrato();

    expect(screen.getByText('👤 Inquilino: ANA GÓMEZ')).toBeInTheDocument();
    expect(screen.getByText('💰 Canon de arrendamiento: NOVECIENTOS MIL PESOS')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver contrato' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar' })).toBeInTheDocument();
});

test('"Ver contrato" pide el documento con el id del encabezado Location y lo muestra', async () => {
    mockBackend({ location: '/contracts/44/document' });
    await crearContrato();

    fireEvent.click(screen.getByRole('button', { name: 'Ver contrato' }));

    expect(await screen.findByText('Contrato 44 (solo lectura)')).toBeInTheDocument();
    expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/contracts/44/document');
    await waitFor(() => expect(screen.queryByText('Cargando contrato...')).not.toBeInTheDocument());
    expect(renderAsync).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByText('Contrato 44 (solo lectura)')).not.toBeInTheDocument();
});

test('si el documento no existe (404) muestra el error del backend', async () => {
    mockBackend({ documentOk: false });
    await crearContrato();

    fireEvent.click(screen.getByRole('button', { name: 'Ver contrato' }));

    expect(await screen.findByText('❌ Documento no encontrado')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Cargando contrato...')).not.toBeInTheDocument());
    expect(renderAsync).not.toHaveBeenCalled();
});

test('sin encabezado Location no ofrece "Ver contrato"', async () => {
    mockBackend({ location: null });
    await crearContrato();

    expect(screen.queryByRole('button', { name: 'Ver contrato' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Descargar' })).not.toBeInTheDocument();
});

test('los campos de texto se guardan y se envían en MAYÚSCULAS', async () => {
    mockBackend();
    render(
        <MemoryRouter>
            <CreateContractForm />
        </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'ana gómez' } });
    fireEvent.change(screen.getByLabelText('Lugar expedición documento'), { target: { value: 'bogotá' } });
    fireEvent.change(screen.getByLabelText('Banco'), { target: { value: 'banco de bogotá' } });
    fireEvent.change(screen.getByLabelText(/Canon en letras/), { target: { value: 'novecientos' } });

    expect(screen.getByLabelText('Nombre')).toHaveValue('ANA GÓMEZ');
    expect(screen.getByLabelText('Lugar expedición documento')).toHaveValue('BOGOTÁ');

    fireEvent.click(screen.getByRole('button', { name: 'Crear Contrato' }));
    await screen.findByText('✅ Contrato generado con éxito');

    const [, options] = globalThis.fetch.mock.calls.find(([url]) => url.endsWith('/contracts'));
    const body = JSON.parse(options.body);
    expect(body.tenant.name).toBe('ANA GÓMEZ');
    expect(body.tenant.idIssuePlace).toBe('BOGOTÁ');
    expect(body.bankName).toBe('BANCO DE BOGOTÁ');
    expect(body.rentalFee).toBe('NOVECIENTOS MIL PESOS');
});

test('los campos numéricos solo aceptan números', () => {
    mockBackend();
    render(
        <MemoryRouter>
            <CreateContractForm />
        </MemoryRouter>
    );
    const escribir = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

    escribir('Duración contrato (En número)', '12 meses');
    escribir('Canon en números', '$900.000 pesos');
    escribir('Día de pago', 'día 5');
    escribir('Día máximo de pago', '1o');
    escribir('# Inquilinos', 'dos 2');

    expect(screen.getByLabelText('Duración contrato (En número)')).toHaveValue('12');
    expect(screen.getByLabelText('Canon en números')).toHaveValue('900.000');
    expect(screen.getByLabelText('Día de pago')).toHaveValue('5');
    expect(screen.getByLabelText('Día máximo de pago')).toHaveValue('1');
    expect(screen.getByLabelText('# Inquilinos')).toHaveValue('2');
});
