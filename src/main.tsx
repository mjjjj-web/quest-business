// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "swiper/css";
import './index.css';
import { BrowserRouter } from "react-router-dom";

try {
  const rootElement = document.getElementById("root");
  
  if (!rootElement) {
    throw new Error("Element #root nie został znaleziony!");
  }
  
  const root = ReactDOM.createRoot(rootElement);
  
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
  
} catch (error) {
  console.error("❌ Błąd podczas renderowania aplikacji:", error);
  
  // Pokaż błąd na stronie
  const rootElement = document.getElementById("root");
  if (rootElement) {
    rootElement.innerHTML = `
      <div style="
        background: linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 25%, #262626 50%, #1a1a1a 75%, #0a0a0a 100%);
        color: white;
        padding: 2rem;
        text-align: center;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
      ">
        <div>
          <h1 style="color: #ef4444; margin-bottom: 1rem;">🚨 Błąd aplikacji</h1>
          <p style="color: #d1d5db; margin-bottom: 1rem;">Wystąpił błąd podczas ładowania aplikacji:</p>
          <pre style="
            background: rgba(0,0,0,0.3);
            padding: 1rem;
            border-radius: 8px;
            color: #fca5a5;
            text-align: left;
            overflow-x: auto;
          ">${error instanceof Error ? error.message : String(error) || 'Nieznany błąd'}</pre>
          <p style="color: #9ca3af; margin-top: 1rem; font-size: 0.9rem;">
            Sprawdź konsolę przeglądarki (F12) aby zobaczyć szczegóły błędu.
          </p>
        </div>
      </div>
    `;
  }
}
