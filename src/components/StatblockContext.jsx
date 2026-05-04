import React, { createContext, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Search, Plus, Skull, Shield, Zap, Info, ScrollText } from 'lucide-react';

const StatblockContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useStatblock = () => useContext(StatblockContext);

export const StatblockProvider = ({ children }) => {
  const [selectedMonster, setSelectedMonster] = useState(null);

  const openStatblock = (monster) => {
    // Determine if it's already a full monster statblock or just an entity ID/name
    // If it's an entity, we might need to look it up in bestiary data if we don't have the full stats
    setSelectedMonster(monster);
  };

  const closeStatblock = () => {
    setSelectedMonster(null);
  };

  return (
    <StatblockContext.Provider value={{ openStatblock, closeStatblock }}>
      {children}
      <AnimatePresence>
        {selectedMonster && selectedMonster.stats && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-[200] w-96 max-h-[80vh] flex flex-col glass-dark border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gradient-to-br from-transparent to-indigo-500/10">
              <button 
                onClick={closeStatblock}
                className="absolute top-4 right-4 p-1.5 hover:bg-white/10 rounded-full transition-colors z-10"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>

              <div>
                <h2 className="text-2xl font-black text-slate-100 mb-1 italic tracking-tight pr-6">{selectedMonster.name}</h2>
                <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px] mb-6">
                  {selectedMonster.size} {selectedMonster.type}, {selectedMonster.alignment}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-6">
                <div className="bg-black/30 p-3 rounded-2xl border border-white/5 flex flex-col items-center">
                  <Shield className="w-4 h-4 text-indigo-400 mb-1" />
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter">AC</span>
                  <span className="text-lg font-mono font-bold text-slate-100">{selectedMonster.ac}</span>
                </div>
                <div className="bg-black/30 p-3 rounded-2xl border border-white/5 flex flex-col items-center">
                  <Skull className="w-4 h-4 text-rose-400 mb-1" />
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter">HP</span>
                  <span className="text-lg font-mono font-bold text-slate-100">{selectedMonster.hp}</span>
                </div>
                <div className="bg-black/30 p-3 rounded-2xl border border-white/5 flex flex-col items-center">
                  <Zap className="w-4 h-4 text-emerald-400 mb-1" />
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter">Speed</span>
                  <span className="text-[10px] flex-1 flex items-center font-bold text-slate-100 text-center leading-tight mt-1">{selectedMonster.speed}</span>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-6 gap-1 mb-6 bg-black/30 p-3 rounded-2xl border border-white/5">
                {Object.entries(selectedMonster.stats).map(([stat, val]) => (
                  <div key={stat} className="flex flex-col items-center">
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{stat}</span>
                    <span className="text-sm font-bold text-slate-100">{val}</span>
                    <span className="text-[9px] text-slate-400 font-mono">({Math.floor((val-10)/2) >= 0 ? '+' : ''}{Math.floor((val-10)/2)})</span>
                  </div>
                ))}
              </div>

              {/* Traits & Actions */}
              <div className="space-y-5">
                {selectedMonster.traits?.length > 0 && (
                  <div>
                    <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-2 flex items-center gap-2">
                       Traits
                    </h3>
                    <div className="space-y-2">
                      {selectedMonster.traits.map(trait => (
                        <div key={trait.name} className="text-xs text-slate-400 leading-relaxed">
                          <span className="font-bold text-slate-100 italic mr-1">{trait.name}.</span>
                          {trait.description}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedMonster.actions?.length > 0 && (
                  <div>
                    <h3 className="text-[10px] font-black text-rose-400 uppercase tracking-[0.3em] mb-2 flex items-center gap-2">
                       Actions
                    </h3>
                    <div className="space-y-2">
                      {selectedMonster.actions.map(action => (
                        <div key={action.name} className="text-xs text-slate-400 leading-relaxed">
                          <span className="font-bold text-slate-100 italic mr-1">{action.name}.</span>
                          {action.description}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedMonster.legendaryActions?.length > 0 && (
                  <div>
                    <h3 className="text-[10px] font-black text-amber-400 uppercase tracking-[0.3em] mb-2 flex items-center gap-2">
                       Legendaries
                    </h3>
                    <div className="space-y-2">
                      {selectedMonster.legendaryActions.map(action => (
                        <div key={action.name} className="text-xs text-slate-400 leading-relaxed">
                          <span className="font-bold text-slate-100 italic mr-1">{action.name}.</span>
                          {action.description}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </StatblockContext.Provider>
  );
};
