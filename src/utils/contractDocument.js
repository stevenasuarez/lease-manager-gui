// Ayudas para obtener el documento (.docx) de un contrato desde el backend.
import { API_URL } from '../config';

// Toma el id del contrato del encabezado Location que devuelve POST /contracts,
// por ejemplo "/contracts/44/document" -> "44".
// Si el encabezado no existe o no tiene ese formato, devuelve null.
export const getContractIdFromLocation = (location) => {
    if (!location) {
        return null;
    }
    const match = location.match(/\/contracts\/(\d+)(?:\/|$)/);
    return match ? match[1] : null;
};

// Descarga el .docx del contrato como Blob.
// Si el backend responde con error (por ejemplo 404), lanza un Error con su mensaje.
export const fetchContractDocument = async (contractId) => {
    const response = await fetch(`${API_URL}/contracts/${contractId}/document`);

    if (!response.ok) {
        let message = 'No se pudo obtener el documento del contrato';
        try {
            const data = await response.json();
            message = data.message || data.error || message;
        } catch {
            // La respuesta no era JSON: se deja el mensaje por defecto.
        }
        throw new Error(message);
    }

    return response.blob();
};

// Guarda el Blob en el computador como "contrato-<id>.docx".
export const downloadContractDocument = (blob, contractId) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `contrato-${contractId}.docx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
};
