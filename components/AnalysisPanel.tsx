
import React from 'react';
import type { Options } from '../types';
import { QUALITY_OPTIONS } from '../constants';

interface OptionsPanelProps {
  options: Options;
  setOptions: (options: Options) => void;
  disabled: boolean;
}

export const OptionsPanel: React.FC<OptionsPanelProps> = ({ options, setOptions, disabled }) => {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-sky-500">2. Configura las opciones</h2>
      
      {/* Quality Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Calidad de salida
        </label>
        <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
          {Object.entries(QUALITY_OPTIONS).map(([key, value]) => (
            <button
              key={key}
              onClick={() => setOptions({ ...options, quality: key as Options['quality'] })}
              disabled={disabled}
              className={`w-full rounded-md py-2 text-sm font-medium transition-colors ${
                options.quality === key
                  ? 'bg-sky-500 text-white shadow'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              } ${disabled ? 'cursor-not-allowed' : ''}`}
            >
              {value.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-1">Una mayor calidad resulta en un archivo más grande.</p>
      </div>

      {/* Watermark Input */}
      <div>
        <label htmlFor="watermark" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Marca de agua (opcional)
        </label>
        <div className="mt-1">
          <input
            type="text"
            name="watermark"
            id="watermark"
            value={options.watermark}
            onChange={(e) => setOptions({ ...options, watermark: e.target.value })}
            disabled={disabled}
            className="block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 shadow-sm focus:border-sky-500 focus:ring-sky-500 sm:text-sm disabled:opacity-50"
            placeholder="CONFIDENCIAL"
          />
        </div>
        <p className="text-xs text-gray-500 mt-1">El texto se aplicará en diagonal a cada página.</p>
      </div>
    </div>
  );
};
