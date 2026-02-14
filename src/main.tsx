import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { insertCoin } from 'playroomkit';
import { GameEngineProvider } from './hooks/useGameEngine';

insertCoin()
  .then(() => {
    const container = document.getElementById('root');

    if (!container) {
      throw new Error("Root container not found");
    }

    const root = ReactDOM.createRoot(container);

    root.render(
      <React.StrictMode>
        <GameEngineProvider>
          <App />
        </GameEngineProvider>
      </React.StrictMode>
    );
  })
  .catch(err => console.error("PlayroomKit initialization failed:", err));