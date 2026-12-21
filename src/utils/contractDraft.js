// "Crear desde mensaje": llama al backend para que la IA prepare un borrador
// del contrato a partir de un mensaje (notas o WhatsApp) y lo convierte en los
// valores del formulario "Crear contrato". Aquí no se guarda nada: el contrato
// se crea solo cuando ella hace clic en "Crear Contrato".
//
// Contrato del backend (leaseManagerAdmin, docs/AI_DRAFT.md):
//   POST /contracts/draft-from-message
//   body:      { message, followUp?: [{ question, answer }] }
//   200:       { status, draft, questions, notes, missingFields }
//   errores:   400 MESSAGE_REQUIRED, 503 AI_NOT_CONFIGURED, 502 AI_DRAFT_FAILED

export const DRAFT_URL = 'http://localhost:8080/contracts/draft-from-message';

// La IA puede tardar: el backend da hasta 8 pasos con Claude. Después de esto
// dejamos de esperar y mostramos un mensaje.
export const DRAFT_TIMEOUT_MS = 120000;

// Mensajes que ve la usuaria para cada error.
export const DRAFT_ERRORS = {
    MESSAGE_REQUIRED: 'Escriba o pegue el mensaje con los datos del contrato.',
    AI_NOT_CONFIGURED:
        'La función de IA no está activada: falta la clave de la API en el servidor. ' +
        'Puede seguir creando el contrato a mano como siempre.',
    AI_DRAFT_FAILED:
        'La IA no pudo preparar el borrador esta vez. Intente de nuevo en un momento ' +
        'o llene el formulario a mano.',
    NOT_FOUND:
        'El servidor todavía no tiene la función "Crear desde mensaje". ' +
        'Verifique que el backend esté actualizado.',
    SERVER_DOWN:
        'No se pudo conectar con el servidor. Verifique que el backend esté encendido e intente de nuevo.',
    TIMEOUT:
        'La IA tardó demasiado en responder (más de 2 minutos). Intente de nuevo; ' +
        'si sigue pasando, llene el formulario a mano.',
    UNKNOWN: 'Ocurrió un error inesperado al preparar el borrador. Intente de nuevo.',
};

// Nombres en español de los campos que el backend puede listar en missingFields.
const FIELD_LABELS = {
    'apartment.flatNumber': 'Número de apartamento',
    'tenant.name': 'Nombre del inquilino',
    'tenant.idNumber': 'Cédula del inquilino',
    'tenant.idIssuePlace': 'Lugar de expedición del documento',
    initialDate: 'Fecha de inicio',
    contractDurationInNumbers: 'Duración del contrato (meses)',
    rentalFeeNumber: 'Valor del canon (arriendo)',
    payDayNumber: 'Día de pago',
    payLimitDayNumber: 'Día máximo de pago',
    numberOfTenantsInNumbers: 'Número de inquilinos',
    bank: 'Datos de la cuenta bancaria',
};

export const missingFieldLabel = (field) => FIELD_LABELS[field] || field;

// Pide el borrador al backend. Devuelve la respuesta (status, draft, questions,
// notes, missingFields) o lanza un Error con un mensaje en español listo para mostrar.
export const requestContractDraft = async (message, followUp = [], timeoutMs = DRAFT_TIMEOUT_MS) => {
    const body = { message };
    if (followUp.length > 0) {
        body.followUp = followUp;
    }

    // AbortController corta la petición si pasa el tiempo límite.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    try {
        response = await fetch(DRAFT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: controller.signal,
        });
    } catch (error) {
        // fetch solo falla así cuando no hubo respuesta: tiempo agotado o servidor apagado.
        throw new Error(error.name === 'AbortError' ? DRAFT_ERRORS.TIMEOUT : DRAFT_ERRORS.SERVER_DOWN);
    } finally {
        clearTimeout(timer);
    }

    if (response.ok) {
        return response.json();
    }

    // Los errores del backend traen { error: 'CODIGO', message: '...' }.
    let code = null;
    try {
        code = (await response.json()).error;
    } catch (e) {
        // La respuesta no era JSON; usamos el código HTTP.
    }
    if (code && DRAFT_ERRORS[code]) {
        throw new Error(DRAFT_ERRORS[code]);
    }
    if (response.status === 404) {
        throw new Error(DRAFT_ERRORS.NOT_FOUND);
    }
    throw new Error(DRAFT_ERRORS.UNKNOWN);
};

const MONTHS = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];

// El backend manda las fechas en tres partes: día "1", mes "FEBRUARY", año "2027".
// El formulario usa un objeto Date. Si falta alguna parte devuelve null.
const toDate = (day, monthName, year) => {
    const month = MONTHS.indexOf(String(monthName || '').toUpperCase());
    const d = parseInt(day, 10);
    const y = parseInt(year, 10);
    if (month < 0 || !d || !y) {
        return null;
    }
    return new Date(y, month, d);
};

// Convierte el borrador (misma forma que el cuerpo de POST /contracts) en los
// valores del formulario. Solo incluye los campos que el borrador trae, para no
// borrar lo que ella ya escribió a mano en los campos que faltan.
export const draftToFormValues = (draft) => {
    const d = draft || {};
    const tenant = d.tenant || {};
    const apartment = d.apartment || {};

    const candidates = {
        tenantName: tenant.name,
        tenantIdNumber: tenant.idNumber,
        tenantIdIssuePlace: tenant.idIssuePlace,
        flatNumber: apartment.flatNumber,
        contractDurationInNumbers: d.contractDurationInNumbers,
        rentalFee: d.rentalFee,
        rentalFeeNumber: d.rentalFeeNumber,
        payDayNumber: d.payDayNumber,
        payLimitDayNumber: d.payLimitDayNumber,
        accountType: d.accountType,
        bankName: d.bankName,
        accountName: d.accountName,
        numberOfTenantsInNumbers: d.numberOfTenantsInNumbers,
    };

    const fields = {};
    Object.entries(candidates).forEach(([name, value]) => {
        if (value !== null && value !== undefined && String(value).trim() !== '') {
            // El formulario guarda todo en MAYÚSCULAS.
            fields[name] = String(value).trim().toUpperCase();
        }
    });

    return {
        fields,
        initialDate: toDate(d.initialDateNumber, d.initialMonth, d.initialYear),
        signingDate: toDate(d.signingDayNumber, d.signingMonth, d.signingYear),
    };
};
