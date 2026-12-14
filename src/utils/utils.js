export const formatNumberWithDots = (number) => {
    // Elimina los puntos existentes y luego agrega los nuevos cada tres dígitos
    const plainNumber = number.replace(/\./g, '');
    return plainNumber.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };
  
// Pasa a MAYÚSCULAS lo que se escribe en un campo de texto, aunque el teclado
// no tenga activadas las mayúsculas. Mantiene el cursor donde estaba, para que
// corregir una letra en medio del texto no lo mande al final.
export const toUpperCaseKeepingCursor = (input) => {
    const upper = input.value.toUpperCase();
    if (upper !== input.value) {
        const { selectionStart, selectionEnd } = input;
        input.value = upper;
        if (selectionStart !== null) {
            input.setSelectionRange(selectionStart, selectionEnd);
        }
    }
    return upper;
};

// Deja solo los dígitos (0-9) de lo que se escribió o se pegó.
export const onlyDigits = (value) => value.replace(/\D/g, '');
