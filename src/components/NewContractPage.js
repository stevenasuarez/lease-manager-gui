import React, { useState } from 'react';
import CreateFromMessage from './CreateFromMessage';
import CreateContractForm from './CreateContractForm';

// Pantalla "Crear contrato": arriba el panel opcional "Crear desde mensaje" y
// abajo el formulario de siempre. Cuando llega un borrador de la IA, se pasa al
// formulario con la prop "prefill" para que llene sus campos.
function NewContractPage() {
    const [prefill, setPrefill] = useState(null);

    return (
        <>
            <CreateFromMessage onDraft={setPrefill} />
            <CreateContractForm prefill={prefill} />
        </>
    );
}

export default NewContractPage;
