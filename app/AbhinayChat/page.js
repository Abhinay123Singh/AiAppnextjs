'use client';

import React, { useState, useRef, useEffect } from 'react';
import './chat.css';

// ✅ Smarter deduplication helper
function mergeContent(newText, prevText = "") {
  if (!prevText) return newText;

  let overlap = "";
  const maxCheckLength = Math.min(prevText.length, newText.length);

  for (let i = maxCheckLength; i > 0; i--) {
    if (prevText.endsWith(newText.slice(0, i))) {
      overlap = newText.slice(0, i);
      break;
    }
  }

  return prevText + newText.slice(overlap.length);
}

function AbhinayChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input.trim() };
    const assistantMessage = { role: 'assistant', content: '' };

    const newMessages = [...messages, userMessage, assistantMessage];
    setMessages(newMessages);

    setInput('');
    setIsLoading(true);

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMessage] }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) throw new Error('Failed to get response');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              setIsLoading(false);
              return;
            }

            try {
              const parsed = JSON.parse(data);

              if (parsed.content) {
                setMessages((prev) => {
                  const updated = [...prev];
                  const lastMsg = updated[updated.length - 1];

                  // ✅ Deduplicate overlapping content properly
                  lastMsg.content = mergeContent(parsed.content, lastMsg.content || "");

                  return updated;
                });
              }
            } catch (error) {
              console.error("Parsing error:", error);
            }
          }
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Chat error:', error);
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: 'assistant',
            content: 'Sorry, I encountered an error. Please try again.'
          };
          return updated;
        });
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h1>AI Chat Assistant</h1>
        <button onClick={clearChat} className="clear-btn" disabled={isLoading}>
          Clear Chat
        </button>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="welcome-message">
            <h2>Welcome to AI Chat!</h2>
            <p>Ask me anything and I'll help you out. I can assist with:</p>
            <ul>
              <li>Answering questions</li>
              <li>Writing and editing</li>
              <li>Problem solving</li>
              <li>Creative tasks</li>
              <li>And much more!</li>
            </ul>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <div className="message-avatar">
              {message.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="message-content">
              <div className="message-text">
                {message.content}
                {message.role === 'assistant' && isLoading && index === messages.length - 1 && (
                  <span className="typing-indicator">▋</span>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="chat-input-form">
        <div className="input-container">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message here..."
            disabled={isLoading}
            className="chat-input"
          />
          <div className="button-group">
            {isLoading ? (
              <button type="button" onClick={handleStop} className="stop-btn">
                ⏹️ Stop
              </button>
            ) : (
              <button type="submit" disabled={!input.trim()} className="send-btn">
                ➤ Send
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

export default AbhinayChat;
