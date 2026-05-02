let currentPosts = [];

document.addEventListener('DOMContentLoaded', async () => {
    const { data: { session } } = await supabaseClient.auth.getSession();
    
    if (session) {
        showDashboardSection();
    } else {
        showLoginSection();
    }

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const btn = document.getElementById('login-btn');
        const err = document.getElementById('login-error');
        
        btn.disabled = true;
        err.style.display = 'none';

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password,
        });

        btn.disabled = false;

        if (error) {
            err.textContent = error.message;
            err.style.display = 'block';
        } else {
            showDashboardSection();
        }
    });

    document.getElementById('logout-btn').addEventListener('click', async () => {
        await supabaseClient.auth.signOut();
        showLoginSection();
    });

    document.getElementById('add-post-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const btn = document.getElementById('submit-btn');
        btn.disabled = true;
        btn.textContent = 'Enregistrement...';

        try {
            const formData = new FormData(form);
            const id = formData.get('id');
            
            const postData = {
                content: formData.get('content'),
                price: formData.get('price'),
                rooms: formData.get('rooms'),
                surface: formData.get('surface'),
                location: formData.get('location'),
                coords_lat: formData.get('coords_lat') ? parseFloat(formData.get('coords_lat')) : null,
                coords_lng: formData.get('coords_lng') ? parseFloat(formData.get('coords_lng')) : null,
                location_embed: formData.get('location_embed'),
                number: formData.get('number')
            };
            
            const imageFiles = formData.getAll('images[]');
            const videoFiles = formData.getAll('videos[]');

            let imageUrls = [];
            let videoUrls = [];

            // Upload to 'property-assets' bucket
            for (let file of imageFiles) {
                if (file.size > 0) {
                    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
                    const { data, error } = await supabaseClient.storage.from('property-assets').upload(`images/${fileName}`, file);
                    if (error) throw error;
                    const { data: { publicUrl } } = supabaseClient.storage.from('property-assets').getPublicUrl(`images/${fileName}`);
                    imageUrls.push(publicUrl);
                }
            }

            for (let file of videoFiles) {
                if (file.size > 0) {
                    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
                    const { data, error } = await supabaseClient.storage.from('property-assets').upload(`videos/${fileName}`, file);
                    if (error) throw error;
                    const { data: { publicUrl } } = supabaseClient.storage.from('property-assets').getPublicUrl(`videos/${fileName}`);
                    videoUrls.push(publicUrl);
                }
            }

            if (id) {
                if (imageUrls.length > 0) postData.images = imageUrls;
                if (videoUrls.length > 0) postData.videos = videoUrls;
                
                const { error } = await supabaseClient.from('houses').update(postData).eq('id', id);
                if (error) throw error;
                showToast('Annonce modifiée!');
                cancelEdit();
            } else {
                postData.images = imageUrls;
                postData.videos = videoUrls;
                const { error } = await supabaseClient.from('houses').insert([postData]);
                if (error) throw error;
                showToast('Annonce publiée!');
                form.reset();
            }
            loadManagePosts();
        } catch (error) {
            showToast('Erreur: ' + error.message, true);
        } finally {
            btn.disabled = false;
            btn.textContent = id ? 'Modifier l\'annonce' : 'Publier l\'annonce';
        }
    });
});

function showLoginSection() {
    document.getElementById('login-section').classList.remove('hidden');
    document.getElementById('dashboard-section').classList.add('hidden');
}

function showDashboardSection() {
    document.getElementById('login-section').classList.add('hidden');
    document.getElementById('dashboard-section').classList.remove('hidden');
}

window.switchTab = function(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.remove('hidden');
    document.getElementById(`tab-btn-${tabName}`).classList.add('active');
    if (tabName === 'manage') loadManagePosts();
    if (tabName === 'messages') loadMessages();
}

async function loadManagePosts() {
    const tbody = document.getElementById('manage-posts-table');
    tbody.innerHTML = '<tr><td colspan="4">Chargement...</td></tr>';
    const { data, error } = await supabaseClient.from('houses').select('*').order('created_at', {ascending: false});
    if (error) return;
    currentPosts = data;
    tbody.innerHTML = '';
    data.forEach(post => {
        tbody.innerHTML += `
            <tr>
                <td>${new Date(post.created_at).toLocaleDateString()}</td>
                <td>${post.content.substring(0, 30)}...</td>
                <td>${post.price || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-secondary" onclick="editPost('${post.id}')">Editer</button>
                    <button class="btn btn-sm" style="background:red; color:white;" onclick="deletePost('${post.id}')">X</button>
                </td>
            </tr>
        `;
    });
}

window.editPost = function(id) {
    const p = currentPosts.find(x => x.id === id);
    if (!p) return;
    document.getElementById('edit-post-id').value = p.id;
    document.getElementById('content').value = p.content;
    document.getElementById('price').value = p.price || '';
    document.getElementById('rooms').value = p.rooms || '';
    document.getElementById('surface').value = p.surface || '';
    document.getElementById('location').value = p.location || '';
    document.getElementById('coords_lat').value = p.coords_lat || '';
    document.getElementById('coords_lng').value = p.coords_lng || '';
    document.getElementById('location_embed').value = p.location_embed || '';
    document.getElementById('number').value = p.number || '';
    document.getElementById('form-title').textContent = "Modifier l'annonce";
    document.getElementById('submit-btn').textContent = "Modifier l'annonce";
    document.getElementById('cancel-edit-btn').classList.remove('hidden');
    switchTab('add');
}

window.cancelEdit = function() {
    document.getElementById('add-post-form').reset();
    document.getElementById('edit-post-id').value = '';
    document.getElementById('form-title').textContent = "Nouvelle annonce";
    document.getElementById('submit-btn').textContent = "Publier l'annonce";
    document.getElementById('cancel-edit-btn').classList.add('hidden');
}

window.deletePost = async function(id) {
    if(!confirm("Supprimer?")) return;
    await supabaseClient.from('houses').delete().eq('id', id);
    loadManagePosts();
}

async function loadMessages() {
    const list = document.getElementById('messages-list');
    const { data, error } = await supabaseClient.from('messages').select('*').order('created_at', {ascending: false});
    if (error) return;
    list.innerHTML = '';
    data.forEach(msg => {
        list.innerHTML += `
            <div class="message-card">
                <h4>${msg.name} (${msg.contact_info})</h4>
                <p>${msg.message}</p>
                <button class="btn btn-sm btn-secondary" onclick="deleteMessage('${msg.id}')">Supprimer</button>
            </div>
        `;
    });
}

window.deleteMessage = async function(id) {
    await supabaseClient.from('messages').delete().eq('id', id);
    loadMessages();
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.backgroundColor = isError ? 'red' : 'gold';
    toast.className = 'show';
    setTimeout(() => { toast.className = ''; }, 3000);
}
