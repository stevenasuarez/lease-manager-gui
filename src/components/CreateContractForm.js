import React, { useState, useEffect } from 'react';
import './CreateContractForm.css';
import { formatNumberWithDots, onlyDigits, rentalFeeInWords, toUpperCaseKeepingCursor } from '../utils/utils';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useNavigate } from 'react-router-dom';
import ContractPreview from './ContractPreview';
import {
    getContractIdFromLocation,
    fetchContractDocument,
    downloadContractDocument,
} from '../utils/contractDocument';

function CreateContractForm({ prefill = null }) {
    const [formData, setFormData] = useState({
        tenantName: '',
        tenantIdNumber: '',
        tenantIdIssuePlace: '',
        flatNumber: '',
        contractDurationInNumbers: '',
        initialDateNumber: '',
        rentalFee: '',
        rentalFeeNumber: '',
        payDayNumber: '',
        payLimitDayNumber: '',
        accountType: '',
        bankName: '',
        accountName: '',
        numberOfTenantsInNumbers: '',
        signingDate: '',
        // Continúa agregando campos para cada atributo del JSON
    });

    const [initialDate, setInitialDate] = useState(new Date());
    const [signingDate, setSigningDate] = useState(new Date());

    const [apartments, setApartments] = useState([]);

    // Mensaje de éxito que se muestra en la página después de crear el contrato.
    const [successInfo, setSuccessInfo] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [downloadError, setDownloadError] = useState('');

    useEffect(() => {
        const fetchApartments = async () => {
            try {
                const response = await fetch('http://localhost:8080/apartments/occupied/false');
                if (!response.ok) {
                    throw new Error('Error al cargar los apartamentos');
                }
                const data = await response.json();
                setApartments(data);
            } catch (error) {
                console.error('Error:', error);
            }
        };

        fetchApartments();
    }, []);

    // Nuevo (Crear desde mensaje): cuando llega un borrador de la IA, llena los
    // campos que trae. Los demás se quedan como estaban. Sin borrador no hace nada.
    useEffect(() => {
        if (!prefill) {
            return;
        }
        setFormData((current) => ({ ...current, ...prefill.fields }));
        if (prefill.initialDate) {
            setInitialDate(prefill.initialDate);
        }
        if (prefill.signingDate) {
            setSigningDate(prefill.signingDate);
        }
    }, [prefill]);

    const navigate = useNavigate();
    const handleBackClick = () => {
        navigate('/'); // Redirige a la página inicial
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSuccessInfo(null);
        setDownloadError('');
    
        let flatNumberOnly = formData.flatNumber;
        if (formData.flatNumber && formData.flatNumber.includes("Apto:")) {
            flatNumberOnly = formData.flatNumber.split(",")[0].split(":")[1].trim();
        }
    
        // Un solo final correcto: "MIL PESOS", o "DE PESOS" después de MILLON/MILLONES.
        const rentalFeeWithSuffix = rentalFeeInWords(formData.rentalFee);
    
        const contractData = {
            tenant: {
                name: formData.tenantName,
                idNumber: formData.tenantIdNumber,
                idIssuePlace: formData.tenantIdIssuePlace
            },
            apartment: {
                flatNumber: flatNumberOnly
            },
            contractDurationInNumbers: formData.contractDurationInNumbers,
            initialDateNumber: initialDate.getDate().toString(),
            initialMonth: initialDate.toLocaleString('en-US', { month: 'long' }).toUpperCase(),
            initialYear: initialDate.getFullYear().toString(),
            rentalFee: rentalFeeWithSuffix,
            rentalFeeNumber: formData.rentalFeeNumber,
            payDayNumber: formData.payDayNumber,
            payLimitDayNumber: formData.payLimitDayNumber,
            accountType: formData.accountType,
            bankName: formData.bankName,
            accountName: formData.accountName,
            numberOfTenantsInNumbers: formData.numberOfTenantsInNumbers,
            signingDayNumber: signingDate.getDate().toString(),
            signingMonth: signingDate.toLocaleString('en-US', { month: 'long' }).toUpperCase(),
            signingYear: signingDate.getFullYear().toString()
        };
    
        try {
            const response = await fetch('http://localhost:8080/contracts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(contractData),
            });
    
            if (!response.ok) {
                throw new Error('Error en la solicitud');
            }
    
            const responseMessage = await response.text();
    
            // El id del contrato se toma solo del encabezado Location (ej. "/contracts/44/document").
            const contractId = getContractIdFromLocation(response.headers.get('Location'));

            // Mostrar en la página el mensaje del backend y resumen del contrato
            setSuccessInfo({
                message: responseMessage,
                tenantName: formData.tenantName,
                flatNumber: flatNumberOnly,
                rentalFee: rentalFeeWithSuffix,
                contractId,
            });
    
            // **Resetea el formulario después de crear el contrato**
            setFormData({
                tenantName: '',
                tenantIdNumber: '',
                tenantIdIssuePlace: '',
                flatNumber: '',
                contractDurationInNumbers: '',
                initialDateNumber: '',
                rentalFee: '',
                rentalFeeNumber: '',
                payDayNumber: '',
                payLimitDayNumber: '',
                accountType: '',
                bankName: '',
                accountName: '',
                numberOfTenantsInNumbers: '',
                signingDate: ''
            });
    
            // **Resetea las fechas a la fecha actual**
            setInitialDate(new Date());
            setSigningDate(new Date());
    
        } catch (error) {
            console.error('Error al enviar el formulario:', error);
            alert(`❌ Error al crear el contrato: ${error.message}`);
        }
    };
  
    const handleDownloadClick = async () => {
        setDownloadError('');
        try {
            const blob = await fetchContractDocument(successInfo.contractId);
            downloadContractDocument(blob, successInfo.contractId);
        } catch (error) {
            console.error('Error al descargar el contrato:', error);
            setDownloadError(error.message);
        }
    };

    // Campos de texto: lo escrito se guarda siempre en MAYÚSCULAS.
    const textField = (field, format = (value) => value) => ({
        id: field,
        type: 'text',
        className: 'uppercase-input',
        value: formData[field],
        onChange: (e) => {
            const upper = toUpperCaseKeepingCursor(e.target);
            setFormData({ ...formData, [field]: format(upper) });
        },
    });

    // Campos que solo aceptan números: se borra todo lo que no sea un dígito.
    const numberField = (field, format = (value) => value) => ({
        id: field,
        type: 'text',
        inputMode: 'numeric',
        value: formData[field],
        onChange: (e) => setFormData({ ...formData, [field]: format(onlyDigits(e.target.value)) }),
    });

    return (
        <form className="create-contract-form" onSubmit={handleSubmit}>
            <section className="form-card form-card-tenant">
                <div className="form-card-header">
                    <span className="form-card-icon" aria-hidden="true">👤</span>
                    <div>
                        <h2>Datos del Inquilino</h2>
                        <p>Información personal del arrendatario.</p>
                    </div>
                </div>

                <div className="grid-container">
                    <div className="input-group">
                        <label htmlFor="tenantName">Nombre</label>
                        <input {...textField('tenantName')} placeholder="Nombre completo" />
                    </div>
                    <div className="input-group">
                        <label htmlFor="tenantIdNumber">Cédula</label>
                        <input {...textField('tenantIdNumber', formatNumberWithDots)} placeholder="Número de cédula" />
                    </div>
                    <div className="input-group">
                        <label htmlFor="tenantIdIssuePlace">Lugar expedición documento</label>
                        <input {...textField('tenantIdIssuePlace')} placeholder="Ciudad de expedición" />
                    </div>
                </div>
            </section>

            <section className="form-card form-card-apartment">
                <div className="form-card-header">
                    <span className="form-card-icon" aria-hidden="true">🏠</span>
                    <div>
                        <h2>Datos del apartamento</h2>
                        <p>Información del inmueble a arrendar.</p>
                    </div>
                </div>

                <div className="grid-container">
                    <div className="input-group full-width">
                        <label htmlFor="flatNumber">Número apartamento</label>
                        <select
                            id="flatNumber"
                            value={formData.flatNumber}
                            onChange={(e) => setFormData({ ...formData, flatNumber: e.target.value })}
                        >
                            <option value="">Selecciona un apartamento</option>
                            {apartments.map(apartment => (
                                <option key={apartment.id} value={apartment.flatNumber}>
                                    Apto: {apartment.flatNumber}, cuenta con: {apartment.inventory}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            <section className="form-card form-card-contract">
                <div className="form-card-header">
                    <span className="form-card-icon" aria-hidden="true">📄</span>
                    <div>
                        <h2>Datos del contrato</h2>
                        <p>Detalles financieros y de vigencia del contrato.</p>
                    </div>
                </div>

                <div className="grid-container">
                    <div className="input-group">
                        <label htmlFor="contractDurationInNumbers">Duración contrato (En número)</label>
                        <input {...numberField('contractDurationInNumbers')} placeholder="Ej: 12" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="initialDateNumber">Fecha de inicio</label>
                        <DatePicker
                            id="initialDateNumber"
                            selected={initialDate}
                            onChange={(date) => setInitialDate(date)}
                            className="custom-datepicker"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="signingDate">Fecha de firma</label>
                        <DatePicker
                            id="signingDate"
                            selected={signingDate}
                            onChange={(date) => setSigningDate(date)}
                            className="custom-datepicker"
                        />
                    </div>

                    <div className="input-group full-width">
                        <label htmlFor="rentalFee">Canon en letras (valor en miles de pesos)</label>
                        <input {...textField('rentalFee')} placeholder="Ej: NOVECIENTOS" />
                        <small className="tip-text">
                            Ejemplo: si deseas escribir 900.000 en letras, solo escribe "NOVECIENTOS".
                        </small>
                    </div>

                    <div className="input-group">
                        <label htmlFor="rentalFeeNumber">Canon en números</label>
                        <input {...numberField('rentalFeeNumber', formatNumberWithDots)} placeholder="Ej: 900000" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="payDayNumber">Día de pago</label>
                        <input {...numberField('payDayNumber')} placeholder="Ej: 05" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="payLimitDayNumber">Día máximo de pago</label>
                        <input {...numberField('payLimitDayNumber')} placeholder="Ej: 10" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="accountType">Tipo cuenta</label>
                        <input {...textField('accountType')} placeholder="Ahorros/Corriente" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="bankName">Banco</label>
                        <input {...textField('bankName')} placeholder="Nombre del banco" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="accountName"># Cuenta</label>
                        <input {...textField('accountName')} placeholder="Número de cuenta" />
                    </div>

                    <div className="input-group">
                        <label htmlFor="numberOfTenantsInNumbers"># Inquilinos</label>
                        <input {...numberField('numberOfTenantsInNumbers')} placeholder="Cantidad" />
                    </div>
                </div>
            </section>

            {/* Continúa agregando inputs para cada campo */}
            {successInfo && (
                <div className="contract-success" role="status">
                    <button
                        type="button"
                        className="contract-success-close"
                        aria-label="Cerrar mensaje"
                        onClick={() => setSuccessInfo(null)}
                    >
                        ✕
                    </button>
                    <h3>✅ {successInfo.message}</h3>
                    <ul>
                        <li><strong>📜 Resumen del Contrato:</strong></li>
                        <li>👤 Inquilino: {successInfo.tenantName}</li>
                        <li>🏠 Apartamento: {successInfo.flatNumber}</li>
                        <li>💰 Canon de arrendamiento: {successInfo.rentalFee}</li>
                    </ul>
                    {successInfo.contractId && (
                        <div className="contract-success-actions">
                            <button type="button" className="btn btn-primary" onClick={() => setShowPreview(true)}>
                                Ver contrato
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={handleDownloadClick}>
                                Descargar
                            </button>
                        </div>
                    )}
                    {downloadError && <p className="contract-success-error">❌ {downloadError}</p>}
                </div>
            )}
            {showPreview && successInfo && successInfo.contractId && (
                <ContractPreview contractId={successInfo.contractId} onClose={() => setShowPreview(false)} />
            )}
            <div className="button-row">
                <button type="button" className="btn btn-secondary" onClick={handleBackClick}>Volver</button>
                <button type="submit" className="btn btn-primary">Crear Contrato</button>
            </div>
        </form>
    );
}

export default CreateContractForm;
