import React, { useState, useCallback } from 'react';
import { FileUpload } from './FileUpload';
import { Loader } from './Loader';
import { convertPdfToJpg } from '../services/geminiService';
import type { Progress } from '../types';

// Icons, copied from other components for consistency
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
const RefreshIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l5 5M20 20l-5-5" /></svg>;
const ZipIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H3a1 1 0 01-1-1V3zm2 2v10h12V5H4zm4 2a1 1 0 100 2h4a1 1 0 100-2H8z" /></svg>;


// External library declaration
declare const JSZip: any;

type QualitySetting = 'baja' | 'media' | 'alta';

const QUALITY_SETTINGS: Record<QualitySetting, { scale: number; quality: number; label: string }> = {
    baja: { scale: 1.5, quality: 0.75, label: 'Baja' },
    media: { scale: 2.0, quality: 0.92, label: 'Media' },
    alta: { scale: 3.0, quality: 1.0, label: 'Alta' },
};

export const PdfToJpgConverter: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [quality, setQuality] = useState<QualitySetting>('media');
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState<Progress>({ page: 0, total: 0, status: '' });
    const [resultUrls, setResultUrls] = useState<string[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleProgress = useCallback((p: Progress) => {
        setProgress(p);
    }, []);

    const handleConvert = async () => {
        if (!file) return;

        setIsProcessing(true);
        setError(null);
        setResultUrls(null);
        setProgress({ page: 0, total: 0, status: 'Iniciando conversión...' });

        try {
            const selectedSettings = QUALITY_SETTINGS[quality];
            const urls = await convertPdfToJpg(file, {
                quality: selectedSettings.quality,
                scale: selectedSettings.scale
            }, handleProgress);
            setResultUrls(urls);
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setError(`Error al convertir el PDF: ${errorMessage}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReset = () => {
        if (resultUrls) {
            resultUrls.forEach(url => URL.revokeObjectURL(url));
        }
        setFile(null);
        setQuality('media');
        setResultUrls(null);
        setError(null);
        setIsProcessing(false);
        setProgress({ page: 0, total: 0, status: '' });
    };
    
    const handleDownloadAllAsZip = async () => {
        if (!resultUrls || !file || typeof JSZip === 'undefined') {
            setError('La librería para comprimir archivos (JSZip) no está disponible.');
            return;
        }

        setIsProcessing(true);
        setProgress({ page: 0, total: resultUrls.length, status: 'Comprimiendo imágenes...' });
        
        try {
            const zip = new JSZip();
            
            for (let i = 0; i < resultUrls.length; i++) {
                const url = resultUrls[i];
                const response = await fetch(url);
                const blob = await response.blob();
                zip.file(`pagina_${i + 1}.jpg`, blob);
                setProgress(prev => ({ ...prev, page: i + 1 }));
            }
            
            const content = await zip.generateAsync({ type: 'blob' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            const zipFileName = `${file.name.replace(/\.pdf$/i, '')}.zip`;
            link.download = zipFileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
        } catch (err) {
            console.error("Error creating zip file", err);
            setError("No se pudo crear el archivo ZIP.");
        } finally {
            setIsProcessing(false);
        }
    };
    
    const loaderMessage = `${progress.status} ${progress.total > 0 ? `(${progress.page}/${progress.total})` : ''}`;

    if (!resultUrls) {
        return (
            <div className="space-y-8">
                {isProcessing && <Loader message={loaderMessage} />}
                <h2 className="text-2xl font-semibold text-sky-500">Convertidor de PDF a JPG</h2>
                <p className="text-gray-600 dark:text-gray-400">
                    Sube tu PDF para convertir cada página en una imagen JPG de alta calidad.
                </p>

                <FileUpload 
                    onFileSelect={setFile}
                    file={file} 
                    disabled={isProcessing}
                    accept="application/pdf"
                    title="1. Sube tu PDF"
                    description="Solo archivos PDF"
                />

                {file && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            2. Elige la calidad de imagen
                        </label>
                        <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                            {Object.entries(QUALITY_SETTINGS).map(([key, value]) => (
                                <button
                                    key={key}
                                    onClick={() => setQuality(key as QualitySetting)}
                                    disabled={isProcessing}
                                    className={`w-full rounded-md py-2 text-sm font-medium transition-colors ${
                                        quality === key
                                        ? 'bg-sky-500 text-white shadow'
                                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                    } ${isProcessing ? 'cursor-not-allowed' : ''}`}
                                >
                                    {value.label}
                                </button>
                            ))}
                        </div>
                         <p className="text-xs text-gray-500 mt-1">Una mayor calidad resulta en imágenes más nítidas pero de mayor tamaño.</p>
                    </div>
                )}
                
                {error && <div className="text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm">{error}</div>}

                <div className="text-center">
                    <button
                        onClick={handleConvert}
                        disabled={!file || isProcessing}
                        className="bg-sky-500 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
                    >
                        Convertir a JPG
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {isProcessing && <Loader message={loaderMessage} />}
            <div className="text-center">
                <h2 className="text-2xl font-semibold mb-2 text-green-500">¡Conversión completada!</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Se han generado {resultUrls.length} imágenes de tu documento.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                        onClick={handleDownloadAllAsZip}
                        disabled={isProcessing}
                        className="inline-flex items-center justify-center bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 hover:bg-green-600 transform hover:scale-105 w-full sm:w-auto disabled:bg-gray-400"
                    >
                        <ZipIcon />
                        Descargar todo (.zip)
                    </button>
                     <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-3 px-6 rounded-lg transition-colors duration-300 hover:bg-gray-300 dark:hover:bg-gray-600 w-full sm:w-auto"
                    >
                        <RefreshIcon />
                        Convertir otro
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {resultUrls.map((url, index) => (
                    <div key={index} className="space-y-2 group">
                        <img src={url} alt={`Página ${index + 1}`} className="rounded-md shadow-lg w-full border border-gray-200 dark:border-gray-700"/>
                        <a
                            href={url}
                            download={`${file?.name.replace(/\.pdf$/i, '')}_pagina_${index + 1}.jpg`}
                            className="w-full text-sm inline-flex items-center justify-center bg-gray-600/80 text-white font-semibold py-2 px-3 rounded-md transition-opacity opacity-0 group-hover:opacity-100"
                        >
                            <DownloadIcon />
                            Página {index + 1}
                        </a>
                    </div>
                ))}
            </div>
        </div>
    );
};
