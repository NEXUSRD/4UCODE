
export interface Progress {
  page: number;
  total: number;
  status: string;
}

export interface AppState {
  file: File | null;
  isProcessing: boolean;
  progress: Progress;
  resultUrl: string | null;
  error: string | null;
}

export interface Options {
  quality: 'baja' | 'media' | 'alta';
  watermark: string;
}

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
}

export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4";
