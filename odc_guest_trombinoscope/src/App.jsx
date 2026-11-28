import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [members, setMembers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await axios.get('http://localhost:3000/members');
        setMembers(response.data);
      } catch (error) {
        console.error("Erreur de chargement", error);
      }
    };
    fetchMembers();
  }, []);

  const filteredMembers = members.filter((member) => {
    const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();
    const role = member.role.toLowerCase();
    const search = searchTerm.toLowerCase();
    return fullName.includes(search) || role.includes(search);
  });

  // Fonction pour générer les initiales (ex: "Sukuna Ryomen" -> "SR")
  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Annuaire ODC Campus</h1>
        <p className="subtitle">Découvrez les apprenants et encadrants de la promo</p>
        
        <div className="search-container">
          <input
            type="text"
            placeholder="Rechercher un nom ou un rôle..."
            className="search-bar"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <main className="grid-container">
        {filteredMembers.length > 0 ? (
          filteredMembers.map((member) => (
            <div key={member._id} className="member-card">
              <div className="avatar-container">
                {/* Si l'URL existe ET que l'image charge, on l'affiche */}
                {member.avatarUrl ? (
                  <img 
                    src={member.avatarUrl} 
                    alt={`${member.firstName} ${member.lastName}`} 
                    className="avatar-img" 
                    onError={(e) => {
                      // Si l'image est cassée (404), on la cache pour afficher les initiales
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                
                {/* Les initiales (cachées par défaut si l'image est là) */}
                <div 
                  className="avatar-fallback" 
                  style={{ display: member.avatarUrl ? 'none' : 'flex' }}
                >
                  {getInitials(member.firstName, member.lastName)}
                </div>
              </div>
              
              <div className="card-content">
                <h2 className="member-name">{member.firstName} {member.lastName}</h2>
                <p className="member-role">{member.role}</p>
                <span className="member-promo">{member.promo}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="no-result">
            <p>Aucun membre trouvé pour cette recherche.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;