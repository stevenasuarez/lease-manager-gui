import React, { useState, useEffect } from 'react';
import './CreateContractForm.css';
import { formatNumberWithDots } from '../utils/utils';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useNavigate } from 'react-router-dom';
import ContractPreview from './ContractPreview';
import {
    getContractIdFromLocation,
    fetchContractDocument,
    downloadContractDocument,
} from '../utils/contractDocument';
import { API_URL } from '../config';

function CreateContractForm() {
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
                const response = await fetch(`${API_URL}/apartments/occupied/false`);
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
    
        let rentalFeeWithSuffix = formData.rentalFee.trim();
        if (!rentalFeeWithSuffix.endsWith("MIL PESOS")) {
            rentalFeeWithSuffix += " MIL PESOS";
        }
    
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
            const response = await fetch(`${API_URL}/contracts`, {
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

    return (
        <form onSubmit={handleSubmit}>
            <div className='tenant-section-card'>
                <div className='tenant-section-header'>
                    <span className="tenant-section-icon">👤</span>
                    <div>
                        <h2>Datos del Inquilino</h2>
                        <p className="tenant-section-subtitle">Información personal del arrendatario.</p>
                    </div>
                </div>

                <div className='tenant-input-group'>
                    <div className='tenant-input-wrapper'>
                        <label htmlFor="tenantName">Nombre</label>
                        <input
                            type="text"
                            id="tenantName"
                            value={formData.tenantName}
                            onChange={(e) => setFormData({ ...formData, tenantName: e.target.value })}
                            placeholder="Nombre completo"
                        />
                    </div>
                    <div className='tenant-input-wrapper'>
                        <label htmlFor="tenantIdNumber">Cédula</label>
                        <input
                            type="text"
                            id="tenantIdNumber"
                            value={formData.tenantIdNumber}
                            onChange={(e) => setFormData({ ...formData, tenantIdNumber: formatNumberWithDots(e.target.value) })}
                            placeholder="Número de cédula"
                        />
                    </div>
                </div>

                <div className='tenant-input-wrapper'>
                    <label htmlFor="tenantIdIssuePlace">Lugar expedición documento</label>
                    <input
                        type="text"
                        id="tenantIdIssuePlace"
                        value={formData.tenantIdIssuePlace}
                        onChange={(e) => setFormData({ ...formData, tenantIdIssuePlace: e.target.value })}
                        placeholder="Ciudad de expedición"
                    />
                </div>
            </div>

            <div className="apartment-section-card">
                <div className="apartment-section-header">
                    <h2>Datos del apartamento</h2>
                    <p className="apartment-section-subtitle">Información del inmueble a arrendar.</p>
                </div>

                <div className="apartment-input-wrapper">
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

            <div className="form-section contract-section">
                <div className="section-header">
                    <i className="fas fa-file-contract section-icon"></i>
                    <div>
                        <h2>Datos del contrato</h2>
                        <p>Detalles financieros y de vigencia del contrato.</p>
                    </div>
                </div>

                <div className="grid-container">
                    <div className="input-group">
                        <label htmlFor="contractDurationInNumbers">Duración contrato (En número)</label>
                        <input
                            type="text"
                            id="contractDurationInNumbers"
                            value={formData.contractDurationInNumbers}
                            onChange={(e) => setFormData({ ...formData, contractDurationInNumbers: e.target.value })}
                            placeholder="Ej: 12"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="initialDateNumber">Fecha de inicio</label>
                        <DatePicker
                            selected={initialDate}
                            onChange={(date) => setInitialDate(date)}
                            className="custom-datepicker"
                        />
                    </div>

                    <div className="input-group full-width">
                        <label htmlFor="rentalFee">Canon en letras (valor en miles de pesos)</label>
                        <input
                            type="text"
                            id="rentalFee"
                            value={formData.rentalFee}
                            onChange={(e) => setFormData({ ...formData, rentalFee: e.target.value })}
                            placeholder="Ej: NOVECIENTOS"
                        />
                        <small className="tip-text">
                            Ejemplo: si deseas escribir 900.000 en letras, solo escribe "NOVECIENTOS".
                        </small>
                    </div>

                    <div className="input-group">
                        <label htmlFor="rentalFeeNumber">Canon en números</label>
                        <input
                            type="text"
                            id="rentalFeeNumber"
                            value={formData.rentalFeeNumber}
                            onChange={(e) => setFormData({ ...formData, rentalFeeNumber: formatNumberWithDots(e.target.value) })}
                            placeholder="Ej: 900000"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="payDayNumber">Día de pago</label>
                        <input
                            type="text"
                            id="payDayNumber"
                            value={formData.payDayNumber}
                            onChange={(e) => setFormData({ ...formData, payDayNumber: e.target.value })}
                            placeholder="Ej: 05"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="payLimitDayNumber">Día máximo de pago</label>
                        <input
                            type="text"
                            id="payLimitDayNumber"
                            value={formData.payLimitDayNumber}
                            onChange={(e) => setFormData({ ...formData, payLimitDayNumber: e.target.value })}
                            placeholder="Ej: 10"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="accountType">Tipo cuenta</label>
                        <input
                            type="text"
                            id="accountType"
                            value={formData.accountType}
                            onChange={(e) => setFormData({ ...formData, accountType: e.target.value })}
                            placeholder="Ahorros/Corriente"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="bankName">Banco</label>
                        <input
                            type="text"
                            id="bankName"
                            value={formData.bankName}
                            onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                            placeholder="Nombre del banco"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="accountName"># Cuenta</label>
                        <input
                            type="text"
                            id="accountName"
                            value={formData.accountName}
                            onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                            placeholder="Número de cuenta"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="numberOfTenantsInNumbers"># Inquilinos</label>
                        <input
                            type="text"
                            id="numberOfTenantsInNumbers"
                            value={formData.numberOfTenantsInNumbers}
                            onChange={(e) => setFormData({ ...formData, numberOfTenantsInNumbers: e.target.value })}
                            placeholder="Cantidad"
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="signingDate">Fecha de firma</label>
                        <DatePicker
                            selected={signingDate}
                            onChange={(date) => setSigningDate(date)}
                            className="custom-datepicker"
                        />
                    </div>
                </div>
            </div>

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
