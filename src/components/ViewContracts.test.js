import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ViewContracts, { formatMoney } from './ViewContracts';

// La vista previa del .docx se prueba aparte; aquí solo se verifica que se abra.
jest.mock('./ContractPreview', () => ({ contractId }) => (
  <div role="dialog" aria-label="vista previa">Vista previa {contractId}</div>
));

// Datos falsos: así la prueba no necesita el backend en localhost:8080.
const contratosFalsos = [
  {
    id: 2,
    flatNumber: '202',
    tenantName: 'Carlos Ruiz',
    contractDuration: 6,
    rentalFeeNumber: '750000',
    payDayNumber: '1',
    payLimitDayNumber: '5',
    numberOfTenantsInNumbers: '1',
    endDateNumber: '30', endMonth: 'junio', endYear: '2026',
    isActive: false,
  },
  {
    id: 1,
    flatNumber: '101',
    tenantName: 'Ana Gómez',
    contractDuration: 12,
    rentalFeeNumber: '900000',
    payDayNumber: '5',
    payLimitDayNumber: '10',
    numberOfTenantsInNumbers: '2',
    endDateNumber: '31', endMonth: 'julio', endYear: '2027',
    isActive: true,
  },
  {
    id: 3,
    flatNumber: '301',
    tenantName: 'Luz Marina',
    contractDuration: 12,
    rentalFeeNumber: '1200000',
    payDayNumber: '5',
    payLimitDayNumber: '10',
    numberOfTenantsInNumbers: '3',
    isActive: true,
  },
];

const detalleAna = { tenantIdNumber: '52345678', tenantIdIssuePlace: 'BOGOTÁ' };

let contratos;

beforeEach(() => {
  contratos = contratosFalsos.map((c) => ({ ...c }));
  globalThis.fetch = jest.fn((url, options) => {
    if (options && options.method === 'DELETE') {
      const id = Number(url.split('/').pop());
      contratos = contratos.map((c) => (c.id === id ? { ...c, isActive: false } : c));
      return Promise.resolve({ ok: true, status: 200 });
    }
    if (url.includes('/contractDetails/')) {
      return Promise.resolve({ json: () => Promise.resolve(detalleAna) });
    }
    return Promise.resolve({ json: () => Promise.resolve(contratos) });
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  delete globalThis.fetch;
});

// Abre el panel y espera la cédula que llega de /contractDetails/{id}.
const abrirPanel = async (apartamento) => {
  fireEvent.click(await screen.findByRole('button', { name: `Ver apartamento ${apartamento}` }));
  await screen.findByText('52345678');
};

const renderPagina = () =>
  render(
    <MemoryRouter>
      <ViewContracts />
    </MemoryRouter>
  );

test('formatMoney agrega $ y separador de miles', () => {
  expect(formatMoney('1500000')).toBe('$1.500.000');
  expect(formatMoney(900000)).toBe('$900.000');
  expect(formatMoney('900.000')).toBe('$900.000');
  expect(formatMoney('')).toBe('');
});

test('abre en "Activos", ordenado por apartamento, con canon en pesos', async () => {
  renderPagina();

  expect(await screen.findByText('Ana Gómez')).toBeInTheDocument();
  expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/details');
  expect(screen.queryByText('Carlos Ruiz')).not.toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Activos (2)' })).toHaveAttribute('aria-selected', 'true');

  const filas = screen.getAllByRole('row').slice(1);
  expect(within(filas[0]).getByText('101')).toBeInTheDocument();
  expect(within(filas[1]).getByText('301')).toBeInTheDocument();
  expect(within(filas[0]).getByText('$900.000')).toBeInTheDocument();
  expect(within(filas[0]).getByText('31/julio/2027')).toBeInTheDocument();
});

test('las pestañas Terminados y Todos cambian la lista', async () => {
  renderPagina();
  await screen.findByText('Ana Gómez');

  fireEvent.click(screen.getByRole('tab', { name: 'Terminados (1)' }));
  expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument();
  expect(screen.queryByText('Ana Gómez')).not.toBeInTheDocument();
  expect(screen.getByText('Terminado')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: 'Todos (3)' }));
  expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument();
  expect(screen.getByText('Ana Gómez')).toBeInTheDocument();
});

test('el buscador filtra por arrendatario o por apartamento', async () => {
  renderPagina();
  await screen.findByText('Ana Gómez');
  const buscador = screen.getByLabelText(/Buscar por apartamento o arrendatario/i);

  fireEvent.change(buscador, { target: { value: 'luz' } });
  expect(screen.queryByText('Ana Gómez')).not.toBeInTheDocument();
  expect(screen.getByText('Luz Marina')).toBeInTheDocument();

  fireEvent.change(buscador, { target: { value: '101' } });
  expect(screen.getByText('Ana Gómez')).toBeInTheDocument();
  expect(screen.queryByText('Luz Marina')).not.toBeInTheDocument();

  fireEvent.change(buscador, { target: { value: 'nadie' } });
  expect(screen.getByText('Ningún contrato coincide con la búsqueda.')).toBeInTheDocument();
});

test('"Ver" abre el panel con los datos del arrendatario y "Ver contrato" abre la vista previa', async () => {
  renderPagina();
  fireEvent.click(await screen.findByRole('button', { name: 'Ver apartamento 101' }));

  const panel = screen.getByRole('dialog', { name: 'Apartamento 101' });
  expect(within(panel).getByText('Ana Gómez')).toBeInTheDocument();
  expect(within(panel).getByText('Día 5 (máximo día 10)')).toBeInTheDocument();
  expect(await within(panel).findByText('52345678')).toBeInTheDocument();
  expect(within(panel).getByText('BOGOTÁ')).toBeInTheDocument();
  expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/contractDetails/1');

  fireEvent.click(within(panel).getByRole('button', { name: 'Ver contrato' }));
  expect(screen.getByText('Vista previa 1')).toBeInTheDocument();
});

test('terminar pide confirmación y "Cancelar" no borra nada', async () => {
  renderPagina();
  await abrirPanel('101');
  fireEvent.click(screen.getByRole('button', { name: 'Terminar contrato y liberar apartamento' }));

  const dialogo = screen.getByRole('alertdialog');
  expect(dialogo).toHaveTextContent('disponible para arrendar');
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(globalThis.fetch).not.toHaveBeenCalledWith(expect.anything(), { method: 'DELETE' });
});

test('confirmar termina el contrato, muestra el mensaje y lo pasa a Terminados', async () => {
  renderPagina();
  await abrirPanel('101');
  fireEvent.click(screen.getByRole('button', { name: 'Terminar contrato y liberar apartamento' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sí, terminar contrato' }));

  expect(await screen.findByText(/El apartamento 101 quedó disponible para arrendar/)).toBeInTheDocument();
  expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/contracts/1', { method: 'DELETE' });
  await waitFor(() => expect(screen.queryByText('Ana Gómez')).not.toBeInTheDocument());
  expect(screen.getByRole('tab', { name: 'Terminados (2)' })).toBeInTheDocument();
});

test('un contrato terminado no muestra el botón de terminar', async () => {
  renderPagina();
  await screen.findByText('Ana Gómez');
  fireEvent.click(screen.getByRole('tab', { name: 'Terminados (1)' }));
  await abrirPanel('202');

  expect(screen.getByRole('button', { name: 'Ver contrato' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Terminar contrato/ })).not.toBeInTheDocument();
});
