let products=[];const list=document.getElementById('list'),chosen=document.getElementById('chosen');
fetch('/api/products').then(r=>r.json()).then(data=>{products=data;list.innerHTML=data.map(p=>`<article class="product">${p.image?`<img class="product-image" src="${p.image}" alt="${p.name}" loading="lazy">`:''}<span class="tag">${p.category}</span><h3>${p.name}</h3><p>${p.description}</p><strong>${p.price} ${p.currency}</strong><button class="btn small" onclick="selectProduct(${p.id})">اختيار المنتج</button></article>`).join('');chosen.innerHTML=data.map(p=>`<option value="${p.id}">${p.name} — ${p.price} ${p.currency}</option>`).join('');});
function selectProduct(id){chosen.value=String(id);document.getElementById('order').scrollIntoView({behavior:'smooth'});}
document.getElementById('form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:f.get('name'),phone:f.get('phone'),country:f.get('country'),address:f.get('address'),items:[{productId:Number(f.get('product')),quantity:Number(f.get('quantity'))}]})});const d=await r.json();document.getElementById('message').textContent=r.ok?`${d.message} رقم الطلب: ${d.orderId}`:(d.error||'تعذر إرسال الطلب');if(r.ok)e.target.reset();});

// ARZ BEAUTY CATEGORY FILTER
document.getElementById('categories')?.addEventListener('click', function(e) {
  const btn = e.target.closest('.category-card');
  if (!btn) return;

  const category = btn.dataset.category;
  const items = document.querySelectorAll('#list article.product');

  let count = 0;

  items.forEach(item => {
    const tag = item.querySelector('.tag');
    const match = tag && tag.textContent.trim() === category;

    item.hidden = !match;
    if (match) count++;
  });

  document.getElementById('products-heading').textContent =
    category + (count ? '' : ' - لا توجد منتجات حالياً');

  document.querySelectorAll('.category-card').forEach(card => {
    card.classList.toggle('active', card === btn);
  });

  document.getElementById('products-heading').scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
});

document.getElementById('show-all')?.addEventListener('click', function() {
  document.querySelectorAll('#list article.product').forEach(item => {
    item.hidden = false;
  });

  document.getElementById('products-heading').textContent = 'جميع المنتجات';

  document.querySelectorAll('.category-card').forEach(card => {
    card.classList.remove('active');
  });
});
