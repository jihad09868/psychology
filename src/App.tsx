import React, { useState } from 'react';
import UrlScreen from './components/url/UrlScreen';
import Chat from './components/chat/Chat';

export default function App() {
  const [isConfigured, setIsConfigured] = useState(false);
  const [tunnelUrl, setTunnelUrl] = useState('');
  const [model, setModel] = useState('gemini-3-flash-preview:cloud');

  const handleConnect = (url: string, selectedModel: string) => {
    setTunnelUrl(url);
    setModel(selectedModel);
    setIsConfigured(true);
  };

  const handleDisconnect = () => {
    setIsConfigured(false);
    setTunnelUrl('');
    setModel('gemini-3-flash-preview:cloud');
  };

  if (!isConfigured) {
    return <UrlScreen onConnect={handleConnect} />;
  }

  return (
    <Chat 
      url={tunnelUrl} 
      model={model} 
      onDisconnect={handleDisconnect} 
    />
  );
}
