
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Interaction, ItemMetadata, Recommendation, SummaryInsights } from './types';
import { INITIAL_INTERACTIONS, INITIAL_METADATA } from './constants';
import { generateRecommendations } from './services/recommendationService';
import { DataTable } from './components/DataTable';
import { RecommendationCard } from './components/RecommendationCard';
import { UserProfile } from './components/UserProfile';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { GoogleGenAI, Type, Modality } from "@google/genai";

const App: React.FC = () => {
  // --- RECOMMENDATION STATE ---
  const [interactions, setInteractions] = useState<Interaction[]>(INITIAL_INTERACTIONS);
  const [metadata] = useState<ItemMetadata[]>(INITIAL_METADATA);
  const [selectedUserId, setSelectedUserId] = useState<string>('U1');
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [summary, setSummary] = useState<SummaryInsights | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'lab'>('dashboard');

  // --- AI LAB STATE ---
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState<any>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [labMode, setLabMode] = useState<'chat' | 'image' | 'video' | 'search' | 'maps' | 'analyze'>('chat');
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [imageConfig, setImageConfig] = useState({ aspectRatio: '1:1', size: '1K' });
  const [videoConfig, setVideoConfig] = useState({ aspectRatio: '16:9' });
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [groundingLinks, setGroundingLinks] = useState<{web?: {uri: string, title: string}, maps?: {uri: string, title: string}}[]>([]);
  
  // Audio state
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // --- CORE RECS LOGIC ---
  const fetchRecommendations = useCallback(async () => {
    if (!process.env.API_KEY) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await generateRecommendations(interactions, metadata, selectedUserId);
      setRecommendations(result.recommendations);
      setSummary(result.summary);
    } catch (err: any) {
      console.error(err);
      setError("Analysis Engine Offline.");
    } finally {
      setIsLoading(false);
    }
  }, [interactions, metadata, selectedUserId]);

  useEffect(() => {
    fetchRecommendations();
  }, [selectedUserId, fetchRecommendations]);

  // --- AI LAB LOGIC ---
  
  // 1. Thinking Chatbot (gemini-3-pro-preview)
  const handleChat = async () => {
    if (!aiPrompt.trim()) return;
    const userMsg = aiPrompt;
    setChatMessages(prev => [...prev, {role: 'user', text: userMsg}]);
    setAiPrompt('');
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: userMsg,
        config: {
          thinkingConfig: { thinkingBudget: 32768 }
        }
      });
      setChatMessages(prev => [...prev, {role: 'model', text: response.text || ''}]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiLoading(false);
    }
  };

  // 2. Image Generation (gemini-3-pro-image-preview)
  const handleImageGen = async () => {
    setIsAiLoading(true);
    setAiResult(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: aiPrompt }] },
        config: {
          imageConfig: {
            aspectRatio: imageConfig.aspectRatio as any,
            imageSize: imageConfig.size as any
          }
        }
      });
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          setAiResult(`data:image/png;base64,${part.inlineData.data}`);
        }
      }
    } catch (e) { console.error(e); } finally { setIsAiLoading(false); }
  };

  // 3. Video Generation (veo-3.1-fast-generate-preview)
  const handleVideoGen = async () => {
    if (!window.aistudio.hasSelectedApiKey()) {
      await window.aistudio.openSelectKey();
    }
    setIsAiLoading(true);
    setAiResult(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let op = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: aiPrompt,
        image: uploadedImage ? {
          imageBytes: uploadedImage.split(',')[1],
          mimeType: 'image/png'
        } : undefined,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: videoConfig.aspectRatio as any
        }
      });
      while (!op.done) {
        await new Promise(r => setTimeout(r, 5000));
        op = await ai.operations.getVideosOperation({ operation: op });
      }
      const downloadLink = op.response?.generatedVideos?.[0]?.video?.uri;
      const res = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
      const blob = await res.blob();
      setAiResult(URL.createObjectURL(blob));
    } catch (e) { console.error(e); } finally { setIsAiLoading(false); }
  };

  // 4. Search Grounding (gemini-3-flash-preview)
  const handleSearch = async () => {
    setIsAiLoading(true);
    setGroundingLinks([]);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: aiPrompt,
        config: { tools: [{ googleSearch: {} }] }
      });
      setAiResult(response.text);
      if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        setGroundingLinks(response.candidates[0].groundingMetadata.groundingChunks);
      }
    } catch (e) { console.error(e); } finally { setIsAiLoading(false); }
  };

  // 5. Maps Grounding (gemini-2.5-flash)
  const handleMaps = async () => {
    setIsAiLoading(true);
    setGroundingLinks([]);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: aiPrompt,
        config: { tools: [{ googleMaps: {} }] }
      });
      setAiResult(response.text);
      if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        setGroundingLinks(response.candidates[0].groundingMetadata.groundingChunks);
      }
    } catch (e) { console.error(e); } finally { setIsAiLoading(false); }
  };

  // 6. Multimodal Analysis (gemini-3-pro-preview)
  const handleAnalyze = async () => {
    if (!uploadedImage) {
        setError("Please upload an image to analyze first.");
        return;
    }
    setIsAiLoading(true);
    setAiResult(null);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: {
                parts: [
                    { inlineData: { data: uploadedImage.split(',')[1], mimeType: 'image/png' } },
                    { text: aiPrompt || "Analyze this image in detail and identify key features, objects, and overall mood." }
                ]
            },
            config: {
                thinkingConfig: { thinkingBudget: 32768 }
            }
        });
        setAiResult(response.text);
    } catch (e) { console.error(e); } finally { setIsAiLoading(false); }
  };

  // Transcription (gemini-3-flash-preview)
  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    audioChunksRef.current = [];
    recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
    recorder.onstop = async () => {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setIsAiLoading(true);
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const res = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [{ inlineData: { data: base64, mimeType: 'audio/webm' } }, { text: "Transcribe this audio accurately." }] }
          });
          setAiPrompt(res.text || '');
        } catch (e) { console.error(e); } finally { setIsAiLoading(false); }
      };
    };
    recorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setUploadedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8">
      {/* Navbar Tabs */}
      <nav className="max-w-7xl mx-auto mb-8 flex border-b border-slate-800">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`px-8 py-4 font-bold text-sm uppercase tracking-widest transition-all border-b-2 ${activeTab === 'dashboard' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-500'}`}
        >
          Intelligence Dashboard
        </button>
        <button 
          onClick={() => setActiveTab('lab')}
          className={`px-8 py-4 font-bold text-sm uppercase tracking-widest transition-all border-b-2 ${activeTab === 'lab' ? 'border-emerald-500 text-white' : 'border-transparent text-slate-500'}`}
        >
          AI Creative Lab
        </button>
      </nav>

      <header className="max-w-7xl mx-auto mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
            Lumina Recs
          </h1>
          <p className="text-slate-400 text-sm mt-1">Multi-Modal AI Recommendation Ecosystem</p>
        </div>
        
        <div className="flex items-center gap-4 bg-slate-800 p-3 rounded-2xl border border-slate-700">
          <label className="text-xs font-bold text-slate-500 uppercase">Context:</label>
          <select 
            className="bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 ring-indigo-500 transition-all"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            {Array.from(new Set(interactions.map(i => i.userId))).map(u => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
          <button 
            onClick={fetchRecommendations}
            disabled={isLoading}
            className={`px-4 py-1.5 rounded-lg font-bold text-sm transition-all ${isLoading ? 'bg-slate-700' : 'bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-900/20'}`}
          >
            Refine Model
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {activeTab === 'dashboard' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-8">
              <UserProfile key={selectedUserId} userId={selectedUserId} interactions={interactions} metadata={metadata} />
              <DataTable data={interactions} onAdd={(i) => setInteractions(prev => [...prev, i])} />
            </div>

            <div className="lg:col-span-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Personalized Stream</h2>
                <span className="text-xs font-mono text-emerald-500 uppercase tracking-widest px-2 py-1 bg-emerald-500/10 rounded-lg border border-emerald-500/20">Pro Analysis Active</span>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 animate-pulse">
                  {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="bg-slate-800 aspect-[2/3] rounded-xl" />)}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                  {recommendations.map(rec => (
                    <RecommendationCard key={rec.itemId} recommendation={rec} metadata={metadata.find(m => m.itemId === rec.itemId)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* AI Control Center */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-2xl">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Lab Configuration
                </h3>
                <div className="grid grid-cols-3 gap-2 mb-6">
                  {['chat', 'image', 'video', 'search', 'maps', 'analyze'].map(mode => (
                    <button 
                      key={mode}
                      onClick={() => setLabMode(mode as any)}
                      className={`text-[10px] uppercase font-bold py-2 rounded-lg border transition-all ${labMode === mode ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-900/40' : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-slate-300'}`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  {labMode === 'image' && (
                    <div className="grid grid-cols-2 gap-2 animate-in fade-in slide-in-from-top-2">
                      <select className="bg-slate-900 text-xs p-2 rounded border border-slate-700 focus:border-indigo-500 outline-none" value={imageConfig.aspectRatio} onChange={e => setImageConfig({...imageConfig, aspectRatio: e.target.value})}>
                        {['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'].map(r => <option key={r} value={r}>AR {r}</option>)}
                      </select>
                      <select className="bg-slate-900 text-xs p-2 rounded border border-slate-700 focus:border-indigo-500 outline-none" value={imageConfig.size} onChange={e => setImageConfig({...imageConfig, size: e.target.value})}>
                        {['1K', '2K', '4K'].map(s => <option key={s} value={s}>{s} Resolution</option>)}
                      </select>
                    </div>
                  )}
                  {(labMode === 'video' || labMode === 'analyze') && (
                    <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                      {labMode === 'video' && (
                        <select className="w-full bg-slate-900 text-xs p-2 rounded border border-slate-700 focus:border-indigo-500 outline-none" value={videoConfig.aspectRatio} onChange={e => setVideoConfig({...videoConfig, aspectRatio: e.target.value})}>
                          {['16:9', '9:16'].map(r => <option key={r} value={r}>Aspect {r}</option>)}
                        </select>
                      )}
                      <input type="file" className="hidden" id="v-upload" accept="image/*" onChange={handleImageUpload} />
                      <label htmlFor="v-upload" className="block w-full text-center py-2.5 bg-slate-700 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-600 transition-all border border-slate-600">
                        {uploadedImage ? 'Change Image Content' : 'Upload Content for Analysis'}
                      </label>
                      {uploadedImage && (
                        <div className="relative group">
                            <img src={uploadedImage} className="w-full h-32 object-cover rounded-xl border-2 border-slate-700 group-hover:border-indigo-500 transition-all shadow-lg" />
                            <div className="absolute inset-0 bg-slate-900/40 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                <span className="text-[10px] font-bold uppercase text-white tracking-widest">Swap Content</span>
                            </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    <textarea 
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl p-4 text-sm min-h-[140px] focus:ring-2 ring-emerald-500 outline-none transition-all placeholder-slate-600"
                      placeholder={
                        labMode === 'chat' ? 'Ask a complex reasoning question...' : 
                        labMode === 'analyze' ? 'What should I look for in this image?' :
                        'Describe the cinematic vision...'
                      }
                      value={aiPrompt}
                      onChange={e => setAiPrompt(e.target.value)}
                    />
                    <button 
                      onMouseDown={startRecording}
                      onMouseUp={stopRecording}
                      className={`absolute bottom-4 right-4 p-2.5 rounded-xl transition-all ${isRecording ? 'bg-rose-600 animate-pulse text-white shadow-lg shadow-rose-900/50' : 'bg-slate-700 text-slate-400 hover:text-white hover:bg-slate-600'}`}
                      title="Microphone Transcription"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                    </button>
                  </div>

                  <button 
                    disabled={isAiLoading || (!aiPrompt && labMode !== 'analyze')}
                    onClick={() => {
                      if (labMode === 'chat') handleChat();
                      else if (labMode === 'image') handleImageGen();
                      else if (labMode === 'video') handleVideoGen();
                      else if (labMode === 'search') handleSearch();
                      else if (labMode === 'maps') handleMaps();
                      else if (labMode === 'analyze') handleAnalyze();
                    }}
                    className={`w-full py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-2xl transition-all ${isAiLoading ? 'bg-slate-700 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-500 hover:scale-[1.02] active:scale-95'}`}
                  >
                    {isAiLoading ? (
                        <div className="flex items-center justify-center gap-2">
                             <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                             Processing...
                        </div>
                    ) : 'Initiate Neural Forge'}
                  </button>
                </div>
              </div>
            </div>

            {/* AI Result Viewer */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-slate-800 rounded-3xl min-h-[500px] border border-slate-700 flex flex-col overflow-hidden shadow-inner">
                <div className="p-5 border-b border-slate-700 flex justify-between items-center bg-slate-800/80 backdrop-blur-md sticky top-0 z-10">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${isAiLoading ? 'bg-yellow-500 animate-pulse' : 'bg-emerald-500'}`} />
                    <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                      Forge Intelligence Stream
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <div className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-500 uppercase">{labMode}</div>
                  </div>
                </div>
                
                <div className="flex-1 p-8 overflow-y-auto max-h-[700px] custom-scrollbar bg-gradient-to-b from-slate-800/20 to-transparent">
                  {labMode === 'chat' ? (
                    <div className="space-y-6">
                      {chatMessages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center opacity-30 mt-20">
                           <div className="w-16 h-16 rounded-3xl bg-slate-700/50 flex items-center justify-center mb-4">
                             <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                           </div>
                           <p className="text-sm font-bold uppercase tracking-widest">Neural Link Offline</p>
                        </div>
                      )}
                      {chatMessages.map((m, i) => (
                        <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
                          <div className={`max-w-[85%] rounded-3xl px-6 py-4 text-sm leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-900/40 rounded-tr-none' : 'bg-slate-900 border border-slate-700 text-slate-200 shadow-xl rounded-tl-none'}`}>
                            {m.text}
                          </div>
                        </div>
                      ))}
                      {isAiLoading && (
                        <div className="flex justify-start animate-pulse">
                          <div className="bg-slate-900 border border-slate-700 px-6 py-4 rounded-3xl rounded-tl-none shadow-xl">
                            <div className="flex gap-1.5 py-1">
                              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" />
                              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce delay-100" />
                              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce delay-200" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : aiResult ? (
                    <div className="flex flex-col items-center gap-8 animate-in zoom-in-95 duration-700">
                      {labMode === 'image' && (
                        <div className="relative group">
                            <img src={aiResult} className="max-w-full rounded-3xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] border border-white/10" />
                            <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10" />
                        </div>
                      )}
                      {labMode === 'video' && (
                        <div className="relative group rounded-3xl overflow-hidden shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] border border-white/10">
                            <video src={aiResult} controls autoPlay loop className="max-w-full" />
                        </div>
                      )}
                      {(labMode === 'search' || labMode === 'maps' || labMode === 'analyze') && (
                        <div className="w-full space-y-8 animate-in fade-in duration-700">
                          <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed text-lg font-light tracking-tight">
                            {aiResult.split('\n').map((line: string, idx: number) => (
                                <p key={idx} className="mb-4">{line}</p>
                            ))}
                          </div>
                          {groundingLinks.length > 0 && (
                            <div className="pt-8 border-t border-slate-700">
                              <h4 className="text-xs font-black text-emerald-400 uppercase mb-4 tracking-[0.3em]">Neural Grounding Sources</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {groundingLinks.map((link, idx) => {
                                  const uri = link.web?.uri || link.maps?.uri;
                                  const title = link.web?.title || link.maps?.title || 'System Index Source';
                                  return (
                                    <a key={idx} href={uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-4 bg-slate-900/50 border border-slate-700 rounded-2xl hover:border-emerald-500 hover:bg-slate-900 transition-all group overflow-hidden shadow-lg">
                                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-500 group-hover:text-emerald-400 transition-colors">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                      </div>
                                      <span className="text-xs text-indigo-400 font-bold truncate tracking-tight">{title}</span>
                                    </a>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 mt-20">
                      <svg className="w-48 h-48 mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.618.309a6 6 0 01-3.86.517l-2.387-.477a2 2 0 00-1.022.547l-1.168 1.168a2 2 0 00-.586 1.414v1a2 2 0 002 2h14a2 2 0 002-2v-1a2 2 0 00-.586-1.414l-1.168-1.168z" />
                      </svg>
                      <p className="text-2xl font-black italic tracking-widest uppercase">Waiting for Neural Signal</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-7xl mx-auto mt-24 pb-12 border-t border-slate-800 pt-10 flex flex-col md:flex-row justify-between items-center text-slate-500 text-[10px] gap-6 uppercase tracking-[0.2em] font-bold">
        <p>© 2025 Lumina Intelligent Engine. Deep-Reasoning Powered by Gemini 3.0 Series.</p>
        <div className="flex gap-8">
          <span className="flex items-center gap-2 hover:text-emerald-400 transition-colors"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span> Neural Cluster Online</span>
          <span className="hover:text-white transition-colors">Quantum Logic Enabled</span>
          <span className="hover:text-white transition-colors">Edge Latency: 0.12s</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
