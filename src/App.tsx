import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xhnxkfhzqrsbzymtulrr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhobnhrZmh6cXJzYnp5bXR1bHJyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA5MzIyNTIsImV4cCI6MjA4NjUwODI1Mn0.BhizNOCeT99glQ4FY9U7oVKwh4tC_dyvs-XUCmjChPc';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const PLAYER_CODE = "padel2026";
const ADMIN_CODE = "admin2026";

const DIVISIONS = [
  { id: '1A', name: 'Division 1 (A)' }, { id: '1B', name: 'Division 1 (B)' },
  { id: '2A', name: 'Division 2 (A)' }, { id: '2B', name: 'Division 2 (B)' },
  { id: '3A', name: 'Division 3 (A)' }, { id: '3B', name: 'Division 3 (B)' },
  { id: '4', name: 'Division 4' }, { id: '5', name: 'Division 5' }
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

  useEffect(() => { fetchData(); fetchInfo(); }, []);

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

      scheduled.sort((a, b) => {
        const parseDate = (d) => {
          const parts = d.split(' ')[0].split('/');
          if (parts.length === 2) return `2026-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
          return d;
        };
        return parseDate(a.date).localeCompare(parseDate(b.date));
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

  const renameTeam = async (oldName, divId) => {
    const newName = prompt("Nyt navn til holdet:", oldName);
    if (newName && newName !== oldName) {
      await supabase.from('padel_matches').update({ team_a: newName }).eq('team_a', oldName).eq('division', divId);
      await supabase.from('padel_matches').update({ team_b: newName }).eq('team_b', oldName).eq('division', divId);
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
        const exists = (matches[divId] || []).find(m => (m.t1Name === t1 && m.t2Name === t2) || (m.t1Name === t2 && m.t2Name === t1));
        if (!exists) newMatches.push({ team_a: t1, team_b: t2, division: divId });
      }
    }
    if (newMatches.length > 0) {
      const { error } = await supabase.from('padel_matches').insert(newMatches);
      if (error) alert(error.message);
      fetchData();
    }
  };

  const updateMatchDate = async (matchId) => {
    const newDate = prompt("Indtast dato og tid\nEksempel: 24/02 kl. 18:30");
    if (newDate !== null) {
      await supabase.from('padel_matches').update({ match_date: newDate }).eq('id', matchId);
      fetchData();
    }
  };

  const reportScore = async (matchId, isCompleted) => {
    if (isCompleted && userType !== 'admin') return alert("Kun Admin kan ændre resultat.");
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
          <div style={{ width: '100px', height: '100px', border: '2px solid #fff', borderRadius: '50%', margin: '0 auto 25px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#fff' }}>
            <img src="https://mir-s3-cdn-cf.behance.net/projects/404/a61b92196859059.Y3JvcCw4OTQsNzAwLDIsMA.png" alt="Logo" style={{ width: '85%' }} />
          </div>
          <h1 style={{ color: '#fff', fontSize: '20px' }}>Allerød Padel Tour</h1>
          <input type="password" placeholder="KODE" value={loginInput} onChange={e => setLoginInput(e.target.value)} style={{ width: '100%', padding: '15px', margin: '20px 0', borderRadius: '12px', border: '1px solid #333', backgroundColor: '#000', color: '#fff', textAlign: 'center' }} />
          <button onClick={handleLogin} style={{ width: '100%', padding: '15px', background: '#fff', color: '#000', borderRadius: '12px', fontWeight: 'bold' }}>LOG IND</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#000', color: 'white', fontFamily: 'sans-serif', paddingBottom: '100px' }}>
      <header style={{ background: '#111', padding: '15px 20px', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{fontWeight: 'bold', color: '#00ff88'}}>APT 2026</span>
        <button onClick={() => {setUserType(null); setActiveTab('home');}} style={{ background: '#222', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', fontSize: '10px' }}>LOG UD</button>
      </header>

      <main style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
        
        {activeTab === 'home' && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ marginBottom: '20px' }}>Velkommen 👋</h2>
            
            <div 
              onClick={() => setIsNewsExpanded(!isNewsExpanded)}
              style={{ 
                background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333', textAlign: 'left', marginBottom: '20px',
                cursor: 'pointer', position: 'relative', overflow: 'hidden',
                maxHeight: isNewsExpanded ? 'none' : '120px', transition: 'max-height 0.3s ease-out'
              }}
            >
              <h3 style={{ marginTop: 0, color: '#00ff88', fontSize: '16px' }}>🔥 Nyheder</h3>
              <p style={{ fontSize: '14px', whiteSpace: 'pre-wrap', margin: 0, opacity: isNewsExpanded ? 1 : 0.8 }}>{newsText}</p>
              {!isNewsExpanded && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '50px', background: 'linear-gradient(transparent, #111)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '5px', fontSize: '11px', color: '#00ff88', fontWeight: 'bold' }}>
                  KLIK FOR AT LÆSE MERE...
                </div>
              )}
            </div>

            <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333', textAlign: 'left', marginBottom: '20px' }}>
              <h3 style={{ marginTop: 0, color: '#00d0ff' }}>📅 Programsat</h3>
              {scheduledMatches.length === 0 ? <p style={{fontSize: '11px', color: '#666'}}>Ingen planlagte kampe.</p> : 
                scheduledMatches.map(m => (
                  <div key={m.id} style={{ padding: '8px 0', borderBottom: '1px solid #222', fontSize: '12px' }}>
                    <span style={{color: '#00d0ff', fontWeight: 'bold'}}>{m.date}:</span> {m.t1Name} vs {m.t2Name}
                  </div>
              ))}
            </div>
            <button onClick={() => setActiveTab('rules')} style={{ width: '100%', padding: '15px', background: '#222', borderRadius: '12px', marginBottom: '15px' }}>📖 Se Regler</button>
            <button onClick={() => setActiveTab('dashboard')} style={{ width: '100%', padding: '20px', background: '#fff', color: '#000', borderRadius: '15px', fontWeight: 'bold' }}>🏆 SE STILLING & KAMPE</button>
          </div>
        )}

        {activeTab === 'rules' && (
          <div>
            <button onClick={() => setActiveTab('home')} style={{ color: '#fff', background: 'none', border: 'none', marginBottom: '15px' }}>← Tilbage</button>
            <div style={{ background: '#111', padding: '25px', borderRadius: '15px', border: '1px solid #333' }}>
              <h3 style={{ marginTop: 0, color: '#ffcc00' }}>⚖️ Turneringsregler</h3>
              <p style={{ fontSize: '14px', whiteSpace: 'pre-wrap', lineHeight: '1.7' }}>{rulesText}</p>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div>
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
                {userType === 'admin' && <button onClick={() => addTeam(selectedDiv.id)} style={{background: '#00ff88', color: '#000', border: 'none', padding: '2px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold'}}>+ TILFØJ HOLD</button>}
              </div>
              {(teams[selectedDiv.id] || []).map((t, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #222' }}>
                  <span>{i+1}. {t.name}</span>
                  <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                    {userType === 'admin' && (
                      <>
                        <button onClick={() => renameTeam(t.name, selectedDiv.id)} style={{background: '#444', color: '#fff', border: 'none', fontSize: '9px', padding: '3px 6px', borderRadius: '3px'}}>Ret</button>
                        <button onClick={() => {
                          const original = rawMatches.find(rm => rm.team_a === t.name && rm.team_b === 'Afventer' && rm.division === selectedDiv.id);
                          if(original) deleteItem(original.id); else alert("Slet venligst holdets kampe først");
                        }} style={{background: '#ff4444', color: '#fff', border: 'none', fontSize: '9px', padding: '3px 6px', borderRadius: '3px'}}>Slet</button>
                      </>
                    )}
                    <span style={{fontWeight: 'bold', color: '#00ff88'}}>{t.points} P</span>
                  </div>
                </div>
              ))}
              {userType === 'admin' && <button onClick={() => generateMatches(selectedDiv.id)} style={{ width: '100%', marginTop: '15px', padding: '10px', background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '8px', fontSize: '11px' }}>GENERER ALLE KAMPE</button>}
            </div>
            <p style={{fontSize: '10px', opacity: 0.5}}>KAMPE</p>
            {(matches[selectedDiv.id] || []).map(m => (
              <div key={m.id} style={{ background: '#111', padding: '15px', borderRadius: '12px', marginBottom: '10px', border: '1px solid #333' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div onClick={() => updateMatchDate(m.id)} style={{cursor: 'pointer'}}>
                    <div style={{fontSize: '13px', fontWeight: 'bold'}}>{m.t1Name} vs {m.t2Name}</div>
                    <div style={{fontSize: '11px', color: '#00d0ff'}}>📅 {m.date || 'Sæt dato'}</div>
                  </div>
                  <div style={{display: 'flex', gap: '5px'}}>
                    {userType === 'admin' && <button onClick={() => deleteItem(m.id)} style={{background: 'none', border: 'none', color: '#ff4444', fontSize: '14px', marginRight: '5px'}}>×</button>}
                    <button onClick={() => reportScore(m.id, m.completed)} style={{ background: '#fff', color: '#000', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold' }}>{m.completed ? m.score : 'Tast'}</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'admin' && userType === 'admin' && (
          <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333' }}>
            <h3 style={{color: '#00ff88', marginTop: 0}}>📢 Tekst-opdatering</h3>
            <label style={{fontSize: '11px'}}>NYHEDER:</label>
            <textarea value={newsText} onChange={(e) => setNewsText(e.target.value)} style={{ width: '100%', height: '80px', background: '#000', color: '#fff', border: '1px solid #333', borderRadius: '8px', padding: '10px', marginBottom: '15px' }} />
            <button onClick={() => updateInfo('news', newsText)} style={{ width: '100%', padding: '12px', background: '#00ff88', color: '#000', fontWeight: 'bold', borderRadius: '8px', marginBottom: '20px' }}>GEM NYHEDER</button>
            <label style={{fontSize: '11px'}}>REGLER:</label>
            <textarea value={rulesText} onChange={(e) => setRulesText(e.target.value)} style={{ width: '100%', height: '80px', background: '#000', color: '#fff', border: '1px solid #333', borderRadius: '8px', padding: '10px', marginBottom: '15px' }} />
            <button onClick={() => updateInfo('rules', rulesText)} style={{ width: '100%', padding: '12px', background: '#ffcc00', color: '#000', fontWeight: 'bold', borderRadius: '8px' }}>GEM REGLER</button>
          </div>
        )}

        <div style={{ marginTop: '50px', borderTop: '1px solid #333', paddingTop: '20px', textAlign: 'center' }}>
          <p style={{ fontSize: '10px', opacity: 0.5, marginBottom: '15px' }}>STØTTET AF</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
            <div style={{ width: '85px', height: '55px', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5px' }}><img src="https://portal.halbooking.dk/images/intro_items/AT-TENNIS01/010_12102024124112.JPG" alt="S1" style={{ maxWidth: '100%', maxHeight: '100%' }} /></div>
            <div style={{ width: '85px', height: '55px', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5px' }}><img src="https://portal.halbooking.dk/images/intro_items/AT-TENNIS01/010_28082024135349.JPG" alt="S2" style={{ maxWidth: '100%', maxHeight: '100%' }} /></div>
            <div style={{ width: '85px', height: '55px', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5px' }}><img src="https://portal.halbooking.dk/images/intro_items/AT-TENNIS01/010_21012025163532.JPG" alt="S3" style={{ maxWidth: '100%', maxHeight: '100%' }} /></div>
          </div>
        </div>
      </main>

      <nav style={{ position: 'fixed', bottom: 0, width: '100%', height: '70px', background: '#111', display: 'flex', justifyContent: 'space-around', alignItems: 'center', borderTop: '1px solid #333' }}>
        <button onClick={() => setActiveTab('home')} style={{ background: 'none', border: 'none', color: activeTab === 'home' ? '#00ff88' : '#666', fontWeight: 'bold' }}>🏠 HJEM</button>
        <button onClick={() => setActiveTab('dashboard')} style={{ background: 'none', border: 'none', color: activeTab === 'dashboard' || activeTab === 'detail' ? '#fff' : '#666', fontWeight: 'bold' }}>🏆 STILLING</button>
        {userType === 'admin' && <button onClick={() => setActiveTab('admin')} style={{ background: 'none', border: 'none', color: activeTab === 'admin' ? '#fff' : '#666', fontWeight: 'bold' }}>⚙️ ADMIN</button>}
      </nav>
    </div>
  );
}
