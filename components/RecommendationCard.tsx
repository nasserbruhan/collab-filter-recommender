
import React from 'react';
import { Recommendation, ItemMetadata } from '../types';

interface RecommendationCardProps {
  recommendation: Recommendation;
  metadata?: ItemMetadata;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({ recommendation, metadata }) => {
  const percentageScore = Math.round(recommendation.score * 100);

  return (
    <div className="group relative bg-slate-800 rounded-xl overflow-hidden netflix-shadow transition-transform duration-300 hover:scale-105 border border-slate-700">
      <div className="aspect-[2/3] relative">
        <img 
          src={metadata?.imageUrl || `https://picsum.photos/seed/${recommendation.itemId}/400/600`} 
          alt={metadata?.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-90" />
        
        <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded shadow-lg">
          {percentageScore}% Match
        </div>
      </div>
      
      <div className="p-4 absolute bottom-0 left-0 right-0">
        <h4 className="text-lg font-bold truncate leading-tight">{metadata?.title || recommendation.itemId}</h4>
        <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed italic">
          "{recommendation.reason}"
        </p>
        <div className="flex gap-1 mt-3">
          {metadata?.tags?.slice(0, 2).map(tag => (
            <span key={tag} className="text-[10px] bg-slate-700/80 px-2 py-0.5 rounded text-slate-300 uppercase tracking-wider">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
