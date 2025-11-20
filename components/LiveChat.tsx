import React, { useState, useRef, useCallback, useEffect } from 'react';
// FIX: `LiveSession` is not an exported member of '@google/genai'. It has been removed.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Loader } from './Loader';

const MicIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" /><path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.75 6.75 0 11-13.5 0v-1.5A.75.75 0 016 10.5z" /></svg>;
const StopIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3 3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" /></svg>;
const CopyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" /></svg>;
const CheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-green-500"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>;


// --- Audio Helper Functions (as per @google/genai guidelines) ---
function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
// --- End Audio Helper Functions ---

export const LiveChat: React.FC = () => {
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [statusText, setStatusText] = useState('Haz clic para iniciar la conversación');
    const [error, setError] = useState<string | null>(null);
    const [transcript, setTranscript] = useState<{ user: string, ai: string, isFinal: boolean }[]>([]);
    const [copySuccess, setCopySuccess] = useState(false);

    // FIX: Replaced `LiveSession` with `any` as it's not an exported type.
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef(new Set<AudioBufferSourceNode>());

    const cleanup = useCallback(async () => {
        setIsLoading(true);
        setStatusText("Finalizando sesión...");
    
        if (sessionPromiseRef.current) {
            try {
                const session = await sessionPromiseRef.current;
                session.close();
            } catch (e) {
                console.warn("Error closing session:", e);
            }
        }
    
        streamRef.current?.getTracks().forEach(track => track.stop());
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
        }
        inputAudioContextRef.current?.close().catch(console.warn);
        outputAudioContextRef.current?.close().catch(console.warn);
    
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        
        sessionPromiseRef.current = null;
        inputAudioContextRef.current = null;
        outputAudioContextRef.current = null;
        streamRef.current = null;
        scriptProcessorRef.current = null;
        nextStartTimeRef.current = 0;
    
        setIsSessionActive(false);
        setIsLoading(false);
        setStatusText('Haz clic para iniciar la conversación');
    }, []);

    useEffect(() => {
        return () => {
          if (isSessionActive) {
            cleanup();
          }
        };
    }, [isSessionActive, cleanup]);


    const startConversation = async () => {
        setIsLoading(true);
        setStatusText("Inicializando...");
        setError(null);
        setTranscript([]);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            let currentInputTranscription = '';
            let currentOutputTranscription = '';

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setIsLoading(false);
                        setIsSessionActive(true);
                        setStatusText("Escuchando... Habla ahora.");
                        
                        const source = inputAudioContextRef.current!.createMediaStreamSource(streamRef.current!);
                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob: Blob = {
                                data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // Handle Transcription
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            currentInputTranscription += text;
                             setTranscript(prev => {
                                const last = prev[prev.length - 1];
                                if (last && !last.isFinal) {
                                    return [...prev.slice(0, -1), { ...last, user: currentInputTranscription }];
                                }
                                return [...prev, { user: currentInputTranscription, ai: '', isFinal: false }];
                            });
                        }
                        if (message.serverContent?.outputTranscription) {
                            const text = message.serverContent.outputTranscription.text;
                            currentOutputTranscription += text;
                             setTranscript(prev => {
                                const last = prev[prev.length - 1];
                                if(last) {
                                  return [...prev.slice(0, -1), { ...last, ai: currentOutputTranscription }];
                                }
                                return prev;
                            });
                        }

                        if(message.serverContent?.turnComplete) {
                            const finalUserInput = currentInputTranscription;
                            const finalModelOutput = currentOutputTranscription;
                            setTranscript(prev => {
                                const last = prev[prev.length - 1];
                                if (last) {
                                  return [...prev.slice(0, -1), { user: finalUserInput, ai: finalModelOutput, isFinal: true }];
                                }
                                return prev;
                            });
                            currentInputTranscription = '';
                            currentOutputTranscription = '';
                        }
                        
                        // Handle Audio Output
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            const outputCtx = outputAudioContextRef.current;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                            const source = outputCtx.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputCtx.destination);
                            source.addEventListener('ended', () => audioSourcesRef.current.delete(source));
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            audioSourcesRef.current.add(source);
                        }
                        if (message.serverContent?.interrupted) {
                            audioSourcesRef.current.forEach(source => source.stop());
                            audioSourcesRef.current.clear();
                            nextStartTimeRef.current = 0;
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session Error:', e);
                        setError(`Error de sesión: ${e.message}. La sesión se cerrará.`);
                        cleanup();
                    },
                    onclose: (e: CloseEvent) => {
                        console.log('Session Closed');
                        cleanup();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
            setError(`Error al iniciar: ${errorMessage}. Asegúrate de permitir el acceso al micrófono.`);
            setIsLoading(false);
        }
    };
    
    const handleCopyTranscript = useCallback(() => {
        if (transcript.length === 0) return;
    
        const formattedTranscript = transcript
            .map(turn => {
                let text = '';
                if(turn.user) text += `Tú: ${turn.user}\n`;
                if(turn.ai) text += `IA: ${turn.ai}`;
                return text;
            })
            .join('\n\n---\n\n');
        
        navigator.clipboard.writeText(formattedTranscript).then(() => {
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        });
    }, [transcript]);

    return (
        <div className="space-y-6 flex flex-col items-center text-center">
            {isLoading && <Loader message={statusText} />}
            <h2 className="text-2xl font-semibold text-sky-500">Chat de Voz con IA (Live API)</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-prose">
                Mantén una conversación fluida y en tiempo real con Gemini. Simplemente presiona el botón para comenzar a hablar.
            </p>

            <div className="w-40 h-40 rounded-full flex items-center justify-center transition-all duration-300"
                style={{ background: isSessionActive ? 'radial-gradient(circle, rgba(3,192,255,0.3) 0%, rgba(14,165,233,0) 70%)' : 'transparent' }}
            >
                <button
                    onClick={isSessionActive ? cleanup : startConversation}
                    disabled={isLoading}
                    className={`w-28 h-28 rounded-full flex items-center justify-center text-white transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed
                    ${isSessionActive ? 'bg-red-500 hover:bg-red-600' : 'bg-sky-500 hover:bg-sky-600'}`}
                    aria-label={isSessionActive ? 'Detener conversación' : 'Iniciar conversación'}
                >
                    {isSessionActive ? <StopIcon /> : <MicIcon />}
                </button>
            </div>
            
            <p className={`font-mono text-lg transition-opacity duration-300 ${isSessionActive ? 'animate-pulse text-green-500' : ''}`}>
                {statusText}
            </p>

            {error && <div className="text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm">{error}</div>}

            <div className="w-full max-w-3xl text-left bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 h-80 flex flex-col space-y-4">
                <div className="flex justify-between items-center border-b pb-2 dark:border-gray-600 flex-shrink-0">
                    <h3 className="font-semibold text-sky-500">Transcripción en Vivo</h3>
                    <button 
                        onClick={handleCopyTranscript} 
                        disabled={transcript.length === 0 || copySuccess}
                        className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Copiar transcripción"
                        title="Copiar transcripción"
                    >
                        {copySuccess ? <CheckIcon /> : <CopyIcon />}
                    </button>
                </div>
                <div className="overflow-y-auto flex-grow">
                    {transcript.length === 0 && <p className="text-gray-500 italic">La transcripción aparecerá aquí...</p>}
                    {transcript.map((turn, index) => (
                        <div key={index} className={`p-3 rounded-lg ${turn.isFinal ? '' : 'opacity-70'}`}>
                            {turn.user && <p><strong className="text-sky-600 dark:text-sky-400">Tú:</strong> {turn.user}</p>}
                            {turn.ai && <p><strong className="text-violet-600 dark:text-violet-400">IA:</strong> {turn.ai}</p>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};