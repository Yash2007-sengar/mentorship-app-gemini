import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Settings, Monitor, MessageSquare } from 'lucide-react';

interface VideoSessionProps {
  onEndSession: () => void;
}

export const VideoSession: React.FC<VideoSessionProps> = ({ onEndSession }) => {
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setDuration(prev => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-full bg-gray-900 flex flex-col relative overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 p-4 flex gap-4 relative z-0">
            {/* Remote Peer (Big) */}
            <div className="flex-1 bg-gray-800 rounded-2xl overflow-hidden relative shadow-2xl border border-gray-700">
                <img 
                    src="https://picsum.photos/id/1027/800/600" 
                    className="w-full h-full object-cover opacity-90"
                    alt="Remote Peer" 
                />
                <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur-md px-3 py-1 rounded-lg text-white text-sm font-medium">
                    Sarah Chen (Mentor)
                </div>
            </div>

            {/* Local Peer (Small, Pip) */}
            <div className="absolute bottom-24 right-8 w-48 h-36 bg-gray-800 rounded-xl overflow-hidden border-2 border-gray-700 shadow-xl z-20">
                {videoOn ? (
                    <img 
                        src="https://picsum.photos/id/1005/400/300" 
                        className="w-full h-full object-cover scale-x-[-1]"
                        alt="Me" 
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-700 text-gray-500">
                        <VideoOff size={24} />
                    </div>
                )}
                 <div className="absolute bottom-2 left-2 text-xs text-white bg-black/50 px-2 rounded">You</div>
            </div>
        </div>

        {/* Controls Bar */}
        <div className="h-20 bg-gray-900 border-t border-gray-800 flex items-center justify-between px-8 z-30">
            <div className="text-white font-mono text-lg bg-gray-800 px-3 py-1 rounded">
                {formatTime(duration)}
            </div>

            <div className="flex items-center gap-4">
                <button 
                    onClick={() => setMicOn(!micOn)}
                    className={`p-4 rounded-full transition-all ${micOn ? 'bg-gray-700 text-white hover:bg-gray-600' : 'bg-red-500 text-white hover:bg-red-600'}`}
                >
                    {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                </button>
                <button 
                    onClick={() => setVideoOn(!videoOn)}
                    className={`p-4 rounded-full transition-all ${videoOn ? 'bg-gray-700 text-white hover:bg-gray-600' : 'bg-red-500 text-white hover:bg-red-600'}`}
                >
                    {videoOn ? <Video size={24} /> : <VideoOff size={24} />}
                </button>
                <button className="p-4 rounded-full bg-gray-700 text-white hover:bg-gray-600 transition-all">
                    <Monitor size={24} />
                </button>
                 <button className="p-4 rounded-full bg-gray-700 text-white hover:bg-gray-600 transition-all">
                    <MessageSquare size={24} />
                </button>
                <button 
                    onClick={onEndSession}
                    className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 ml-4 shadow-lg shadow-red-900/20"
                >
                    <PhoneOff size={24} />
                </button>
            </div>

            <div className="text-gray-400">
                <button className="p-2 hover:bg-gray-800 rounded-full">
                    <Settings size={20} />
                </button>
            </div>
        </div>
    </div>
  );
};
