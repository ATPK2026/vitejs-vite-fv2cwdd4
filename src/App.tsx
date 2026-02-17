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
  { id: '1A', name: 'Division 1 (A)' }, { id: '1B', name: 'Division 1 (B)' }, { id: '1C', name: 'Division 1 (C)' },
  { id: '2A', name: 'Division 2 (A)' }, { id: '2B', name: 'Division 2 (B)' }, { id: '2C', name: 'Division 2 (C)' },
  { id: '3A', name: 'Division 3 (A)' }, { id: '3B', name: 'Division 3 (B)' }, { id: '3C', name: 'Division 3 (C)' }
];

export default function PadelApp() {
  const [userType, setUserType] = useState(null); 
  const [loginInput, setLoginInput] = useState('');
  const [activeTab, setActiveTab] = useState('home'); 
  const [selectedDiv, setSelectedDiv] = useState(null);
  const [teams, setTeams] = useState({});
  const [matches, setMatches] = useState({});
  const [rawMatches, setRawMatches] = useState([]); 
  const [scheduledMatches, setScheduledMatches] = useState([]);
  const [newsText, setNewsText] = useState("Henter nyheder...");
  const [rulesText, setRulesText] = useState("Henter regler...");
  const [isNewsExpanded, setIsNewsExpanded] = useState(false);

  useEffect(() => { 
    if (supabaseUrl && supabaseAnonKey) {
      fetchData(); 
      fetchInfo(); 
    }
  }, []);

  const fetchInfo = async () => {
    const { data } = await supabase.from('padel_matches').select('info_type, info_content').not('info_type', 'is', null);
    if (data) {
      const news = data.find(i => i.info_type === 'news');
      const rules = data.find(i => i.info_type === 'rules');
      if (news) setNewsText(news.info_content);
      if (rules) setRulesText(rules.info_content);
    }
  };

  const updateInfo = async (type, content) => {
    const { error } = await supabase.from('padel_matches').upsert({ info_type: type, info_content: content }, { onConflict: 'info_type' });
    if (error) alert("Fejl: " + error.message);
    else { alert("Gemt! 🎉"); fetchInfo(); }
  };

  const fetchData = async () => {
    const { data, error } = await supabase.from('padel_matches').select('*');
    if (error) console.error('Fejl:', error);
    else if (data) {
      setRawMatches(data);
      const tempTeams = {}; const tempMatches = {};
      const scheduled = [];

      data.filter(i => i.team_a && !i.info_type).forEach(item => {
        const divId = item.division || '1A';
        if (!tempTeams[divId]) tempTeams[divId] = [];
        if (!tempMatches[divId]) tempMatches[divId] = [];

        if (!tempTeams[divId].find(t => t.name === item.team_a)) {
          tempTeams[divId].push({ id: item.id, name: item.team_a, points: 0 });
        }
        if (item.team_b && item.team_b !== 'Afventer' && !tempTeams[divId].find(t => t.name === item.team_b)) {
          tempTeams[divId].push({ id: item.id + "_b", name: item.team_b, points: 0 });
        }

        if (item.team_a && item.team_b && item.team_b !== 'Afventer') {
          const matchObj = { id: item.id, t1Name: item.team_a, t2Name: item.team_b, score: item.result_text || "0-0", completed: !!item.result_text, date: item.match_date || null };
          tempMatches[divId].push(matchObj);
          if (item.match_date && !item.result_text) scheduled.push(matchObj);

          if (item.result_text) {
            const winner = calculateWinner(item.result_text, item.team_a, item.team_b);
            if (winner) {
              const tObj = tempTeams[divId].find(t => t.name === winner);
              if (tObj) tObj.points += 2;
            }
          }
        }
      });

      setScheduledMatches(scheduled);
      Object.keys(tempTeams).forEach(div => tempTeams[div].sort((a, b) => b.points - a.points));
      setTeams(tempTeams); setMatches(tempMatches);
    }
  };

  const calculateWinner = (scoreStr, t1, t2) => {
    const sets = scoreStr.split(',');
    let aWins = 0; let bWins = 0;
    sets.forEach(s => {
      const p = s.split('-').map(n => parseInt(n.trim()));
      if (p.length === 2) { if (p[0] > p[1]) aWins++; else if (p[1] > p[0]) bWins++; }
    });
    return aWins > bWins ? t1 : (bWins > aWins ? t2 : null);
  };

  const deleteItem = async (id) => {
    if (confirm("Vil du slette dette?")) {
      await supabase.from('padel_matches').delete().eq('id', id);
      fetchData();
    }
  };

  const addTeam = async (divId) => {
    const teamName = prompt("Indtast holdnavn:");
    if (teamName) {
      await supabase.from('padel_matches').insert([{ team_a: teamName, team_b: 'Afventer', division: divId }]);
      fetchData();
    }
  };

  const generateMatches = async (divId) => {
    const currentTeams = teams[divId] || [];
    if (currentTeams.length < 2) return alert("Tilføj mindst 2 hold først.");
    const newMatches = [];
    for (let i = 0; i < currentTeams.length; i++) {
      for (let j = i + 1; j < currentTeams.length; j++) {
        const t1 = currentTeams[i].name;
        const t2 = currentTeams[j].name;
        newMatches.push({ team_a: t1, team_b: t2, division: divId });
      }
    }
    await supabase.from('padel_matches').insert(newMatches);
    fetchData();
  };

  const updateMatchDate = async (matchId) => {
    const newDate = prompt("Indtast dato (f.eks. 24/02 kl. 18:30)");
    if (newDate) {
      await supabase.from('padel_matches').update({ match_date: newDate }).eq('id', matchId);
      fetchData();
    }
  };

  const reportScore = async (matchId) => {
    const scoreStr = prompt('Resultat (f.eks. 6-4, 6-2)');
    if (scoreStr) {
      await supabase.from('padel_matches').update({ result_text: scoreStr }).eq('id', matchId);
      fetchData();
    }
  };

  const handleLogin = () => {
    if (loginInput === ADMIN_CODE) setUserType('admin');
    else if (loginInput === PLAYER_CODE) setUserType('player');
    else alert("Forkert kode!");
  };

  if (!userType) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'sans-serif' }}>
        <div style={{ textAlign: 'center', background: '#111', padding: '40px', borderRadius: '25px', width: '320px', border: '1px solid #333' }}>
          <h1 style={{ color: '#fff', fontSize: '20px', marginBottom: '25px' }}>Allerød Padel Tour</h1>
          <input type="password" placeholder="KODE" value={loginInput} onChange={e => setLoginInput(e.target.value)} style={{ width: '100%', padding: '15px', marginBottom: '20px', borderRadius: '12px', border: '1px solid #333', backgroundColor: '#000', color: '#fff', textAlign: 'center' }} />
          <button onClick={handleLogin} style={{ width: '100%', padding: '15px', background: '#fff', color: '#000', borderRadius: '12px', fontWeight: 'bold' }}>LOG IND</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#000', color: 'white', fontFamily: 'sans-serif', paddingBottom: '100px' }}>
      <header style={{ background: '#111', padding: '15px 20px', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{fontWeight: 'bold', color: '#00ff88'}}>APT 2026</span>
        <button onClick={() => setUserType(null)} style={{ background: '#222', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', fontSize: '10px' }}>LOG UD</button>
      </header>

      <main style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
        {activeTab === 'home' && (
          <div style={{ textAlign: 'center' }}>
            <div onClick={() => setIsNewsExpanded(!isNewsExpanded)} style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333', textAlign: 'left', marginBottom: '20px', cursor: 'pointer' }}>
              <h3 style={{ marginTop: 0, color: '#00ff88', fontSize: '16px' }}>🔥 Nyheder</h3>
              <p style={{ fontSize: '14px', whiteSpace: 'pre-wrap', margin: 0 }}>{newsText}</p>
            </div>
            <button onClick={() => setActiveTab('dashboard')} style={{ width: '100%', padding: '20px', background: '#fff', color: '#000', borderRadius: '15px', fontWeight: 'bold' }}>🏆 SE STILLING & KAMPE</button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div>
            <button onClick={() => setActiveTab('home')} style={{ color: '#fff', background: 'none', border: 'none', marginBottom: '15px' }}>← Tilbage</button>
            <h2 style={{ marginBottom: '20px' }}>Vælg Division</h2>
            {DIVISIONS.map(div => (
              <button key={div.id} onClick={() => {setSelectedDiv(div); setActiveTab('detail')}} style={{ width: '100%', backgroundColor: '#111', padding: '20px', marginBottom: '10px', color: 'white', border: '1px solid #333', borderRadius: '15px', textAlign: 'left', display: 'flex', justifyContent: 'space-between' }}>
                {div.name} <span>❯</span>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'detail' && selectedDiv && (
          <div>
            <button onClick={() => setActiveTab('dashboard')} style={{ color: '#fff', background: 'none', border: 'none', marginBottom: '15px' }}>← Tilbage</button>
            <div style={{ background: '#111', padding: '15px', borderRadius: '15px', border: '1px solid #333', marginBottom: '20px' }}>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '10px'}}>
                <p style={{fontSize: '10px', opacity: 0.5}}>STILLING - {selectedDiv.name}</p>
                {userType === 'admin' && <button onClick={() => addTeam(selectedDiv.id)} style={{background: '#00ff88', color: '#000', border: 'none', padding: '2px 8px', borderRadius: '4px', fontSize: '10px'}}>+ HOLD</button>}
              </div>
              {(teams[selectedDiv.id] || []).map((t, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #222' }}>
                  <span>{i+1}. {t.name}</span>
                  <span style={{fontWeight: 'bold', color: '#00ff88'}}>{t.points} P</span>
                </div>
              ))}
              {userType === 'admin' && <button onClick={() => generateMatches(selectedDiv.id)} style={{ width: '100%', marginTop: '15px', padding: '10px', background: '#222', color: '#fff', borderRadius: '8px', fontSize: '11px' }}>GENERER KAMPE</button>}
            </div>

            <p style={{fontSize: '10px', opacity: 0.5}}>KAMPE</p>
            {(matches[selectedDiv.id] || []).map(m => (
              <div key={m.id} style={{ background: '#111', padding: '15px', borderRadius: '12px', marginBottom: '10px', border: '1px solid #333' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div onClick={() => updateMatchDate(m.id)} style={{cursor: 'pointer'}}>
                    <div style={{fontSize: '13px', fontWeight: 'bold'}}>{m.t1Name} vs {m.t2Name}</div>
                    <div style={{fontSize: '11px', color: '#00d0ff'}}>📅 {m.date || 'Sæt dato'}</div>
                  </div>
                  <button onClick={() => reportScore(m.id)} style={{ background: '#fff', color: '#000', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold' }}>{m.completed ? m.score : 'Tast'}</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'admin' && userType === 'admin' && (
          <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333' }}>
            <h3 style={{color: '#00ff88', marginTop: 0}}>📢 Opdater Nyheder</h3>
            <textarea value={newsText} onChange={(e) => setNewsText(e.target.value)} style={{ width: '100%', height: '100px', background: '#000', color: '#fff', border: '1px solid #333', borderRadius: '8px', padding: '10px', marginBottom: '15px' }} />
            <button onClick={() => updateInfo('news', newsText)} style={{ width: '100%', padding: '12px', background: '#00ff88', color: '#000', fontWeight: 'bold', borderRadius: '8px' }}>GEM NYHEDER</button>
          </div>
        )}
      </main>

      <nav style={{ position: 'fixed', bottom: 0, width: '100%', height: '70px', background: '#111', display: 'flex', justifyContent: 'space-around', alignItems: 'center', borderTop: '1px solid #333' }}>
        <button onClick={() => setActiveTab('home')} style={{ background: 'none', border: 'none', color: activeTab === 'home' ? '#00ff88' : '#666', fontWeight: 'bold' }}>🏠 HJEM</button>
        <button onClick={() => setActiveTab('dashboard')} style={{ background: 'none', border: 'none', color: activeTab === 'dashboard' || activeTab === 'detail' ? '#fff' : '#666', fontWeight: 'bold' }}>🏆 STILLING</button>
        {userType === 'admin' && <button onClick={() => setActiveTab('admin')} style={{ background: 'none', border: 'none', color: activeTab === 'admin' ? '#fff' : '#666', fontWeight: 'bold' }}>⚙️ ADMIN</button>}
      </nav>
    </div>
  );
}
