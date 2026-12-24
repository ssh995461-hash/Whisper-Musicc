import { useEffect, useMemo, useRef, useState } from 'react'
import { Home, Search, Heart, Play, Pause, SkipBack, SkipForward, Plus, Music2, Volume2, Headphones, Sparkles, Upload } from 'lucide-react'

const safeCover = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#641b3c"/><stop offset="1" stop-color="#100d19"/></linearGradient><radialGradient id="r"><stop stop-color="#ff9fc4" stop-opacity=".7"/><stop offset="1" stop-color="#ff9fc4" stop-opacity="0"/></radialGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="430" cy="150" r="250" fill="url(#r)"/><circle cx="300" cy="300" r="175" fill="none" stroke="#ffd9e9" stroke-opacity=".55" stroke-width="3"/><circle cx="300" cy="300" r="110" fill="none" stroke="#ffe66b" stroke-opacity=".6" stroke-width="3"/><path d="M90 420 Q300 170 510 420" fill="none" stroke="#ff78ad" stroke-width="4"/><text x="300" y="520" text-anchor="middle" fill="#ffe4ef" font-family="Arial" font-size="28" letter-spacing="9">WHISPER</text></svg>')

const tracks = [
  { id: 1, title: 'Night Changes', artist: 'One Direction', mood: 'Chill', genre: 'Pop', cover: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600', audio: '' },
  { id: 2, title: 'Golden Hour', artist: 'JVKE', mood: 'Happy', genre: 'Pop', cover: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600', audio: '' },
  { id: 3, title: 'Ocean Eyes', artist: 'Billie Eilish', mood: 'Sad', genre: 'Indie', cover: 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=600', audio: '' },
  { id: 4, title: 'Midnight City', artist: 'M83', mood: 'Focus', genre: 'Electronic', cover: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600', audio: '' },
  { id: 5, title: 'Sunset Lover', artist: 'Petit Biscuit', mood: 'Chill', genre: 'Electronic', cover: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=600', audio: '' },
  { id: 6, title: 'Levitating', artist: 'Dua Lipa', mood: 'Happy', genre: 'Dance', cover: safeCover, audio: '' },
]
const moods = ['All', 'Chill', 'Happy', 'Sad', 'Focus']
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const offlineMessage = 'Internet went to date with your ex. Try again later.'
const isConnectionError = error => (typeof navigator !== 'undefined' && navigator.onLine === false) || error instanceof TypeError || /network|fetch failed|failed to fetch|load failed|internet|connection/i.test(error?.message || '')

export default function App() {
  const [query, setQuery] = useState('')
  const [showIntro, setShowIntro] = useState(true)
  const [welcomeComplete, setWelcomeComplete] = useState(() => read('whisper-welcome-complete', false))
  const [allowLocationPreference, setAllowLocationPreference] = useState(() => read('whisper-location-preference', false))
  const [allowCameraPreference, setAllowCameraPreference] = useState(() => read('whisper-camera-preference', false))
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [youtubeKey, setYoutubeKey] = useState(() => read('whisper-youtube-api-key', import.meta.env.VITE_YOUTUBE_API_KEY || ''))
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [youtubeLinkError, setYoutubeLinkError] = useState('')
  const [searchTracks, setSearchTracks] = useState([])
  const [youtubeTrending, setYoutubeTrending] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [mood, setMood] = useState('All')
  const [liked, setLiked] = useState(() => read('whisper-liked', []))
  const [playlists, setPlaylists] = useState(() => read('whisper-playlists', [{ id: 1, name: 'My playlist', ids: [] }]))
  const [activeList, setActiveList] = useState('Home')
  const [current, setCurrent] = useState(tracks[0])
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [moodLighting, setMoodLighting] = useState(() => read('whisper-mood-lighting', false))
  const [playbackError, setPlaybackError] = useState('')
  const [showNowPlaying, setShowNowPlaying] = useState(false)
  const [createdUploads, setCreatedUploads] = useState([])
  const [createTitle, setCreateTitle] = useState('')
  const [createArtist, setCreateArtist] = useState('')
  const [createFile, setCreateFile] = useState(null)
  const [createMessage, setCreateMessage] = useState('')
  const [flowOpen, setFlowOpen] = useState(false)
  const [flowInput, setFlowInput] = useState('')
  const [flowBusy, setFlowBusy] = useState(false)
  const [flowMessages, setFlowMessages] = useState([{ role: 'assistant', content: 'Hey! I’m Flow, your WHISPER AI. Ask me anything or tell me your mood and I’ll suggest music. ✨' }])
  const audio = useRef(null)
  const youtubeMount = useRef(null)
  const youtubePlayer = useRef(null)
  const lastProgressUpdate = useRef(0)
  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), 5000)
    return () => window.clearTimeout(timer)
  }, [])
  const mapYouTubeTrack = item => ({ id: 'youtube-' + item.id.videoId, youtubeVideoId: item.id.videoId, title: item.snippet.title, artist: item.snippet.channelTitle, mood: 'All', genre: 'YouTube', cover: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || safeCover, audio: '' });
  const searchYouTube = async (term, signal) => {
    if (!youtubeKey) throw new Error('Set VITE_YOUTUBE_API_KEY in StackBlitz .env and restart the server.');
    const params = new URLSearchParams({part:'snippet',type:'video',videoCategoryId:'10',videoEmbeddable:'true',maxResults:'20',q:term,key:youtubeKey});
    const response = await fetch('https://www.googleapis.com/youtube/v3/search?' + params, {signal});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'YouTube search failed');
    return (data.items || []).filter(x => x.id?.videoId).map(mapYouTubeTrack);
  };
  useEffect(() => {
    const controller = new AbortController();
    searchYouTube('trending music', controller.signal).then(setYoutubeTrending).catch(e => { if(e.name !== 'AbortError') setSearchError(e.message) });
    return () => controller.abort();
  }, [youtubeKey]);
  useEffect(() => {
    const term = query.trim();
    if (!term) { setSearchTracks([]); setSearchError(''); setSearching(false); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true); setSearchError('');
      try { setSearchTracks(await searchYouTube(term, controller.signal)); }
      catch(e) { if(e.name !== 'AbortError') { setSearchTracks([]); setSearchError(e.message); } }
      finally { if(!controller.signal.aborted) setSearching(false); }
    }, 450);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, youtubeKey]);
  useEffect(() => localStorage.setItem('whisper-mood-lighting', JSON.stringify(moodLighting)), [moodLighting])
  useEffect(() => localStorage.setItem('whisper-liked', JSON.stringify(liked)), [liked])
  useEffect(() => localStorage.setItem('whisper-playlists', JSON.stringify(playlists)), [playlists])
  useEffect(() => {
    if (!showNowPlaying || !current.youtubeVideoId || !youtubeMount.current) {
      if (youtubePlayer.current) { try { youtubePlayer.current.destroy() } catch {} youtubePlayer.current = null }
      return
    }
    let cancelled = false
    // YouTube documents onYouTubeIframeAPIReady as the reliable API-ready signal.
    // A script load event alone can fire before YT.Player is available.
    const previousReady = window.onYouTubeIframeAPIReady
    const createPlayer = () => {
      if (cancelled || !youtubeMount.current || !window.YT?.Player) return
      if (youtubePlayer.current) { try { youtubePlayer.current.destroy() } catch {} youtubePlayer.current = null }
      youtubePlayer.current = new window.YT.Player(youtubeMount.current, {
        width: '100%', height: '100%', videoId: current.youtubeVideoId,
        playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0, enablejsapi: 1, origin: window.location.origin },
        events: {
          onReady: event => {
            if (cancelled) return
            setPlaybackError('')
            // Mobile browsers may block autoplay; the visible player controls remain available.
            event.target.playVideo()
          },
          onStateChange: event => {
            if (cancelled) return
            if (event.data === window.YT.PlayerState.PLAYING) { setPlaying(true); setPlaybackError('') }
            if (event.data === window.YT.PlayerState.PAUSED || event.data === window.YT.PlayerState.ENDED) setPlaying(false)
            if (event.data === window.YT.PlayerState.ENDED) next()
          },
          onError: event => {
            if (!cancelled) {
              setPlaying(false)
              const messages = {
                2: 'This YouTube video link is invalid.',
                5: 'YouTube could not decode this video in the embedded player.',
                100: 'This video is unavailable or private.',
                101: 'The video owner does not allow playback inside other apps.',
                150: 'The video owner does not allow playback inside other apps.',
                153: 'YouTube did not receive a valid referrer. Open Whisper from its HTTPS website in Chrome; some Android WebViews block embedded playback.'
              }
              setPlaybackError(messages[event.data] || 'YouTube could not play this video. Try another result.')
            }
          }
        }
      })
    }
    const handleApiReady = () => {
      try { previousReady?.() } catch {}
      createPlayer()
    }
    if (window.YT?.Player) {
      createPlayer()
    } else {
      window.onYouTubeIframeAPIReady = handleApiReady
      let script = document.getElementById('whisper-youtube-iframe-api')
      if (!script) {
        script = document.createElement('script')
        script.id = 'whisper-youtube-iframe-api'
        script.src = 'https://www.youtube.com/iframe_api'
        script.onerror = () => { if (!cancelled) setPlaybackError('Could not load the YouTube player. Check your internet connection and try again.') }
        document.head.appendChild(script)
      }
    }
    return () => {
      cancelled = true
      if (window.onYouTubeIframeAPIReady === handleApiReady) window.onYouTubeIframeAPIReady = previousReady || null
      if (youtubePlayer.current) { try { youtubePlayer.current.destroy() } catch {} youtubePlayer.current = null }
    }
  }, [current.youtubeVideoId, showNowPlaying])
  // Playback starts directly from user click handlers to respect browser audio permissions.
  const visible = useMemo(() => {
    if (query.trim()) return [...createdUploads.filter(t => (t.title + ' ' + t.artist).toLowerCase().includes(query.trim().toLowerCase())), ...searchTracks].filter(t => mood === 'All' || t.mood === mood)
    let catalogue = youtubeTrending;
    let list = activeList === 'Liked Songs' ? catalogue.filter(t => liked.includes(t.id)) : activeList === 'Home' || activeList === 'Search' ? catalogue : playlists.filter(p => p.name === activeList).flatMap(p => catalogue.filter(t => p.ids.includes(t.id)))
    return list.filter(t => mood === 'All' || t.mood === mood)
  }, [query, searchTracks, mood, liked, playlists, activeList, youtubeTrending, createdUploads])
  const publishLocalUpload = () => {
    if (!createTitle.trim() || !createArtist.trim() || !createFile) {
      setCreateMessage('Add a song title, artist name, and an audio or video file.')
      return
    }
    if (!createFile.type.startsWith('audio/') && !createFile.type.startsWith('video/')) {
      setCreateMessage('Please choose a supported audio or video file.')
      return
    }
    const url = URL.createObjectURL(createFile)
    const item = {
      id: 'created-' + Date.now(),
      title: createTitle.trim(),
      artist: createArtist.trim(),
      mood: 'All',
      genre: 'Community',
      cover: safeCover,
      audio: createFile.type.startsWith('audio/') ? url : '',
      videoUrl: createFile.type.startsWith('video/') ? url : '',
      localOnly: true
    }
    setCreatedUploads(items => [item, ...items])
    setCreateTitle('')
    setCreateArtist('')
    setCreateFile(null)
    setCreateMessage('Added on this device. Community publishing will be enabled when secure shared storage and review are connected.')
  }
  const choose = async t => {
    setPlaybackError(''); setCurrent(t); setProgress(0); setPlaying(false); setShowNowPlaying(true);
    if (t.youtubeVideoId) return;
    if (t.localOnly && t.audio) { const el = audio.current; if (!el) return; el.pause(); el.src = t.audio; el.load(); try { await el.play(); setPlaying(true); } catch { setPlaybackError('Local audio could not play.'); } return; }
    setPlaybackError('No playable YouTube video ID was returned for this result.');
  };
  const togglePlayback = async () => {
    if (current.youtubeVideoId) { const player = youtubePlayer.current; if (!player) { setPlaybackError('YouTube player is still loading.'); return; } try { const state = player.getPlayerState(); if (state === window.YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); setPlaybackError(''); } catch { setPlaybackError('YouTube player is not ready yet.'); } return; }
    const el = audio.current; if (!el || !el.src) { setPlaybackError('Choose a YouTube Music result or local audio upload.'); return; }
    if (el.paused) { try { await el.play(); setPlaying(true); setPlaybackError(''); } catch { setPlaying(false); setPlaybackError('Audio could not start.'); } } else { el.pause(); setPlaying(false); }
  };
  const sendToFlow = async (message = flowInput) => {
    const content = message.trim()
    if (!content || flowBusy) return
    const nextMessages = [...flowMessages, { role: 'user', content }]
    setFlowMessages(nextMessages)
    setFlowInput('')
    setFlowBusy(true)
    try {
      const response = await fetch('/api/flow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: nextMessages.slice(-12).map(({ role, content }) => ({ role, content })) }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Flow is temporarily unavailable.')
      setFlowMessages(items => [...items, { role: 'assistant', content: data.answer || 'I could not create a reply. Try again.' }])
    } catch (error) { setFlowMessages(items => [...items, { role: 'assistant', content: error.message || 'Flow could not connect. Please try again.' }]) }
    finally { setFlowBusy(false) }
  }
  const toggleLike = id => setLiked(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id])
  const addPlaylist = () => { const name = prompt('Name your playlist'); if (name?.trim()) setPlaylists(v => [...v, { id: Date.now(), name: name.trim(), ids: [] }]) }
  const addToPlaylist = id => { const target = playlists[0]; if (target) setPlaylists(v => v.map(p => p.id === target.id ? { ...p, ids: [...new Set([...p.ids, id])] } : p)); alert('Added to ' + (target?.name || 'playlist')) }
  const openInYouTubeMusic = t => { const url = 'https://music.youtube.com/search?q=' + encodeURIComponent(t.title + ' ' + t.artist); window.open(url, '_blank', 'noopener,noreferrer') }
  const playYouTubeLink = async () => {
    try {
      const url = new URL(youtubeUrl.trim())
      if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Use a valid YouTube video link.')
      const host = url.hostname.toLowerCase().replace(/^www\./, '')
      let videoId = ''
      if (host === 'youtu.be') videoId = url.pathname.split('/').filter(Boolean)[0] || ''
      else if (['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
        const parts = url.pathname.split('/').filter(Boolean)
        videoId = url.searchParams.get('v') || (['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : '')
      } else throw new Error('Use a YouTube or YouTube Music video link.')
      if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error('Paste a valid YouTube video link.')
      const track = { id: 'youtube-' + videoId, youtubeVideoId: videoId, title: 'YouTube music video', artist: 'YouTube', mood: 'All', genre: 'YouTube', cover: tracks[0].cover, audio: '' }
      setCurrent(track); setProgress(0); setPlaying(false); setPlaybackError(''); setYoutubeLinkError(''); setShowNowPlaying(true)
      try {
        const response = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId))
        if (response.ok) {
          const info = await response.json()
          setCurrent(previous => previous.youtubeVideoId === videoId ? {
            ...previous,
            title: info.title || previous.title,
            artist: info.author_name || previous.artist,
            cover: info.thumbnail_url || previous.cover
          } : previous)
        }
      } catch {
        // Keep the video playable even when YouTube metadata is unavailable.
      }
    } catch (error) { setYoutubeLinkError(isConnectionError(error) ? offlineMessage : (error.message || 'Paste a valid YouTube video link.')) }
  }
  const next = () => { const list = current.youtubeVideoId ? searchTracks.length ? searchTracks : youtubeTrending : youtubeTrending; const i = list.findIndex(t => t.id === current.id); if (list.length) choose(list[(i + 1 + list.length) % list.length]) }
  const prev = () => { const list = current.youtubeVideoId ? searchTracks.length ? searchTracks : youtubeTrending : youtubeTrending.length ? youtubeTrending : tracks; const i = list.findIndex(t => t.id === current.id); if (list.length) choose(list[(i - 1 + list.length) % list.length]) }
  const themeByMood = {
    Chill: ['#ff668f', '#ff9fc3', '#351523'],
    Happy: ['#ff4d6d', '#ff9fba', '#3b1421'],
    Sad: ['#d65a82', '#f2a0c0', '#291523'],
    Focus: ['#ff456b', '#e77bb2', '#301321'],
    All: ['#ff426f', '#ff9acb', '#321321']
  };
  const [themeA, themeB, themeGlow] = themeByMood[current.mood] || themeByMood.All;
  const appTheme = { '--music-accent': themeA, '--music-accent-2': themeB, '--music-glow': themeGlow };
  return <div className={moodLighting ? "app mood-lighting-on" : "app"} style={appTheme}>
    {showIntro && <div className="intro-screen" role="status" aria-live="polite">
      <div className="intro-glow intro-glow-one"/><div className="intro-glow intro-glow-two"/>
      <div className="intro-content">
        <div className="intro-logo"><Headphones size={38}/><span className="intro-eq"><i/><i/><i/><i/><i/></span></div>
        <div className="intro-wordmark">whisper<span>.</span></div>
        <p className="intro-message">instead of listening pados ki aunty ka whisper listen to this whisper</p>
        <div className="intro-loading"><i/></div>
      </div>
    </div>}
    {!showIntro && !welcomeComplete && <div className="welcome-screen" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-card">
        <div className="welcome-mark"><Headphones size={30}/></div>
        <p className="welcome-kicker">WELCOME TO</p>
        <h1 id="welcome-title">WHISPER<span>.</span></h1>
        <p className="welcome-copy">Your music space, your choices. Before you start, review these optional privacy preferences.</p>
        <label className="welcome-choice"><input type="checkbox" checked={allowLocationPreference} onChange={e => setAllowLocationPreference(e.target.checked)}/><span><b>Location-based recommendations</b><small>Save your preference. WHISPER will ask for device location only if you later use a feature that needs it.</small></span></label>
        <label className="welcome-choice"><input type="checkbox" checked={allowCameraPreference} onChange={e => setAllowCameraPreference(e.target.checked)}/><span><b>Camera features</b><small>Save your preference. Camera access will only be requested when you choose a camera feature.</small></span></label>
        <p className="welcome-privacy">You can change these choices later. Contacts are not collected, and WHISPER does not email your personal information.</p>
        <button className="welcome-continue" onClick={() => {
          localStorage.setItem('whisper-location-preference', JSON.stringify(allowLocationPreference));
          localStorage.setItem('whisper-camera-preference', JSON.stringify(allowCameraPreference));
          localStorage.setItem('whisper-welcome-complete', 'true');
          setWelcomeComplete(true);
        }}>Continue to WHISPER <span>→</span></button>
      </div>
    </div>}
    <aside className="sidebar"><div className="brand"><span className="brand-icon"><Headphones size={21}/></span> whisper<span className="dot">.</span></div>
      <div className="nav-label">MENU</div><button className={activeList === 'Create' ? 'nav active' : 'nav'} onClick={() => { setActiveList('Create'); setQuery('') }}><Upload/> Create</button><button className={activeList === 'Home' ? 'nav active' : 'nav'} onClick={() => setActiveList('Home')}><Home/> Home</button><button className={activeList === 'Search' ? 'nav active' : 'nav'} onClick={() => setActiveList('Search')}><Search/> Explore</button><button className={activeList === 'Liked Songs' ? 'nav active' : 'nav'} onClick={() => setActiveList('Liked Songs')}><Heart/> Liked Songs</button>
      <div className="nav-label playlists-label">YOUR COLLECTION <button onClick={addPlaylist}><Plus size={16}/></button></div>{playlists.map(p => <button key={p.id} className={activeList === p.name ? 'nav active' : 'nav'} onClick={() => setActiveList(p.name)}><Music2/> {p.name}</button>)}
      <div className="side-note"><Sparkles size={17}/><b>Your sound, your mood.</b><span>Discover something that feels right.</span></div>
    </aside>
    <main className="main">
      {activeList === 'Create' && <section className="create-screen">
        <div className="eyebrow">WHISPER COMMUNITY STUDIO</div><h1>Create</h1><p className="create-intro">Add your original music or audio you have permission to share.</p>
        <div className="create-card">
          <label>Song title<input value={createTitle} onChange={e => setCreateTitle(e.target.value)} placeholder="Enter song name"/></label>
          <label>Artist / creator<input value={createArtist} onChange={e => setCreateArtist(e.target.value)} placeholder="Enter artist name"/></label>
          <label className="create-upload"><Upload size={25}/><b>{createFile ? createFile.name : 'Choose audio or video file'}</b><span>Audio and video files supported by your browser</span><input type="file" accept="audio/*,video/*" onChange={e => { setCreateFile(e.target.files?.[0] || null); setCreateMessage('') }}/></label>
          {createFile && (createFile.type.startsWith('video/') ? <video className="create-preview" src={URL.createObjectURL(createFile)} controls/> : <audio className="create-preview-audio" src={URL.createObjectURL(createFile)} controls/>)}
          <label className="create-rights"><input type="checkbox" id="create-rights-check"/> I own this recording or have permission to share it publicly.</label>
          <button className="primary" onClick={() => { const check = document.getElementById('create-rights-check'); if (!check?.checked) { setCreateMessage('Please confirm you have the rights to share this recording.'); return } publishLocalUpload() }}><Upload size={17}/> Add to my WHISPER</button>
          {createMessage && <p className="create-message">{createMessage}</p>}
          <p className="create-notice">Uploads currently stay on this device for preview and search. Public community publishing needs secure cloud storage, user accounts, copyright review and moderation before everyone can access a track.</p>
        </div>
        <div className="section"><div className="section-head"><div><div className="eyebrow">YOUR CONTRIBUTIONS</div><h2>Created on this device</h2></div><span className="muted">{createdUploads.length} uploads</span></div>
          {createdUploads.length ? <div className="track-grid">{createdUploads.map(t => <article className="track" key={t.id}><div className="cover-wrap"><img loading="lazy" decoding="async" src={safeCover} alt=""/><button className="cover-play" onClick={() => { if (t.videoUrl) { setCurrent(t); setShowNowPlaying(true) } else choose(t) }}><Play fill="currentColor" size={19}/></button></div><div className="track-info"><div><b>{t.title}</b><span>{t.artist}</span></div></div><div className="track-bottom"><span>Local upload</span><span>Not public</span></div></article>)}</div> : <div className="empty">Your uploads will appear here.</div>}
        </div>
      </section>}
      {activeList !== 'Create' && <>
<header><div><div className="eyebrow">YOUR DAILY SOUNDTRACK</div><h1>{activeList === 'Home' ? 'Feel the music.' : activeList}</h1><p>Every mood has a melody. Find yours.</p></div><button className="mood-lighting-toggle" type="button" aria-pressed={moodLighting} onClick={() => setMoodLighting(value => !value)}><span className="lighting-switch"><i/></span><span><b>Mood Lighting</b><small>{moodLighting ? "ON · playback reactive" : "OFF"}</small></span></button><button className="yt-open" disabled>YouTube Music catalogue</button><a className="privacy-link" href="/privacy.html" target="_blank" rel="noreferrer">Privacy</a><div className="search"><Search size={18}/><input placeholder="Search songs, artists..." value={query} onChange={e => setQuery(e.target.value)}/></div></header>
<section className="youtube-link-box"><div><b>YouTube search setup</b><span>{youtubeKey ? 'API key saved on this device. Search and playable video results are enabled.' : 'Add your restricted YouTube Data API v3 key to search songs and artists.'}</span></div><div className="youtube-link-entry"><input type="password" autoComplete="off" value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} placeholder={youtubeKey ? 'Enter a replacement API key' : 'Paste your YouTube API key'}/><button type="button" onClick={() => { const key = apiKeyInput.trim(); if (!key) { setSearchError('Paste your YouTube Data API v3 key first.'); return; } localStorage.setItem('whisper-youtube-api-key', key); setYoutubeKey(key); setApiKeyInput(''); setSearchError(''); }}>Save API key</button>{youtubeKey && <button type="button" onClick={() => { localStorage.removeItem('whisper-youtube-api-key'); setYoutubeKey(''); setYoutubeTrending([]); setSearchTracks([]); setSearchError('API key removed. Add a key to search YouTube.'); }}>Remove</button>}</div>{!youtubeKey && <small>Google Cloud → APIs & Services → Credentials. Restrict the key to YouTube Data API v3 and your app's website referrer.</small>}</section><section className="youtube-link-box"><div><b>Play a full song</b><span>Paste a YouTube or YouTube Music video link.</span></div><div className="youtube-link-entry"><input value={youtubeUrl} onChange={e => { setYoutubeUrl(e.target.value); setYoutubeLinkError('') }} placeholder="Paste YouTube video link here"/><button onClick={playYouTubeLink}>Play video</button></div>{youtubeLinkError && <small>{youtubeLinkError}</small>}</section>
      <section className="hero"><div className="hero-copy"><span className="pill">✦ MADE FOR YOUR MOMENT</span><h2>Let the music<br/><em>find you.</em></h2><p>A little escape, one song at a time.</p><button className="primary" onClick={() => youtubeTrending[0] ? choose(youtubeTrending[0]) : setSearchError(youtubeKey ? 'Loading YouTube results. Try again in a moment.' : 'Add your YouTube API key above to load playable songs.')}><Play size={17} fill="currentColor"/> Play something good</button></div><div className="hero-art"><div className="orb orb1"/><div className="orb orb2"/><div className="vinyl"><div/></div><span className="floating">♫</span></div></section>
      <section className="section"><div className="section-head"><div><div className="eyebrow">TUNE INTO YOU</div><h2>What's your mood?</h2></div></div><div className="moods">{moods.map(m => <button key={m} className={mood === m ? 'mood selected' : 'mood'} onClick={() => setMood(m)}>{m === 'Chill' ? '🌊' : m === 'Happy' ? '☀️' : m === 'Sad' ? '🌧️' : m === 'Focus' ? '🎧' : '✦'} {m}</button>)}</div></section>
      <section className="section"><div className="section-head"><div><div className="eyebrow">{query.trim() ? 'YOUTUBE MUSIC SEARCH' : 'PICKED FOR YOU'}</div><h2>{query.trim() ? 'Search results' : activeList === 'Liked Songs' ? 'Your favourites' : 'Made to replay'}</h2></div><span className="muted">{visible.length} tracks</span></div><div className="track-grid">{visible.map(t => <article className="track" key={t.id}><div className="cover-wrap"><img src={t.cover || safeCover} alt={t.title + ' cover'}/><button className="cover-play" onClick={() => choose(t)} disabled={!!t.previewUnavailable} title="Play YouTube Music video"><Play fill="currentColor" size={19}/></button></div><div className="track-info"><div><b>{t.title}</b><span>{t.artist}</span></div><button className={liked.includes(t.id) ? 'like liked' : 'like'} onClick={() => toggleLike(t.id)}><Heart fill={liked.includes(t.id) ? 'currentColor' : 'none'}/></button></div><div className="track-bottom"><span>{t.genre} · {t.mood}</span><div className="track-actions"><button className="yt-open" onClick={() => choose(t)}>Play in WHISPER</button><button onClick={() => addToPlaylist(t.id)}>+ Playlist</button></div></div></article>)}</div>{searching && <div className="empty">Searching songs...</div>}{searchError && <div className="empty">{searchError}</div>}{visible.length === 0 && !searching && !searchError && <div className="empty">No songs found. Try another title or artist.</div>}</section>
      </>}
    </main>
    {showNowPlaying && <div className="now-playing-overlay">
      <div className="now-playing-top"><button onClick={() => setShowNowPlaying(false)} aria-label="Close player">⌄</button><span>NOW PLAYING</span><span>WHISPER</span></div>
      <div className="now-playing-content">
        {current.videoUrl ? <video className="now-playing-art" src={current.videoUrl} controls autoPlay/> : current.youtubeVideoId ? <div className="youtube-embed"><div ref={youtubeMount} className="youtube-player-mount" title={current.title + ' on YouTube'} /></div> : <img className="now-playing-art" src={safeCover} alt={current.title + ' cover artwork'}/>}
        <div className="now-playing-meta"><div><div className="eyebrow">PLAYING FROM WHISPER</div><h2>{current.title}</h2><p>{current.artist}</p></div><button className={liked.includes(current.id) ? 'like liked' : 'like'} onClick={() => toggleLike(current.id)} aria-label="Like song"><Heart fill={liked.includes(current.id) ? 'currentColor' : 'none'}/></button></div>
        {!current.youtubeVideoId && <div className="now-playing-tags"><span>{current.genre || 'Music'}</span><span>{current.mood || 'Preview'}</span></div>}
        {!current.youtubeVideoId && <div className="now-playing-progress"><div className={playing ? 'wave-timebar is-playing' : 'wave-timebar'} style={{ '--played': ((progress / ((audio.current?.duration || 1))) * 100) + '%' }} aria-hidden="true">{Array.from({length:32}, (_,i) => <i key={i} style={{ '--bar-height': (12 + Math.abs(Math.sin(i * 1.73) * Math.cos(i * .31)) * 75) + '%', '--bar-delay': (i % 13 * -0.09) + 's' }}/>)}</div><input aria-label="Track position" type="range" min="0" max={(audio.current?.duration || 100)} value={progress} onChange={e => { const time = Number(e.target.value); if (audio.current) audio.current.currentTime = time; setProgress(time) }}/><div><span>{Math.floor(progress / 60)}:{String(Math.floor(progress % 60)).padStart(2,'0')}</span><span>{audio.current?.duration ? Math.floor(audio.current.duration / 60)+':'+String(Math.floor(audio.current.duration % 60)).padStart(2,'0') : '—:—'}</span></div></div>}
        {playbackError && <div className="playback-error">{playbackError}</div>}
        {!current.videoUrl && <div className="now-playing-controls"><button onClick={prev} aria-label="Previous song"><SkipBack/></button><button className="big-play" onClick={togglePlayback} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</button><button onClick={next} aria-label="Next song"><SkipForward/></button></div>}
        {current.videoUrl ? <div className="youtube-credit">Local video upload · available on this device only</div> : current.youtubeVideoId ? <div className="youtube-credit">Playback provided by YouTube · <a href={'https://music.youtube.com/search?q=' + encodeURIComponent(current.title + ' ' + current.artist)} target="_blank" rel="noreferrer">Find on YouTube Music ↗</a></div> : <div className="now-playing-note">YouTube Music catalogue · official embedded playback inside Whisper</div>}
      </div>
    </div>}
    <button className="flow-fab" onClick={() => setFlowOpen(v => !v)} aria-label="Open Flow AI"><Sparkles size={19}/><span>Ask Flow</span></button>
    {flowOpen && <section className="flow-panel" aria-label="Flow AI assistant">
      <div className="flow-header"><div className="flow-avatar"><Sparkles size={20}/></div><div><b>FLOW</b><span>WHISPER’S AI ASSISTANT</span></div><button onClick={() => setFlowOpen(false)} aria-label="Close Flow">×</button></div>
      <div className="flow-suggestions"><button onClick={() => sendToFlow("Suggest 5 songs for a calm evening.")}>🌙 Calm evening</button><button onClick={() => sendToFlow("Suggest upbeat songs to lift my mood.")}>☀️ Boost my mood</button><button onClick={() => sendToFlow("Suggest songs similar to Night Changes by One Direction.")}>🎧 Similar songs</button></div>
      <div className="flow-messages">{flowMessages.map((item, index) => <div key={index} className={"flow-message " + item.role}><span>{item.content}</span></div>)}{flowBusy && <div className="flow-message assistant"><span className="flow-typing">Flow is thinking…</span></div>}</div>
      <form className="flow-compose" onSubmit={e => { e.preventDefault(); sendToFlow() }}><input value={flowInput} onChange={e => setFlowInput(e.target.value)} placeholder="Ask Flow anything…" maxLength={1200}/><button type="submit" disabled={flowBusy || !flowInput.trim()} aria-label="Send message"><Sparkles size={17}/></button></form>
      <div className="flow-disclaimer">AI can make mistakes. Check important information.</div>
    </section>}
    <footer className="player"><div className="now" role="button" tabIndex={0} onClick={() => setShowNowPlaying(true)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setShowNowPlaying(true) }} title="Open full player"><img src={current.cover || safeCover} alt=""/><div><b>{current.title}</b><span>{current.artist}</span></div><button className={liked.includes(current.id) ? 'like liked' : 'like'} onClick={() => toggleLike(current.id)}><Heart fill={liked.includes(current.id) ? 'currentColor' : 'none'}/></button></div><div className="controls"><div className="control-buttons"><button onClick={prev}><SkipBack/></button><button className="play-btn" onClick={togglePlayback}>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</button><button onClick={next}><SkipForward/></button></div>{playbackError && <div className="playback-error" role="status">{playbackError}</div>}<div className="timeline"><span>{Math.floor(progress / 60)}:{String(Math.floor(progress % 60)).padStart(2,'0')}</span><input type="range" min="0" max={audio.current?.duration || 100} value={progress} onChange={e => { const time = Number(e.target.value); if (audio.current) audio.current.currentTime = time; setProgress(time) }}/><span>{audio.current?.duration ? Math.floor(audio.current.duration / 60)+':'+String(Math.floor(audio.current.duration % 60)).padStart(2,'0') : '—:—'}</span></div></div><div className="volume"><Volume2 size={18}/><span>WHISPER PLAYER</span></div><audio ref={audio} src={current.audio || undefined} preload="none" playsInline onPlay={() => { setPlaying(true); setPlaybackError('') }} onPause={() => setPlaying(false)} onError={e => {
      const el = e.currentTarget;
      if (el.src && (current.audio || current.localOnly)) {
        setPlaying(false);
        setPlaybackError('This local audio file could not be loaded.');
      }
    }} onTimeUpdate={e => { const now = Date.now(); if (now - lastProgressUpdate.current >= 1000) { lastProgressUpdate.current = now; setProgress(e.currentTarget.currentTime) } }} onEnded={next}/></footer>
  </div>
}