const currentUser = requireRole('HOUSEKEEPING');
if (currentUser) renderNavbar();

const ROOM_STATUS_META = {
  CLEANING: { label: 'Cần dọn', roomClass: 'room-cleaning', icon: 'bi-clock' },
  OCCUPIED: { label: 'Đang có khách', roomClass: 'room-occupied', icon: 'bi-person-check' },
  AVAILABLE: { label: 'Trống / Hoàn tất', roomClass: 'room-available', icon: 'bi-check2' },
  MAINTENANCE: { label: 'Bảo trì', roomClass: 'room-maintenance', icon: 'bi-tools' },
};

let rooms = [];
let activeFilter = 'all';

function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

async function loadRooms() {
  if (!currentUser) return;
  try {
    const data = await api('/housekeeping/rooms?status=ALL');
    rooms = Array.isArray(data) ? data : (data.rooms || data.data || []);
    renderTasks();
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast(err.message || 'Không tải được danh sách phòng dọn dẹp', 'danger');
    }
  }
}

async function updateRoomStatus(roomId, status, note = '') {
  try {
    await api(`/housekeeping/rooms/${encodeURIComponent(roomId)}/status`, {
      method: 'PATCH',
      body: { status, ...(note ? { note } : {}) },
    });
    if (typeof showToast === 'function') {
      showToast('Đã cập nhật trạng thái phòng', 'success');
    }
    await loadRooms();
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast(err.message || 'Cập nhật trạng thái phòng thất bại', 'danger');
    }
  }
}

function getFilteredRooms() {
  const housekeepingRooms = rooms.filter((r) => ['CLEANING', 'MAINTENANCE', 'AVAILABLE'].includes(r.status));
  if (activeFilter === 'pending') return rooms.filter((r) => r.status === 'CLEANING');
  if (activeFilter === 'maintenance') return rooms.filter((r) => r.status === 'MAINTENANCE');
  if (activeFilter === 'done') return rooms.filter((r) => r.status === 'AVAILABLE');
  return housekeepingRooms;
}

function renderTasks() {
  const list = document.getElementById('taskList');
  if (!list) return;

  const visibleRooms = getFilteredRooms();
  list.innerHTML = visibleRooms.length ? visibleRooms.map((room) => {
    const meta = ROOM_STATUS_META[room.status] || {
      label: room.status || 'Không rõ',
      roomClass: 'room-cleaning',
      icon: 'bi-info-circle',
    };
    const roomNum = room.room_number ?? room.room ?? room.id;
    const floorText = room.floor ? `Tầng ${room.floor}` : '';
    const roomType = room.room_type?.name || room.room_type_name || room.type || 'Phòng';
    const noteText = room.maintenance_note || room.note || 'Kiểm tra vệ sinh và vật dụng phòng';

    const actionsHtml = room.status === 'CLEANING'
      ? `<div class="d-flex flex-wrap gap-2">
          <button class="btn btn-success btn-sm" data-action="available" data-id="${escapeText(room.id)}">
            <i class="bi bi-check2 me-1"></i>Hoàn tất dọn
          </button>
          <button class="btn btn-outline-warning btn-sm" data-action="maintenance" data-id="${escapeText(room.id)}">
            <i class="bi bi-tools me-1"></i>Báo bảo trì
          </button>
        </div>`
      : room.status === 'MAINTENANCE'
        ? `<button class="btn btn-outline-success btn-sm" data-action="available" data-id="${escapeText(room.id)}">
            <i class="bi bi-check-circle me-1"></i>Xong bảo trì (Trống)
          </button>`
        : '<span class="small text-success fw-semibold"><i class="bi bi-check-circle me-1"></i>Sẵn sàng đón khách</span>';

    return `<div class="col-12 col-md-6 col-xl-4"><article class="card card-custom task-card h-100 p-3">
      <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
        <div>
          <div class="small text-muted">${escapeText(floorText)}</div>
          <div class="room-number">Phòng ${escapeText(roomNum)}</div>
        </div>
        <span class="badge-status ${meta.roomClass}"><i class="bi ${meta.icon} me-1"></i>${meta.label}</span>
      </div>
      <div class="task-meta mb-2"><i class="bi bi-door-open me-2"></i>${escapeText(roomType)}</div>
      <div class="small text-muted border-top pt-2 mt-1 mb-3"><i class="bi bi-card-text me-2"></i>${escapeText(noteText)}</div>
      <div class="mt-auto">${actionsHtml}</div>
    </article></div>`;
  }).join('') : '<div class="col-12"><div class="empty-state text-center py-5"><i class="bi bi-clipboard-check fs-2 text-muted"></i><p class="text-muted mb-0 mt-2">Không có phòng nào trong mục này.</p></div></div>';

  const pendingEl = document.getElementById('pendingCount');
  const maintEl = document.getElementById('progressCount');
  const doneEl = document.getElementById('doneCount');
  if (pendingEl) pendingEl.textContent = rooms.filter((r) => r.status === 'CLEANING').length;
  if (maintEl) maintEl.textContent = rooms.filter((r) => r.status === 'MAINTENANCE').length;
  if (doneEl) doneEl.textContent = rooms.filter((r) => r.status === 'AVAILABLE').length;
}

document.querySelectorAll('.filter-btn').forEach((button) => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll('.filter-btn').forEach((item) => item.classList.toggle('active', item === button));
  renderTasks();
}));

document.getElementById('taskList')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const roomId = button.dataset.id;
  const action = button.dataset.action;

  if (action === 'available') {
    await updateRoomStatus(roomId, 'AVAILABLE');
  } else if (action === 'maintenance') {
    const note = window.prompt('Nhập lý do bảo trì (bắt buộc):') ?? '';
    if (!note.trim()) {
      if (typeof showToast === 'function') {
        showToast('Vui lòng nhập lý do bảo trì.', 'warning');
      } else {
        window.alert('Vui lòng nhập lý do bảo trì.');
      }
      return;
    }
    await updateRoomStatus(roomId, 'MAINTENANCE', note.trim());
  }
});

const todayEl = document.getElementById('todayLabel');
if (todayEl) {
  todayEl.textContent = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date());
}

loadRooms();
