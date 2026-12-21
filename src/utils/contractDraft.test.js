import { requestContractDraft, draftToFormValues, missingFieldLabel, DRAFT_ERRORS, DRAFT_URL } from './contractDraft';

afterEach(() => {
    jest.useRealTimers();
    delete globalThis.fetch;
});

const errorResponse = (status, body) =>
    Promise.resolve({ ok: false, status, json: () => (body ? Promise.resolve(body) : Promise.reject(new Error('no json'))) });

describe('requestContractDraft', () => {
    test('envía el mensaje sin followUp la primera vez', async () => {
        globalThis.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ status: 'READY' }) }));

        const result = await requestContractDraft('apto 302');

        expect(result).toEqual({ status: 'READY' });
        const [url, options] = globalThis.fetch.mock.calls[0];
        expect(url).toBe(DRAFT_URL);
        expect(options.method).toBe('POST');
        expect(JSON.parse(options.body)).toEqual({ message: 'apto 302' });
    });

    test('envía followUp con preguntas y respuestas', async () => {
        globalThis.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }));
        const followUp = [{ question: '¿Cuántos meses?', answer: '12' }];

        await requestContractDraft('apto 302', followUp);

        expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body)).toEqual({ message: 'apto 302', followUp });
    });

    test.each([
        [503, 'AI_NOT_CONFIGURED'],
        [502, 'AI_DRAFT_FAILED'],
        [400, 'MESSAGE_REQUIRED'],
    ])('error %i %s da el mensaje en español', async (status, code) => {
        globalThis.fetch = jest.fn(() => errorResponse(status, { error: code, message: 'x' }));
        await expect(requestContractDraft('hola')).rejects.toThrow(DRAFT_ERRORS[code]);
    });

    test('404 sin JSON: el backend no tiene la función', async () => {
        globalThis.fetch = jest.fn(() => errorResponse(404));
        await expect(requestContractDraft('hola')).rejects.toThrow(DRAFT_ERRORS.NOT_FOUND);
    });

    test('otro error: mensaje genérico', async () => {
        globalThis.fetch = jest.fn(() => errorResponse(500));
        await expect(requestContractDraft('hola')).rejects.toThrow(DRAFT_ERRORS.UNKNOWN);
    });

    test('servidor apagado', async () => {
        globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')));
        await expect(requestContractDraft('hola')).rejects.toThrow(DRAFT_ERRORS.SERVER_DOWN);
    });

    test('tiempo agotado: corta la petición', async () => {
        jest.useFakeTimers();
        globalThis.fetch = jest.fn((url, { signal }) => new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
        }));

        const promise = requestContractDraft('hola', [], 1000);
        jest.advanceTimersByTime(1000);

        await expect(promise).rejects.toThrow(DRAFT_ERRORS.TIMEOUT);
    });
});

describe('draftToFormValues', () => {
    test('convierte el borrador en campos del formulario y fechas', () => {
        const values = draftToFormValues({
            tenant: { name: 'Juan Pérez', idNumber: '1.070.977.204', idIssuePlace: 'Facatativá' },
            apartment: { flatNumber: '302', floor: '3' },
            contractDurationInNumbers: '12',
            initialDateNumber: '1',
            initialMonth: 'FEBRUARY',
            initialYear: '2027',
            rentalFee: 'UN MILLON DOSCIENTOS MIL PESOS',
            rentalFeeNumber: '1.200.000',
            payDayNumber: '5',
            payLimitDayNumber: '10',
            accountType: 'Ahorros',
            bankName: 'Bancolombia',
            accountName: '123',
            numberOfTenantsInNumbers: '2',
            signingDayNumber: '20',
            signingMonth: 'DECEMBER',
            signingYear: '2026',
        });

        expect(values.fields).toEqual({
            tenantName: 'JUAN PÉREZ',
            tenantIdNumber: '1.070.977.204',
            tenantIdIssuePlace: 'FACATATIVÁ',
            flatNumber: '302',
            contractDurationInNumbers: '12',
            rentalFee: 'UN MILLON DOSCIENTOS MIL PESOS',
            rentalFeeNumber: '1.200.000',
            payDayNumber: '5',
            payLimitDayNumber: '10',
            accountType: 'AHORROS',
            bankName: 'BANCOLOMBIA',
            accountName: '123',
            numberOfTenantsInNumbers: '2',
        });
        expect(values.initialDate).toEqual(new Date(2027, 1, 1));
        expect(values.signingDate).toEqual(new Date(2026, 11, 20));
    });

    test('no incluye los campos que faltan, para no borrar lo que ella escribió', () => {
        const values = draftToFormValues({ tenant: { name: 'Ana', idNumber: null }, apartment: null, payDayNumber: '' });

        expect(values.fields).toEqual({ tenantName: 'ANA' });
        expect(values.initialDate).toBeNull();
        expect(values.signingDate).toBeNull();
    });
});

test('missingFieldLabel traduce los campos y deja igual los desconocidos', () => {
    expect(missingFieldLabel('tenant.idNumber')).toBe('Cédula del inquilino');
    expect(missingFieldLabel('bank')).toBe('Datos de la cuenta bancaria');
    expect(missingFieldLabel('otroCampo')).toBe('otroCampo');
});
