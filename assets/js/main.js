let allPosts = [];

document.addEventListener('DOMContentLoaded', () => {
    fetchPosts();

    const searchInput = document.getElementById('search-input');
    const filterRooms = document.getElementById('filter-rooms');
    
    if(searchInput) searchInput.addEventListener('input', applyFilters);
    if(filterRooms) filterRooms.addEventListener('change', applyFilters);
});

function applyFilters() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const roomFilter = document.getElementById('filter-rooms').value.toLowerCase();
    const grid = document.getElementById('posts-grid');
    
    const filteredPosts = allPosts.filter(post => {
        const contentMatch = (post.content || '').toLowerCase().includes(searchTerm) || 
                             (post.location || '').toLowerCase().includes(searchTerm) ||
                             (post.price || '').toLowerCase().includes(searchTerm);
                             
        const roomMatch = !roomFilter || (post.rooms || '').toLowerCase().includes(roomFilter) || (post.content || '').toLowerCase().includes(roomFilter);
        
        return contentMatch && roomMatch;
    });
    
    grid.innerHTML = '';
    
    if (filteredPosts.length === 0) {
        grid.innerHTML = '<p style="text-align:center; grid-column:1/-1; color:var(--text-muted)">Aucune annonce ne correspond à votre recherche.</p>';
        return;
    }

    filteredPosts.forEach(post => {
        const card = createPostCard(post);
        grid.appendChild(card);
    });
}

async function fetchPosts() {
    const grid = document.getElementById('posts-grid');
    const loader = document.getElementById('loader');
    
    try {
        const { data: posts, error } = await supabaseClient
            .from('houses')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        allPosts = posts;
        
        loader.classList.add('hidden');
        applyFilters();
    } catch (error) {
        console.error('Error fetching posts:', error);
        loader.classList.add('hidden');
        grid.innerHTML = `<p style="text-align:center; grid-column:1/-1; color:red">Erreur de chargement des annonces. Détail: ${error.message || JSON.stringify(error)}</p>`;
    }
}

function createPostCard(post) {
    const div = document.createElement('div');
    div.className = 'post-card';
    
    const date = new Date(post.created_at || Date.now());
    const dateString = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    
    let mediaHtml = '';
    if (post.images && post.images.length > 0) {
        mediaHtml = `<img src="${post.images[0]}" alt="House" loading="lazy">`;
    } else if (post.videos && post.videos.length > 0) {
        mediaHtml = `<video src="${post.videos[0]}" muted loop onmouseover="this.play()" onmouseout="this.pause()"></video>`;
    } else {
        mediaHtml = `<div style="display:flex; height:100%; align-items:center; justify-content:center; color:var(--text-muted); background:#111;">Aucun média</div>`;
    }

    const contentPreview = post.content || '';
    
    let badgesHtml = '';
    if (post.price || post.rooms || post.surface) {
        badgesHtml += `<div style="display:flex; gap:10px; margin-bottom:10px; flex-wrap:wrap;">`;
        if (post.price) badgesHtml += `<span style="background:var(--primary-color); color:#000; padding:2px 8px; border-radius:4px; font-size:0.8rem; font-weight:bold;">${post.price}</span>`;
        if (post.rooms) badgesHtml += `<span style="background:var(--border-color); color:var(--text-color); padding:2px 8px; border-radius:4px; font-size:0.8rem;">${post.rooms}</span>`;
        if (post.surface) badgesHtml += `<span style="background:var(--border-color); color:var(--text-color); padding:2px 8px; border-radius:4px; font-size:0.8rem;">${post.surface}</span>`;
        badgesHtml += `</div>`;
    }

    const avatar = 'https://scontent.ftun10-1.fna.fbcdn.net/v/t39.30808-1/591718633_1347285890691535_7062931915277301299_n.jpg?stp=cp0_dst-jpg_s40x40_tt6&_nc_cat=110&ccb=1-7&_nc_sid=2d3e12&_nc_ohc=gF5Pb0xwSOkQ7kNvwHsAQkQ&_nc_oc=AdqGWjmzNO7YgbW6Z9hPquCXg2UCGww-WyhvxwZYwLpmAeTGeYzXZ1C2XhS2EidETrY&_nc_zt=24&_nc_ht=scontent.ftun10-1.fna&_nc_gid=xgTHxqEFeOKqvvRw0D0rAg&_nc_ss=7b2a8&oh=00_Af4uwI1AzSwXuo0lrKgMS195klT7VTvRc3-FFmKe0IS0cQ&oe=69FA56D6';
    const authorName = 'La casa de venta';
    
    let contactHtml = '';
    if (post.number) {
        contactHtml = `<a href="tel:${post.number}" class="btn"><svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg> Appeler</a>`;
    }

    let detailBtnHtml = `<button onclick='viewDetails(${JSON.stringify(post).replace(/'/g, "&apos;")})' class="btn btn-secondary">Détails</button>`;

    div.innerHTML = `
        <div class="post-media">${mediaHtml}</div>
        <div class="post-content">
            <div class="post-header">
                <img src="${avatar}" alt="Avatar">
                <span class="author-name">${authorName}</span>
                <span class="post-date">${dateString}</span>
            </div>
            ${badgesHtml}
            <div class="post-desc">${contentPreview}</div>
        </div>
        <div class="post-footer">
            ${detailBtnHtml}
            ${contactHtml}
        </div>
    `;
    
    return div;
}

window.viewDetails = function(post) {
    let modal = document.getElementById('details-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'details-modal';
        modal.className = 'modal hidden';
        document.body.appendChild(modal);
    }
    
    let mediaHtml = '';
    if (post.images && post.images.length > 0) {
        mediaHtml += `<div style="display:flex; gap:10px; overflow-x:auto; margin-bottom:1rem; padding-bottom:10px;">`;
        post.images.forEach(img => {
            mediaHtml += `<img src="${img}" style="max-height:300px; border-radius:8px; object-fit:cover;">`;
        });
        mediaHtml += `</div>`;
    }
    if (post.videos && post.videos.length > 0) {
        mediaHtml += `<div style="display:flex; gap:10px; overflow-x:auto; margin-bottom:1rem; padding-bottom:10px;">`;
        post.videos.forEach(vid => {
            mediaHtml += `<video src="${vid}" controls style="max-height:300px; border-radius:8px;"></video>`;
        });
        mediaHtml += `</div>`;
    }
    
    let mapHtml = '';
    if (post.location) {
        if (post.location.includes('<iframe')) {
            mapHtml = `<div class="gmap-embed"><h4>Localisation:</h4>${post.location}</div>`;
        } else {
            mapHtml = `<div class="gmap-embed"><h4>Localisation:</h4><p style="margin-bottom:10px; color:var(--primary-color)">${post.location}</p></div>`;
        }
    }

    let detailsList = '';
    if (post.price || post.rooms || post.surface) {
        detailsList = `<ul style="list-style:none; padding:0; margin-bottom:1.5rem; display:flex; gap:20px; flex-wrap:wrap;">`;
        if (post.price) detailsList += `<li><strong>Prix:</strong> <span style="color:var(--primary-color)">${post.price}</span></li>`;
        if (post.rooms) detailsList += `<li><strong>Pièces:</strong> ${post.rooms}</li>`;
        if (post.surface) detailsList += `<li><strong>Superficie:</strong> ${post.surface}</li>`;
        detailsList += `</ul>`;
    }

    modal.innerHTML = `
        <div class="modal-content">
            <button class="modal-close" onclick="document.getElementById('details-modal').classList.add('hidden')">&times;</button>
            <div style="display:flex; flex-wrap:wrap; gap: 2rem;">
                <div style="flex: 2; min-width:300px;">
                    <h3 style="margin-bottom: 1rem; color:var(--primary-color);">Détails de l'annonce</h3>
                    ${mediaHtml}
                    ${detailsList}
                    <div style="white-space:pre-wrap; margin-bottom:1.5rem; line-height:1.8;">${post.content}</div>
                    ${mapHtml}
                </div>
                
                <!-- Contact Form -->
                <div style="flex: 1; min-width:300px; background:var(--bg-color); padding:1.5rem; border-radius:var(--radius); border:1px solid var(--border-color);">
                    <h4 style="margin-bottom: 1rem;">Intéressé par ce bien ?</h4>
                    <form id="contact-form" onsubmit="sendMessage(event, '${post.id}')">
                        <div class="form-group">
                            <label>Votre Nom</label>
                            <input type="text" id="contact-name" required>
                        </div>
                        <div class="form-group">
                            <label>Téléphone / Email</label>
                            <input type="text" id="contact-info" required>
                        </div>
                        <div class="form-group">
                            <label>Message</label>
                            <textarea id="contact-msg" rows="4" required>Bonjour, je suis intéressé par cette annonce.</textarea>
                        </div>
                        <input type="hidden" id="post-context" value="${(post.content || '').substring(0, 40).replace(/"/g, '&quot;')}...">
                        <button type="submit" id="contact-btn" class="btn" style="width:100%; justify-content:center;">Envoyer le message</button>
                    </form>
                    <a href="tel:${post.number}" class="btn btn-secondary" style="margin-top:1rem; width:100%; text-align:center; display:block;">Appeler l'agence</a>
                </div>
            </div>
        </div>
    `;
    
    modal.classList.remove('hidden');
}

window.sendMessage = async function(e, postId) {
    e.preventDefault();
    const btn = document.getElementById('contact-btn');
    btn.disabled = true;
    btn.textContent = 'Envoi...';

    const name = document.getElementById('contact-name').value;
    const info = document.getElementById('contact-info').value;
    const msg = document.getElementById('contact-msg').value;
    const context = document.getElementById('post-context').value;

    const { error } = await supabaseClient.from('messages').insert([{
        post_id: postId,
        name: name,
        contact_info: info,
        message: msg,
        subject: 'Demande: ' + context
    }]);

    btn.disabled = false;
    btn.textContent = 'Envoyer le message';

    if (error) {
        showToast('Erreur lors de l\'envoi: ' + error.message, true);
    } else {
        showToast('Message envoyé avec succès !');
        document.getElementById('contact-form').reset();
    }
}

function showToast(message, isError = false) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.backgroundColor = isError ? '#dc2626' : 'var(--primary-color)';
    toast.style.color = isError ? '#fff' : '#000';
    toast.className = 'show';
    setTimeout(() => { toast.className = toast.className.replace('show', ''); }, 3000);
}
