import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './styles.css';
import { Home } from './pages/Home';
import { HostGame } from './pages/HostGame';
import { PlayerGame } from './pages/PlayerGame';
import { QuestionPackManager } from './pages/QuestionPackManager';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host" element={<HostGame />} />
        <Route path="/join" element={<PlayerGame />} />
        <Route path="/packs" element={<QuestionPackManager />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
