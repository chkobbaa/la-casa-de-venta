let allPosts = [];

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    fetchPosts();
    initScrollReveal();
    initHeroBlur();

    const searchInput = document.getElementById('search-input');
    const filterRooms = document.getElementById('filter-rooms');
    const searchBtn = document.querySelector('.btn-search');
    
    if(searchInput) searchInput.addEventListener('input', applyFilters);
    if(filterRooms) filterRooms.addEventListener('change', applyFilters);
    if(searchBtn) searchBtn.addEventListener('click', applyFilters);
});

function initHeroBlur() {
    window.addEventListener('scroll', () => {
        const scrolled = window.scrollY;
        
        // Dynamic Blur (Max 10px)
        const blurAmount = Math.min(scrolled / 100, 10);
        document.documentElement.style.setProperty('--scroll-blur', `${blurAmount}px`);
        
        // Dynamic Parallax (Lagging effect)
        // Moves the image slightly in the same direction but slower than the scroll
        const parallaxOffset = scrolled * 0.25; 
        document.documentElement.style.setProperty('--parallax-y', `${parallaxOffset}px`);
    });
}

function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    const sun = toggle.querySelector('.sun-icon');
    const moon = toggle.querySelector('.moon-icon');
    
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateIcons(savedTheme);

    toggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        updateIcons(next);
    });

    function updateIcons(theme) {
        if (theme === 'light') {
            sun.classList.add('hidden');
            moon.classList.remove('hidden');
        } else {
            sun.classList.remove('hidden');
            moon.classList.add('hidden');
        }
    }
}

function initScrollReveal() {
    const observerOptions = {
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, observerOptions);

    window.refreshReveal = () => {
        document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    };
}

function applyFilters() {
    const searchTerm = document.getElementById('search-input')?.value.toLowerCase() || '';
    const roomFilter = document.getElementById('filter-rooms')?.value.toLowerCase() || '';
    const grid = document.getElementById('posts-grid');
    if (!grid) return;
    
    const filteredPosts = allPosts.filter(post => {
        const contentMatch = (post.content || '').toLowerCase().includes(searchTerm) || 
                             (post.location || '').toLowerCase().includes(searchTerm) ||
                             (post.price || '').toLowerCase().includes(searchTerm);
                             
        const roomMatch = !roomFilter || (post.rooms || '').toLowerCase().includes(roomFilter) || (post.content || '').toLowerCase().includes(roomFilter);
        
        return contentMatch && roomMatch;
    });
    
    grid.innerHTML = '';
    
    if (filteredPosts.length === 0) {
        grid.innerHTML = '<p style="text-align:center; grid-column:1/-1; color:var(--text-muted); padding: 4rem 0;">Aucune annonce ne correspond à votre recherche.</p>';
        return;
    }

    filteredPosts.forEach((post, index) => {
        const card = createPostCard(post);
        card.classList.add('reveal');
        card.style.transitionDelay = `${(index % 3) * 0.1}s`;
        grid.appendChild(card);
    });

    if (window.refreshReveal) window.refreshReveal();
}

async function fetchPosts() {
    const grid = document.getElementById('posts-grid');
    const loader = document.getElementById('loader');
    if (!grid || !loader) return;
    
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
        grid.innerHTML = `<p style="text-align:center; grid-column:1/-1; color:red; padding: 2rem;">Erreur de chargement des annonces. Veuillez réessayer plus tard.</p>`;
    }
}

function createPostCard(post) {
    const div = document.createElement('div');
    div.className = 'post-card';
    
    const date = new Date(post.created_at || Date.now());
    const dateString = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    
    let mediaHtml = '';
    if (post.images && post.images.length > 0) {
        mediaHtml = `<img src="${post.images[0]}" alt="Propriété" loading="lazy">`;
    } else if (post.videos && post.videos.length > 0) {
        mediaHtml = `<video src="${post.videos[0]}" muted loop onmouseover="this.play()" onmouseout="this.pause()"></video>`;
    } else {
        mediaHtml = `<div style="display:flex; height:100%; align-items:center; justify-content:center; color:var(--text-muted); background:var(--bg-color);">Aucun média</div>`;
    }

    const contentPreview = post.content || '';
    
    let badgesHtml = `<div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">`;
    if (post.price) badgesHtml += `<span style="background:var(--primary-color); color:#fff; padding:4px 10px; border-radius:6px; font-size:0.85rem; font-weight:700;">${post.price}</span>`;
    if (post.rooms) badgesHtml += `<span style="background:var(--surface-color); color:var(--text-color); border:1px solid var(--border-color); padding:4px 10px; border-radius:6px; font-size:0.85rem;">${post.rooms}</span>`;
    if (post.surface) badgesHtml += `<span style="background:var(--surface-color); color:var(--text-color); border:1px solid var(--border-color); padding:4px 10px; border-radius:6px; font-size:0.85rem;">${post.surface}</span>`;
    badgesHtml += `</div>`;

    const avatar = 'https://scontent.ftun10-1.fna.fbcdn.net/v/t39.30808-1/591718633_1347285890691535_7062931915277301299_n.jpg?stp=cp0_dst-jpg_s40x40_tt6&_nc_cat=110&ccb=1-7&_nc_sid=2d3e12&_nc_ohc=gF5Pb0xwSOkQ7kNvwHsAQkQ&_nc_oc=AdqGWjmzNO7YgbW6Z9hPquCXg2UCGww-WyhvxwZYwLpmAeTGeYzXZ1C2XhS2EidETrY&_nc_zt=24&_nc_ht=scontent.ftun10-1.fna&_nc_gid=xgTHxqEFeOKqvvRw0D0rAg&_nc_ss=7b2a8&oh=00_Af4uwI1AzSwXuo0lrKgMS195klT7VTvRc3-FFmKe0IS0cQ&oe=69FA56D6';
    const authorName = 'La Casa de Venta';
    
    const detailsUrl = `details.html?id=${post.id}`;
    const cleanNumber = (post.number || '21622261800').replace(/\s+/g, '').replace('+', '');

    div.innerHTML = `
        <div class="post-media" onclick="window.location.href='${detailsUrl}'" style="cursor:pointer;">${mediaHtml}</div>
        <div class="post-content" onclick="window.location.href='${detailsUrl}'" style="cursor:pointer;">
            <div class="post-header">
                <img src="${avatar}" alt="Avatar">
                <span class="author-name">${authorName}</span>
                <span class="post-date">${dateString}</span>
            </div>
            ${badgesHtml}
            <div class="post-desc">${contentPreview}</div>
        </div>
        <div class="post-footer">
            <a href="${detailsUrl}" class="btn btn-secondary btn-sm">Détails</a>
            <a href="https://wa.me/${cleanNumber}" target="_blank" class="btn btn-sm" style="background-color:#25D366; color:white;">WhatsApp</a>
        </div>
    `;
    
    return div;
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
    toast.style.color = '#fff';
    toast.className = 'show';
    setTimeout(() => { toast.className = toast.className.replace('show', ''); }, 3000);
}
