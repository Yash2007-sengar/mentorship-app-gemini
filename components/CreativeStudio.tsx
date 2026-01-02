import React, { useState, useRef } from 'react';
import { generateVeoVideo, editImageWithGemini } from '../services/geminiService';
import { Upload, Film, Image as ImageIcon, Loader2, Play, Download, Wand2 } from 'lucide-react';

export const CreativeStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'video' | 'image'>('video');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedMimeType, setSelectedMimeType] = useState<string>('image/png');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Strip prefix for API calls: data:image/png;base64,
        const base64Data = base64String.split(',')[1];
        setSelectedImage(base64Data);
        setSelectedMimeType(file.type);
        setResultUrl(null); // Reset result on new upload
      };
      reader.readAsDataURL(file);
    }
  };

  const ensureApiKey = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio) {
        const hasKey = await aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await aistudio.openSelectKey();
            // Race condition check: Assume success after dialog
        }
    }
  };

  const handleGenerateVideo = async () => {
    if (!selectedImage) return;
    setIsGenerating(true);
    setResultUrl(null);
    try {
        await ensureApiKey();
        const videoUrl = await generateVeoVideo(selectedImage, selectedMimeType, prompt, aspectRatio);
        setResultUrl(videoUrl);
    } catch (error) {
        console.error("Video generation failed", error);
        alert("Failed to generate video. Please try again.");
    } finally {
        setIsGenerating(false);
    }
  };

  const handleEditImage = async () => {
    if (!selectedImage || !prompt) return;
    setIsGenerating(true);
    setResultUrl(null);
    try {
        const imageUrl = await editImageWithGemini(selectedImage, selectedMimeType, prompt);
        setResultUrl(imageUrl);
    } catch (error) {
        console.error("Image editing failed", error);
        alert("Failed to edit image.");
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Wand2 className="text-indigo-600" />
          Creative Studio
        </h1>
        <p className="text-gray-500 mt-2">
          Create AI-powered content for your mentorship journey.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-8">
        <button
          onClick={() => { setActiveTab('video'); setResultUrl(null); setPrompt(''); }}
          className={`pb-4 px-6 font-medium text-sm transition-colors relative ${
            activeTab === 'video' 
              ? 'text-indigo-600 border-b-2 border-indigo-600' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <Film size={18} />
            Veo Video Generator
          </div>
        </button>
        <button
          onClick={() => { setActiveTab('image'); setResultUrl(null); setPrompt(''); }}
          className={`pb-4 px-6 font-medium text-sm transition-colors relative ${
            activeTab === 'image' 
              ? 'text-indigo-600 border-b-2 border-indigo-600' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <ImageIcon size={18} />
            Gemini Image Editor
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Input Section */}
        <div className="space-y-6">
            
            {/* Image Upload */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-4">
                    1. Upload Source Image
                </label>
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors"
                >
                    {selectedImage ? (
                        <div className="relative">
                            <img 
                                src={`data:${selectedMimeType};base64,${selectedImage}`} 
                                alt="Preview" 
                                className="max-h-64 mx-auto rounded-lg shadow-sm"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                                <p className="text-white font-medium flex items-center gap-2">
                                    <Upload size={16} /> Change Image
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center text-gray-400">
                            <Upload size={48} className="mb-2" />
                            <p className="text-sm font-medium">Click to upload a photo</p>
                            <p className="text-xs mt-1">PNG, JPG up to 10MB</p>
                        </div>
                    )}
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileSelect} 
                        accept="image/*" 
                        className="hidden" 
                    />
                </div>
            </div>

            {/* Controls */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    2. Configure Generation
                </label>
                
                {activeTab === 'video' && (
                     <div className="mb-4">
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Aspect Ratio</span>
                        <div className="flex gap-4">
                            <button 
                                onClick={() => setAspectRatio('16:9')}
                                className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all ${aspectRatio === '16:9' ? 'bg-indigo-50 border-indigo-600 text-indigo-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                            >
                                16:9 Landscape
                            </button>
                            <button 
                                onClick={() => setAspectRatio('9:16')}
                                className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all ${aspectRatio === '9:16' ? 'bg-indigo-50 border-indigo-600 text-indigo-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                            >
                                9:16 Portrait
                            </button>
                        </div>
                    </div>
                )}

                <div className="mb-6">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
                        {activeTab === 'video' ? 'Prompt (Optional)' : 'Edit Instruction (Required)'}
                    </label>
                    <textarea 
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder={activeTab === 'video' ? "Describe the motion (e.g., camera pans right...)" : "E.g., Make it look like a sketch, Add a neon glow..."}
                        className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent min-h-[100px]"
                    />
                </div>

                <div className="flex flex-col gap-3">
                    {activeTab === 'video' && (
                        <div className="bg-amber-50 text-amber-800 text-xs p-3 rounded-lg border border-amber-200">
                            <strong>Note:</strong> Video generation requires a paid API key and may take a few minutes.
                        </div>
                    )}
                    <button
                        onClick={activeTab === 'video' ? handleGenerateVideo : handleEditImage}
                        disabled={!selectedImage || isGenerating || (activeTab === 'image' && !prompt)}
                        className={`w-full py-3 rounded-xl font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all ${
                            !selectedImage || isGenerating || (activeTab === 'image' && !prompt)
                            ? 'bg-gray-300 cursor-not-allowed' 
                            : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95'
                        }`}
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="animate-spin" />
                                {activeTab === 'video' ? 'Generating Video...' : 'Editing Image...'}
                            </>
                        ) : (
                            <>
                                <SparklesIcon activeTab={activeTab} />
                                {activeTab === 'video' ? 'Generate Video with Veo' : 'Edit with Gemini'}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>

        {/* Result Section */}
        <div className="bg-gray-900 rounded-2xl p-6 flex items-center justify-center min-h-[400px] shadow-inner relative overflow-hidden">
            {!resultUrl && !isGenerating && (
                <div className="text-center text-gray-500">
                    <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Play className="text-gray-600 ml-1" size={32} />
                    </div>
                    <p>Your generated content will appear here</p>
                </div>
            )}

            {isGenerating && (
                 <div className="text-center text-white">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                    <p className="animate-pulse font-medium">Creating magic...</p>
                    {activeTab === 'video' && <p className="text-xs text-gray-400 mt-2">This may take a moment</p>}
                </div>
            )}

            {resultUrl && !isGenerating && (
                <div className="w-full h-full flex flex-col items-center">
                    {activeTab === 'video' ? (
                        <video 
                            src={resultUrl} 
                            controls 
                            autoPlay 
                            loop
                            className="max-w-full max-h-[500px] rounded-lg shadow-2xl"
                        />
                    ) : (
                        <img 
                            src={resultUrl} 
                            alt="Generated Result" 
                            className="max-w-full max-h-[500px] rounded-lg shadow-2xl object-contain"
                        />
                    )}
                    
                    <a 
                        href={resultUrl} 
                        download={`generated-${activeTab}-${Date.now()}.${activeTab === 'video' ? 'mp4' : 'png'}`}
                        className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-medium transition-colors flex items-center gap-2"
                    >
                        <Download size={16} /> Download
                    </a>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

const SparklesIcon = ({ activeTab }: { activeTab: string }) => {
    if (activeTab === 'video') return <Film size={20} />;
    return <Wand2 size={20} />;
}