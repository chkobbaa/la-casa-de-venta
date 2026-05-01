let currentPosts = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Check Auth State on load
    const { data: { session } } = await supabaseClient.auth.getSession();
    
    if (session) {
        showDashboardSection();
    } else {
        showLoginSection();
    }

    // Login Form Handler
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
            let errorMsg = error.message;
            if (errorMsg.includes('Invalid login credentials')) {
                errorMsg = 'Email ou mot de passe incorrect.';
            } else if (errorMsg.includes('Email not confirmed')) {
                errorMsg = 'Veuillez confirmer votre adresse email.';
            }
            err.textContent = errorMsg;
            err.style.display = 'block';
        } else {
            showDashboardSection();
        }
    });

    // Logout Handler
    document.getElementById('logout-btn').addEventListener('click', async () => {
        await supabaseClient.auth.signOut();
        showLoginSection();
    });

    // Post Form Handler
    document.getElementById('add-post-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const btn = document.getElementById('submit-btn');
        btn.disabled = true;
        btn.textContent = 'Enregistrement en cours...';

        try {
            const formData = new FormData(form);
            const id = formData.get('id'); // Will be empty for new post
            
            const content = formData.get('content');
            const price = formData.get('price');
            const rooms = formData.get('rooms');
            const surface = formData.get('surface');
            const location = formData.get('location');
            const number = formData.get('number');
            
            const imageFiles = formData.getAll('images[]');
            const videoFiles = formData.getAll('videos[]');

            let imageUrls = [];
            let videoUrls = [];

            // Upload Images
            for (let file of imageFiles) {
                if (file.size > 0) {
                    const ext = file.name.split('.').pop();
                    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
                    const { data, error } = await supabaseClient.storage.from('properties-media').upload(`images/${fileName}`, file);
                    if (error) throw error;
                    
                    const { data: { publicUrl } } = supabaseClient.storage.from('properties-media').getPublicUrl(`images/${fileName}`);
                    imageUrls.push(publicUrl);
                }
            }

            // Upload Videos
            for (let file of videoFiles) {
                if (file.size > 0) {
                    const ext = file.name.split('.').pop();
                    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
                    const { data, error } = await supabaseClient.storage.from('properties-media').upload(`videos/${fileName}`, file);
                    if (error) throw error;
                    
                    const { data: { publicUrl } } = supabaseClient.storage.from('properties-media').getPublicUrl(`videos/${fileName}`);
                    videoUrls.push(publicUrl);
                }
            }

            const postData = {
                content, price, rooms, surface, location, number
            };

            if (id) {
                // UPDATE existing post
                if (imageUrls.length > 0) postData.images = imageUrls;
                if (videoUrls.length > 0) postData.videos = videoUrls;
                
                const { error: dbError } = await supabaseClient
                    .from('houses')
                    .update(postData)
                    .eq('id', id);

                if (dbError) throw dbError;
                showToast('Annonce modifiée avec succès!');
                cancelEdit();
                loadManagePosts();
                switchTab('manage');
            } else {
                // INSERT new post
                postData.images = imageUrls;
                postData.videos = videoUrls;
                
                const { error: dbError } = await supabaseClient
                    .from('houses')
                    .insert([postData]);

                if (dbError) throw dbError;
                showToast('Nouvelle annonce publiée!');
                form.reset();
            }

        } catch (error) {
            console.error(error);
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
    switchTab('add');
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
    if (error) {
        tbody.innerHTML = `<tr><td colspan="4" style="color:red">Erreur: ${error.message}</td></tr>`;
        return;
    }
    
    currentPosts = data;
    
    if(data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">Aucune annonce trouvée.</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    data.forEach(post => {
        const date = new Date(post.created_at).toLocaleDateString('fr-FR');
        const desc = post.content ? post.content.substring(0, 50) + '...' : 'Sans description';
        
        tbody.innerHTML += `
            <tr>
                <td>${date}</td>
                <td>${desc}</td>
                <td>${post.price || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-secondary" onclick="editPost('${post.id}')">Editer</button>
                    <button class="btn btn-sm" style="background:#dc2626; color:#fff" onclick="deletePost('${post.id}')">Supprimer</button>
                </td>
            </tr>
        `;
    });
}

window.editPost = function(id) {
    const post = currentPosts.find(p => p.id === id);
    if(!post) return;
    
    document.getElementById('edit-post-id').value = post.id;
    document.getElementById('content').value = post.content || '';
    document.getElementById('price').value = post.price || '';
    document.getElementById('rooms').value = post.rooms || '';
    document.getElementById('surface').value = post.surface || '';
    document.getElementById('location').value = post.location || '';
    document.getElementById('number').value = post.number || '';
    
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
    if(!confirm("Êtes-vous sûr de vouloir supprimer cette annonce ?")) return;
    
    const { error } = await supabaseClient.from('houses').delete().eq('id', id);
    if (error) {
        showToast('Erreur de suppression: ' + error.message, true);
    } else {
        showToast('Annonce supprimée.');
        loadManagePosts();
    }
}

async function loadMessages() {
    const list = document.getElementById('messages-list');
    list.innerHTML = 'Chargement...';
    
    const { data, error } = await supabaseClient.from('messages').select('*').order('created_at', {ascending: false});
    if (error) {
        list.innerHTML = `<p style="color:red">Erreur: ${error.message}</p>`;
        return;
    }
    
    if(data.length === 0) {
        list.innerHTML = 'Aucun message reçu.';
        return;
    }

    list.innerHTML = '';
    data.forEach(msg => {
        const date = new Date(msg.created_at).toLocaleString('fr-FR');
        list.innerHTML += `
            <div class="message-card">
                <div style="display:flex; justify-content:space-between;">
                    <h4>De: ${msg.name}</h4>
                    <small style="color:var(--text-muted)">${date}</small>
                </div>
                <p><strong>Téléphone/Email:</strong> ${msg.contact_info}</p>
                <p><strong>Sujet:</strong> ${msg.subject || 'Général'}</p>
                <p style="margin-top:10px; background:rgba(0,0,0,0.2); padding:10px; border-radius:5px;">${msg.message}</p>
                <button class="btn btn-sm btn-secondary" style="margin-top:10px;" onclick="deleteMessage('${msg.id}')">Supprimer le message</button>
            </div>
        `;
    });
}

window.deleteMessage = async function(id) {
    if(!confirm("Supprimer ce message ?")) return;
    const { error } = await supabaseClient.from('messages').delete().eq('id', id);
    if(error) showToast('Erreur: ' + error.message, true);
    else {
        showToast('Message supprimé.');
        loadMessages();
    }
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.backgroundColor = isError ? '#dc2626' : 'var(--primary-color)';
    toast.style.color = isError ? '#fff' : '#000';
    toast.className = 'show';
    setTimeout(() => { toast.className = toast.className.replace('show', ''); }, 3000);
}
