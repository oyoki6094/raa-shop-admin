let currentQRCode = '';
let allProducts = [];

// Charger au démarrage
window.addEventListener('DOMContentLoaded', () => {
  allProducts = Array.from(document.querySelectorAll('.product-card'));
  
  // Filtrer si URL contient category
  const urlParams = new URLSearchParams(window.location.search);
  const categoryId = urlParams.get('category');
  if (categoryId) {
    document.getElementById('filterCategory').value = categoryId;
    filterByCategory();
  }
});

// Modals
function openAddModal() {
  document.getElementById('addModal').style.display = 'block';
}

function closeAddModal() {
  document.getElementById('addModal').style.display = 'none';
  document.getElementById('addProductForm').reset();
  document.getElementById('imagePreview').innerHTML = '';
}

function openEditModal() {
  document.getElementById('editModal').style.display = 'block';
}

function closeEditModal() {
  document.getElementById('editModal').style.display = 'none';
  document.getElementById('editImagePreview').innerHTML = '';
}

function closeQRModal() {
  document.getElementById('qrModal').style.display = 'none';
}

// Preview images (Ajouter)
document.getElementById('imageFiles')?.addEventListener('change', (e) => {
  const files = e.target.files;
  const preview = document.getElementById('imagePreview');
  preview.innerHTML = '';
  
  if (files.length > 20) {
    alert('Maximum 20 images');
    e.target.value = '';
    return;
  }
  
  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = document.createElement('img');
      img.src = e.target.result;
      preview.appendChild(img);
    };
    reader.readAsDataURL(file);
  });
  
  document.getElementById('imageUrls').value = '';
});

document.getElementById('imageUrls')?.addEventListener('input', (e) => {
  const urls = e.target.value.split('\n').filter(u => u.trim());
  const preview = document.getElementById('imagePreview');
  preview.innerHTML = '';
  
  if (urls.length > 20) {
    alert('Maximum 20 images');
    return;
  }
  
  urls.forEach(url => {
    if (url.trim()) {
      const img = document.createElement('img');
      img.src = url.trim();
      img.onerror = () => { img.style.border = '2px solid red'; };
      preview.appendChild(img);
    }
  });
  
  if (urls.length > 0) {
    document.getElementById('imageFiles').value = '';
  }
});

// Preview images (Modifier)
document.getElementById('editImageFiles')?.addEventListener('change', (e) => {
  const files = e.target.files;
  const preview = document.getElementById('editImagePreview');
  preview.innerHTML = '';
  
  if (files.length > 20) {
    alert('Maximum 20 images');
    e.target.value = '';
    return;
  }
  
  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = document.createElement('img');
      img.src = e.target.result;
      preview.appendChild(img);
    };
    reader.readAsDataURL(file);
  });
  
  document.getElementById('editImageUrls').value = '';
});

document.getElementById('editImageUrls')?.addEventListener('input', (e) => {
  const urls = e.target.value.split('\n').filter(u => u.trim());
  const preview = document.getElementById('editImagePreview');
  preview.innerHTML = '';
  
  if (urls.length > 20) {
    alert('Maximum 20 images');
    return;
  }
  
  urls.forEach(url => {
    if (url.trim()) {
      const img = document.createElement('img');
      img.src = url.trim();
      img.onerror = () => { img.style.border = '2px solid red'; };
      preview.appendChild(img);
    }
  });
  
  if (urls.length > 0) {
    document.getElementById('editImageFiles').value = '';
  }
});

// Ajouter produit
document.getElementById('addProductForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(e.target);
  
  try {
    const res = await fetch('/products', {
      method: 'POST',
      body: formData
    });
    
    const result = await res.json();
    
    if (result.success) {
      alert('✅ Produit créé avec succès');
      location.reload();
    } else {
      alert('❌ Erreur lors de la création');
    }
  } catch (err) {
    alert('❌ Erreur: ' + err.message);
  }
});

// Modifier produit
async function editProduct(id) {
  const res = await fetch(`/api/product/${id}`);
  const product = await res.json();
  
  document.getElementById('editProductId').value = id;
  document.getElementById('editName').value = product.name;
  document.getElementById('editPrice').value = product.price;
  document.getElementById('editCategory').value = product.categoryId;
  document.getElementById('editStock').value = product.stock;
  document.getElementById('editPromo').value = product.promo || '';
  
  const preview = document.getElementById('editImagePreview');
  preview.innerHTML = '';
  
  if (product.images && product.images.length > 0) {
    product.images.forEach(img => {
      const imgEl = document.createElement('img');
      imgEl.src = img;
      preview.appendChild(imgEl);
    });
  }
  
  openEditModal();
}

document.getElementById('editProductForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('editProductId').value;
  const formData = new FormData();
  
  formData.append('name', document.getElementById('editName').value);
  formData.append('price', document.getElementById('editPrice').value);
  formData.append('categoryId', document.getElementById('editCategory').value);
  formData.append('stock', document.getElementById('editStock').value);
  
  const promo = document.getElementById('editPromo').value;
  if (promo) formData.append('promo', promo);
  
  const files = document.getElementById('editImageFiles').files;
  Array.from(files).forEach(file => {
    formData.append('images', file);
  });
  
  const urls = document.getElementById('editImageUrls').value;
  if (urls) formData.append('imageUrls', urls);
  
  try {
    const res = await fetch(`/products/${id}`, {
      method: 'PUT',
      body: formData
    });
    
    const result = await res.json();
    
    if (result.success) {
      alert('✅ Produit modifié avec succès');
      location.reload();
    } else {
      alert('❌ Erreur lors de la modification');
    }
  } catch (err) {
    alert('❌ Erreur: ' + err.message);
  }
});

// Supprimer produit
async function deleteProduct(id, name) {
  const confirm = window.confirm(`⚠️ Supprimer le produit "${name}" ?\n\nCette action est irréversible.`);
  
  if (confirm) {
    try {
      const res = await fetch(`/products/${id}`, {
        method: 'DELETE'
      });
      
      const result = await res.json();
      
      if (result.success) {
        alert('✅ Produit supprimé');
        location.reload();
      } else {
        alert('❌ Erreur lors de la suppression');
      }
    } catch (err) {
      alert('❌ Erreur: ' + err.message);
    }
  }
}

// Générer QR Code
async function generateQR(id) {
  try {
    const res = await fetch(`/products/${id}/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicUrl: 'http://localhost:8080' })
    });
    
    const result = await res.json();
    
    if (result.success) {
      currentQRCode = result.qrCode;
      document.getElementById('qrCodeContainer').innerHTML = `<img src="${result.qrCode}" style="max-width: 100%; border-radius: 10px;">`;
      document.getElementById('qrModal').style.display = 'block';
    } else {
      alert('❌ Erreur lors de la génération du QR Code');
    }
  } catch (err) {
    alert('❌ Erreur: ' + err.message);
  }
}

// Télécharger QR Code
function downloadQR() {
  const link = document.createElement('a');
  link.href = currentQRCode;
  link.download = 'qr-code-produit.png';
  link.click();
}

// Recherche
document.getElementById('searchProducts')?.addEventListener('input', (e) => {
  const search = e.target.value.toLowerCase();
  const cards = document.querySelectorAll('.product-card');
  
  cards.forEach(card => {
    const name = card.querySelector('h3').textContent.toLowerCase();
    card.style.display = name.includes(search) ? 'block' : 'none';
  });
});

// Filtre par catégorie
function filterByCategory() {
  const categoryId = document.getElementById('filterCategory').value;
  const cards = document.querySelectorAll('.product-card');
  
  cards.forEach(card => {
    if (categoryId === '' || card.dataset.category === categoryId) {
      card.style.display = 'block';
    } else {
      card.style.display = 'none';
    }
  });
}

document.getElementById('filterCategory')?.addEventListener('change', filterByCategory);

// TRI DES PRODUITS
document.getElementById('sortProducts')?.addEventListener('change', (e) => {
  const sortType = e.target.value;
  const grid = document.getElementById('productsGrid');
  const cards = Array.from(grid.querySelectorAll('.product-card'));
  
  cards.sort((a, b) => {
    const nameA = a.querySelector('h3').textContent;
    const nameB = b.querySelector('h3').textContent;
    const priceA = parseInt(a.querySelector('.price').textContent.replace(/[^0-9]/g, ''));
    const priceB = parseInt(b.querySelector('.price').textContent.replace(/[^0-9]/g, ''));
    
    switch(sortType) {
      case 'name-asc':
        return nameA.localeCompare(nameB);
      case 'name-desc':
        return nameB.localeCompare(nameA);
      case 'price-asc':
        return priceA - priceB;
      case 'price-desc':
        return priceB - priceA;
      case 'date-desc':
        return 1; // Déjà trié par défaut
      case 'date-asc':
        return -1;
      default:
        return 0;
    }
  });
  
  // Réorganiser dans le DOM
  cards.forEach(card => grid.appendChild(card));
});

// Fermer modals
window.onclick = function(event) {
  const addModal = document.getElementById('addModal');
  const editModal = document.getElementById('editModal');
  const qrModal = document.getElementById('qrModal');
  
  if (event.target === addModal) closeAddModal();
  if (event.target === editModal) closeEditModal();
  if (event.target === qrModal) closeQRModal();
}