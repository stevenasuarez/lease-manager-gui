import { fetchContractDocument, getContractIdFromLocation } from './contractDocument';

describe('getContractIdFromLocation', () => {
    test('toma el número después de /contracts/', () => {
        expect(getContractIdFromLocation('/contracts/44/document')).toBe('44');
        expect(getContractIdFromLocation('http://localhost:8080/contracts/7/document')).toBe('7');
        expect(getContractIdFromLocation('/contracts/123')).toBe('123');
    });

    test('devuelve null si el encabezado falta o no tiene el formato esperado', () => {
        expect(getContractIdFromLocation(null)).toBeNull();
        expect(getContractIdFromLocation('')).toBeNull();
        expect(getContractIdFromLocation('/contracts/abc/document')).toBeNull();
        expect(getContractIdFromLocation('/otra/44/document')).toBeNull();
    });
});

describe('fetchContractDocument', () => {
    afterEach(() => {
        delete globalThis.fetch;
    });

    test('pide el documento al backend con el id y devuelve el archivo', async () => {
        const archivo = new Blob(['docx']);
        globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(archivo) });

        await expect(fetchContractDocument('44')).resolves.toBe(archivo);
        expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:8080/contracts/44/document');
    });

    test('con 404 lanza el mensaje de error del backend', async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({
            ok: false,
            status: 404,
            json: () => Promise.resolve({ message: 'Documento no encontrado' }),
        });

        await expect(fetchContractDocument('99')).rejects.toThrow('Documento no encontrado');
    });

    test('con error sin JSON usa un mensaje por defecto', async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({
            ok: false,
            status: 500,
            json: () => Promise.reject(new Error('no es JSON')),
        });

        await expect(fetchContractDocument('5')).rejects.toThrow('No se pudo obtener el documento del contrato');
    });
});
