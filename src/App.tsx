import { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { GoogleGenAI } from "@google/genai";
import { 
  Upload, 
  FileText, 
  Languages, 
  Loader2, 
  Copy, 
  Check, 
  Trash2, 
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { cn } from './lib/utils';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface TranslationResult {
  originalText: string;
  translatedText: string;
  fileName: string;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
      setResult(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
      'application/pdf': ['.pdf'],
    },
    multiple: false
  });

  const translateDocument = async () => {
    if (!file) return;

    setIsTranslating(true);
    setError(null);

    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
      });
      reader.readAsDataURL(file);
      const base64Data = await base64Promise;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: file.type,
                data: base64Data,
              },
            },
            {
              text: "You are a professional translator. Extract all text from this document regardless of the original language and provide a clear, fluent English translation. Preserve the original structure (headings, bullet points, lists) as much as possible. Output the result in Markdown format.",
            },
          ],
        },
      });

      const translatedText = response.text;
      if (!translatedText) throw new Error("No translation generated");

      setResult({
        originalText: "Extracted from document", // We don't necessarily need the raw original if we just want the translation
        translatedText,
        fileName: file.name
      });
    } catch (err) {
      console.error("Translation error:", err);
      setError("Failed to translate document. Please try again with a clearer file.");
    } finally {
      setIsTranslating(false);
    }
  };

  const copyToClipboard = () => {
    if (result) {
      navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
              <Languages className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Linguist Pro</h1>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-zinc-500 uppercase tracking-widest">
            <span>Professional Translation</span>
            <ChevronRight className="w-3 h-3" />
            <span>English Output</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Translate any document</h2>
                <p className="text-zinc-500 max-w-lg mx-auto">
                  Upload a PDF or image. We'll extract the text and provide a structured English translation instantly.
                </p>
              </div>

              <div className="max-w-2xl mx-auto">
                {!file ? (
                  <div
                    {...getRootProps()}
                    className={cn(
                      "relative group cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-12 text-center",
                      isDragActive 
                        ? "border-zinc-900 bg-zinc-100" 
                        : "border-zinc-200 hover:border-zinc-400 bg-white"
                    )}
                  >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-zinc-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <Upload className="w-8 h-8 text-zinc-400 group-hover:text-zinc-900 transition-colors" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Click to upload or drag and drop</p>
                        <p className="text-xs text-zinc-400">PDF, PNG, JPG, or WebP (up to 10MB)</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <motion.div 
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-zinc-100 flex items-center justify-center">
                          <FileText className="w-6 h-6 text-zinc-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold truncate max-w-[200px]">{file.name}</p>
                          <p className="text-xs text-zinc-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <button 
                        onClick={reset}
                        className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    <button
                      onClick={translateDocument}
                      disabled={isTranslating}
                      className="w-full py-4 bg-zinc-900 text-white rounded-xl font-medium hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                    >
                      {isTranslating ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Analyzing & Translating...
                        </>
                      ) : (
                        <>
                          <Languages className="w-5 h-5" />
                          Translate to English
                        </>
                      )}
                    </button>
                  </motion.div>
                )}

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-600 text-sm"
                  >
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    {error}
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-zinc-500 text-xs font-medium uppercase tracking-widest">
                    <FileText className="w-3 h-3" />
                    <span>{result.fileName}</span>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">Translation Result</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm font-medium hover:bg-zinc-50 transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-green-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Text
                      </>
                    )}
                  </button>
                  <button
                    onClick={reset}
                    className="px-4 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-800 transition-colors"
                  >
                    New Translation
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <div className="p-8 md:p-12">
                  <div className="markdown-body">
                    <Markdown>{result.translatedText}</Markdown>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-8">
                <p className="text-xs text-zinc-400 font-mono uppercase tracking-widest">
                  Processed by Gemini 3 Flash • Professional Grade
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Decoration */}
      <footer className="fixed bottom-0 left-0 right-0 p-8 pointer-events-none opacity-20 hidden lg:block">
        <div className="flex justify-between items-end">
          <div className="font-mono text-[10px] leading-none space-y-1">
            <p>SYSTEM_STATUS: OPERATIONAL</p>
            <p>LATENCY: OPTIMIZED</p>
            <p>ENCODING: UTF-8</p>
          </div>
          <div className="font-mono text-[10px] leading-none text-right space-y-1">
            <p>© 2026 LINGUIST PRO</p>
            <p>ALL RIGHTS RESERVED</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
