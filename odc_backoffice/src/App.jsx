// src/App.jsx
import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth } from 'react-oidc-context';
import LoginPage from './pages/LoginPage';
import MemberForm from './MemberForm';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const SERVICES_ENDPOINT = `${API_BASE_URL}/configurations/app.services`;
const UPLOAD_ENDPOINT = `${API_BASE_URL}/uploads`;
const MEMBERS_ENDPOINT = `${API_BASE_URL}/members`;
const STORAGE_KEY_GALLERY = 'odc_campus_trombinoscope_gallery';

// ============================================================================
// COMPOSANT RACINE : Gère uniquement l'authentification
// ============================================================================
export default function App() {
  const auth = useAuth();

  // Affiche un écran de chargement pendant l'initialisation de la session OIDC
  if (auth.isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: '#FF7900', fontSize: '20px' }}>
        Connexion en cours...
      </div>
    );
  }

  // Si l'utilisateur n'est pas connecté, on affiche la page de login
  if (!auth.isAuthenticated) {
    return <LoginPage />;
  }

  // Si connecté, on rend le dashboard (dans un composant séparé)
  return <AuthenticatedDashboard auth={auth} />;
}

// ============================================================================
// COMPOSANT PROTÉGÉ : Contient tout le dashboard et ses hooks
// ============================================================================
function AuthenticatedDashboard({ auth }) {
  // --- Tous les états du dashboard ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [services, setServices] = useState([]);
  const [chargementServices, setChargementServices] = useState(true);
  const [nouveauService, setNouveauService] = useState({ name: '', url: '' });
  const [envoiAjout, setEnvoiAjout] = useState(false);
  const [rechercheService, setRechercheService] = useState('');
  const [serviceEnEdition, setServiceEnEdition] = useState(null);
  const [serviceASupprimer, setServiceASupprimer] = useState(null);
  const [chargementModal, setChargementModal] = useState(false);
  const [membres, setMembres] = useState([]);
  const [chargementMembres, setChargementMembres] = useState(false);
  const [rechercheMembre, setRechercheMembre] = useState('');
  const [editingMember, setEditingMember] = useState(null);
  const [fichierImage, setFichierImage] = useState(null);
  const [apercuLocal, setApercuLocal] = useState(null);
  const [envoiUpload, setEnvoiUpload] = useState(false);
  const [galerie, setGalerie] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_GALLERY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [urlCopiee, setUrlCopiee] = useState(null);
  const [glissementFichier, setGlissementFichier] = useState(false);
  const inputFichierRef = useRef(null);
  const [toasts, setToasts] = useState([]);
  const [statutApi, setStatutApi] = useState('verification');

  // --- Intercepteur Axios : ajoute le token OIDC à chaque requête ---
  useEffect(() => {
    const interceptor = axios.interceptors.request.use((config) => {
      if (auth.user?.access_token) {
        config.headers.Authorization = `Bearer ${auth.user.access_token}`;
      }
      return config;
    });
    // Nettoyage : on retire l'intercepteur quand le composant est démonté
    return () => axios.interceptors.request.eject(interceptor);
  }, [auth.user]);

  // --- Sauvegarde de la galerie dans localStorage ---
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GALLERY, JSON.stringify(galerie));
    } catch (e) {
      console.warn("Impossible d'enregistrer la galerie", e);
    }
  }, [galerie]);

  // --- Toasts ---
  const ajouterToast = useCallback((message, type = 'succes') => {
    const id = Date.now() + Math.random();
    setToasts((prec) => [...prec, { id, message, type }]);
    setTimeout(() => {
      setToasts((prec) => prec.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const fermerToast = (id) => setToasts((prec) => prec.filter((t) => t.id !== id));

  // --- Chargement des données ---
  const chargerServices = useCallback(async (silencieux = false) => {
    if (!silencieux) setChargementServices(true);
    try {
      const response = await axios.get(SERVICES_ENDPOINT);
      const liste = response.data?.value?.services || [];
      setServices(liste);
      setStatutApi('connecte');
    } catch (error) {
      console.error('Erreur services :', error);
      setStatutApi('erreur');
      if (!silencieux) ajouterToast('Erreur de connexion backend', 'erreur');
    } finally {
      if (!silencieux) setChargementServices(false);
    }
  }, [ajouterToast]);

  const chargerMembres = useCallback(async () => {
    setChargementMembres(true);
    try {
      const response = await axios.get(MEMBERS_ENDPOINT);
      setMembres(response.data || []);
      setStatutApi('connecte');
    } catch (error) {
      console.error('Erreur membres :', error);
    } finally {
      setChargementMembres(false);
    }
  }, []);

  useEffect(() => {
    chargerServices();
    chargerMembres();
  }, [chargerServices, chargerMembres]);

  // --- Suppression d'un membre ---
  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce membre ?')) return;
    try {
      await axios.delete(`${MEMBERS_ENDPOINT}/${id}`);
      ajouterToast('Membre supprimé', 'info');
      chargerMembres();
    } catch (error) {
      console.error(error);
      ajouterToast('Erreur de suppression', 'erreur');
    }
  };

  // --- Fonctions Services (ajout, modification, suppression) ---
  const handleAjouterService = async (e) => {
    e.preventDefault();
    const nom = nouveauService.name.trim();
    let url = nouveauService.url.trim();
    if (!nom || !url) { ajouterToast('Remplissez nom et URL', 'attention'); return; }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const servicesMaj = [...services, { name: nom, url }];
    setEnvoiAjout(true);
    try {
      await axios.patch(SERVICES_ENDPOINT, { value: { services: servicesMaj } });
      setServices(servicesMaj);
      setNouveauService({ name: '', url: '' });
      ajouterToast(`Service "${nom}" ajouté`, 'succes');
    } catch (error) {
      console.error(error);
      ajouterToast('Erreur ajout service', 'erreur');
    } finally {
      setEnvoiAjout(false);
    }
  };

  const ouvrirModalEdition = (index, service) => setServiceEnEdition({ index, ...service });
  const fermerModalEdition = () => { if (!chargementModal) setServiceEnEdition(null); };

  const handleModifierService = async (e) => {
    e.preventDefault();
    if (!serviceEnEdition) return;
    const nom = serviceEnEdition.name.trim();
    let url = serviceEnEdition.url.trim();
    if (!nom || !url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    setChargementModal(true);
    const servicesMaj = [...services];
    servicesMaj[serviceEnEdition.index] = { name: nom, url };
    try {
      await axios.patch(SERVICES_ENDPOINT, { value: { services: servicesMaj } });
      setServices(servicesMaj);
      fermerModalEdition();
      ajouterToast('Service modifié', 'succes');
    } catch (error) {
      console.error(error);
      ajouterToast('Erreur modification', 'erreur');
    } finally {
      setChargementModal(false);
    }
  };

  const ouvrirModalSuppression = (index, service) => setServiceASupprimer({ index, ...service });
  const fermerModalSuppression = () => { if (!chargementModal) setServiceASupprimer(null); };

  const handleConfirmerSuppression = async () => {
    if (!serviceASupprimer) return;
    setChargementModal(true);
    const servicesMaj = services.filter((_, i) => i !== serviceASupprimer.index);
    try {
      await axios.patch(SERVICES_ENDPOINT, { value: { services: servicesMaj } });
      setServices(servicesMaj);
      fermerModalSuppression();
      ajouterToast('Service supprimé', 'info');
    } catch (error) {
      console.error(error);
      ajouterToast('Erreur suppression', 'erreur');
    } finally {
      setChargementModal(false);
    }
  };

  // --- Upload d'images ---
  const handleSelectionFichier = (fichier) => {
    if (!fichier) return;
    if (!fichier.type.startsWith('image/')) { ajouterToast('Format non supporté', 'erreur'); return; }
    if (fichier.size > 10 * 1024 * 1024) { ajouterToast('Image trop volumineuse', 'attention'); return; }
    setFichierImage(fichier);
    const reader = new FileReader();
    reader.onload = (e) => setApercuLocal(e.target.result);
    reader.readAsDataURL(fichier);
  };

  const handleDragOver = (e) => { e.preventDefault(); setGlissementFichier(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setGlissementFichier(false); };
  const handleDrop = (e) => { e.preventDefault(); setGlissementFichier(false); if (e.dataTransfer.files?.length) handleSelectionFichier(e.dataTransfer.files[0]); };
  const declencherSelecteurFichier = () => inputFichierRef.current?.click();
  const annulerFichierSelectionne = () => { setFichierImage(null); setApercuLocal(null); if (inputFichierRef.current) inputFichierRef.current.value = ''; };

  const handleUploadImage = async () => {
    if (!fichierImage) return;
    setEnvoiUpload(true);
    const formData = new FormData();
    formData.append('file', fichierImage);
    try {
      const response = await axios.post(UPLOAD_ENDPOINT, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      const urlGeneree = response.data.url;
      setGalerie((prec) => [{ id: Date.now(), url: urlGeneree, nom: fichierImage.name, date: new Date().toLocaleDateString('fr-FR') }, ...prec]);
      annulerFichierSelectionne();
      ajouterToast('Image uploadée !', 'succes');
    } catch (error) {
      console.error(error);
      ajouterToast("Échec de l'upload", 'erreur');
    } finally {
      setEnvoiUpload(false);
    }
  };

  const copierDansPressePapier = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setUrlCopiee(url);
      ajouterToast('URL copiée', 'succes');
      setTimeout(() => setUrlCopiee(null), 2500);
    } catch (error) { ajouterToast('Impossible de copier', 'erreur'); }
  };

  const supprimerDeLaGalerie = (id) => setGalerie((prec) => prec.filter((item) => item.id !== id));

  // --- Raccourci clavier Escape pour fermer les modales ---
  useEffect(() => {
    const handleTouche = (e) => {
      if (e.key === 'Escape') {
        if (serviceEnEdition) fermerModalEdition();
        if (serviceASupprimer) fermerModalSuppression();
      }
    };
    window.addEventListener('keydown', handleTouche);
    return () => window.removeEventListener('keydown', handleTouche);
  }, [serviceEnEdition, serviceASupprimer]);

  // --- Filtres ---
  const servicesFiltres = services.filter((s) => {
    const r = rechercheService.toLowerCase();
    return (s.name?.toLowerCase().includes(r)) || (s.url?.toLowerCase().includes(r));
  });
  const membresFiltres = membres.filter((m) => {
    const r = rechercheMembre.toLowerCase();
    const nomComplet = `${m.firstName} ${m.lastName}`.toLowerCase();
    return nomComplet.includes(r) || (m.role?.toLowerCase().includes(r)) || (m.promo?.toLowerCase().includes(r)) || (m.email?.toLowerCase().includes(r));
  });

  // --- Rendu ---
  return (
    <div className="app-shell">
      {/* Toasts */}
      <div className="toasts-container" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span className="toast-message">{toast.message}</span>
            <button className="toast-close" onClick={() => fermerToast(toast.id)}>×</button>
          </div>
        ))}
      </div>

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">ODC</div>
          <div className="sidebar-title-group">
            <h2>ODC Campus</h2>
            <span>Admin Console</span>
          </div>
        </div>
        <div className="sidebar-nav-title">Menu Principal</div>
        <nav className="sidebar-nav">
          <button type="button" className={`sidebar-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <span className="sidebar-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg></span>
            <span className="sidebar-label">Tableau de bord</span>
          </button>
          <button type="button" className={`sidebar-btn ${activeTab === 'services' ? 'active' : ''}`} onClick={() => setActiveTab('services')}>
            <span className="sidebar-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg></span>
            <span className="sidebar-label">Gestion des Services</span>
            <span className="sidebar-badge">{services.length}</span>
          </button>
          <button type="button" className={`sidebar-btn ${activeTab === 'trombinoscope' ? 'active' : ''}`} onClick={() => setActiveTab('trombinoscope')}>
            <span className="sidebar-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg></span>
            <span className="sidebar-label">Trombinoscope</span>
            <span className="sidebar-badge">{membres.length}</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          <div className={`api-status-badge status-${statutApi}`} title={`Serveur : ${API_BASE_URL}`}>
            <span className="status-dot"></span>
            <span className="status-text">
              {statutApi === 'connecte' && 'Serveur connecté (3000)'}
              {statutApi === 'erreur' && 'Serveur déconnecté'}
              {statutApi === 'verification' && 'Vérification API...'}
            </span>
          </div>
          <button onClick={() => auth.signoutRedirect()} style={{ marginTop: '10px', width: '100%', padding: '8px', backgroundColor: '#333', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Contenu principal */}
      <main className="main-viewport">
        {activeTab === 'dashboard' && (
          <div className="tab-view dashboard-view">
            <div className="dashboard-overview-header">
              <h2>Vue d&apos;ensemble du Campus</h2>
              <p>Indicateurs clés de performance et statut des services ODC Campus en temps réel.</p>
            </div>
            <div className="kpi-grid">
              <div className="kpi-card" onClick={() => setActiveTab('trombinoscope')} style={{ cursor: 'pointer' }}>
                <div className="kpi-icon-box kpi-orange"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg></div>
                <div className="kpi-info"><span className="kpi-value">{membres.length}</span><span className="kpi-label">Membres Campus</span><span className="kpi-subtext">Apprenants &amp; Encadrants inscrits</span></div>
              </div>
              <div className="kpi-card" onClick={() => setActiveTab('services')} style={{ cursor: 'pointer' }}>
                <div className="kpi-icon-box kpi-blue"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg></div>
                <div className="kpi-info"><span className="kpi-value">{services.length}</span><span className="kpi-label">Services Actifs</span><span className="kpi-subtext">Connectés à la Super App Flutter</span></div>
              </div>
              <div className="kpi-card" onClick={() => setActiveTab('trombinoscope')} style={{ cursor: 'pointer' }}>
                <div className="kpi-icon-box kpi-green"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg></div>
                <div className="kpi-info"><span className="kpi-value">{galerie.length}</span><span className="kpi-label">Médias Hébergés</span><span className="kpi-subtext">Images dans la galerie locale</span></div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon-box kpi-purple"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 14 14" /></svg></div>
                <div className="kpi-info"><span className="kpi-value" style={{ fontSize: '18px', textTransform: 'capitalize' }}>{statutApi === 'connecte' ? 'En ligne' : 'Hors ligne'}</span><span className="kpi-label">API NestJS</span><span className="kpi-subtext">Port 3000 • MongoDB</span></div>
              </div>
            </div>
            <div className="dashboard-welcome-banner">
              <div className="welcome-text"><h3>Bienvenue sur la Console ODC Campus</h3><p>Ce tableau de bord centralise la gestion de la <strong>Super App mobile</strong> et de l&apos;annuaire du <strong>Trombinoscope</strong>.</p></div>
              <div className="welcome-actions">
                <button type="button" className="btn btn-primary" onClick={() => setActiveTab('trombinoscope')}>+ Ajouter un Membre</button>
                <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('services')}>Configurer les Services</button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="tab-view services-view">
            <section className="dashboard-section services-section">
              <div className="section-header">
                <div className="section-title-wrap">
                  <div className="section-badge-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg></div>
                  <div><h2 className="section-title">Gestion des Services Applicatifs</h2><p className="section-subtitle">Configurez en temps réel les services consommés par l&apos;application Flutter.</p></div>
                </div>
                <div className="search-box">
                  <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                  <input type="text" placeholder="Filtrer les services..." value={rechercheService} onChange={(e) => setRechercheService(e.target.value)} className="search-input" />
                  {rechercheService && <button className="search-clear" onClick={() => setRechercheService('')}>×</button>}
                </div>
              </div>
              <form onSubmit={handleAjouterService} className="service-form-card">
                <div className="form-row">
                  <div className="input-group"><label htmlFor="service-name">Nom du service</label><input id="service-name" type="text" placeholder="Ex : Trombinoscope, FabLab..." value={nouveauService.name} onChange={(e) => setNouveauService({ ...nouveauService, name: e.target.value })} disabled={envoiAjout} /></div>
                  <div className="input-group"><label htmlFor="service-url">URL de l&apos;application (Webview)</label><input id="service-url" type="text" placeholder="Ex : https://odc.campus/trombi" value={nouveauService.url} onChange={(e) => setNouveauService({ ...nouveauService, url: e.target.value })} disabled={envoiAjout} /></div>
                  <div className="input-action"><button type="submit" className="btn btn-primary" disabled={envoiAjout}>{envoiAjout ? 'Enregistrement...' : '+ Ajouter le service'}</button></div>
                </div>
              </form>
              <div className="table-wrapper">
                <table className="services-table">
                  <thead><tr><th style={{ width: '60px' }}>#</th><th>Nom du Service</th><th>URL Cible</th><th style={{ width: '130px', textAlign: 'center' }}>Statut</th><th style={{ width: '140px', textAlign: 'right' }}>Actions</th></tr></thead>
                  <tbody>
                    {chargementServices ? <tr><td colSpan="5" className="table-loading"><div className="spinner"></div> Chargement des services...</td></tr>
                     : servicesFiltres.length === 0 ? <tr><td colSpan="5" className="table-empty">{rechercheService ? `Aucun service pour "${rechercheService}"` : 'Aucun service configuré.'}</td></tr>
                     : servicesFiltres.map((service, index) => (
                        <tr key={index}>
                          <td className="cell-index">{index + 1}</td>
                          <td className="cell-name">{service.name}</td>
                          <td className="cell-url"><a href={service.url} target="_blank" rel="noopener noreferrer">{service.url}</a></td>
                          <td style={{ textAlign: 'center' }}><span className="badge-active">Actif</span></td>
                          <td className="cell-actions">
                            <button className="btn-action btn-edit" onClick={() => ouvrirModalEdition(index, service)} title="Modifier"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg></button>
                            <button className="btn-action btn-delete" onClick={() => ouvrirModalSuppression(index, service)} title="Supprimer"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg></button>
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'trombinoscope' && (
          <div className="tab-view trombinoscope-view">
            <div className="dashboard-overview-header"><h2>Trombinoscope &amp; Gestion des Membres</h2><p>Ajoutez de nouveaux apprenants et téléversez leurs photographies.</p></div>
            <MemberForm
              onMemberAdded={() => { chargerMembres(); ajouterToast('Membre ajouté !', 'succes'); setEditingMember(null); }}
              editingMember={editingMember}
              onCancelEdit={() => setEditingMember(null)}
              apiBaseUrl={API_BASE_URL}
            />
            <section className="dashboard-section media-section">
              <div className="section-header">
                <div className="section-title-wrap">
                  <div className="section-badge-icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg></div>
                  <div><h3 className="section-title">Téléversement de Photographies (Médias)</h3><p className="section-subtitle">Glissez vos photos ici pour générer une URL publique réutilisable dans le formulaire ci-dessus.</p></div>
                </div>
              </div>
              <div className={`dropzone ${glissementFichier ? 'dropzone-active' : ''} ${apercuLocal ? 'has-preview' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={!apercuLocal ? declencherSelecteurFichier : undefined}>
                <input ref={inputFichierRef} type="file" accept="image/*" onChange={(e) => handleSelectionFichier(e.target.files[0])} style={{ display: 'none' }} />
                {!apercuLocal ? (
                  <div className="dropzone-content">
                    <div className="dropzone-icon"><svg viewBox="0 0 24 24" fill="none" stroke="#FF7900" strokeWidth="2" width="44" height="44"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg></div>
                    <h4 className="dropzone-title">Glissez &amp; déposez une image ici, ou <span>parcourez vos fichiers</span></h4>
                    <p className="dropzone-hint">Formats acceptés : JPG, PNG, WebP (Max 10 Mo)</p>
                  </div>
                ) : (
                  <div className="preview-container">
                    <div className="preview-image-box"><img src={apercuLocal} alt="Prévisualisation" className="preview-img" /></div>
                    <div className="preview-info">
                      <h4 className="preview-filename">{fichierImage?.name}</h4>
                      <p className="preview-filesize">{(fichierImage?.size / (1024 * 1024)).toFixed(2)} Mo</p>
                      <div className="preview-actions">
                        <button type="button" className="btn btn-primary" onClick={handleUploadImage} disabled={envoiUpload}>{envoiUpload ? 'Téléversement...' : 'Uploader sur le serveur NestJS'}</button>
                        <button type="button" className="btn btn-secondary" onClick={annulerFichierSelectionne} disabled={envoiUpload}>Changer d&apos;image</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="gallery-container">
                <div className="gallery-header"><h4 className="gallery-title">Galerie des médias uploadés ({galerie.length})</h4><span className="gallery-subtitle">Cliquez sur « Copier l&apos;URL » pour la coller dans le formulaire de membre.</span></div>
                {galerie.length === 0 ? <div className="gallery-empty"><p>Aucune photo uploadée dans cette session.</p></div>
                 : (
                  <div className="gallery-grid">
                    {galerie.map((item) => (
                      <div key={item.id} className="gallery-card">
                        <div className="gallery-img-wrap"><img src={item.url} alt={item.nom} className="gallery-img" onError={(e) => { e.target.src = 'https://placehold.co/300x200/1E1E1E/FF7900?text=Image+Indisponible'; }} /></div>
                        <div className="gallery-card-info">
                          <div className="gallery-card-name">{item.nom}</div>
                          <div className="gallery-card-actions">
                            <button className={`btn-copy ${urlCopiee === item.url ? 'btn-copy-success' : ''}`} onClick={() => copierDansPressePapier(item.url)}>{urlCopiee === item.url ? 'Copié !' : 'Copier l\'URL'}</button>
                            <button className="btn-copy" style={{ backgroundColor: '#FF7900', color: 'white', border: 'none' }} onClick={() => definirCommeBanniere(item.url)} title="Ajouter au carrousel Flutter">+ Bannière</button>
                            <button className="btn-delete-item" onClick={() => supprimerDeLaGalerie(item.id)}>×</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
            <section className="dashboard-section members-list-section">
              <div className="members-section-header">
                <h3 className="members-section-title">Annuaire des Membres du Campus ({membresFiltres.length})</h3>
                <div className="search-box"><input type="text" placeholder="Rechercher par nom, rôle, promo..." value={rechercheMembre} onChange={(e) => setRechercheMembre(e.target.value)} className="search-input" />{rechercheMembre && <button className="search-clear" onClick={() => setRechercheMembre('')}>×</button>}</div>
              </div>
              {chargementMembres ? <div className="members-empty"><div className="spinner"></div><p>Chargement des membres...</p></div>
               : membresFiltres.length === 0 ? <div className="members-empty"><h4>Aucun membre trouvé</h4><p>Utilisez le formulaire ci-dessus pour ajouter le premier apprenant ou encadrant.</p></div>
               : (
                <div className="members-grid">
                  {membresFiltres.map((m) => {
                    const initiales = `${m.firstName?.[0] || ''}${m.lastName?.[0] || ''}`.toUpperCase();
                    return (
                      <div key={m._id || m.email} className="member-card">
                        <div className="member-avatar-wrap">
                          {m.avatarUrl ? <img src={m.avatarUrl} alt={`${m.firstName} ${m.lastName}`} className="member-avatar-img" onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} /> : null}
                          <span className="member-avatar-placeholder" style={{ display: m.avatarUrl ? 'none' : 'flex' }}>{initiales || 'ODC'}</span>
                        </div>
                        <h4 className="member-name">{m.firstName} {m.lastName}</h4>
                        <div className="member-badges"><span className="badge-role">{m.role || 'Apprenant'}</span><span className="badge-promo">{m.promo || 'Campus ODC'}</span></div>
                        <a href={`mailto:${m.email}`} className="member-email" title={`Écrire à ${m.email}`}><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg><span>{m.email}</span></a>
                        <div className="member-card-actions">
                          <button type="button" className="btn-member-action btn-member-edit" onClick={() => { setEditingMember(m); window.scrollTo({ top: 0, behavior: 'smooth' }); }} title="Modifier">Modifier</button>
                          <button type="button" className="btn-member-action btn-member-delete" onClick={() => handleDelete(m._id)} title="Supprimer">Supprimer</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Modales Services */}
      {serviceEnEdition && (
        <div className="modal-overlay" onClick={fermerModalEdition}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Modifier le Service</h3><button className="modal-close" onClick={fermerModalEdition} aria-label="Fermer">×</button></div>
            <form onSubmit={handleModifierService} className="modal-form">
              <div className="input-group"><label htmlFor="edit-name">Nom du service</label><input id="edit-name" type="text" value={serviceEnEdition.name} onChange={(e) => setServiceEnEdition({ ...serviceEnEdition, name: e.target.value })} disabled={chargementModal} /></div>
              <div className="input-group"><label htmlFor="edit-url">URL</label><input id="edit-url" type="text" value={serviceEnEdition.url} onChange={(e) => setServiceEnEdition({ ...serviceEnEdition, url: e.target.value })} disabled={chargementModal} /></div>
              <div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={fermerModalEdition} disabled={chargementModal}>Annuler</button><button type="submit" className="btn btn-primary" disabled={chargementModal}>{chargementModal ? 'Enregistrement...' : 'Sauvegarder'}</button></div>
            </form>
          </div>
        </div>
      )}

      {serviceASupprimer && (
        <div className="modal-overlay" onClick={fermerModalSuppression}>
          <div className="modal-card modal-delete-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Supprimer le Service</h3><button className="modal-close" onClick={fermerModalSuppression} aria-label="Fermer">×</button></div>
            <p className="modal-delete-desc">Êtes-vous sûr de vouloir supprimer le service <strong>&quot;{serviceASupprimer.name}&quot;</strong> ? Cette action est irréversible.</p>
            <div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={fermerModalSuppression} disabled={chargementModal}>Annuler</button><button type="button" className="btn btn-danger" onClick={handleConfirmerSuppression} disabled={chargementModal}>{chargementModal ? 'Suppression...' : 'Supprimer définitivement'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}