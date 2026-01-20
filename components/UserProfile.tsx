
import React, { useState, useMemo } from 'react';
import { Interaction, ItemMetadata } from '../types';

interface UserProfileProps {
  userId: string;
  interactions: Interaction[];
  metadata: ItemMetadata[];
}

type SortOption = 'recent' | 'rating-desc' | 'rating-asc' | 'title-asc' | 'title-desc';

export const UserProfile: React.FC<UserProfileProps> = ({ userId, interactions, metadata }) => {
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set());
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
  const userInteractions = interactions.filter(i => i.userId === userId);
  
  // Calculate preferred categories
  const categoryCounts = userInteractions.reduce((acc, curr) => {
    const item = metadata.find(m => m.itemId === curr.itemId);
    if (item) {
      acc[item.category] = (acc[item.category] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);

  // Sort interactions based on user selection
  const sortedInteractions = useMemo(() => {
    const list = [...userInteractions];
    switch (sortBy) {
      case 'rating-desc':
        return list.sort((a, b) => b.rating - a.rating);
      case 'rating-asc':
        return list.sort((a, b) => a.rating - b.rating);
      case 'title-asc':
        return list.sort((a, b) => {
          const titleA = metadata.find(m => m.itemId === a.itemId)?.title || a.itemId;
          const titleB = metadata.find(m => m.itemId === b.itemId)?.title || b.itemId;
          return titleA.localeCompare(titleB);
        });
      case 'title-desc':
        return list.sort((a, b) => {
          const titleA = metadata.find(m => m.itemId === a.itemId)?.title || a.itemId;
          const titleB = metadata.find(m => m.itemId === b.itemId)?.title || b.itemId;
          return titleB.localeCompare(titleA);
        });
      case 'recent':
      default:
        return list.reverse();
    }
  }, [userInteractions, sortBy, metadata]);

  const toggleWatchlist = (itemId: string) => {
    setWatchlist(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const handleClearWatchlist = () => {
    setWatchlist(new Set());
    setShowClearConfirm(false);
  };

  const watchlistItems = metadata.filter(m => watchlist.has(m.itemId));

  return (
    <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-2xl overflow-hidden transition-all duration-500">
      {/* Profile Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl font-bold border-2 border-slate-700 shadow-inner ring-4 ring-indigo-500/10 transition-transform hover:scale-105">
            {userId}
          </div>
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight">Curator Profile: {userId}</h3>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-[0.1em]">Verified Enthusiast</p>
          </div>
        </div>
        
        {watchlist.size > 0 && (
          <div className="bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full flex items-center gap-2 animate-in fade-in zoom-in">
            <span className="text-indigo-400 text-[10px] font-black uppercase tracking-widest">Watchlist</span>
            <span className="bg-indigo-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold">
              {watchlist.size}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-8">
        {/* Preferred Categories Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Preferred Categories</h4>
            <div className="h-[1px] flex-1 bg-slate-700 mx-4 opacity-50"></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {sortedCategories.length > 0 ? sortedCategories.map(([cat, count]) => (
              <div key={cat} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 flex items-center gap-2 group hover:border-indigo-500/40 transition-all cursor-default">
                <span className="text-xs font-medium text-slate-300 group-hover:text-white">{cat}</span>
                <span className="bg-indigo-900/40 text-indigo-400 text-[10px] px-2 py-0.5 rounded-full font-bold group-hover:bg-indigo-600 group-hover:text-white transition-colors">{count}</span>
              </div>
            )) : (
              <p className="text-xs text-slate-500 italic">No category insights available.</p>
            )}
          </div>
        </section>

        {/* My Watchlist Section (Only visible if not empty) */}
        {watchlist.size > 0 && (
          <section className="animate-in slide-in-from-left-4 fade-in duration-500">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">My Watchlist</h4>
                {showClearConfirm ? (
                  <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-300">
                    <span className="text-[9px] text-rose-400 font-bold uppercase tracking-tighter">Clear All?</span>
                    <button 
                      onClick={handleClearWatchlist}
                      className="text-[9px] font-black text-white bg-rose-600 px-2 py-0.5 rounded hover:bg-rose-500 transition-colors"
                    >
                      YES
                    </button>
                    <button 
                      onClick={() => setShowClearConfirm(false)}
                      className="text-[9px] font-black text-slate-400 hover:text-white transition-colors"
                    >
                      NO
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => setShowClearConfirm(true)}
                    className="text-[9px] font-bold text-slate-500 hover:text-rose-400 uppercase tracking-widest transition-colors flex items-center gap-1"
                  >
                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Clear All
                  </button>
                )}
              </div>
              <div className="h-[1px] flex-1 bg-indigo-500/20 ml-4"></div>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar no-scrollbar">
              {watchlistItems.map(item => (
                <div key={item.itemId} className="flex-shrink-0 w-24 group relative">
                  <div className="aspect-[2/3] rounded-lg overflow-hidden border border-slate-700 bg-slate-900 group-hover:border-indigo-500 transition-all">
                    <img 
                      src={item.imageUrl || `https://picsum.photos/seed/${item.itemId}/200/300`} 
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <button 
                      onClick={() => toggleWatchlist(item.itemId)}
                      className="absolute top-1 right-1 p-1 bg-black/60 rounded-md text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600"
                    >
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-[9px] font-bold text-slate-400 mt-1 truncate">{item.title}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Interacted Items Section */}
        <section>
          <div className="flex items-center justify-between mb-4 gap-2">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Interacted Items</h4>
            <div className="h-[1px] flex-1 bg-slate-700 opacity-50"></div>
            <select 
              className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[10px] text-slate-400 outline-none hover:border-slate-500 transition-colors cursor-pointer"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
            >
              <option value="recent">Recent First</option>
              <option value="rating-desc">Rating: High to Low</option>
              <option value="rating-asc">Rating: Low to High</option>
              <option value="title-asc">Title: A to Z</option>
              <option value="title-desc">Title: Z to A</option>
            </select>
          </div>
          
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {sortedInteractions.length > 0 ? sortedInteractions.map((ui, idx) => {
              const item = metadata.find(m => m.itemId === ui.itemId);
              const isInWatchlist = watchlist.has(ui.itemId);
              
              return (
                <div 
                  key={`${ui.itemId}-${idx}`} 
                  className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-slate-700/50 hover:bg-slate-700/30 transition-all group animate-in fade-in"
                >
                  <div className="flex flex-col min-w-0 pr-4">
                    <span className="text-sm font-bold text-slate-100 group-hover:text-indigo-300 transition-colors truncate">
                      {item?.title || ui.itemId}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono tracking-tighter">ID: {ui.itemId}</span>
                  </div>
                  
                  <div className="flex items-center gap-3 shrink-0">
                    <button 
                      onClick={() => toggleWatchlist(ui.itemId)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all duration-300 ${
                        isInWatchlist 
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20' 
                          : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600 hover:text-slate-300'
                      }`}
                      title={isInWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
                    >
                      <div className="relative w-3.5 h-3.5 flex items-center justify-center">
                        {isInWatchlist ? (
                          <svg className="w-3.5 h-3.5 animate-in zoom-in" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5 animate-in zoom-in" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                          </svg>
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-tight hidden sm:block">
                        {isInWatchlist ? 'Saved' : 'Watch'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                      <span className="text-yellow-500 text-xs font-black">
                        {ui.rating}.0
                      </span>
                      <svg className="w-3 h-3 text-yellow-500 fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                  </div>
                </div>
              );
            }) : (
              <div className="flex flex-col items-center justify-center py-10 opacity-20">
                 <svg className="w-10 h-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                 </svg>
                 <p className="text-xs font-bold uppercase tracking-widest">No Interaction Data</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
