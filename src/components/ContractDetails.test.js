import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ContractDetail from './ContractDetails';

// Detalle falso: así la prueba no necesita el backend en localhost:8080.
const detalleFalso = {
  tenantName: 'Ana Gómez',
  tenantIdNumber: '1020304050',
  tenantIdIssuePlace: 'Bogotá',
  flatNumber: '101',
  floor: '1',
  address: 'Calle 1 # 2-3',
  neighborhood: 'Chapinero',
  inventory: 'Nevera',
  occupied: true,
  contractDurationInNumbers: '12',
  initialDateNumber: '15',
  initialMonth: 'MARZO',
  initialYear: '2025',
  signingDayNumber: '10',
  signingMonth: 'MARZO',
  signingYear: '2025',
  rentalFee: 'NOVECIENTOS MIL',
  rentalFeeNumber: '900.000',
  payDayNumber: '5',
  payLimitDayNumber: '10',
  numberOfTenantsInNumbers: '2',
};

beforeEach(() => {
  globalThis.fetch = jest.fn().mockResolvedValue({
    json: () => Promise.resolve(detalleFalso),
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  delete globalThis.fetch;
});

const renderDetalle = (id = '7') =>
  render(
    <MemoryRouter initialEntries={[`/contractDetails/${id}`]}>
      <Routes>
        <Route path="/contractDetails/:id" element={<ContractDetail />} />
      </Routes>
    </MemoryRouter>
  );

test('muestra "Cargando..." y luego el detalle del contrato', async () => {
  renderDetalle('7');

  expect(screen.getByText('Cargando...')).toBeInTheDocument();
  expect(await screen.findByText('Ana Gómez')).toBeInTheDocument();
  expect(screen.getByText('15/MARZO/2025')).toBeInTheDocument();
  expect(screen.getByText('Ocupado')).toBeInTheDocument();
  expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/contractDetails/7');
});

test('"Actualizar" abre el formulario con los datos cargados', async () => {
  renderDetalle();
  await screen.findByText('Ana Gómez');

  fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));

  expect(screen.getByDisplayValue('Ana Gómez')).toBeInTheDocument();
  expect(screen.getByDisplayValue('03/15/2025')).toBeInTheDocument(); // fecha inicio
  expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
});
