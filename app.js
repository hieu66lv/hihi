// Live Stream Portal - Application Logic

// State Management
let channels = [];
let player = null;
let currentChannelId = null;
let deleteChannelId = null;
let draggedChannelId = null;

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    loadChannels();
    if (document.getElementById('channelList')) initViewerPage();
    if (document.getElementById('adminChannelList')) initAdminPage();
});

// Channel Storage Functions (localStorage)
function loadChannels() {
    const stored = localStorage.getItem('liveStreamChannels');
    if (stored) {
        try {
            channels = JSON.parse(stored);
        } catch {
            channels = getDefaultChannels();
        }
    } else {
        channels = getDefaultChannels();
    }
    saveChannels();
}

function saveChannels() {
    localStorage.setItem('liveStreamChannels', JSON.stringify(channels));
}

function getDefaultChannels() {
    return [
        { id: 'demo1', name: 'Demo Sport', link: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', category: 'sports', logo: '', views: 1250, order: 0 },
        { id: 'demo2', name: 'Demo Entertainment', link: 'https://test-streams.mux.dev/master.m3u8', category: 'entertainment', logo: '', views: 890, order: 1 }
    ];
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Toast Notification
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i><span class="toast-message">${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Viewer Page Functions
function initViewerPage() {
    renderChannelList();
    updateChannelCount();
}

function renderChannelList() {
    const list = document.getElementById('channelList');
    if (!list) return;
    const sorted = [...channels].sort((a, b) => a.order - b.order);
    list.innerHTML = sorted.map(ch => `
        <div class="channel-item ${ch.id === currentChannelId ? 'active' : ''}" 
             onclick="playChannel('${ch.id}')" draggable="true"
             ondragstart="handleDrag(event, '${ch.id}', 'viewer')"
             ondragover="handleDragOver(event)"
             ondrop="handleDrop(event, '${ch.id}', 'viewer')"
             ondragend="handleDragEnd(event)">
            <div class="channel-thumb">
                ${ch.logo ? `<img src="${ch.logo}" alt="${ch.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><i class="fas fa-tv" style="display: none;"></i>` : '<i class="fas fa-tv"></i>'}
            </div>
            <div class="channel-name">${escapeHtml(ch.name)}</div>
        </div>
    `).join('');
}

function updateChannelCount() {
    const el = document.getElementById('channelCount');
    if (el) el.textContent = `${channels.length} kênh`;
}

function getCategoryLabel(cat) {
    const labels = { general: 'Tổng Hợp', sports: 'Thể Thao', news: 'Tin Tức', entertainment: 'Giải Trí', kids: 'Trẻ Em', music: 'Âm Nhạc' };
    return labels[cat] || cat;
}

function playChannel(channelId) {
    const channel = channels.find(c => c.id === channelId);
    if (!channel) return;
    currentChannelId = channelId;
    channel.views = (channel.views || 0) + 1;
    saveChannels();
    renderChannelList();
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('videoContainer').style.display = 'block';
    
    if (player) {
        player.src({ src: channel.link, type: 'application/x-mpegURL' });
        player.play();
    } else {
        initPlayer(channel.link);
    }
}

function initPlayer(src) {
    const videoEl = document.getElementById('videoPlayer');
    if (!videoEl) return;
    player = videojs(videoEl, {
        controls: true, autoplay: true, preload: 'auto', fluid: true, playsinline: true,
        sources: [{ src: src, type: 'application/x-mpegURL' }]
    });
}

function toggleFullscreen() {
    const wrapper = document.getElementById('playerWrapper');
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapper.requestFullscreen();
}

function refreshStream() {
    if (player && currentChannelId) {
        const channel = channels.find(c => c.id === currentChannelId);
        if (channel) {
            showToast('Đang tải lại stream...', 'success');
            initPlayer(channel.link);
        }
    }
}

// Drag & Drop Functions
function handleDrag(event, channelId, mode) {
    draggedChannelId = channelId;
    event.target.classList.add('dragging');
    event.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
}

function handleDrop(event, targetId, mode) {
    event.preventDefault();
    if (draggedChannelId === targetId) return;
    
    const draggedIdx = channels.findIndex(c => c.id === draggedChannelId);
    const targetIdx = channels.findIndex(c => c.id === targetId);
    
    if (draggedIdx !== -1 && targetIdx !== -1) {
        const [ch] = channels.splice(draggedIdx, 1);
        channels.splice(targetIdx, 0, ch);
        channels.forEach((c, i) => c.order = i);
        saveChannels();
        if (mode === 'viewer') renderChannelList();
        else renderAdminTable();
        showToast('Đã sắp xếp lại kênh!', 'success');
    }
}

function handleDragEnd(event) {
    event.target.classList.remove('dragging');
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    draggedChannelId = null;
}

// Admin Page Functions
function initAdminPage() {
    renderAdminTable();
    updateStats();
    initSearch();
}

function renderAdminTable() {
    const tbody = document.getElementById('adminChannelList');
    const emptyTable = document.getElementById('emptyTable');
    if (!tbody) return;
    
    const sorted = [...channels].sort((a, b) => a.order - b.order);
    if (sorted.length === 0) {
        tbody.innerHTML = '';
        emptyTable.style.display = 'block';
        return;
    }
    emptyTable.style.display = 'none';
    
    tbody.innerHTML = sorted.map((ch, idx) => `
        <tr draggable="true" ondragstart="handleDrag(event, '${ch.id}', 'admin')" ondragover="handleDragOver(event)" ondrop="handleDrop(event, '${ch.id}', 'admin')" ondragend="handleDragEnd(event)" class="admin-row">
            <td class="col-drag"><i class="fas fa-arrows-alt-v drag-handle"></i></td>
            <td class="col-order">${idx + 1}</td>
            <td class="col-thumb"><i class="fas fa-tv"></i></td>
            <td class="col-name">${escapeHtml(ch.name)}</td>
            <td class="col-link" title="${escapeHtml(ch.link)}">${escapeHtml(ch.link)}</td>
            <td class="col-category">${getCategoryLabel(ch.category)}</td>
            <td class="col-views"><i class="fas fa-eye"></i> ${ch.views || 0}</td>
            <td class="col-actions">
                <button class="btn-icon edit" onclick="editChannel('${ch.id}')" title="Sửa"><i class="fas fa-edit"></i></button>
                <button class="btn-icon delete" onclick="openDeleteModal('${ch.id}')" title="Xóa"><i class="fas fa-trash"></i></button>
                <button class="btn-icon" onclick="playChannelAdmin('${ch.id}')" title="Xem thử"><i class="fas fa-play"></i></button>
            </td>
        </tr>
    `).join('');
}

function updateStats() {
    const totalEl = document.getElementById('totalChannels');
    const onlineEl = document.getElementById('onlineChannels');
    const viewsEl = document.getElementById('totalViews');
    if (totalEl) totalEl.textContent = channels.length;
    if (onlineEl) onlineEl.textContent = channels.length;
    if (viewsEl) viewsEl.textContent = channels.reduce((sum, ch) => sum + (ch.views || 0), 0).toLocaleString();
}

function initSearch() {
    const input = document.getElementById('searchInput');
    if (!input) return;
    input.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('#adminChannelList tr').forEach(row => {
            const name = row.querySelector('.col-name')?.textContent.toLowerCase() || '';
            const link = row.querySelector('.col-link')?.textContent.toLowerCase() || '';
            row.style.display = (name.includes(query) || link.includes(query)) ? '' : 'none';
        });
    });
}

function playChannelAdmin(channelId) {
    window.open(`index.html?play=${channelId}`, '_blank');
}

// Modal Functions
function openAddModal() {
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Thêm Kênh Mới';
    document.getElementById('channelForm').reset();
    document.getElementById('channelId').value = '';
    document.getElementById('channelModal').classList.add('active');
}

function editChannel(channelId) {
    const ch = channels.find(c => c.id === channelId);
    if (!ch) return;
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Sửa Kênh';
    document.getElementById('channelId').value = ch.id;
    document.getElementById('channelName').value = ch.name;
    document.getElementById('channelLink').value = ch.link;
    document.getElementById('channelCategory').value = ch.category;
    document.getElementById('channelLogo').value = ch.logo || '';
    document.getElementById('channelModal').classList.add('active');
}

function closeModal() {
    document.getElementById('channelModal').classList.remove('active');
}

function saveChannel(event) {
    event.preventDefault();
    const id = document.getElementById('channelId').value;
    const name = document.getElementById('channelName').value.trim();
    const link = document.getElementById('channelLink').value.trim();
    const category = document.getElementById('channelCategory').value;
    const logo = document.getElementById('channelLogo').value.trim();
    
    if (!name || !link) {
        showToast('Vui lòng điền đầy đủ thông tin!', 'error');
        return;
    }
    
    if (id) {
        const idx = channels.findIndex(c => c.id === id);
        if (idx !== -1) channels[idx] = { ...channels[idx], name, link, category, logo };
        showToast('Đã cập nhật kênh!', 'success');
    } else {
        channels.push({ id: generateId(), name, link, category, logo, views: 0, order: channels.length });
        showToast('Đã thêm kênh mới!', 'success');
    }
    
    saveChannels();
    closeModal();
    renderChannelList();
    renderAdminTable();
    updateStats();
    updateChannelCount();
}

function openDeleteModal(channelId) {
    const ch = channels.find(c => c.id === channelId);
    if (!ch) return;
    deleteChannelId = channelId;
    document.getElementById('deleteChannelName').textContent = ch.name;
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    deleteChannelId = null;
    document.getElementById('deleteModal').classList.remove('active');
}

function confirmDelete() {
    if (!deleteChannelId) return;
    const idx = channels.findIndex(c => c.id === deleteChannelId);
    if (idx !== -1) {
        channels.splice(idx, 1);
        channels.forEach((c, i) => c.order = i);
        saveChannels();
        showToast('Đã xóa kênh!', 'success');
        closeDeleteModal();
        renderChannelList();
        renderAdminTable();
        updateStats();
        updateChannelCount();
    }
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Handle URL Parameters
function handleUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const playId = params.get('play');
    if (playId) setTimeout(() => playChannel(playId), 500);
}
handleUrlParams();

// Keyboard & Click Events
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeDeleteModal();
    }
});

document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        closeModal();
        closeDeleteModal();
    }
});
