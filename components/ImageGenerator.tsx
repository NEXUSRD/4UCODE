import React, { useState } from 'react';
import { generateImage } from '../services/geminiService';
import type { AspectRatio } from '../types';
import { Loader } from './Loader';

const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
const RefreshIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l5 5M20 20l-5-5" /></svg>;
const ShareIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" /></svg>;

const ASPECT_RATIOS: { value: AspectRatio, label: string }[] = [
    { value: "1:1", label: "Cuadrado (1:1)" },
    { value: "16:9", label: "Paisaje (16:9)" },
    { value: "9:16", label: "Retrato (9:16)" },
    { value: "4:3", label: "Estándar (4:3)" },
    { value: "3:4", label: "Vertical (3:4)" },
];

export const ImageGenerator: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const canShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';

    const handleGenerate = async () => {
        if (!prompt.trim()) {
            setError('Por favor, introduce una descripción para la imagen.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);
        try {
            const imageUrl = await generateImage(prompt, aspectRatio);
            setGeneratedImage(imageUrl);
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setError(`Error al generar la imagen: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleShare = async () => {
        if (!generatedImage || !canShare) return;
        
        try {
            const response = await fetch(generatedImage);
            const blob = await response.blob();
            const file = new File([blob], `4udev-tools-${prompt.slice(0, 20).replace(/\s/g, '_')}.png`, { type: blob.type });

            if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title: 'Imagen Generada con IA',
                    text: `Imagen creada con el prompt: "${prompt}"`,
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
        setPrompt('');
        setAspectRatio('1:1');
        setGeneratedImage(null);
        setError(null);
        setIsLoading(false);
    };

    return (
        <div className="space-y-6">
            {isLoading && <Loader message="Generando imagen, esto puede tardar un momento..." />}
            <h2 className="text-2xl font-semibold text-sky-500">Generador de Imágenes con IA</h2>
            <p className="text-gray-600 dark:text-gray-400">
                Describe la imagen que quieres crear. Sé tan detallado como quieras para obtener los mejores resultados.
            </p>

            {!generatedImage ? (
                <div className="space-y-6">
                    <div>
                        <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            1. Describe tu imagen
                        </label>
                        <textarea
                            id="prompt"
                            rows={4}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            disabled={isLoading}
                            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 shadow-sm focus:border-sky-500 focus:ring-sky-500 sm:text-sm disabled:opacity-50"
                            placeholder="Ej: Un astronauta montando un caballo en Marte, estilo fotorrealista."
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            2. Elige la relación de aspecto
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                            {ASPECT_RATIOS.map(({ value, label }) => (
                                <button
                                    key={value}
                                    onClick={() => setAspectRatio(value)}
                                    disabled={isLoading}
                                    className={`w-full rounded-md py-2 px-1 text-sm font-medium transition-colors ${
                                        aspectRatio === value
                                        ? 'bg-sky-500 text-white shadow'
                                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                    } ${isLoading ? 'cursor-not-allowed' : ''}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    {error && <div className="text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm">{error}</div>}

                    <div className="text-center">
                        <button
                            onClick={handleGenerate}
                            disabled={isLoading || !prompt.trim()}
                            className="bg-sky-500 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
                        >
                            Generar Imagen
                        </button>
                    </div>
                </div>
            ) : (
                <div className="text-center py-6 space-y-6">
                     <h3 className="text-xl font-semibold text-green-500">¡Tu imagen está lista!</h3>
                     <div className="flex justify-center">
                        <img src={generatedImage} alt={prompt} className="rounded-lg shadow-lg max-w-full max-h-[50vh] border-4 border-gray-200 dark:border-gray-700" />
                     </div>
                     <p className="text-sm text-gray-500 dark:text-gray-400 italic">Prompt: "{prompt}"</p>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <a
                        href={generatedImage}
                        download={`4udev-tools-${prompt.slice(0, 20).replace(/\s/g, '_')}.png`}
                        className="inline-flex items-center justify-center bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 hover:bg-green-600 transform hover:scale-105 w-full sm:w-auto"
                        >
                        <DownloadIcon />
                        Descargar Imagen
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
                        <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-3 px-6 rounded-lg transition-colors duration-300 hover:bg-gray-300 dark:hover:bg-gray-600 w-full sm:w-auto"
                        >
                        <RefreshIcon />
                        Crear otra
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};