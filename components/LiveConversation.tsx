import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, MicOff, Volume2, Activity, XCircle, Wifi, WifiOff, AlertTriangle, MessageSquare, Clock, Trash2 } from 'lucide-react';

interface HistoryItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export const LiveConversation: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [connectionQuality, setConnectionQuality] = useState<'Good' | 'Fair' | 'Poor'>('Good');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Refs for audio handling
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const latencySamplesRef = useRef<number[]>([]);
  
  // Refs for transcription accumulation
  const currentInputRef = useRef('');
  const currentOutputRef = useRef('');

  // Persistence: Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('live_conversation_history');
    if (saved) {
        try {
            // Restore dates from string
            const parsed = JSON.parse(saved).map((i: any) => ({...i, timestamp: new Date(i.timestamp)}));
            setHistory(parsed);
        } catch (e) {
            console.error("Failed to parse live history", e);
        }
    }
  }, []);

  // Persistence: Save history on change
  useEffect(() => {
    localStorage.setItem('live_conversation_history', JSON.stringify(history));
  }, [history]);
  
  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('live_conversation_history');
  }

  // Clean up function
  const stopSession = () => {
    setIsActive(false);
    setStatus('disconnected');

    // Stop Microphones
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    // Disconnect Audio Nodes
    if (inputSourceRef.current) inputSourceRef.current.disconnect();
    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
    }

    // Stop playback
    sourcesRef.current.forEach(source => {
        try { source.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();

    // Close context
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  // Monitor Connection Quality
  useEffect(() => {
    if (!isActive || status !== 'connected') return;

    const interval = setInterval(() => {
        if (latencySamplesRef.current.length === 0) {
            // No data sent recently, assume good if connected
            setConnectionQuality('Good');
            return;
        }

        const sum = latencySamplesRef.current.reduce((a, b) => a + b, 0);
        const avg = sum / latencySamplesRef.current.length;
        latencySamplesRef.current = []; // Reset samples

        // Heuristics for "socket write/ack time"
        if (avg < 50) setConnectionQuality('Good');
        else if (avg < 200) setConnectionQuality('Fair');
        else setConnectionQuality('Poor');
    }, 2000);

    return () => clearInterval(interval);
  }, [isActive, status]);

  const startSession = async () => {
    try {
      setErrorMessage(null);
      setStatus('connecting');
      setIsActive(true);
      // NOTE: We do NOT clear history here to preserve past conversations as requested.
      // setHistory([]); 
      currentInputRef.current = '';
      currentOutputRef.current = '';

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Initialize Audio Contexts
      // Use 16kHz for input (Live API requirement)
      const inputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // Use 24kHz for output (Live API default output)
      const outputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      // CRITICAL: Resume contexts to ensure browser didn't suspend them
      await inputContext.resume();
      await outputContext.resume();

      audioContextRef.current = outputContext;

      // Get Microphone
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Connect to Gemini Live
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
            },
            inputAudioTranscription: {}, // Request transcription for user input
            outputAudioTranscription: {}, // Request transcription for model output
            systemInstruction: "You are a friendly and encouraging mentor. Keep your responses concise and conversational."
        },
        callbacks: {
            onopen: () => {
                setStatus('connected');
                
                // Set up Audio Processing
                const source = inputContext.createMediaStreamSource(stream);
                const processor = inputContext.createScriptProcessor(4096, 1, 1);
                
                processor.onaudioprocess = (e) => {
                    const inputData = e.inputBuffer.getChannelData(0);
                    // Convert Float32 to Int16 PCM
                    const l = inputData.length;
                    const int16 = new Int16Array(l);
                    for (let i = 0; i < l; i++) {
                        int16[i] = inputData[i] * 32768;
                    }
                    
                    // Create base64 PCM string
                    let binary = '';
                    const bytes = new Uint8Array(int16.buffer);
                    const len = bytes.byteLength;
                    for (let i = 0; i < len; i++) {
                        binary += String.fromCharCode(bytes[i]);
                    }
                    const base64Data = btoa(binary);

                    // Send to session
                    sessionPromise.then(async session => {
                        const start = performance.now();
                        try {
                            await session.sendRealtimeInput({
                                media: {
                                    mimeType: 'audio/pcm;rate=16000',
                                    data: base64Data
                                }
                            });
                            const end = performance.now();
                            latencySamplesRef.current.push(end - start);
                        } catch (err) {
                            console.error("Failed to send input", err);
                        }
                    });
                };

                source.connect(processor);
                processor.connect(inputContext.destination);
                
                inputSourceRef.current = source;
                processorRef.current = processor;
            },
            onmessage: async (msg: LiveServerMessage) => {
                // Handle Transcription
                if (msg.serverContent?.outputTranscription) {
                    currentOutputRef.current += msg.serverContent.outputTranscription.text;
                } else if (msg.serverContent?.inputTranscription) {
                    currentInputRef.current += msg.serverContent.inputTranscription.text;
                }
                
                // Handle Turn Complete or Interruption (Commit history)
                if (msg.serverContent?.turnComplete || msg.serverContent?.interrupted) {
                    const now = new Date();
                    const newItems: HistoryItem[] = [];
                    
                    if (currentInputRef.current.trim()) {
                        newItems.push({
                            id: Date.now() + '-user',
                            role: 'user',
                            text: currentInputRef.current.trim(),
                            timestamp: now
                        });
                        currentInputRef.current = '';
                    }
                    
                    if (currentOutputRef.current.trim()) {
                        newItems.push({
                            id: Date.now() + '-model',
                            role: 'model',
                            text: currentOutputRef.current.trim(),
                            timestamp: now
                        });
                        currentOutputRef.current = '';
                    }
                    
                    if (newItems.length > 0) {
                        setHistory(prev => [...prev, ...newItems]);
                    }
                }

                // Handle Audio Output
                const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                if (base64Audio) {
                    try {
                        const binaryString = atob(base64Audio);
                        const len = binaryString.length;
                        const bytes = new Uint8Array(len);
                        for (let i = 0; i < len; i++) {
                            bytes[i] = binaryString.charCodeAt(i);
                        }

                        // Decode PCM (16-bit, 24kHz)
                        const dataInt16 = new Int16Array(bytes.buffer);
                        const buffer = outputContext.createBuffer(1, dataInt16.length, 24000);
                        const channelData = buffer.getChannelData(0);
                        for (let i = 0; i < dataInt16.length; i++) {
                            channelData[i] = dataInt16[i] / 32768.0;
                        }

                        // Schedule playback
                        const source = outputContext.createBufferSource();
                        source.buffer = buffer;
                        source.connect(outputContext.destination);
                        
                        const currentTime = outputContext.currentTime;
                        const startTime = Math.max(currentTime, nextStartTimeRef.current);
                        source.start(startTime);
                        
                        nextStartTimeRef.current = startTime + buffer.duration;
                        sourcesRef.current.add(source);
                        
                        source.onended = () => {
                            sourcesRef.current.delete(source);
                        };
                    } catch (e) {
                        console.error("Audio decoding error", e);
                    }
                }

                // Handle Interruption Signal for Audio
                if (msg.serverContent?.interrupted) {
                     sourcesRef.current.forEach(source => {
                        try { source.stop(); } catch(e) {}
                     });
                     sourcesRef.current.clear();
                     nextStartTimeRef.current = 0;
                }
            },
            onclose: () => {
                setStatus('disconnected');
            },
            onerror: (e) => {
                console.error("Live API Error", e);
                setErrorMessage("Connection error. Ensure API Key is valid.");
                stopSession();
            }
        }
      });

    } catch (e) {
        console.error("Failed to start session", e);
        setErrorMessage("Failed to access microphone or connect.");
        stopSession();
    }
  };

  const getConnectionBadge = () => {
    switch (connectionQuality) {
        case 'Good':
            return (
                <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium border border-green-200">
                    <Wifi size={14} /> Good Connection
                </div>
            );
        case 'Fair':
            return (
                <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium border border-yellow-200">
                    <AlertTriangle size={14} /> Latency Detected
                </div>
            );
        case 'Poor':
            return (
                <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium border border-red-200">
                    <WifiOff size={14} /> Poor Connection
                </div>
            );
    }
  };

  return (
    <div className="flex flex-col items-center justify-start min-h-screen p-8 bg-gray-50/50">
      <div className="max-w-2xl w-full flex flex-col items-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Live Mentor</h1>
        <p className="text-gray-500 mb-12 text-center">Have a real-time voice conversation with an AI mentor.</p>

        {/* Visualizer & Status */}
        <div className={`relative w-64 h-64 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${
            status === 'connected' ? 'bg-indigo-50 shadow-2xl scale-110' : 'bg-gray-100'
        }`}>
            {/* Status Ring */}
            {status === 'connected' && (
                <>
                    <div className="absolute inset-0 rounded-full border-4 border-indigo-200 animate-ping opacity-20"></div>
                    <div className="absolute inset-0 rounded-full border-2 border-indigo-300 animate-pulse"></div>
                </>
            )}

            {/* Icon */}
            <div className={`z-10 transition-colors duration-300 ${status === 'connected' ? 'text-indigo-600' : 'text-gray-400'}`}>
                 {status === 'connecting' ? <Activity size={64} className="animate-spin" /> : 
                  status === 'connected' ? <Volume2 size={80} /> :
                  <MicOff size={64} />
                 }
            </div>
        </div>

        {/* Status Text & Metrics */}
        <div className="mt-8 mb-8 h-12 flex flex-col items-center justify-center gap-2">
            {status === 'connecting' && <span className="text-indigo-600 font-medium animate-pulse">Connecting...</span>}
            {status === 'connected' && (
                <>
                    <span className="text-green-600 font-bold flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div> 
                        Live Session Active
                    </span>
                    {getConnectionBadge()}
                </>
            )}
            {errorMessage && <span className="text-red-500 font-medium">{errorMessage}</span>}
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4 mb-12">
            {!isActive ? (
                <button 
                    onClick={startSession}
                    className="flex items-center gap-3 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition-all active:scale-95"
                >
                    <Mic size={24} /> Start Conversation
                </button>
            ) : (
                <button 
                    onClick={stopSession}
                    className="flex items-center gap-3 px-8 py-4 bg-red-100 hover:bg-red-200 text-red-600 rounded-full font-bold text-lg border border-red-200 transition-all active:scale-95"
                >
                    <XCircle size={24} /> End Session
                </button>
            )}
        </div>

        {/* History / Transcript */}
        <div className="w-full bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[400px]">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <MessageSquare size={18} className="text-gray-500" />
                    <h3 className="font-semibold text-gray-700">Conversation History</h3>
                </div>
                {history.length > 0 && (
                    <button onClick={clearHistory} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1">
                        <Trash2 size={12} /> Clear
                    </button>
                )}
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {history.length === 0 ? (
                    <div className="text-center text-gray-400 mt-10">
                        <p>No conversation history yet.</p>
                        <p className="text-xs mt-2">Start a session to chat!</p>
                    </div>
                ) : (
                    history.map((item) => (
                        <div key={item.id} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                                item.role === 'user' 
                                ? 'bg-indigo-600 text-white rounded-br-none' 
                                : 'bg-gray-100 text-gray-800 rounded-bl-none'
                            }`}>
                                <p className="text-sm">{item.text}</p>
                                <span className={`text-[10px] block mt-1 ${item.role === 'user' ? 'text-indigo-200' : 'text-gray-400'}`}>
                                    {item.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
      </div>
    </div>
  );
};