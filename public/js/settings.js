// Enregistrer contact avec confirmation
document.getElementById('contactForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const phone = document.getElementById('phone').value;
    
    // Confirmation
    const confirmed = confirm(`⚠️ CONFIRMATION\n\nVoulez-vous vraiment enregistrer ce numéro ?\n\n${phone}\n\nCe numéro sera utilisé pour tous les contacts clients.`);
    
    if (!confirmed) return;
    
    try {
      const res = await fetch('/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });
      
      const result = await res.json();
      
      if (result.success) {
        alert('✅ Numéro enregistré avec succès !');
        location.reload();
      } else {
        alert('❌ Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      alert('❌ Erreur: ' + err.message);
    }
  });
  
  // Enregistrer infos boutique
  document.getElementById('shopForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const data = {
      shopName: document.getElementById('shopName').value,
      slogan: document.getElementById('slogan').value,
      email: document.getElementById('email').value,
      address: document.getElementById('address').value,
      hours: document.getElementById('hours').value
    };
    
    try {
      const res = await fetch('/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      const result = await res.json();
      
      if (result.success) {
        alert('✅ Informations enregistrées avec succès');
        location.reload();
      } else {
        alert('❌ Erreur lors de l\'enregistrement');
      }
    } catch (err) {
      alert('❌ Erreur: ' + err.message);
    }
  });
  
  // Thèmes
  document.querySelectorAll('input[name="theme"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      const theme = e.target.value;
      alert(`🎨 Thème "${theme}" sélectionné\n\nCette fonctionnalité sera disponible prochainement !`);
    });
  });
  
  // Sauvegarder données
  async function backupData() {
    try {
      const res = await fetch('/api/categories');
      const categories = await res.json();
      
      const resProducts = await fetch('/api/products/all');
      let products = [];
      for (const cat of categories) {
        const resProd = await fetch(`/api/products/${cat.id}`);
        const catProds = await resProd.json();
        products = [...products, ...catProds];
      }
      
      const backup = {
        date: new Date().toISOString(),
        categories,
        products
      };
      
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `raa-shop-backup-${Date.now()}.json`;
      link.click();
      
      alert('✅ Sauvegarde téléchargée avec succès');
    } catch (err) {
      alert('❌ Erreur: ' + err.message);
    }
  }
  
  // Restaurer données
  function restoreData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const confirm = window.confirm('⚠️ ATTENTION !\n\nRestaurer une sauvegarde remplacera TOUTES vos données actuelles.\n\nContinuer ?');
    
    if (!confirm) {
      event.target.value = '';
      return;
    }
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const backup = JSON.parse(e.target.result);
        alert('💡 Fonctionnalité de restauration en cours de développement');
      } catch (err) {
        alert('❌ Fichier de sauvegarde invalide');
      }
    };
    reader.readAsText(file);
  }
  
  // Supprimer toutes les données
  function deleteAllData() {
    const confirm1 = window.confirm('⚠️ ATTENTION DANGER !\n\nVous allez supprimer TOUTES les données :\n- Toutes les catégories\n- Tous les produits\n- Toutes les statistiques\n\nCette action est IRRÉVERSIBLE !\n\nContinuer ?');
    
    if (!confirm1) return;
    
    const confirm2 = window.confirm('⚠️ DERNIÈRE CONFIRMATION !\n\nÊtes-vous ABSOLUMENT SÛR ?\n\nCliquez OK pour confirmer la suppression totale.');
    
    if (!confirm2) return;
    
    alert('💡 Pour votre sécurité, cette action nécessite une confirmation par email.\n\nContactez l\'administrateur pour effectuer cette opération.');
  }