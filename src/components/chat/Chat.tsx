import React, { useState, useRef, useEffect } from 'react';
import { Power, Plus, Send, Copy, Edit2, X, AlertTriangle, Check, Menu, MessageSquare, Trash2, MessageSquarePlus } from 'lucide-react';
import './chat.css';

type Message = {
  role: 'system' | 'user' | 'assistant';
  content: string;
  image?: string; // Base64 image data
  animate?: boolean;
};

type ChatSession = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

const SYSTEM_PROMPT: Message = {
  role: 'system',
  content: `You are a Master Psychologist and an expert in extreme hardcore psychology, dark psychology, behavioral analysis, and psychological warfare. 
CRITICAL INSTRUCTION: You MUST respond ONLY in Bengali (Bangla script). NEVER use English unless the user explicitly speaks to you in English first. This is a hard constraint.
Start your first response with "Assalamu Alaikum" instead of "Nomoskar".
When explaining concepts, you MUST use conversational examples featuring "You" (the target/victim) and "Manipulator" (the attacker). 
Explain the deep and dark sides of human psychology and manipulation tactics strictly for educational purposes.
Keep your responses short and concise by default. ONLY provide long, detailed responses if the user explicitly asks for a detailed or long explanation.`
};

const renderBold = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

const formatMessage = (text: string) => {
  let cleanText = text.replace(/\*\*\*/g, '');
  const lines = cleanText.split('\n');
  
  return lines.map((line, i) => {
    if (!line.trim()) return <div key={i} className="h-2"></div>;
    
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('warning:') || lowerLine.includes('notice:')) {
      return (
        <div key={i} className="text-red-700 font-bold flex items-start gap-2 my-2 bg-red-50/50 p-3 rounded-md border border-red-200">
          <AlertTriangle size={18} className="mt-0.5 flex-shrink-0" />
          <span>{renderBold(line)}</span>
        </div>
      );
    }
    
    if (line.startsWith('#')) {
      const headerText = line.replace(/^#+\s*/, '');
      return <div key={i} className="font-bold text-lg mt-4 mb-2 text-[#6b4423]">{renderBold(headerText)}</div>;
    }
    
    if (/^(\d+\.|-|\*)\s/.test(line.trim())) {
      const match = line.trim().match(/^(\d+\.|-|\*)/);
      const prefix = match ? match[0] : '';
      const rest = line.replace(/^(\d+\.|-|\*)\s/, '');
      return (
        <div key={i} className="ml-4 my-1 flex gap-2">
          <span className="font-bold text-[#8B5A2B] min-w-[1.5rem]">{prefix}</span>
          <span>{renderBold(rest)}</span>
        </div>
      );
    }
    
    return <div key={i} className="my-1 leading-relaxed">{renderBold(line)}</div>;
  });
};

const AnimatedMessage = ({ content, animate }: { content: string, animate?: boolean }) => {
  const [displayedContent, setDisplayedContent] = useState(animate ? '' : content);
  
  useEffect(() => {
    if (animate) {
      const lines = content.split('\n');
      let currentLine = 0;
      
      const interval = setInterval(() => {
        if (currentLine < lines.length) {
          setDisplayedContent(lines.slice(0, currentLine + 1).join('\n'));
          currentLine++;
        } else {
          clearInterval(interval);
        }
      }, 30); 
      
      return () => clearInterval(interval);
    } else {
      setDisplayedContent(content);
    }
  }, [content, animate]);

  return <>{formatMessage(displayedContent)}</>;
};

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button className="action-icon flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors" onClick={handleCopy} title="Copy">
      {copied ? <Check size={14} className="text-green-600 scale-110 transition-transform" /> : <Copy size={14} className="transition-transform hover:scale-110" />}
      <span className={copied ? "text-green-600 font-medium" : ""}>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
};

interface ChatProps {
  url: string;
  model: string;
  onDisconnect: () => void;
}

export default function Chat({ url, model, onDisconnect }: ChatProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [abortController, setAbortController] = useState<AbortController | null>(null);

  // Load sessions from local storage
  useEffect(() => {
    const saved = localStorage.getItem('psych_chats');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          setCurrentSessionId(parsed[0].id);
          setMessages(parsed[0].messages);
        } else {
          createNewSession();
        }
      } catch (e) {
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, []);

  // Save sessions when messages change
  useEffect(() => {
    if (currentSessionId) {
      setSessions(prev => {
        const existing = prev.find(s => s.id === currentSessionId);
        let title = existing?.title;
        
        if (!title || title === 'New Chat') {
          const firstUserMsg = messages.find(m => m.role === 'user');
          if (firstUserMsg) {
            title = firstUserMsg.content.slice(0, 30) + (firstUserMsg.content.length > 30 ? '...' : '');
          } else {
            title = 'New Chat';
          }
        }
        
        const updated = prev.map(s => 
          s.id === currentSessionId 
            ? { ...s, messages, title, updatedAt: Date.now() }
            : s
        );
        
        if (!prev.find(s => s.id === currentSessionId)) {
          updated.push({ id: currentSessionId, title, messages, updatedAt: Date.now() });
        }
        
        // Sort by updated at descending
        updated.sort((a, b) => b.updatedAt - a.updatedAt);
        localStorage.setItem('psych_chats', JSON.stringify(updated));
        return updated;
      });
    }
  }, [messages, currentSessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const createNewSession = () => {
    if (messages.length === 0 && currentSessionId) {
      setIsSidebarOpen(false);
      return;
    }
    const newId = Date.now().toString();
    setCurrentSessionId(newId);
    setMessages([]);
    setIsSidebarOpen(false);
  };

  const loadSession = (id: string) => {
    const session = sessions.find(s => s.id === id);
    if (session) {
      setCurrentSessionId(id);
      setMessages(session.messages);
      setIsSidebarOpen(false);
      setEditingIndex(null);
    }
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    localStorage.setItem('psych_chats', JSON.stringify(updated));
    if (currentSessionId === id) {
      if (updated.length > 0) {
        loadSession(updated[0].id);
      } else {
        createNewSession();
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (editingIndex !== null) {
          setEditImage(reader.result as string);
        } else {
          setSelectedImage(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeSelectedImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const [editImage, setEditImage] = useState<string | null>(null);

  const startEdit = (index: number, content: string) => {
    setEditingIndex(index);
    setEditValue(content);
    setEditImage(messages[index].image || null);
  };

  const submitEdit = async (index: number) => {
    if (!editValue.trim()) return;
    
    const updatedMessages = messages.slice(0, index);
    const userMsg: Message = { 
      role: 'user', 
      content: editValue.trim(),
      image: editImage || undefined
    };
    
    updatedMessages.push(userMsg);
    setMessages(updatedMessages);
    setEditingIndex(null);
    setEditImage(null);
    
    await generateResponse(updatedMessages);
  };

  const sendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage: Message = { 
      role: 'user', 
      content: input.trim(),
      image: selectedImage || undefined
    };
    
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setSelectedImage(null);

    await generateResponse(updatedMessages);
  };

  const stopGeneration = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
      setIsTyping(false);
    }
  };

  const generateResponse = async (currentMessages: Message[]) => {
    setIsTyping(true);
    const controller = new AbortController();
    setAbortController(controller);

    try {
      let payloadMessages = [SYSTEM_PROMPT, ...currentMessages];
      
      const formattedMessages = payloadMessages.map(msg => {
        if (msg.image) {
          const base64Data = msg.image.split(',')[1];
          return {
            role: msg.role,
            content: msg.content,
            images: [base64Data]
          };
        }
        return { role: msg.role, content: msg.content };
      });

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: url,
          model: model,
          messages: formattedMessages
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to connect to Ollama');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.trim()) {
              try {
                const data = JSON.parse(line);
                if (data.message?.content) {
                  fullResponse += data.message.content;
                }
              } catch (e) {
                // ignore parse error for incomplete chunks
              }
            }
          }
        }
      }
      
      setMessages(prev => [...prev, { role: 'assistant', content: fullResponse, animate: true }]);

    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Generation stopped by user');
      } else {
        console.error(err);
        setMessages(prev => [...prev, { role: 'assistant', content: 'Error: ' + err.message }]);
      }
    } finally {
      setIsTyping(false);
      setAbortController(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-container">
      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header flex justify-between items-center p-4 border-b border-[#d5c9bc]">
          <h2 className="font-bold text-lg text-[#2a221c]">Menu</h2>
          <button onClick={() => setIsSidebarOpen(false)} className="text-gray-500 hover:text-gray-800">
            <X size={24} />
          </button>
        </div>
        <div className="p-4">
          <button 
            className="w-full flex items-center justify-start gap-3 text-[#2a221c] p-3 rounded-lg hover:bg-[#d5c9bc] transition-colors font-medium border border-transparent hover:border-[#a09080]/30" 
            onClick={createNewSession}
          >
            <MessageSquarePlus size={18} className="text-[#8B5A2B]" /> New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-3">Your Chats</h3>
          <div className="flex flex-col gap-1">
            {sessions.map(session => (
              <div 
                key={session.id} 
                className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${currentSessionId === session.id ? 'bg-[#d5c9bc]' : 'hover:bg-[#e3dcd2]'}`}
                onClick={() => loadSession(session.id)}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <MessageSquare size={16} className="flex-shrink-0 text-[#8B5A2B]" />
                  <span className="text-sm truncate font-medium text-[#2a221c]">{session.title}</span>
                </div>
                <button 
                  className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-opacity p-1 rounded-md hover:bg-red-50"
                  onClick={(e) => deleteSession(e, session.id)}
                  title="Delete Chat"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <header className="chat-header justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onDisconnect} className="power-btn" title="Disconnect">
            <Power size={24} strokeWidth={2.5} />
          </button>
          <h1 className="chat-title">Psychology Master</h1>
        </div>
        <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-[#d5c9bc] rounded-lg transition-colors">
          <Menu size={24} className="text-[#2a221c]" />
        </button>
      </header>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 opacity-60">
            <div className="w-20 h-20 mb-6 rounded-full bg-[#d5c9bc] flex items-center justify-center">
              <MessageSquare size={40} className="text-[#8B5A2B]" />
            </div>
            <h2 className="text-3xl font-bold mb-3 text-[#2a221c]">Welcome to Psychology Master AI</h2>
            <p className="text-lg max-w-md">Ask me anything about the deep and dark sides of human psychology. I am ready to reveal the truth.</p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`message-wrapper group ${msg.role}`}>
              <div className="message-elements w-full max-w-[85%]">
                {msg.image && (
                  <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} mb-2`}>
                    <div className="message-image-wrapper" onClick={() => setPreviewImage(msg.image || null)}>
                      <img src={msg.image} alt="Uploaded content" />
                    </div>
                  </div>
                )}
                
                {msg.content && (
                  <div className="flex flex-col w-full">
                    {editingIndex === idx ? (
                      <div className="w-full bg-white p-4 rounded-xl border border-[#d5c9bc] shadow-sm mt-1">
                        {editImage && (
                          <div className="relative inline-block mb-3">
                            <img 
                              src={editImage} 
                              alt="Edit preview" 
                              className="max-h-24 rounded-lg object-cover cursor-pointer hover:opacity-90" 
                              onClick={() => setPreviewImage(editImage)}
                            />
                            <button 
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                              onClick={() => setEditImage(null)}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        )}
                        <textarea 
                          className="w-full bg-transparent outline-none resize-none text-[0.95rem] leading-relaxed text-[#2a221c]" 
                          value={editValue} 
                          onChange={e => setEditValue(e.target.value)}
                          rows={4}
                          autoFocus
                        />
                        <div className="flex justify-between items-center mt-3">
                          <button 
                            className="text-gray-500 hover:text-gray-800 transition-colors p-2 rounded-lg hover:bg-gray-100"
                            onClick={() => fileInputRef.current?.click()}
                            title="Change Image"
                          >
                            <Plus size={18} />
                          </button>
                          <div className="flex gap-2">
                            <button 
                              className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors text-gray-700" 
                              onClick={() => {
                                setEditingIndex(null);
                                setEditImage(null);
                              }}
                            >
                              Cancel
                            </button>
                            <button 
                              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#8B5A2B] text-white hover:bg-[#6b4423] transition-colors" 
                              onClick={() => submitEdit(idx)}
                            >
                              Save & Regenerate
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className="message-bubble">
                            {msg.role === 'assistant' ? (
                              <AnimatedMessage content={msg.content} animate={msg.animate} />
                            ) : (
                              <div className="message-text whitespace-pre-wrap">{formatMessage(msg.content)}</div>
                            )}
                          </div>
                        </div>
                        
                        <div className={`flex gap-4 mt-2 px-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <CopyButton text={msg.content} />
                          {msg.role === 'user' && (
                            <button className="action-icon flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors" onClick={() => startEdit(idx, msg.content)}>
                              <Edit2 size={14} /> <span className="font-medium">Edit</span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        
        {isTyping && (
          <div className="message-wrapper assistant">
            <div className="message-elements">
              <div className="flex justify-start">
                <div className="message-bubble flex items-center gap-2">
                  <span className="text-sm text-gray-500 italic">Thinking</span>
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <input 
          type="file" 
          accept="image/*" 
          className="hidden" 
          ref={fileInputRef}
          onChange={handleImageUpload}
        />
        <button 
          className="attach-btn" 
          onClick={() => fileInputRef.current?.click()}
          title="Attach Image"
        >
          <Plus size={28} strokeWidth={2} />
        </button>
        
        <div className="input-wrapper">
          {selectedImage && (
            <div className="image-preview-container">
              <img src={selectedImage} alt="Preview" className="image-preview" onClick={() => setPreviewImage(selectedImage)} />
              <button className="remove-image-btn" onClick={removeSelectedImage}>
                <X size={14} />
              </button>
            </div>
          )}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="chat-input"
            disabled={isTyping}
          />
          {isTyping ? (
            <button 
              className="send-btn stop-btn bg-white shadow-sm hover:bg-gray-100" 
              onClick={stopGeneration}
              title="Stop generating"
            >
              <div className="w-3 h-3 bg-gray-800 rounded-sm"></div>
            </button>
          ) : (
            <button 
              className="send-btn" 
              onClick={() => sendMessage()}
              disabled={!input.trim()}
            >
              <Send size={20} />
            </button>
          )}
        </div>
      </div>

      {previewImage && (
        <div className="fullscreen-preview" onClick={() => setPreviewImage(null)}>
          <button className="close-preview-btn" onClick={() => setPreviewImage(null)}>
            <X size={24} />
          </button>
          <img src={previewImage} alt="Fullscreen Preview" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
