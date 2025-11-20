import React, { useState, useCallback, useEffect } from 'react';
import { Loader } from './Loader';
import { convertJpgsToPdf } from '../services/geminiService';
import type { Progress } from '../types';

// Icons
const UploadIcon = () => <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
const RefreshIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l5 5M20 20l-5-5" /></svg>;
const XCircleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" /></svg>;

// Types and Constants for PDF Options
type PageSize = 'A4' | 'Letter';
type Orientation = 'portrait' | 'landscape';
type Margin = 'none' | 'small' | 'normal';

interface PdfOptions {
    pageSize: PageSize;
    orientation: Orientation;
    margin: Margin;
}

const MARGIN_VALUES: Record<Margin, number> = {
    none: 0,
    small: 18, // 0.25 inch in points
    normal: 36, // 0.5 inch in points
};

const ImagePreview: React.FC<{ file: File; onRemove: () => void }> = ({ file, onRemove }) => {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    useEffect(() => {
        if (file.type.startsWith('image/')) {
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        }
    }, [file]);

    return (
        <div className="relative group border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden aspect-square">
            {previewUrl ? 
                <img src={previewUrl} alt={file.name} className="h-full w-full object-cover" /> :
                <div className="h-full w-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xs text-center p-2">{file.name}</div>
            }
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={onRemove} className="text-white hover:text-red-400 transition-colors" title="Eliminar imagen">
                    <XCircleIcon />
                </button>
            </div>
        </div>
    );
};


export const JpgToPdfConverter: React.FC = () => {
    const [files, setFiles] = useState<File[]>([]);
    const [options, setOptions] = useState<PdfOptions>({
        pageSize: 'A4',
        orientation: 'portrait',
        margin: 'normal',
    });
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState<Progress>({ page: 0, total: 0, status: '' });
    const [resultUrl, setResultUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    
    const handleFileChange = (selectedFiles: FileList | null) => {
        if (!selectedFiles) return;
        const newFiles = Array.from(selectedFiles).filter(file => file.type.startsWith('image/'));
        if(newFiles.length !== selectedFiles.length) {
            setError("Algunos archivos no eran imágenes y fueron ignorados.");
        } else {
            setError(null);
        }
        setFiles(prev => [...prev, ...newFiles]);
    };

    const handleRemoveFile = (indexToRemove: number) => {
        setFiles(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
        else if (e.type === 'dragleave') setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files) handleFileChange(e.dataTransfer.files);
    }, []);

    const handleConvert = async () => {
        if (files.length === 0) return;
        setIsProcessing(true);
        setError(null);
        setResultUrl(null);
        setProgress({ page: 0, total: 0, status: 'Iniciando conversión...' });
        try {
            const url = await convertJpgsToPdf(files, { ...options, margin: MARGIN_VALUES[options.margin] }, setProgress);
            setResultUrl(url);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Ocurrió un error desconocido.');
        } finally {
            setIsProcessing(false);
        }
    };
    
    const handleReset = () => {
        if (resultUrl) URL.revokeObjectURL(resultUrl);
        setFiles([]);
        setResultUrl(null);
        setError(null);
        setIsProcessing(false);
    };

    const OptionButton = ({ label, value, optionKey, Icon }: { label: string; value: string; optionKey: keyof PdfOptions, Icon?: React.FC }) => (
        <button
            onClick={() => setOptions(prev => ({ ...prev, [optionKey]: value }))}
            disabled={isProcessing}
            className={`flex-1 flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                options[optionKey] === value
                ? 'bg-sky-500 text-white shadow'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            } ${isProcessing ? 'cursor-not-allowed' : ''}`}
        >
            {Icon && <Icon />}
            {label}
        </button>
    );
    
    const loaderMessage = `${progress.status} ${progress.total > 0 ? `(${progress.page}/${progress.total})` : ''}`;

    if (resultUrl) {
        return (
            <div className="text-center py-10 space-y-8">
                <h2 className="text-2xl font-semibold text-green-500">¡Tu PDF está listo!</h2>
                <p className="text-gray-600 dark:text-gray-400">El PDF con tus imágenes ha sido creado con éxito.</p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <a
                        href={resultUrl}
                        download={`convertido_4udev.pdf`}
                        className="inline-flex items-center justify-center bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 hover:bg-green-600 transform hover:scale-105 w-full sm:w-auto"
                    >
                        <DownloadIcon />
                        Descargar PDF
                    </a>
                    <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-3 px-6 rounded-lg transition-colors duration-300 hover:bg-gray-300 dark:hover:bg-gray-600 w-full sm:w-auto"
                    >
                        <RefreshIcon />
                        Convertir más
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-8">
            {isProcessing && <Loader message={loaderMessage} />}
            <h2 className="text-2xl font-semibold text-sky-500">Convertidor de JPG a PDF</h2>
            <p className="text-gray-600 dark:text-gray-400">
                Arrastra o selecciona tus imágenes. Se añadirán al PDF en el orden en que aparecen.
            </p>

            <div>
                <h3 className="text-xl font-semibold mb-4 text-sky-500">1. Sube tus imágenes</h3>
                <label
                    htmlFor="multi-file-upload"
                    onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
                    className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-md transition-colors ${isDragging ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/50' : 'border-gray-300 dark:border-gray-600'} ${isProcessing ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                    <div className="space-y-1 text-center">
                        <UploadIcon />
                        <p className="text-sm text-gray-600 dark:text-gray-400">Arrastra imágenes o haz clic para seleccionar</p>
                        <p className="text-xs text-gray-500 dark:text-gray-500">Soporta JPG, PNG, WEBP, etc.</p>
                    </div>
                    <input id="multi-file-upload" type="file" className="sr-only" multiple accept="image/*" onChange={e => handleFileChange(e.target.files)} disabled={isProcessing} />
                </label>
            </div>
            
            {files.length > 0 && (
                <div className="space-y-6">
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                        {files.map((file, index) => (
                            <ImagePreview key={`${file.name}-${index}`} file={file} onRemove={() => handleRemoveFile(index)} />
                        ))}
                    </div>

                    <div>
                        <h3 className="text-xl font-semibold mb-4 text-sky-500">2. Configura el PDF</h3>
                        <div className="space-y-4 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                             <div className="flex flex-col sm:flex-row gap-4">
                                <div className="flex-1 space-y-2">
                                    <label className="text-sm font-medium">Tamaño de Página</label>
                                    <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                                        <OptionButton label="A4" value="A4" optionKey="pageSize" />
                                        <OptionButton label="Carta" value="Letter" optionKey="pageSize" />
                                    </div>
                                </div>
                                 <div className="flex-1 space-y-2">
                                    <label className="text-sm font-medium">Orientación</label>
                                    <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                                        <OptionButton label="Vertical" value="portrait" optionKey="orientation" />
                                        <OptionButton label="Horizontal" value="landscape" optionKey="orientation" />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Márgenes</label>
                                <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                                    <OptionButton label="Ninguno" value="none" optionKey="margin" />
                                    <OptionButton label="Pequeño" value="small" optionKey="margin" />
                                    <OptionButton label="Normal" value="normal" optionKey="margin" />
                                </div>
                            </div>
                        </div>
                    </div>
                     {error && <div className="text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm">{error}</div>}
                    <div className="text-center">
                        <button
                            onClick={handleConvert}
                            disabled={isProcessing}
                            className="bg-sky-500 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
                        >
                            Convertir a PDF ({files.length} {files.length === 1 ? 'imagen' : 'imágenes'})
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
