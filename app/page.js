"use client";
import { useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChat = async () => {
    setLoading(true);
    setResponse("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: [{ role: "user", content: message }] }),
      });

      if (!res.ok) {
        throw new Error('Failed to get response');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              setLoading(false);
              return;
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullResponse += parsed.content;
                setResponse(fullResponse);
              }
            } catch (e) {
              // Ignore parsing errors for incomplete chunks
            }
          }
        }
      }
    } catch (error) {
      setResponse("Error: " + error.message);
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1>AI Chat Application</h1>
      
      <div style={{ marginBottom: "30px", textAlign: "center" }}>
        <Link 
          href="/AbhinayChat" 
          style={{
            display: "inline-block",
            padding: "15px 30px",
            backgroundColor: "#667eea",
            color: "white",
            textDecoration: "none",
            borderRadius: "12px",
            fontSize: "18px",
            fontWeight: "600",
            boxShadow: "0 4px 12px rgba(102, 126, 234, 0.3)",
            transition: "all 0.2s ease",
          }}
          onMouseOver={(e) => {
            e.target.style.transform = "translateY(-2px)";
            e.target.style.boxShadow = "0 6px 16px rgba(102, 126, 234, 0.4)";
          }}
          onMouseOut={(e) => {
            e.target.style.transform = "translateY(0)";
            e.target.style.boxShadow = "0 4px 12px rgba(102, 126, 234, 0.3)";
          }}
        >
          🚀 Open Streaming Chat App
        </Link>
      </div>

      <div style={{ 
        background: "rgba(0,0,0,0.05)", 
        padding: "30px", 
        borderRadius: "12px",
        border: "1px solid #00FFFF"
      }}>
        <h2>Quick Test (Basic Mode)</h2>
        
        <div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Enter your message to test the API..."
            rows={4}
            style={{ 
              width: "100%", 
              marginBottom: "15px",
              padding: "12px",
              borderRadius: "8px",
              border: "1px solid #006400",
              fontSize: "16px"
            }}
          />
        </div>

        <div>
          <button
            onClick={handleChat}
            disabled={loading || !message.trim()}
            style={{
              padding: "12px 24px",
              backgroundColor: loading ? "#90EE90" : "#22c55e",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "16px",
              fontWeight: "500",
            }}
          >
            {loading ? "Generating..." : "Send Message"}
          </button>
        </div>

        {response && (
          <div style={{
            border: "1px solid #00CED1",
            padding: "20px",
            marginTop: "20px",
            borderRadius: "8px",
            backgroundColor: "white",
            whiteSpace: "pre-wrap",
            lineHeight: "1.6"
          }}>
            {response}
          </div>
        )}
      </div>
    </div>
  );
}
