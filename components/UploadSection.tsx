
import React from 'react';

interface UploadSectionProps {
  onUpload: (img: string) => void;
  preview: string | null;
}

const UploadSection: React.FC<UploadSectionProps> = ({ onUpload, preview }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="relative group max-w-2xl mx-auto">
      <div className={`
        relative overflow-hidden transition-all duration-500 border rounded-3xl
        ${preview ? 'border-sky-900/30 bg-slate-950 p-4 shadow-inner' : 'border-dashed border-sky-900/50 bg-slate-950/50 hover:bg-slate-900/50 hover:border-sky-400/50 aspect-[16/9] flex items-center justify-center cursor-pointer'}
      `}>
        {!preview && (
          <>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="text-center p-8">
              <div className="w-12 h-12 bg-sky-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-105 transition-transform shadow-lg shadow-sky-600/20">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-100 mb-1">Upload Reference</h3>
              <p className="text-sky-400/40 text-[10px] font-bold uppercase tracking-[0.2em]">Select product image</p>
            </div>
          </>
        )}
        
        {preview && (
          <div className="relative aspect-square sm:aspect-auto max-h-[400px] flex items-center justify-center bg-slate-950 rounded-2xl">
            <img 
              src={preview} 
              alt="Preview" 
              className="max-h-full max-w-full object-contain"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadSection;
