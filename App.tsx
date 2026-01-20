
import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { AppStatus, GeneratedPose } from './types';
import Header from './components/Header';
import PoseGrid from './components/PoseGrid';
import UploadSection from './components/UploadSection';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [descLoading, setDescLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [productDescription, setProductDescription] = useState<string>('');
  const [optionalTheme, setOptionalTheme] = useState<string>('');
  const [poses, setPoses] = useState<GeneratedPose[]>([]);

  // Utility for exponential backoff retries
  const withRetry = async (fn: () => Promise<any>, maxRetries = 3, initialDelay = 2000) => {
    let delay = initialDelay;
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error: any) {
        const isRateLimit = error?.message?.includes('429') || error?.status === 429 || error?.message?.includes('RESOURCE_EXHAUSTED');
        if (isRateLimit && i < maxRetries - 1) {
          console.warn(`Rate limit hit. Retrying in ${delay}ms... (Attempt ${i + 1}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // Exponential backoff
          continue;
        }
        throw error;
      }
    }
  };

  const generateDescription = async () => {
    if (!sourceImage) return;
    setDescLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const base64Data = sourceImage.split(',')[1];
      const mimeType = sourceImage.split(';')[0].split(':')[1];
      
      const response = await withRetry(() => ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType } },
            { text: "Analyze this product image. Describe only what is visually present (shape, colors, branding, text, packaging). Identify if it is a food item or a physical object. Do not invent features. Keep it factual and neutral." }
          ]
        }
      }));
      setProductDescription(response.text || '');
    } catch (error: any) {
      console.error("Description error:", error);
      setErrorMessage("Description generation failed. Rate limit may have been exceeded.");
    } finally {
      setDescLoading(false);
    }
  };

  const generatePoses = async () => {
    if (!sourceImage) return;

    setStatus(AppStatus.LOADING);
    setErrorMessage(null);
    setPoses([]);
    const newPoses: GeneratedPose[] = [];

    const poseLabels = [
      "Front eye-level view, centered composition (In-package)",
      "45-degree high-angle view, dynamic (In-package)",
      "Product content outside packaging (Out-of-package)",
      "Top-down flat lay with product and package",
      "Lifestyle preparation shot (Slicing/Serving)",
      "Premium hero shot with soft studio lighting"
    ];

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const base64Data = sourceImage.split(',')[1];
      const mimeType = sourceImage.split(';')[0].split(':')[1];

      for (let i = 0; i < poseLabels.length; i++) {
        const prompt = `
          IMAGE GENERATION TASK: Advanced E-commerce Product Photography.
          
          PRODUCT REFERENCE: ${productDescription}
          THEME: ${optionalTheme || 'Professional studio setting, minimalist background'}
          POSE CATEGORY: ${poseLabels[i]}

          [SYSTEM: PRODUCT LOCK ENABLED]
          - The product and packaging are SACRED. Do NOT modify, warp, or stylize.
          - PIXEL-IDENTICAL BRANDING: Text, logos, fonts, and colors must be 100% exact.
          - EDGE FIDELITY: Sharp, clean outlines. No melting or distortion.
          
          [SYSTEM: REAL-WORLD SCALE & PHYSICS]
          - SCALE LOCK: The product must maintain realistic proportions relative to props (knives, boards, hands).
          - SURFACE INTERACTION: Product must rest FIRMLY on a surface (marble, wood, stone). No floating.
          - CONTACT SHADOWS: Mandatory dark contact shadows where the product touches the surface.
          - LIGHTING CONSISTENCY: Shadow direction must perfectly match the light source.
          
          [SYSTEM: COMPOSITION LOCK]
          - FORMAT: 1:1 Square Aspect Ratio.
          - POSITION: Product centered or in lower/upper third, fully visible, NO CROPPING.
          - PERSPECTIVE: The world adapts to the product; the product shape stays constant.
          
          PHOTOGRAPHY STANDARD:
          - High-end commercial grade.
          - Realistic textures, subtle reflections.
          - Sharp focus on branding.
          - No surrealism, no fantasy lighting.
        `;

        const response = await withRetry(() => ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              { inlineData: { data: base64Data, mimeType } },
              { text: prompt }
            ]
          },
          config: {
            imageConfig: {
              aspectRatio: "1:1"
            }
          }
        }), 3, 3000); // More aggressive backoff for image gen

        let generatedUrl = "";
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            generatedUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }

        if (generatedUrl) {
          newPoses.push({
            id: i,
            label: poseLabels[i],
            imageUrl: generatedUrl,
            prompt
          });
          setPoses([...newPoses]);
        }

        // Small cooling delay between consecutive image requests to avoid bursts
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      setStatus(AppStatus.SUCCESS);
    } catch (error: any) {
      console.error(error);
      const isQuota = error?.message?.includes('quota') || error?.status === 429;
      setErrorMessage(isQuota ? "API Quota exceeded. Please try again in a few minutes." : (error.message || "Failed to generate poses."));
      setStatus(AppStatus.ERROR);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-sky-900 selection:text-sky-100">
      <div className="max-w-4xl mx-auto px-4 py-12 lg:py-20">
        <Header />
        
        <div className="space-y-12">
          {/* Section 1: Upload */}
          <section className="bg-slate-900/40 p-8 rounded-3xl border border-sky-900/20 shadow-2xl glow-border">
            <UploadSection onUpload={(img) => { setSourceImage(img); setPoses([]); }} preview={sourceImage} />
            <div className="flex justify-center mt-4 h-6">
              {sourceImage && (
                <button 
                  onClick={() => { setSourceImage(null); setPoses([]); setProductDescription(''); }}
                  className="text-xs text-slate-500 hover:text-red-400 transition-colors uppercase tracking-widest font-bold"
                >
                  Remove Image
                </button>
              )}
            </div>
          </section>

          {/* Section 2: Description */}
          <section className="bg-slate-900/40 p-8 rounded-3xl border border-sky-900/20 shadow-2xl glow-border space-y-4">
            <div className="flex flex-col">
              <label className={`text-xs font-bold uppercase tracking-[0.2em] mb-3 transition-colors ${sourceImage ? 'text-sky-400' : 'text-slate-600'}`}>
                Auto-generated Description (Editable)
              </label>
              <textarea
                disabled={!sourceImage}
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                className={`w-full bg-slate-950 border border-sky-900/30 rounded-xl p-4 text-sm focus:outline-none transition-all min-h-[140px] resize-none glow-focus ${!sourceImage ? 'opacity-40 cursor-not-allowed text-slate-500' : 'text-slate-200'}`}
                placeholder={sourceImage ? "Describe your product details here..." : "Upload an image to generate a product description automatically."}
              />
            </div>
            <button 
              onClick={generateDescription}
              disabled={!sourceImage || descLoading}
              className={`w-full sm:w-auto px-6 py-2.5 border text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 uppercase tracking-widest ${!sourceImage || descLoading ? 'border-slate-800 text-slate-600 cursor-not-allowed' : 'border-sky-900/40 text-sky-300 hover:bg-sky-900/20 hover:border-sky-700'}`}
            >
              {descLoading ? (
                 <span className="flex items-center gap-2">
                   <div className="w-3 h-3 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
                   Analyzing...
                 </span>
              ) : "Generate Description with AI"}
            </button>
          </section>

          {/* Section 3: Optional Theme */}
          <section className="bg-slate-900/40 p-8 rounded-3xl border border-sky-900/20 shadow-2xl glow-border space-y-4">
            <div className="flex flex-col">
              <div className="flex justify-between items-center mb-3">
                <label className={`text-xs font-bold uppercase tracking-[0.2em] transition-colors ${sourceImage ? 'text-sky-400' : 'text-slate-600'}`}>
                  Optional Theme (Supports Indonesian/English)
                </label>
                <span className="text-[10px] text-slate-600 uppercase tracking-widest">Environment & Props</span>
              </div>
              <input
                disabled={!sourceImage}
                type="text"
                value={optionalTheme}
                onChange={(e) => setOptionalTheme(e.target.value)}
                className={`w-full bg-slate-950 border border-sky-900/30 rounded-xl px-4 py-3.5 text-sm focus:outline-none transition-all glow-focus ${!sourceImage ? 'opacity-40 cursor-not-allowed text-slate-500' : 'text-slate-200'}`}
                placeholder="Ex: Latar belakang putih bersih, minimalis, pencahayaan lembut"
              />
            </div>
          </section>

          {/* Section 4: Generate Button */}
          <section className="flex flex-col items-center py-6">
            <button
              onClick={generatePoses}
              disabled={!sourceImage || status === AppStatus.LOADING}
              className={`w-full max-sm:px-8 py-5 rounded-full font-black text-sm uppercase tracking-[0.2em] transition-all shadow-xl shadow-sky-900/10 sm:min-w-[320px] ${
                !sourceImage || status === AppStatus.LOADING 
                ? 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700' 
                : 'bg-sky-600 text-white hover:bg-sky-500 hover:scale-[1.02] active:scale-[0.98] border border-sky-400/30 shadow-sky-500/20'
              }`}
            >
              {status === AppStatus.LOADING ? `Generating Pose ${poses.length + 1}/6...` : "Generate 6 Poses"}
            </button>
            {status === AppStatus.ERROR && (
              <div className="mt-4 p-4 bg-red-900/20 border border-red-500/50 rounded-xl text-center">
                <p className="text-xs text-red-400 font-medium tracking-wide">{errorMessage}</p>
                <button 
                  onClick={generatePoses}
                  className="mt-2 text-[10px] text-red-300 underline uppercase tracking-widest font-bold"
                >
                  Try Again
                </button>
              </div>
            )}
          </section>

          {/* Section 5: Result Grid */}
          <section className="pt-12 border-t border-sky-900/20">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xs font-bold text-sky-400/60 uppercase tracking-[0.3em]">AI Studio Gallery</h2>
              {status === AppStatus.LOADING && (
                <div className="flex items-center gap-3 text-sky-400/40 text-[10px] font-bold uppercase tracking-widest animate-pulse">
                  <div className="w-1.5 h-1.5 bg-sky-400 rounded-full"></div>
                  Production Active
                </div>
              )}
            </div>
            <PoseGrid poses={poses} isLoading={status === AppStatus.LOADING} />
          </section>
        </div>
      </div>
    </div>
  );
};

export default App;
