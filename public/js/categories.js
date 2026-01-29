// Modals
function openAddModal() {
    document.getElementById('addModal').style.display = 'block';
  }
  
  function closeAddModal() {
    document.getElementById('addModal').style.display = 'none';
    document.getElementById('addCategoryForm').reset();
  }
  
  function openEditModal() {
    document.getElementById('editModal').style.display = 'block';
  }
  
  function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
  }
  
  // Voir les produits d'une catégorie
  function viewProducts(categoryId) {
    window.location.href = `/products?category=${categoryId}`;
  }
  
  // Ajouter catégorie
  document.getElementById('addCategoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    const res = await fetch('/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    const result = await res.json();
    
    if (result.success) {
      alert('✅ Catégorie créée avec succès');
      location.reload();
    } else {
      alert('❌ Erreur lors de la création');
    }
  });
  
  // Modifier catégorie
  function editCategory(id, name) {
    document.getElementById('editCategoryId').value = id;
    document.getElementById('editCategoryName').value = name;
    openEditModal();
  }
  
  document.getElementById('editCategoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editCategoryId').value;
    const name = document.getElementById('editCategoryName').value;
    
    const res = await fetch(`/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    
    const result = await res.json();
    
    if (result.success) {
      alert('✅ Catégorie modifiée avec succès');
      location.reload();
    } else {
      alert('❌ Erreur lors de la modification');
    }
  });
  
  // Supprimer catégorie
  async function deleteCategory(id, name, productCount) {
    const message = productCount > 0 
      ? `⚠️ ATTENTION !\n\nVous allez supprimer la catégorie "${name}".\n${productCount} produit(s) seront également supprimés.\n\nContinuer ?`
      : `Supprimer la catégorie "${name}" ?`;
    
    const confirm = window.confirm(message);
    
    if (confirm) {
      const res = await fetch(`/categories/${id}`, {
        method: 'DELETE'
      });
      
      const result = await res.json();
      
      if (result.success) {
        alert('✅ Catégorie supprimée');
        location.reload();
      } else {
        alert('❌ Erreur lors de la suppression');
      }
    }
  }
  
  // Recherche
  document.getElementById('searchCategories').addEventListener('input', (e) => {
    const search = e.target.value.toLowerCase();
    const cards = document.querySelectorAll('.category-card');
    
    cards.forEach(card => {
      const name = card.querySelector('h3').textContent.toLowerCase();
      card.style.display = name.includes(search) ? 'block' : 'none';
    });
  });
  
  // Fermer modals
  window.onclick = function(event) {
    const addModal = document.getElementById('addModal');
    const editModal = document.getElementById('editModal');
    
    if (event.target === addModal) {
      closeAddModal();
    }
    if (event.target === editModal) {
      closeEditModal();
    }
  }