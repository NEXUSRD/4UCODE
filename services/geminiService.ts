import { GoogleGenAI, Chat, Modality } from "@google/genai";
import type { Options, Progress, ChatMessage, AspectRatio } from '../types';
import { QUALITY_OPTIONS } from '../constants';
import { fileToBase64 } from "../utils/file";

// Declara los tipos para las librerías cargadas desde el CDN
declare const pdfjsLib: any;
declare const PDFLib: any;

type ProgressCallback = (progress: Progress) => void;

// --- Funciones de Gemini ---
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });


export const processPdf = async (file: File, options: Options, onProgress: ProgressCallback): Promise<string> => {
  const { PDFDocument, rgb, StandardFonts } = PDFLib;
  const arrayBuffer = await file.arrayBuffer();

  const pdfDoc = await pdfjsLib.getDocument(arrayBuffer).promise;
  const newPdfDoc = await PDFDocument.create();
  const totalPages = pdfDoc.numPages;

  const qualityScale = QUALITY_OPTIONS[options.quality].scale;

  for (let i = 1; i <= totalPages; i++) {
    onProgress({ page: i, total: totalPages, status: 'Convirtiendo página' });

    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: qualityScale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport: viewport }).promise;

    const pngImageBytes = await newPdfDoc.embedPng(canvas.toDataURL('image/png'));
    const newPage = newPdfDoc.addPage([viewport.width, viewport.height]);

    newPage.drawImage(pngImageBytes, {
      x: 0,
      y: 0,
      width: viewport.width,
      height: viewport.height,
    });

    if (options.watermark) {
      const helveticaFont = await newPdfDoc.embedFont(StandardFonts.HelveticaBold);
      const textSize = Math.min(viewport.width, viewport.height) / 20;
      const textWidth = helveticaFont.widthOfTextAtSize(options.watermark, textSize);
      const textHeight = helveticaFont.heightAtSize(textSize);
      
      newPage.drawText(options.watermark, {
        x: (viewport.width - textWidth) / 2,
        y: (viewport.height - textHeight) / 2,
        font: helveticaFont,
        size: textSize,
        color: rgb(0, 0, 0),
        opacity: 0.2,
        rotate: PDFLib.degrees(45),
      });
    }
  }

  onProgress({ page: totalPages, total: totalPages, status: 'Finalizando PDF...' });
  const pdfBytes = await newPdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
};

interface PdfToJpgOptions {
  quality: number; // 0 to 1 for JPEG
  scale: number; // rendering scale
}

export const convertPdfToJpg = async (
  file: File,
  options: PdfToJpgOptions,
  onProgress: ProgressCallback,
): Promise<string[]> => {
  const arrayBuffer = await file.arrayBuffer();

  const pdfDoc = await pdfjsLib.getDocument(arrayBuffer).promise;
  const totalPages = pdfDoc.numPages;
  const imageUrls: string[] = [];

  for (let i = 1; i <= totalPages; i++) {
    onProgress({ page: i, total: totalPages, status: 'Convirtiendo página' });

    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: options.scale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
     if (!context) {
      throw new Error('No se pudo obtener el contexto del canvas');
    }
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport: viewport }).promise;

    const jpgUrl = canvas.toDataURL('image/jpeg', options.quality);
    imageUrls.push(jpgUrl);
  }

  onProgress({ page: totalPages, total: totalPages, status: 'Finalizando...' });
  return imageUrls;
};


export const convertJpgsToPdf = async (
  files: File[],
  options: { pageSize: 'A4' | 'Letter'; orientation: 'portrait' | 'landscape'; margin: number },
  onProgress: ProgressCallback,
): Promise<string> => {
  const { PDFDocument, PageSizes } = PDFLib;
  const pdfDoc = await PDFDocument.create();

  const pageDims = options.pageSize === 'A4' ? PageSizes.A4 : PageSizes.Letter;
  const [pageWidth, pageHeight] = options.orientation === 'portrait' ? pageDims : [pageDims[1], pageDims[0]];
  
  const totalFiles = files.length;
  onProgress({ page: 0, total: totalFiles, status: 'Iniciando PDF...' });

  for (let i = 0; i < totalFiles; i++) {
    const file = files[i];
    onProgress({ page: i, total: totalFiles, status: `Procesando imagen ${i + 1}...` });
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const imageBytes = await file.arrayBuffer();

    let image;
    if (file.type === 'image/jpeg') {
        image = await pdfDoc.embedJpg(imageBytes);
    } else if (file.type === 'image/png') {
        image = await pdfDoc.embedPng(imageBytes);
    } else {
        console.warn(`Skipping unsupported file type: ${file.type}`);
        continue;
    }

    const availableWidth = pageWidth - (options.margin * 2);
    const availableHeight = pageHeight - (options.margin * 2);

    const imageDims = image.scale(1);
    const scale = Math.min(availableWidth / imageDims.width, availableHeight / imageDims.height);
    const scaledDims = image.scale(scale);

    page.drawImage(image, {
      x: (pageWidth - scaledDims.width) / 2,
      y: (pageHeight - scaledDims.height) / 2,
      width: scaledDims.width,
      height: scaledDims.height,
    });
  }
  
  onProgress({ page: totalFiles, total: totalFiles, status: 'Guardando PDF...' });
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  onProgress({ page: totalFiles, total: totalFiles, status: 'Completado' });
  return URL.createObjectURL(blob);
};


/**
 * Extracts text from a PDF file using pdf.js.
 */
export const extractTextFromPdf = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
  const totalPages = pdf.numPages;
  const textPromises = [];

  for (let i = 1; i <= totalPages; i++) {
    const pagePromise = pdf.getPage(i).then(page => {
      return page.getTextContent().then(textContent => {
        // `item.str` is the text content.
        return textContent.items.map((item: any) => item.str).join(' ');
      });
    });
    textPromises.push(pagePromise);
  }

  const pageTexts = await Promise.all(textPromises);
  return pageTexts.join('\n\n');
};


/**
 * Extracts text from an image file using Gemini's multimodal capabilities.
 */
export const extractTextFromImage = async (file: File): Promise<string> => {
  const base64Data = await fileToBase64(file);
  const imagePart = {
    inlineData: {
      mimeType: file.type,
      data: base64Data,
    },
  };
  const textPart = {
    text: "Extrae todo el texto de esta imagen de la forma más precisa posible. Si el documento tiene formato, intenta conservarlo con saltos de línea."
  };
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] },
  });

  return response.text;
};


/**
 * Creates a new chat session with Gemini, providing extracted text as context.
 */
export const createChatSession = (documentText: string): Chat => {
  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: `Eres un asistente experto en análisis de documentos. El usuario te ha proporcionado el siguiente texto extraído de un documento. Tu tarea es responder a sus preguntas basándote únicamente en este texto. Si la pregunta no se puede responder con el texto, indícalo amablemente.\n\n--- INICIO DEL DOCUMENTO ---\n${documentText}\n--- FIN DEL DOCUMENTO ---`,
    },
  });
  return chat;
};

/**
 * Summarizes a chat conversation using the Gemini API with Thinking Mode.
 */
export const summarizeConversation = async (chatHistory: ChatMessage[]): Promise<string> => {
  const formattedHistory = chatHistory
    .map(msg => `${msg.sender === 'user' ? 'Usuario' : 'Asistente'}: ${msg.text}`)
    .join('\n');

  const prompt = `Por favor, resume la siguiente conversación entre un usuario y un asistente sobre un documento. El resumen debe ser conciso y capturar las preguntas clave y las respuestas más importantes. El resumen debe estar en español.\n\n--- CONVERSACIÓN ---\n${formattedHistory}\n--- FIN DE LA CONVERSACIÓN ---`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 32768 }
    }
  });

  return response.text;
};

/**
 * Generates an image using Imagen 4.
 */
export const generateImage = async (prompt: string, aspectRatio: AspectRatio): Promise<string> => {
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: aspectRatio,
        },
    });

    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;
};


/**
 * Edits an image using a text prompt.
 */
export const editImage = async (baseImageFile: File, prompt: string): Promise<string> => {
    const base64Data = await fileToBase64(baseImageFile);
    const imagePart = {
        inlineData: {
            data: base64Data,
            mimeType: baseImageFile.type,
        },
    };
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:image/png;base64,${base64ImageBytes}`;
        }
    }

    throw new Error("No se pudo generar la imagen editada.");
};