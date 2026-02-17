import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// Henter variabler fra Vercel Environment Variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const PLAYER_CODE = "padel2026";
const ADMIN_CODE = "admin2026";

// De 3 divisioner med A, B og C puljer som ønsket
const DIVISIONS = [
  { id: '1A', name: 'Division 1 (A)' }, { id: '1B', name: 'Division 1 (B)' },
  { id: '2A', name: 'Division 2 (A)' }, { id: '2B', name: 'Division 2 (B)' },
  { id: '3A', name: 'Division 3 (A)' }, { id: '3B', name: 'Division 3 (B)' }
];

export default function PadelApp() {
  const [userType, setUserType] = useState(null);
  const [loginInput, setLoginInput] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [selectedDiv, setSelectedDiv] = useState(null);
  const [news, setNews] = useState("Velkommen til Allerød Padel Tour 2026! Vi har arbejdet hårdt på at skabe et fundament for vores turnering.");
  const [newsExpanded, setNewsExpanded] = useState(false);
  const [newNewsText, setNewNewsText] = useState("");

  const handleLogin = () => {
    if (loginInput === ADMIN_CODE) {
      setUserType('admin');
      setActiveTab('home');
    } else if (loginInput === PLAYER_CODE) {
      setUserType('player');
      setActiveTab('home');
    } else {
      alert("Forkert kode!");
    }
  };

  const updateNews = async (text) => {
    setNews(text);
    setNewsExpanded(false);
    // Her kan tilføjes database-logik senere
  };

  if (!userType) {
    return (
      <div style={{ background: '#000', color: '#fff', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        <h1 style={{ color: '#00ff88' }}>Allerød Padel Tour</h1>
        <input 
          type="password" 
          placeholder="KODE" 
          value={loginInput}
          onChange={(e) => setLoginInput(e.target.value)}
          style={{ padding: '12px', borderRadius: '8px', border: 'none', marginBottom: '10px', textAlign: 'center' }}
        />
        <button onClick={handleLogin} style={{ background: '#00ff88', color: '#000', padding: '12px 40px', borderRadius: '8px', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}>LOG IND</button>
      </div>
    );
  }

  return (
    <div style={{ background: '#000', color: '#fff', minHeight: '100vh', fontFamily: 'sans-serif', paddingBottom: '80px' }}>
      <header style={{ padding: '20px', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ color: '#00ff88', margin: 0 }}>APT 2026</h2>
      </header>

      <main style={{ padding: '20px' }}>
        {activeTab === 'home' && (
          <>
            {/* Nyheder sektion med fold-ud */}
            <section 
              onClick={() => setNewsExpanded(!newsExpanded)}
              style={{ background: '#111', padding: '20px', borderRadius: '15px', marginBottom: '20px', cursor: 'pointer', border: '1px solid #222' }}
            >
              <h3 style={{ color: '#00ff88', marginTop: 0, display: 'flex', alignItems: 'center' }}>🔥 Nyheder</h3>
              <p style={{ margin: 0, overflow: 'hidden', display: newsExpanded ? 'block' : '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                {news}
              </p>
              {!newsExpanded && <small style={{ color: '#00ff88', marginTop: '10px', display: 'block' }}>KLIK FOR AT LÆSE MERE</small>}
            </section>

            {/* Programsat felt */}
            <section style={{ background: '#111', padding: '20px', borderRadius: '15px', marginBottom: '20px', border: '1px solid #222' }}>
              <h3 style={{ color: '#5599ff', marginTop: 0 }}>🗓️ Programsat</h3>
              <p style={{ color: '#666', fontSize: '14px' }}>Ingen planlagte kampe lige nu.</p>
            </section>

            {/* Divisioner */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              {DIVISIONS.map(div => (
                <button 
                  key={div.id}
                  onClick={() => { setSelectedDiv(div.id); setActiveTab('dashboard'); }}
                  style={{ background: '#222', color: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #333', fontSize: '14px', fontWeight: 'bold' }}
                >
                  {div.name}
                </button>
              ))}
            </div>
          </>
        )}

        {activeTab === 'dashboard' && (
          <div>
            <button onClick={() => setActiveTab('home')} style={{ color: '#00ff88', background: 'none', border: 'none', padding: 0, marginBottom: '20px', cursor: 'pointer' }}>← Tilbage</button>
            <h3>Stilling - {DIVISIONS.find(d => d.id === selectedDiv)?.name}</h3>
            <div style={{ background: '#111', padding: '20px', borderRadius: '15px', textAlign: 'center', color: '#666' }}>
              Rangliste og resultater hentes...
            </div>
          </div>
        )}

        {activeTab === 'admin' && userType === 'admin' && (
          <div style={{ background: '#111', padding: '20px', borderRadius: '15px' }}>
            <h3 style={{ color: '#00ff88', marginTop: 0 }}>📢 Opdater Nyheder</h3>
            <textarea 
              value={newNewsText}
              onChange={(e) => setNewNewsText(e.target.value)}
              placeholder="Skriv ny besked her..."
              style={{ width: '100%', height: '100px', borderRadius: '8px', padding: '10px', marginBottom: '10px', background: '#222', color: '#fff', border: '1px solid #444' }}
            />
            <button 
              onClick={() => updateNews(newNewsText)}
              style={{ background: '#00ff88', color: '#000', padding: '10px 20px', borderRadius: '8px', border: 'none', fontWeight: 'bold', width: '100%' }}
            >
              OPDATER NYHEDER
            </button>
          </div>
        )}
      </main>

      <nav style={{ position: 'fixed', bottom: 0, width: '100%', height: '70px', background: '#111', borderTop: '1px solid #222', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
        <button onClick={() => setActiveTab('home')} style={{ background: 'none', border: 'none', color: activeTab === 'home' ? '#00ff88' : '#666' }}>Hjem</button>
        <button onClick={() => setActiveTab('dashboard')} style={{ background: 'none', border: 'none', color: activeTab === 'dashboard' ? '#00ff88' : '#666' }}>Stilling</button>
        {userType === 'admin' && (
          <button onClick={() => setActiveTab('admin')} style={{ background: 'none', border: 'none', color: activeTab === 'admin' ? '#00ff88' : '#666' }}>Admin</button>
        )}
      </nav>
    </div>
  );
}