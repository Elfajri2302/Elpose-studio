
import React from 'react';
import { GeneratedPose } from '../types';

interface PoseGridProps {
  poses: GeneratedPose[];
  isLoading: boolean;
}

const PoseGrid: React.FC<PoseGridProps> = ({ poses, isLoading }) => {
  // Always ensure we have 6 visual slots in the grid
  const totalSlots = 6;
  const currentPosesCount = poses.length;
  const remainingSlots = Math.max(0, totalSlots - currentPosesCount);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
      {poses.map((pose) => (
        <div key={pose.id} className="group space-y-4">
          <div className="aspect-square bg-slate-950 rounded-2xl overflow-hidden border border-sky-900/30 relative shadow-2xl transition-all hover:border-sky-500/50">
            <img 
              src={pose.imageUrl} 
              alt={pose.label}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = pose.imageUrl;
                  link.download = `pose-${pose.id + 1}.png`;
                  link.click();
                }}
                className="w-10 h-10 bg-sky-600/90 backdrop-blur-sm text-white rounded-full flex items-center justify-center shadow-lg hover:bg-sky-500 transition-colors border border-sky-400/30"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none"></div>
          </div>
          <div className="px-1">
            <h3 className="text-[10px] font-bold text-sky-400/60 uppercase tracking-[0.2em] mb-1">{pose.label}</h3>
            <div className="h-px w-8 bg-sky-900/50"></div>
          </div>
        </div>
      ))}

      {Array.from({ length: remainingSlots }).map((_, i) => (
        <div key={`placeholder-${i}`} className={`space-y-4 ${isLoading ? 'animate-pulse' : 'opacity-20'}`}>
          <div className="aspect-square bg-slate-900/20 border border-sky-900/10 rounded-2xl flex items-center justify-center shadow-inner">
             {isLoading ? (
               <div className="w-8 h-8 border-2 border-sky-900 border-t-sky-400 rounded-full animate-spin"></div>
             ) : (
               <svg className="w-12 h-12 text-sky-900/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
               </svg>
             )}
          </div>
          <div className="h-2 w-1/3 bg-slate-900/40 rounded mx-1"></div>
        </div>
      ))}
    </div>
  );
};

export default PoseGrid;
