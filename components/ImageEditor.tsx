import React, { useState, useEffect } from 'react';
import { FileUpload } from './FileUpload';
import { editImage } from '../services/geminiService';
import { Loader } from './Loader';

const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
const RefreshIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l5 5M20 20l-5-5" /></svg>;
const WandIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2"><path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-3.48-2.146l-3.114 1.04a2.25 2.25 0 00-1.097 2.146A5.25 5.25 0 004.88 21.618a5.25 5.25 0 004.135-2.092l2.815-4.829a3 3 0 00-3.48-2.146z" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 15.75l-3.48-2.146a3 3 0 00-3.48 2.146l-2.815 4.829a5.25 5.25 0 008.22 2.092a5.25 5.25 0 002.636-4.135a2.25 2.25 0 00-1.097-2.146l-3.114-1.04z" /></svg>;
const ShareIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" /></svg>;


export const ImageEditor: React.FC = () => {
    const [baseImageFile, setBaseImageFile] = useState<File | null>(null);
    const [baseImageUrl, setBaseImageUrl] = useState<string | null>(null);
    const [prompt, setPrompt] = useState<string>('');
    const [editedImageUrl, setEditedImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    const canShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';

    useEffect(() => {
        if (!baseImageFile) {
            setBaseImageUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(baseImageFile);
        setBaseImageUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [baseImageFile]);

    const handleEdit = async () => {
        if (!baseImageFile || !prompt.trim()) {
            setError('Por favor, sube una imagen y escribe una instrucción de edición.');
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const resultUrl = await editImage(baseImageFile, prompt);
            setEditedImageUrl(resultUrl);
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setError(`Error al editar la imagen: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleShare = async () => {
        if (!editedImageUrl || !canShare) return;

        try {
            const response = await fetch(editedImageUrl);
            const blob = await response.blob();
            const file = new File([blob], `4udev-tools-edit-${baseImageFile?.name || 'image.png'}`, { type: blob.type });

            if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title: 'Imagen Editada con IA',
                    text: `Imagen editada con la instrucción: "${prompt}"`,
                    files: [file],
                });
            } else {
                 setError("Tu navegador no soporta compartir este tipo de archivo.");
            }
        } catch (err) {
            console.error("Error al compartir:", err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setError(`No se pudo compartir la imagen: ${errorMessage}`);
        }
    };

    const handleReset = () => {
        setBaseImageFile(null);
        setPrompt('');
        setEditedImageUrl(null);
        setError(null);
        setIsLoading(false);
    };

    return (
        <div className="space-y-6">
            {isLoading && <Loader message="Aplicando magia... la IA está editando tu imagen." />}
            <h2 className="text-2xl font-semibold text-sky-500">Editor de Imágenes con IA</h2>
            <p className="text-gray-600 dark:text-gray-400">
                Sube una imagen y dile a la IA cómo quieres modificarla. Puedes añadir objetos, cambiar estilos, eliminar elementos y más.
            </p>

            {!baseImageFile ? (
                <FileUpload
                    onFileSelect={setBaseImageFile}
                    file={baseImageFile}
                    disabled={isLoading}
                    accept="image/*"
                    title="1. Sube tu imagen"
                    description="Archivos JPG, PNG, WEBP, etc."
                />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div>
                            <h3 className="text-lg font-semibold mb-2">Imagen Original</h3>
                            <img src={baseImageUrl!} alt="Imagen base para editar" className="rounded-lg shadow-md w-full" />
                        </div>
                        {editedImageUrl ? (
                             <div>
                                <h3 className="text-lg font-semibold mb-2 text-green-500">Imagen Editada</h3>
                                <img src={editedImageUrl} alt="Imagen editada por IA" className="rounded-lg shadow-md w-full" />
                            </div>
                        ) : (
                             <div className="space-y-4">
                                <div>
                                    <label htmlFor="edit-prompt" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        2. ¿Cómo quieres editarla?
                                    </label>
                                    <input
                                        type="text"
                                        id="edit-prompt"
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        disabled={isLoading}
                                        className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 shadow-sm focus:border-sky-500 focus:ring-sky-500 sm:text-sm disabled:opacity-50"
                                        placeholder="Ej: Añadele un sombrero de pirata"
                                    />
                                </div>
                                <button
                                    onClick={handleEdit}
                                    disabled={isLoading || !prompt.trim()}
                                    className="inline-flex items-center w-full justify-center bg-sky-500 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
                                >
                                    <WandIcon />
                                    Editar Imagen
                                </button>
                             </div>
                        )}
                    </div>

                    {error && <div className="text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm">{error}</div>}
                    
                    {(editedImageUrl || error) && (
                         <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                           {editedImageUrl && (
                            <>
                                <a
                                    href={editedImageUrl}
                                    download={`4udev-tools-edit-${baseImageFile?.name || 'image.png'}`}
                                    className="inline-flex items-center justify-center bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 hover:bg-green-600 transform hover:scale-105 w-full sm:w-auto"
                                >
                                    <DownloadIcon />
                                    Descargar Editada
                                </a>
                                {canShare && (
                                    <button
                                        onClick={handleShare}
                                        className="inline-flex items-center justify-center bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 hover:bg-green-600 transform hover:scale-105 w-full sm:w-auto"
                                    >
                                        <ShareIcon />
                                        Compartir
                                    </button>
                                )}
                            </>
                           )}
                            <button
                                onClick={handleReset}
                                className="inline-flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-3 px-6 rounded-lg transition-colors duration-300 hover:bg-gray-300 dark:hover:bg-gray-600 w-full sm:w-auto"
                            >
                                <RefreshIcon />
                                Empezar de Nuevo
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};