import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ViewContracts from './ViewContracts';

// Datos falsos: así la prueba no necesita el backend en localhost:8080.
const contratosFalsos = [
  {
    id: 1,
    flatNumber: '101',
    tenantName: 'Ana Gómez',
    contractDuration: 12,
    rentalFeeNumber: '900.000',
    payDayNumber: '5',
    payLimitDayNumber: '10',
    numberOfTenantsInNumbers: '2',
    isActive: true,
  },
  {
    id: 2,
    flatNumber: '202',
    tenantName: 'Carlos Ruiz',
    contractDuration: 6,
    rentalFeeNumber: '750.000',
    payDayNumber: '1',
    payLimitDayNumber: '5',
    numberOfTenantsInNumbers: '1',
    isActive: false,
  },
];

beforeEach(() => {
  globalThis.fetch = jest.fn().mockResolvedValue({
    json: () => Promise.resolve(contratosFalsos),
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  delete globalThis.fetch;
});

const renderPagina = () =>
  render(
    <MemoryRouter>
      <ViewContracts />
    </MemoryRouter>
  );

test('pide los contratos al backend y los muestra en la tabla', async () => {
  renderPagina();

  expect(await screen.findByText('Ana Gómez')).toBeInTheDocument();
  expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument();
  expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/details');
});

test('el buscador filtra por nombre del arrendatario', async () => {
  renderPagina();
  await screen.findByText('Ana Gómez');

  fireEvent.change(screen.getByLabelText(/Search by Task/i), { target: { value: 'carlos' } });

  expect(screen.queryByText('Ana Gómez')).not.toBeInTheDocument();
  expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument();
});

test('"Esconder contratos inactivos" oculta los contratos inactivos', async () => {
  renderPagina();
  await screen.findByText('Carlos Ruiz');

  fireEvent.click(screen.getByLabelText(/Esconder contratos inactivos/i));

  expect(screen.queryByText('Carlos Ruiz')).not.toBeInTheDocument();
  expect(screen.getByText('Ana Gómez')).toBeInTheDocument();
});
