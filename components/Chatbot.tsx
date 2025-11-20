import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { Chat } from '@google/genai';
import { FileUpload } from './FileUpload';
import { extractTextFromPdf, createChatSession, summarizeConversation } from '../services/geminiService';
import type { ChatMessage } from '../types';
import { Loader } from './Loader';

const PaperAirplaneIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path d="M3.105 3.105a.75.75 0 01.814-.132l14 7a.75.75 0 010 1.34l-14 7a.75.75 0 01-.946-.676V3.777a.75.75 0 01.132-.672z" clipRule="evenodd" /></svg>;
const SparklesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.528L16.5 21.75l-.398-1.222a2.999 2.999 0 00-2.122-2.122L12.75 18l1.222-.398a2.999 2.999 0 002.122-2.122L16.5 14.25l.398 1.222a2.999 2.999 0 002.122 2.122L20.25 18l-1.222.398a2.999 2.999 0 00-2.122 2.122z" /></svg>;
const ShareIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path d="M13 4.5a2.5 2.5 0 11.702 4.283l-4.135 2.297a2.5 2.5 0 11-1.134-2.114l4.135-2.297A2.5 2.5 0 0113 4.5zM4.5 10a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM13 15.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" /></svg>;
const CopyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" /></svg>;
const DocumentTextIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.58.22-2.365.468a.75.75 0 10.23 1.482l.149-.022a.75.75 0 01.761.761v7.718a1.75 1.75 0 001.75 1.75h4.5a1.75 1.75 0 001.75-1.75V8.204a.75.75 0 01.761-.761l.149.022a.75.75 0 10.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z" clipRule="evenodd" /></svg>;


export const Chatbot: React.FC = () => {
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [extractedText, setExtractedText] = useState<string>('');
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [processingStatus, setProcessingStatus] = useState('');
    const [chat, setChat] = useState<Chat | null>(null);
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [userMessage, setUserMessage] = useState<string>('');
    const [fileError, setFileError] = useState<string | null>(null);
    const [chatError, setChatError] = useState<string | null>(null);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [isSummarizing, setIsSummarizing] = useState(false);
    const [copySuccessMessage, setCopySuccessMessage] = useState<string | null>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleProcessAndChat = useCallback(async () => {
        if (!pdfFile) return;
        setIsProcessing(true);
        setProcessingStatus('Validando y extrayendo texto del PDF...');
        setFileError(null);
        try {
            const text = await extractTextFromPdf(pdfFile);
            setExtractedText(text);
            const newChat = createChatSession(text);
            setChat(newChat);
            setChatHistory([{ sender: 'ai', text: 'Hola, he leído el documento. ¿Qué te gustaría saber sobre él?' }]);
        } catch (err) {
            console.error(err);
            let detailMessage = 'Ocurrió un error desconocido al leer el archivo.';
            if (err instanceof Error) {
                switch (err.name) {
                    case 'PasswordException':
                        detailMessage = 'El archivo PDF está protegido con contraseña y no se puede procesar.';
                        break;
                    case 'InvalidPDFException':
                        detailMessage = 'El archivo parece estar corrupto o no es un PDF válido. Por favor, verifica el archivo.';
                        break;
                    case 'MissingPDFException':
                         detailMessage = 'Hubo un problema al cargar el archivo.';
                         break;
                    default:
                        detailMessage = 'No se pudo leer el contenido del archivo. Puede que esté dañado o en un formato no compatible.';
                }
            }
            setFileError(`Error de validación: ${detailMessage}`);
        } finally {
            setIsProcessing(false);
        }
    }, [pdfFile]);

    const handleSendMessage = useCallback(async () => {
        if (!userMessage.trim() || !chat || isProcessing) return;

        const newUserMessage: ChatMessage = { sender: 'user', text: userMessage };
        setChatHistory(prev => [...prev, newUserMessage]);
        setUserMessage('');
        setIsProcessing(true);
        setProcessingStatus('Pensando...');
        setChatError(null);

        try {
            const stream = await chat.sendMessageStream({ message: userMessage });
            let aiResponse = '';
            setChatHistory(prev => [...prev, { sender: 'ai', text: '' }]);

            for await (const chunk of stream) {
                aiResponse += chunk.text;
                setChatHistory(prev => {
                    const newHistory = [...prev];
                    newHistory[newHistory.length - 1].text = aiResponse;
                    return newHistory;
                });
            }
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setChatError(`Hubo un problema con el asistente. Inténtalo de nuevo. Detalle: ${errorMessage}`);
            setChatHistory(prev => prev.slice(0, -1));
        } finally {
            setIsProcessing(false);
        }
    }, [userMessage, chat, isProcessing]);
    
    const showCopySuccess = (message: string) => {
        setCopySuccessMessage(message);
        setTimeout(() => {
            setCopySuccessMessage(null);
        }, 2000);
    };

    const handleCopyChat = useCallback(() => {
        const formattedHistory = chatHistory
            .map(msg => `${msg.sender === 'user' ? 'Usuario' : 'Asistente'}: ${msg.text}`)
            .join('\n\n');
        navigator.clipboard.writeText(formattedHistory);
        setIsShareModalOpen(false);
        showCopySuccess('¡Chat copiado!');
    }, [chatHistory]);

    const handleSummarizeAndCopy = useCallback(async () => {
        setIsSummarizing(true);
        setChatError(null);
        try {
            const summary = await summarizeConversation(chatHistory);
            navigator.clipboard.writeText(summary);
            showCopySuccess('¡Resumen copiado!');
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setChatError(`No se pudo generar el resumen. Detalle: ${errorMessage}`);
        } finally {
            setIsSummarizing(false);
            setIsShareModalOpen(false);
        }
    }, [chatHistory]);

    const handleClearChat = useCallback(() => {
        if (window.confirm('¿Estás seguro de que quieres borrar el historial de chat? Esta acción no se puede deshacer.')) {
            setChatHistory([{ sender: 'ai', text: 'Hola, he leído el documento. ¿Qué te gustaría saber sobre él?' }]);
        }
    }, []);

    const ErrorDisplay: React.FC<{ message: string | null; className?: string }> = ({ message, className = '' }) => {
        if (!message) return null;
        return (
            <div className={`text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm ${className}`}>
                {message}
            </div>
        );
    };
    
    const ShareModal = () => (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setIsShareModalOpen(false)}>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Compartir Conversación</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Elige un formato para copiar al portapapeles.</p>
                <div className="space-y-3">
                    <button onClick={handleCopyChat} className="w-full flex items-center justify-center text-left p-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors">
                        <CopyIcon />
                        Copiar Chat Completo
                    </button>
                    <button onClick={handleSummarizeAndCopy} disabled={isSummarizing} className="w-full flex items-center justify-center text-left p-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-wait">
                        {isSummarizing ? (
                            <div className="w-5 h-5 mr-2 border-2 border-t-transparent border-sky-500 rounded-full animate-spin"></div>
                        ) : (
                            <DocumentTextIcon />
                        )}
                        {isSummarizing ? 'Generando resumen...' : 'Generar y Copiar Resumen'}
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            {isProcessing && <Loader message={processingStatus} />}
            {isShareModalOpen && <ShareModal />}
            {copySuccessMessage && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded-md shadow-lg z-50 animate-bounce">
                    {copySuccessMessage}
                </div>
            )}
            {!chat ? (
                <div className="space-y-4">
                    <FileUpload 
                        onFileSelect={setPdfFile}
                        file={pdfFile}
                        disabled={isProcessing}
                        accept="application/pdf"
                        title="1. Sube tu documento PDF"
                        description="Solo archivos PDF"
                    />
                    {pdfFile && (
                        <div className="text-center mt-4">
                            <button
                                onClick={handleProcessAndChat}
                                disabled={isProcessing || !pdfFile}
                                className="inline-flex items-center bg-sky-500 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
                            >
                                <SparklesIcon/>
                                Procesar y Chatear
                            </button>
                        </div>
                    )}
                    <ErrorDisplay message={fileError} className="mt-4" />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" style={{minHeight: '60vh'}}>
                    <div>
                        <h3 className="text-lg font-semibold mb-2 text-sky-500">Texto Extraído</h3>
                        <textarea 
                            readOnly 
                            value={extractedText} 
                            className="w-full h-full p-3 rounded-md border bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 resize-none font-mono text-sm"
                            aria-label="Texto extraído del documento"
                        />
                    </div>
                    <div className="flex flex-col h-full">
                         <div className="flex justify-between items-center mb-2">
                            <h3 className="text-lg font-semibold text-sky-500">Chat con tu Documento</h3>
                             <div className="flex items-center gap-2">
                                <button onClick={() => setIsShareModalOpen(true)} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" aria-label="Compartir chat">
                                    <ShareIcon />
                                </button>
                                <button onClick={handleClearChat} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" aria-label="Borrar chat">
                                    <TrashIcon />
                                </button>
                            </div>
                        </div>
                        <div ref={chatContainerRef} className="flex-grow overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700">
                            {chatHistory.map((msg, index) => (
                                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-md p-3 rounded-xl whitespace-pre-wrap ${msg.sender === 'user' ? 'bg-sky-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'}`}>
                                        {msg.text}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={userMessage}
                                    onChange={(e) => setUserMessage(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                    placeholder="Haz una pregunta sobre el documento..."
                                    disabled={isProcessing}
                                    className="flex-grow block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 shadow-sm focus:border-sky-500 focus:ring-sky-500 sm:text-sm disabled:opacity-50"
                                />
                                <button onClick={handleSendMessage} disabled={isProcessing || !userMessage.trim()} className="p-3 bg-sky-500 text-white rounded-md hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 transition-colors">
                                    <PaperAirplaneIcon/>
                                </button>
                            </div>
                            <ErrorDisplay message={chatError} className="mt-2" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};