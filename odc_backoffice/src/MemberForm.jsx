import { useState, useEffect } from 'react';
import axios from 'axios';

export default function MemberForm({ onMemberAdded, editingMember, onCancelEdit, apiBaseUrl }) {
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', role: '', promo: '', avatarUrl: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingMember) {
      setFormData({
        firstName: editingMember.firstName || '',
        lastName: editingMember.lastName || '',
        role: editingMember.role || '',
        promo: editingMember.promo || '',
        avatarUrl: editingMember.avatarUrl || '',
      });
    } else {
      setFormData({ firstName: '', lastName: '', role: '', promo: '', avatarUrl: '' });
    }
  }, [editingMember]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingMember) {
        await axios.patch(`${apiBaseUrl}/members/${editingMember._id}`, formData);
        alert('Membre modifié avec succès !');
      } else {
        await axios.post(`${apiBaseUrl}/members`, formData);
        alert('Membre ajouté avec succès !');
      }
      
      setFormData({ firstName: '', lastName: '', role: '', promo: '', avatarUrl: '' });
      if (onMemberAdded) onMemberAdded();
      
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Erreur lors de l\'opération');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#1E1E1E', padding: '20px', borderRadius: '10px', marginBottom: '30px', border: '1px solid #333' }}>
      <h2 style={{ color: '#FF7900', marginBottom: '15px', fontSize: '18px' }}>
        {editingMember ? `Modifier : ${editingMember.firstName} ${editingMember.lastName}` : 'Ajouter un apprenant au Trombinoscope'}
      </h2>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div style={{ display: 'flex', gap: '15px' }}>
          <input name="firstName" value={formData.firstName} onChange={handleChange} placeholder="Prénom" required style={inputStyle} />
          <input name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Nom" required style={inputStyle} />
        </div>
        {/* ⚠️ LE CHAMP EMAIL A ÉTÉ SUPPRIMÉ */}
        <div style={{ display: 'flex', gap: '15px' }}>
          <input name="role" value={formData.role} onChange={handleChange} placeholder="Rôle" required style={inputStyle} />
          <input name="promo" value={formData.promo} onChange={handleChange} placeholder="Promo" required style={inputStyle} />
        </div>
        <input name="avatarUrl" value={formData.avatarUrl} onChange={handleChange} placeholder="URL de l'image" style={inputStyle} />
        
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" disabled={isSubmitting} style={buttonStyle}>
            {isSubmitting ? 'Enregistrement...' : (editingMember ? 'Enregistrer les modifications' : 'Ajouter le membre')}
          </button>
          {editingMember && (
            <button type="button" onClick={onCancelEdit} style={{ padding: '12px', backgroundColor: '#555', color: '#FFF', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Annuler
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

const inputStyle = { flex: 1, padding: '10px 12px', borderRadius: '6px', border: '1px solid #444', backgroundColor: '#121212', color: '#FFF', fontSize: '14px', outline: 'none' };
const buttonStyle = { padding: '12px', backgroundColor: '#FF7900', color: '#FFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px', flex: 1 };