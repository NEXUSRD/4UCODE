
import React from 'react';

interface LoaderProps {
  message: string;
}

export const Loader: React.FC<LoaderProps> = ({ message }) => {
  return (
    <div className="fixed inset-0 bg-black/80 flex flex-col items-center justify-center z-50 backdrop-blur-sm">
      <div className="w-16 h-16 border-4 border-t-transparent border-sky-500 rounded-full animate-spin"></div>
      <p className="mt-4 text-lg text-white font-mono">{message}</p>
    </div>
  );
};
