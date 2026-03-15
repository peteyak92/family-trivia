import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HostView from './components/HostView';
import PlayerView from './components/PlayerView';

export default function App() {
  return (
    <Routes>
      <Route path="/host" element={<HostView />} />
      <Route path="*" element={<PlayerView />} />
    </Routes>
  );
}
