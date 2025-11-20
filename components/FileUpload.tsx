import React, { useState, useCallback } from 'react';

interface FileUploadProps {
  onFileSelect: (file: File | null) => void;
  file: File | null;
  disabled: boolean;
  accept?: string;
  title: string;
  description: string;
}

const UploadIcon = () => <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>;

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, file, disabled, accept, title, description }) => {
  const [isDragging, setIsDragging] = useState(false);
  const uniqueId = React.useId();

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      if (!accept || (accept.includes(e.dataTransfer.files[0].type)) || accept.includes(e.dataTransfer.files[0].type.split('/')[0] + '/*')) {
        onFileSelect(e.dataTransfer.files[0]);
      } else {
        alert(`Por favor, sube un archivo de tipo: ${accept}`);
      }
    }
  }, [onFileSelect, accept]);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
       onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div>
       <h2 className="text-xl font-semibold mb-4 text-sky-500">{title}</h2>
      <label
        htmlFor={uniqueId}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-md transition-colors ${isDragging ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/50' : 'border-gray-300 dark:border-gray-600'} ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      >
        <div className="space-y-1 text-center">
          <UploadIcon />
          <div className="flex text-sm text-gray-600 dark:text-gray-400">
            <p className="pl-1 truncate max-w-xs">
              {file ? file.name : 'Arrastra y suelta un archivo o haz clic para seleccionar'}
            </p>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-500">{description}</p>
        </div>
        <input id={uniqueId} name="file-upload" type="file" className="sr-only" accept={accept} onChange={handleFileChange} disabled={disabled} />
      </label>
    </div>
  );
};
