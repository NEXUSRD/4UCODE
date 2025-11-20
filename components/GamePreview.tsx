
import React from 'react';

interface OutputPanelProps {
  resultUrl: string;
  onReset: () => void;
  fileName: string;
}

const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
const RefreshIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l5 5M20 20l-5-5" /></svg>;

export const OutputPanel: React.FC<OutputPanelProps> = ({ resultUrl, onReset, fileName }) => {
  
  const protectedFileName = `${fileName.replace(/\.pdf$/i, '')}_protegido.pdf`;

  return (
    <div className="text-center py-10">
      <h2 className="text-2xl font-semibold mb-4 text-green-500">¡Tu PDF está listo!</h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8">El documento ha sido procesado y protegido con éxito.</p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <a
          href={resultUrl}
          download={protectedFileName}
          className="inline-flex items-center justify-center bg-green-500 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 hover:bg-green-600 transform hover:scale-105 w-full sm:w-auto"
        >
          <DownloadIcon />
          Descargar PDF
        </a>
        <button
          onClick={onReset}
          className="inline-flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold py-3 px-6 rounded-lg transition-colors duration-300 hover:bg-gray-300 dark:hover:bg-gray-600 w-full sm:w-auto"
        >
          <RefreshIcon />
          Procesar otro
        </button>
      </div>
    </div>
  );
};
