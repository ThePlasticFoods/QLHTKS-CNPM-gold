let profileUser = requireRole();
// Khôi phục dữ liệu demo nếu phiên cũ thiếu họ tên
if (USE_MOCK && profileUser?.email === 'donphong@test.com' && profileUser.role === 'HOUSEKEEPING' && !profileUser.full_name) {
  const demoUser = typeof MOCK_DEFAULT_USERS !== 'undefined'
    ? MOCK_DEFAULT_USERS.find((user) => user.email === profileUser.email)
    : null;
  if (demoUser) {
    profileUser = { ...profileUser, full_name: demoUser.full_name, phone: profileUser.phone || demoUser.phone };
    saveSession(getToken(), profileUser);
  }
}

const profileRoleLabels = {
  CUSTOMER: 'Khách hàng',
  RECEPTIONIST: 'Lễ tân',
  HOUSEKEEPING: 'Nhân viên dọn phòng',
  ADMIN: 'Quản trị viên',
};

const profileRoleBadgeClasses = {
  CUSTOMER: 'bg-primary',
  RECEPTIONIST: 'bg-info text-dark',
  HOUSEKEEPING: 'bg-warning text-dark',
  ADMIN: 'bg-danger',
};

const profileStatusLabels = {
  ACTIVE: 'Đang hoạt động',
  PENDING: 'Chờ duyệt',
  REJECTED: 'Đã từ chối',
};

function profileInitials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return words.length === 1
    ? words[0].slice(0, 1).toLocaleUpperCase('vi-VN')
    : `${words[words.length - 2].slice(0, 1)}${words[words.length - 1].slice(0, 1)}`.toLocaleUpperCase('vi-VN');
}

function showProfileNotice(message, type = 'success') {
  const notice = document.getElementById('profileNotice');
  notice.className = `alert alert-${type}`;
  notice.textContent = message;
}

function setProfileEditMode(isEditing) {
  document.getElementById('profileNameInput').disabled = !isEditing;
  document.getElementById('profilePhoneInput').disabled = !isEditing;
  document.getElementById('editProfileBtn').classList.toggle('d-none', isEditing);
  document.getElementById('profileActions').classList.toggle('d-none', !isEditing);
  document.getElementById('profileActions').classList.toggle('d-flex', isEditing);
}

function renderProfile(user) {
  const roleLabel = profileRoleLabels[user.role] || user.role || '—';
  const statusLabel = profileStatusLabels[user.status] || user.status || '—';
  const badgeCls = (typeof ROLE_BADGES !== 'undefined' && ROLE_BADGES[user.role]?.className)
    || profileRoleBadgeClasses[user.role]
    || 'bg-secondary';

  const backBtn = document.getElementById('backToHome');
  if (backBtn && typeof ROLE_HOME !== 'undefined') {
    backBtn.href = ROLE_HOME[user.role] || 'index.html';
  }

  document.getElementById('profileAvatar').textContent = profileInitials(user.full_name || user.email);
  document.getElementById('summaryName').textContent = user.full_name || 'Chưa cập nhật họ tên';
  document.getElementById('summaryEmail').textContent = user.email || '';
  document.getElementById('summaryRole').className = `badge rounded-pill ${badgeCls}`;
  document.getElementById('summaryRole').textContent = roleLabel;
  document.getElementById('summaryStatus').textContent = statusLabel;
  document.getElementById('summaryId').textContent = user.id ?? '—';

  document.getElementById('profileNameInput').value = user.full_name || '';
  document.getElementById('profileEmailInput').value = user.email || '';
  document.getElementById('profilePhoneInput').value = user.phone || '';
  document.getElementById('profileRoleInput').value = roleLabel;
  document.getElementById('profileStatusInput').value = statusLabel;
}

function initializeProfile(user, profileLoadError = '') {
  renderProfile(user);
  if (USE_MOCK && !user.full_name) setProfileEditMode(true);

  const form = document.getElementById('profileForm');
  const nameInput = document.getElementById('profileNameInput');
  const phoneInput = document.getElementById('profilePhoneInput');
  const notice = document.getElementById('profileNotice');

  document.getElementById('editProfileBtn').addEventListener('click', () => {
    notice.className = 'alert d-none';
    setProfileEditMode(true);
    nameInput.focus();
  });

  document.getElementById('cancelProfileBtn').addEventListener('click', () => {
    renderProfile(getUser());
    form.classList.remove('was-validated');
    setProfileEditMode(false);
    notice.className = 'alert d-none';
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    form.classList.add('was-validated');
    if (!form.checkValidity()) return;

    if (!USE_MOCK) {
      showProfileNotice('Backend hiện chưa cấu hình API cập nhật hồ sơ. Thông tin chưa được lưu.', 'warning');
      return;
    }

    const updatedUser = {
      ...getUser(),
      full_name: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
    };

    if (typeof getMockDb === 'function') getMockDb();
    const rawDb = localStorage.getItem('qlks_mock_db');
    if (rawDb) {
      try {
        const db = JSON.parse(rawDb);
        if (Array.isArray(db.users)) {
          db.users = db.users.map((u) => (
            String(u.id) === String(updatedUser.id) || u.email === updatedUser.email
              ? { ...u, full_name: updatedUser.full_name, phone: updatedUser.phone }
              : u
          ));
          localStorage.setItem('qlks_mock_db', JSON.stringify(db));
        }
      } catch (_) {
        // Bỏ qua nếu mock DB lỗi định dạng
      }
    }

    saveSession(getToken(), updatedUser);
    renderProfile(updatedUser);
    renderNavbar();
    form.classList.remove('was-validated');
    setProfileEditMode(false);
    showProfileNotice('Đã lưu thông tin hồ sơ trên trình duyệt này.', 'success');
  });

  document.getElementById('profileDataNote').textContent = USE_MOCK
    ? 'Bạn có thể tự nhập họ tên và số điện thoại. Thông tin chỉnh sửa được lưu trong trình duyệt hiện tại.'
    : 'Hồ sơ được tải từ API GET /auth/me. Backend chưa có API cập nhật hồ sơ.';

  if (!USE_MOCK) {
    document.getElementById('editProfileBtn').disabled = true;
    document.getElementById('editProfileBtn').title = 'Backend chưa cấu hình API cập nhật hồ sơ';
  }

  if (profileLoadError) {
    showProfileNotice(`Không tải được hồ sơ từ API: ${profileLoadError}`, 'warning');
  }
}

async function loadProfileFromAPI(fallbackUser) {
  try {
    const response = await api('/auth/me');
    const serverUser = response.user || response.data?.user || response.data || response;
    if (!serverUser?.id || !serverUser?.email || !serverUser?.role) {
      throw new Error('Phản hồi hồ sơ không đúng định dạng');
    }

    const latestUser = { ...fallbackUser, ...serverUser };
    saveSession(getToken(), latestUser);
    renderNavbar();
    initializeProfile(latestUser);
  } catch (error) {
    initializeProfile(fallbackUser, error.message || 'Lỗi máy chủ');
  }
}

if (profileUser) {
  renderNavbar();
  if (USE_MOCK) {
    initializeProfile(profileUser);
  } else {
    loadProfileFromAPI(profileUser);
  }
}
