import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { OptionsPanel } from './components/OptionsPanel';
import { OutputPanel } from './components/OutputPanel';
import { Loader } from './components/Loader';
import { processPdf } from './services/geminiService';
import type { AppState, Options, Progress } from './types';
import { Chatbot } from './components/Chatbot';
import { ImageGenerator } from './components/ImageGenerator';
import { ImageEditor } from './components/ImageEditor';
import { LiveChat } from './components/LiveChat';
import { PdfToJpgConverter } from './components/PdfToJpgConverter';
import { JpgToPdfConverter } from './components/JpgToPdfConverter';

type ActiveTab = 'protector' | 'pdfToJpg' | 'jpgToPdf' | 'chatbot' | 'imageGenerator' | 'imageEditor' | 'liveChat';

const App: React.FC = () => {
  // State for PDF Protector
  const [pdfState, setPdfState] = useState<AppState>({
    file: null,
    isProcessing: false,
    progress: { page: 0, total: 0, status: '' },
    resultUrl: null,
    error: null,
  });

  const [options, setOptions] = useState<Options>({
    quality: 'media',
    watermark: '',
  });

  // General App State
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [activeTab, setActiveTab] = useState<ActiveTab>('protector');

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
  }, [theme]);
  
  // PDF Protector Callbacks
  const handleProgress = useCallback((progress: Progress) => {
    setPdfState(prev => ({ ...prev, progress }));
  }, []);

  const handleProcessPdf = useCallback(async () => {
    if (!pdfState.file) return;

    setPdfState(prev => ({
      ...prev,
      isProcessing: true,
      error: null,
      resultUrl: null,
      progress: { page: 0, total: 0, status: 'Iniciando proceso...' },
    }));

    try {
      const resultUrl = await processPdf(pdfState.file, options, handleProgress);
      setPdfState(prev => ({ ...prev, isProcessing: false, resultUrl }));
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
      setPdfState(prev => ({ ...prev, isProcessing: false, error: `Error: ${errorMessage}` }));
    }
  }, [pdfState.file, options, handleProgress]);

  const handleResetPdf = useCallback(() => {
    if (pdfState.resultUrl) {
      URL.revokeObjectURL(pdfState.resultUrl);
    }
    setPdfState({
      file: null,
      isProcessing: false,
      progress: { page: 0, total: 0, status: '' },
      resultUrl: null,
      error: null,
    });
  }, [pdfState.resultUrl]);
  
  const { isProcessing, progress } = pdfState;
  const loaderMessage = `${progress.status} ${progress.total > 0 ? `(${progress.page}/${progress.total})` : ''}`;

  const TabButton: React.FC<{tabName: ActiveTab; label: string}> = ({ tabName, label }) => {
    const isActive = activeTab === tabName;
    return (
      <button
        onClick={() => setActiveTab(tabName)}
        className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors focus:outline-none whitespace-nowrap ${
          isActive
            ? 'border-b-2 border-sky-500 text-sky-500'
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
        }`}
      >
        {label}
      </button>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'protector':
        return !pdfState.resultUrl ? (
          <div className="space-y-8">
            <FileUpload 
              onFileSelect={(f) => setPdfState(prev => ({ ...prev, file: f }))} 
              file={pdfState.file} 
              disabled={pdfState.isProcessing}
              accept="application/pdf"
              title="1. Sube tu PDF"
              description="Solo archivos PDF"
            />
            {pdfState.file && <OptionsPanel options={options} setOptions={setOptions} disabled={pdfState.isProcessing} />}
            {pdfState.error && <div className="text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 p-3 rounded-md text-sm">{pdfState.error}</div>}
            <div className="text-center">
              <button
                onClick={handleProcessPdf}
                disabled={!pdfState.file || pdfState.isProcessing}
                className="bg-sky-500 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 hover:bg-sky-600 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105"
              >
                Proteger PDF
              </button>
            </div>
          </div>
        ) : (
          <OutputPanel resultUrl={pdfState.resultUrl} onReset={handleResetPdf} fileName={pdfState.file?.name || 'documento'} />
        );
      case 'pdfToJpg':
        return <PdfToJpgConverter />;
      case 'jpgToPdf':
        return <JpgToPdfConverter />;
      case 'chatbot':
        return <Chatbot />;
      case 'imageGenerator':
        return <ImageGenerator />;
      case 'imageEditor':
        return <ImageEditor />;
      case 'liveChat':
        return <LiveChat />;
      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen transition-colors duration-300">
      {isProcessing && <Loader message={loaderMessage} />}
      <Header theme={theme} setTheme={setTheme} />
      <main className="p-4 md:p-8">
        <div className="max-w-6xl mx-auto bg-white dark:bg-black/20 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="border-b border-gray-200 dark:border-gray-700 px-6">
            <nav className="-mb-px flex space-x-2 md:space-x-6 overflow-x-auto">
              <TabButton tabName="protector" label="Proteger PDF" />
              <TabButton tabName="pdfToJpg" label="PDF a JPG" />
              <TabButton tabName="jpgToPdf" label="JPG a PDF" />
              <TabButton tabName="chatbot" label="Chat con Documento" />
              <TabButton tabName="imageGenerator" label="Generador de Imagen" />
              <TabButton tabName="imageEditor" label="Editor de Imagen" />
              <TabButton tabName="liveChat" label="Chat de Voz" />
            </nav>
          </div>
          <div className="p-6 md:p-8">
            {renderContent()}
          </div>
        </div>
        <footer className="text-center mt-8 text-xs text-gray-500 dark:text-gray-400">
          <p>Copyright © 2025 derechos reservados - 4UDEV by ANTHONY</p>
        </footer>
      </main>
    </div>
  );
};

export default App;