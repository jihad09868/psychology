import React, { useState, useRef } from 'react';
import { Mail, ClipboardPaste, Check, X, Eye, EyeOff } from 'lucide-react';
import './url.css';

interface UrlScreenProps {
  onConnect: (url: string, model: string) => void;
}

export default function UrlScreen({ onConnect }: UrlScreenProps) {
  const [url, setUrl] = useState('');
  const [showUrl, setShowUrl] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [showPasteError, setShowPasteError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
      setShowPasteError(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'loading' || status === 'success') return;

    setStatus('loading');

    // Simulate validation delay to show the loader animation
    setTimeout(() => {
      const trimmedUrl = url.trim();
      // Basic validation for a valid URL
      if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
        setStatus('success');
        setTimeout(() => {
          onConnect(trimmedUrl, 'gemini-3-flash-preview:cloud');
        }, 800); // Wait for success animation before redirecting
      } else {
        setStatus('error');
        setTimeout(() => {
          setStatus('idle');
        }, 1500); // Revert back to idle after showing error
      }
    }, 1200);
  };

  return (
    <div className="url-container">
      <div className="url-content">
        <div className="manipulation-symbol">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v14" />
            <path d="M8 7v6" />
            <path d="M16 7v6" />
            <path d="M5 4h14" />
            <circle cx="12" cy="19" r="2" />
            <circle cx="8" cy="15" r="2" />
            <circle cx="16" cy="15" r="2" />
          </svg>
        </div>
        <h1 className="url-header font-sans">Psychology Master</h1>
        
        <form onSubmit={handleSubmit} className="url-form">
          <div className={`input-group ${status === 'error' ? 'has-error' : ''}`}>
            <div className="input-field-container">
              {url === '' && <Mail className="mail-icon" size={20} />}
              
              <div className="floating-label-wrapper">
                <input
                  ref={inputRef}
                  type={url === '' ? 'text' : (showUrl ? 'text' : 'password')}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="url-input peer"
                  placeholder=" "
                  disabled={status === 'loading' || status === 'success'}
                />
                <label className={`floating-label ${url ? 'active' : ''}`}>
                  Invitation link
                </label>
              </div>
              
              <div className="input-actions">
                {url !== '' && (
                  <button 
                    type="button" 
                    onClick={() => setShowUrl(!showUrl)} 
                    className="action-icon-btn"
                    title={showUrl ? "Hide" : "Show"}
                  >
                    {showUrl ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                )}
                
                {url === '' && status === 'idle' && (
                  <button 
                    type="button" 
                    onClick={handlePaste} 
                    className="action-icon-btn" 
                    title="Paste"
                  >
                    <ClipboardPaste size={20} />
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <button 
            type="submit" 
            className={`submit-button ${status}`}
            disabled={!url.trim() || status === 'loading' || status === 'success'}
          >
            <div className="button-content">
              {(status === 'idle' || status === 'error') && <span>Submit</span>}
              
              {status === 'loading' && (
                <div className="custom-loader">
                  <span></span><span></span><span></span><span></span>
                  <span></span><span></span><span></span><span></span>
                  <span></span><span></span><span></span><span></span>
                </div>
              )}
              
              {status === 'success' && <Check size={28} className="success-icon-clip" color="white" />}
            </div>
          </button>
        </form>
      </div>

      {showPasteError && (
        <div className="paste-error-modal">
          <div className="paste-error-content">
            <h3 className="error-title">Error</h3>
            <p className="error-text">
              "Failed to read clipboard contents: " "Failed to execute 'readText' on 'Clipboard': The Clipboard API has been blocked because of a permissions policy applied to the current document. See https://crbug.com/414348233 for more details."
            </p>
            <button onClick={() => setShowPasteError(false)} className="error-close-btn">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
