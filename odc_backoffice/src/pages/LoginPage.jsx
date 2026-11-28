import { useAuth } from 'react-oidc-context';

export default function LoginPage() {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: '#FF7900' }}>
        Chargement de la connexion...
      </div>
    );
  }

  if (auth.error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: '#ff7979' }}>
        <h2>Erreur de connexion</h2>
        <p>{auth.error.message}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#121212', color: 'white', fontFamily: 'sans-serif' }}>
      <div style={{ backgroundColor: '#1E1E1E', padding: '40px', borderRadius: '12px', border: '1px solid #333', textAlign: 'center', maxWidth: '400px' }}>
        <h1 style={{ color: '#FF7900', marginBottom: '10px' }}>ODC Campus</h1>
        <p style={{ color: '#aaa', marginBottom: '30px' }}>Console d'administration</p>
        
        <button 
          onClick={() => auth.signinRedirect()}
          style={{ padding: '12px 24px', backgroundColor: '#FF7900', color: 'white', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', width: '100%' }}
        >
          Se connecter avec ODC Campus
        </button>
      </div>
    </div>
  );
}