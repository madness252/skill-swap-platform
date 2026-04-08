const API = window.location.origin;

// Global State
let currentUser = JSON.parse(localStorage.getItem('skillswap_user')) || null;
let activeChatUser = null;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    if (currentUser) {
        showView('app-view');
        updateDashboard();
    }
    lucide.createIcons();
});

// --- View Controller ---
function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    lucide.createIcons();
}

function toggleAuth(isLogin) {
    document.getElementById('auth-subtitle').innerText = isLogin 
        ? "Welcome back! Please login to continue." 
        : "Join our community of lifelong learners.";
    document.getElementById('login-form').style.display = isLogin ? 'block' : 'none';
    document.getElementById('register-form').style.display = isLogin ? 'none' : 'block';
}

// --- Authentication ---
async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    if (!email || !password) return alert("Please fill all fields");

    try {
        const res = await fetch(`${API}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const user = await res.json();
        if (user && user._id) {
            currentUser = user;
            localStorage.setItem('skillswap_user', JSON.stringify(user));
            showView('app-view');
            updateDashboard();
        } else {
            alert("Invalid credentials");
        }
    } catch (err) {
        alert("Login failed. Is the server running?");
    }
}

async function register() {
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const skills = document.getElementById('reg-skills').value.split(',').map(s => s.trim());

    if (!name || !email || !password) return alert("Please fill all fields");

    try {
        const res = await fetch(`${API}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, skills })
        });
        const user = await res.json();
        currentUser = user;
        localStorage.setItem('skillswap_user', JSON.stringify(user));
        showView('app-view');
        updateDashboard();
    } catch (err) {
        alert("Registration failed");
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('skillswap_user');
    showView('auth-view');
}

// --- Dashboard Logic ---
function updateDashboard() {
    document.getElementById('user-display').innerText = `Hi, ${currentUser.name}`;
    loadFriends();
    loadRecommendations();
    loadUsers(); // For the search section
}

async function loadFriends() {
    const res = await fetch(`${API}/users`);
    const allUsers = await res.json();
    const friends = allUsers.filter(u => currentUser.friends.includes(u._id));
    
    const list = document.getElementById('friends-list');
    if (friends.length === 0) {
        list.innerHTML = `<p style="color: var(--text-muted); font-size: 0.85rem; text-align: center;">No friends added yet.</p>`;
    } else {
        list.innerHTML = friends.map(f => `
            <div class="user-card" onclick="startChat('${f._id}', '${f.name}')" style="cursor: pointer; display: flex; align-items: center; gap: 0.75rem;">
                <div class="avatar" style="width: 32px; height: 32px; font-size: 0.8rem;">${f.name[0]}</div>
                <div style="flex: 1;">
                    <div style="font-size: 0.9rem; font-weight: 600;">${f.name}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted);">${f.skills[0]} expert</div>
                </div>
                <i data-lucide="chevron-right" style="width: 14px; opacity: 0.5;"></i>
            </div>
        `).join('');
    }
    lucide.createIcons();
}

async function loadRecommendations() {
    try {
        const res = await fetch(`${API}/recommendations/${currentUser._id}`);
        const data = await res.json();
        const list = document.getElementById('recommendations-list');
        list.innerHTML = data.map(u => `
            <div class="user-card" style="display: flex; align-items: center; gap: 0.75rem;">
                <div class="avatar" style="width: 32px; height: 32px; font-size: 0.8rem;">${u.name[0]}</div>
                <div style="flex: 1;">
                    <div style="font-size: 0.9rem; font-weight: 600;">${u.name}</div>
                    <div style="font-size: 0.7rem; color: var(--text-muted);">Skills: ${u.skills.slice(0, 2).join(', ')}</div>
                </div>
                <button onclick="addFriend('${u._id}')" style="padding: 0.4rem; border-radius: 0.5rem; background: rgba(99, 102, 241, 0.1); color: var(--primary);">
                    <i data-lucide="user-plus" style="width: 16px;"></i>
                </button>
            </div>
        `).join('');
        lucide.createIcons();
    } catch (err) {
        console.error("Recs load error", err);
    }
}

async function addFriend(friendId) {
    try {
        const res = await fetch(`${API}/add-friend`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser._id, friendId })
        });
        const updatedUser = await res.json();
        currentUser = updatedUser;
        localStorage.setItem('skillswap_user', JSON.stringify(updatedUser));
        updateDashboard();
    } catch (err) {
        alert("Failed to add friend");
    }
}

async function loadUsers() {
    const res = await fetch(`${API}/users`);
    const data = await res.json();
    const list = document.getElementById('search-results');
    // Filter out self
    const others = data.filter(u => u._id !== currentUser._id);
    list.innerHTML = others.map(u => `
        <div class="user-card" onclick="startChat('${u._id}', '${u.name}')" style="cursor: pointer;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                <b style="color: var(--secondary);">${u.name}</b>
                <span style="font-size: 0.75rem; color: var(--accent);">⭐ ${u.rating}</span>
            </div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">${u.skills.join(', ')}</div>
        </div>
    `).join('');
    lucide.createIcons();
}

// --- Chat Logic ---
function startChat(userId, userName) {
    activeChatUser = { id: userId, name: userName };
    document.getElementById('active-chat-name').innerText = userName;
    document.getElementById('active-chat-avatar').innerText = userName[0];
    document.getElementById('chat-input').disabled = false;
    document.getElementById('send-btn').disabled = false;
    document.getElementById('chat-messages').innerHTML = ''; // Clear
    getMessages();
    
    // Poll for new messages every 3 seconds
    if (window.chatInterval) clearInterval(window.chatInterval);
    window.chatInterval = setInterval(getMessages, 3000);
}

async function sendMessage(textOverride = null) {
    const input = document.getElementById('chat-input');
    const text = textOverride || input.value;
    if (!text || !activeChatUser) return;

    try {
        await fetch(`${API}/send-message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                senderId: currentUser._id,
                receiverId: activeChatUser.id,
                message: text
            })
        });
        if (!textOverride) input.value = '';
        getMessages();
    } catch (err) {
        console.error("Msg send error", err);
    }
}

async function getMessages() {
    if (!activeChatUser || !currentUser) return;
    try {
        const res = await fetch(`${API}/messages/${currentUser._id}/${activeChatUser.id}`);
        const data = await res.json();
        const chatDiv = document.getElementById('chat-messages');
        
        const html = data.map(m => `
            <div style="align-self: ${m.senderId === currentUser._id ? 'flex-end' : 'flex-start'}; 
                        background: ${m.senderId === currentUser._id ? 'var(--primary)' : 'rgba(255,255,255,0.05)'};
                        padding: 0.75rem 1rem; border-radius: 1rem; max-width: 80%;
                        border: 1px solid var(--glass-border);
                        box-shadow: ${m.senderId === currentUser._id ? '0 4px 12px rgba(99, 102, 241, 0.2)' : 'none'};">
                <span style="font-size: 0.95rem;">${m.message}</span>
                <div style="font-size: 0.65rem; opacity: 0.5; margin-top: 0.25rem; text-align: right;">
                    ${new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>
        `).join('');
        
        // Only scroll if content changed
        if (chatDiv.innerHTML !== html) {
            chatDiv.innerHTML = html;
            chatDiv.scrollTop = chatDiv.scrollHeight;
        }
    } catch (err) {
        console.error("Msgs load error", err);
    }
}

function startMeet() {
    if (!activeChatUser) {
        alert("Please select a contact to send a meeting link.");
        return;
    }
    
    // Generate a unique meeting link (simulated)
    const meetId = Math.random().toString(36).substring(2, 5) + '-' + 
                   Math.random().toString(36).substring(2, 6) + '-' + 
                   Math.random().toString(36).substring(2, 5);
    const meetLink = `https://meet.google.com/${meetId}`;
    
    const message = `I would like to start a video session with you. Join here: ${meetLink}`;
    
    // Send as a message
    sendMessage(message);
}