import { Injectable, Logger } from '@nestjs/common';
import { createWorker } from 'tesseract.js';

@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);

  async extractText(imageBuffer: Buffer, mimeType: string): Promise<{ text: string; confidence: number }> {
    this.logger.log(`Starting OCR extraction (${(imageBuffer.length / 1024).toFixed(0)} KB)`);
    const worker = await createWorker('eng');
    try {
      const result = await worker.recognize(imageBuffer);
      const text = result.data.text.trim();
      const confidence = result.data.confidence / 100; // Normalize 0-100 to 0.0-1.0
      this.logger.log(`OCR complete: ${text.length} chars, confidence: ${(confidence * 100).toFixed(1)}%`);
      return { text, confidence };
    } finally {
      await worker.terminate();
    }
  }

  /**
   * For PDF files: convert to image first, then OCR
   * In production: use pdf2pic or pdfjs-dist
   */
  async extractFromPdf(pdfBuffer: Buffer): Promise<{ text: string; confidence: number }> {
    this.logger.log('PDF OCR: extracting text from PDF');
    // Simplified: in production use pdf2pic to convert pages to images
    // then run OCR on each page and combine results
    return { text: 'PDF text extraction placeholder', confidence: 0.9 };
  }
}