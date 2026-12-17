/* ==========================================================================
   js/api.js - Module gọi API, quản lý phiên đăng nhập & phân quyền dùng chung
   ========================================================================== */

const API_BASE = 'http://localhost:3000/api';
const USE_MOCK = false;   // backend chưa có -> dùng dữ liệu giả; đổi false khi Dân xong API

/**
 * Bản đồ trang chủ mặc định theo từng vai trò (role)
 */
const ROLE_HOME = {
  CUSTOMER: 'index.html',
  RECEPTIONIST: 'staff-rooms.html',
  HOUSEKEEPING: 'housekeeping.html',
  ADMIN: 'admin-users.html',
};

/**
 * Lưu thông tin phiên đăng nhập vào localStorage
 * @param {string} token - JWT token từ backend
 * @param {object} user - Thông tin người dùng ({ id, full_name, email, role, status })
 */
function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

/**
 * Lấy JWT token hiện tại từ localStorage
 * @returns {string|null}
 */
function getToken() {
  return localStorage.getItem('token');
}

/**
 * Lấy thông tin user hiện tại từ localStorage
 * @returns {object|null}
 */
function getUser() {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    // Dữ liệu bị lỗi định dạng thì xóa để tránh crash trang
    localStorage.removeItem('user');
    return null;
  }
}

/**
 * Đăng xuất: xóa token & user khỏi localStorage và chuyển về login.html
 * @param {boolean} redirect - Có chuyển hướng về login.html hay không (mặc định: true)
 */
function logout(redirect = true) {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  if (redirect && !window.location.pathname.endsWith('login.html')) {
    window.location.href = 'login.html';
  }
}

/**
 * Kiểm tra quyền truy cập ở đầu mỗi trang cần đăng nhập.
 * - Chưa đăng nhập -> chuyển về login.html
 * - Sai role -> chuyển về trang chủ của role hiện tại
 * @param {...string} roles - Danh sách role được phép truy cập trang
 * @returns {object|null} Thông tin user nếu hợp lệ
 */
function requireRole(...roles) {
  const token = getToken();
  const user = getUser();

  if (!token || !user || !user.role) {
    logout(false);
    window.location.href = 'login.html';
    return null;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    window.location.href = ROLE_HOME[user.role] || 'login.html';
    return null;
  }

  return user;
}

/**
 * Hàm gọi API dùng chung bằng fetch API (hoặc mockRequest khi USE_MOCK = true)
 * @param {string} path - Đường dẫn endpoint (ví dụ: '/auth/login', '/rooms')
 * @param {object} options - { method, body }
 * @returns {Promise<any>} Dữ liệu JSON trả về từ server
 */
async function api(path, { method = 'GET', body } = {}) {
  // Khi USE_MOCK = true, chuyển toàn bộ request sang mockRequest trong js/mock-data.js
  if (USE_MOCK) {
    if (typeof mockRequest !== 'function') {
      throw new Error('Chưa nhúng js/mock-data.js để chạy chế độ dữ liệu giả');
    }
    return mockRequest(path, method, body);
  }

  const headers = {
    'Content-Type': 'application/json',
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions = {
    method: method.toUpperCase(),
    headers,
  };

  if (body !== undefined && fetchOptions.method !== 'GET' && fetchOptions.method !== 'HEAD') {
    fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, fetchOptions);
  } catch (networkError) {
    // Lỗi mạng (backend chưa chạy, mất kết nối, CORS...)
    throw new Error('Không kết nối được máy chủ');
  }

  let data = {};
  try {
    data = await res.json();
  } catch (_) {
    // Trường hợp server trả về body rỗng hoặc không phải JSON
    data = {};
  }

  // Hết hạn token hoặc chưa xác thực -> xóa phiên đăng nhập, chuyển về login.html
  if (res.status === 401) {
    const isOnLoginPage = window.location.pathname.endsWith('login.html');
    logout(!isOnLoginPage);
    throw new Error(data.message || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
  }

  if (!res.ok) {
    throw new Error(data.message || 'Lỗi máy chủ');
  }

  return data;
}

/* ==========================================================================
   TIỆN ÍCH ĐỊNH DẠNG & HIỂN THỊ DÙNG CHUNG CHO TOÀN NHÓM
   ========================================================================== */

/**
 * Định dạng tiền tệ Việt Nam: 1.200.000 ₫
 * @param {number|string} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `${new Intl.NumberFormat('vi-VN').format(num)} ₫`;
}

/**
 * Định dạng ngày sang dd/mm/yyyy
 * @param {string} dateStr - Chuỗi YYYY-MM-DD hoặc ISO timestamp
 * @returns {string}
 */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const ymd = String(dateStr).slice(0, 10);
  const parts = ymd.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Hiển thị Bootstrap Toast thông báo (không dùng alert() trình duyệt)
 * @param {string} message
 * @param {'success'|'danger'|'warning'|'info'} type
 */
function showToast(message, type = 'success') {
  let container = document.getElementById('qlksToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'qlksToastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3 no-print';
    container.style.zIndex = '1090';
    document.body.appendChild(container);
  }

  const iconMap = {
    success: 'bi-check-circle-fill',
    danger: 'bi-exclamation-triangle-fill',
    warning: 'bi-exclamation-circle-fill',
    info: 'bi-info-circle-fill',
  };

  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center text-bg-${type} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.setAttribute('aria-live', 'assertive');
  toastEl.setAttribute('aria-atomic', 'true');

  const wrapper = document.createElement('div');
  wrapper.className = 'd-flex';

  const bodyEl = document.createElement('div');
  bodyEl.className = 'toast-body d-flex align-items-center gap-2';
  const iconEl = document.createElement('i');
  iconEl.className = `bi ${iconMap[type] || iconMap.info}`;
  const textEl = document.createElement('span');
  textEl.textContent = message;
  bodyEl.appendChild(iconEl);
  bodyEl.appendChild(textEl);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close btn-close-white me-2 m-auto';
  closeBtn.setAttribute('data-bs-dismiss', 'toast');
  closeBtn.setAttribute('aria-label', 'Đóng');

  wrapper.appendChild(bodyEl);
  wrapper.appendChild(closeBtn);
  toastEl.appendChild(wrapper);
  container.appendChild(toastEl);

  if (window.bootstrap && window.bootstrap.Toast) {
    const toast = new window.bootstrap.Toast(toastEl, { delay: 3200 });
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    toast.show();
  }
}

/* ==========================================================================
   DỮ LIỆU GIẢ LẬP AUTH (ĐỒNG BỘ VỚI qlks_mock_db KHI ĐÃ KHỞI TẠO)
   ========================================================================== */

const MOCK_DEFAULT_USERS = [
  {
    id: 1,
    full_name: 'Nguyễn Văn Khách',
    email: 'customer@test.com',
    phone: '0901000001',
    password: '123456',
    role: 'CUSTOMER',
    status: 'ACTIVE',
  },
  {
    id: 2,
    full_name: 'Trần Thị Lễ Tân',
    email: 'letan@test.com',
    phone: '0901000002',
    password: '123456',
    role: 'RECEPTIONIST',
    status: 'ACTIVE',
  },
  {
    id: 3,
    full_name: 'Lê Văn Dọn Phòng',
    email: 'donphong@test.com',
    phone: '0901000003',
    password: '123456',
    role: 'HOUSEKEEPING',
    status: 'ACTIVE',
  },
  {
    id: 4,
    full_name: 'Phạm Quản Trị',
    email: 'admin@test.com',
    phone: '0901000004',
    password: '123456',
    role: 'ADMIN',
    status: 'ACTIVE',
  },
  {
    id: 5,
    full_name: 'Hoàng Nhân Viên Mới',
    email: 'nhanvienmoi@test.com',
    phone: '0901000005',
    password: '123456',
    role: 'RECEPTIONIST',
    status: 'PENDING',
  },
];

const MOCK_USERS_STORAGE_KEY = 'qlks_mock_registered_users';

function getMockUsers() {
  // Nếu qlks_mock_db đã được tạo bởi mock-data.js (ví dụ sau khi Admin duyệt nhân viên),
  // ưu tiên đọc trực tiếp danh sách users dùng chung trong qlks_mock_db
  if (typeof getMockDb === 'function') {
    return getMockDb().users;
  }

  try {
    const dbRaw = localStorage.getItem('qlks_mock_db');
    if (dbRaw) {
      const db = JSON.parse(dbRaw);
      if (db && Array.isArray(db.users)) {
        return db.users;
      }
    }
  } catch (_) {
    // Fallback về danh sách mặc định bên dưới
  }

  let extraUsers = [];
  try {
    const raw = localStorage.getItem(MOCK_USERS_STORAGE_KEY);
    if (raw) extraUsers = JSON.parse(raw);
  } catch (_) {
    extraUsers = [];
  }
  return [...MOCK_DEFAULT_USERS, ...extraUsers];
}

function saveMockRegisteredUser(newUser) {
  let extraUsers = [];
  try {
    const raw = localStorage.getItem(MOCK_USERS_STORAGE_KEY);
    if (raw) extraUsers = JSON.parse(raw);
  } catch (_) {
    extraUsers = [];
  }
  extraUsers.push(newUser);
  localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(extraUsers));

  // Đồng bộ thẳng vào qlks_mock_db nếu đã tồn tại
  try {
    const dbRaw = localStorage.getItem('qlks_mock_db');
    if (dbRaw) {
      const db = JSON.parse(dbRaw);
      if (db && Array.isArray(db.users)) {
        db.users.push({ ...newUser, created_at: new Date().toISOString() });
        localStorage.setItem('qlks_mock_db', JSON.stringify(db));
      }
    }
  } catch (_) {
    // Bỏ qua nếu chưa khởi tạo qlks_mock_db
  }
}

function mockDelay(ms = 300) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ==========================================================================
   HÀM XÁC THỰC (AUTH)
   ========================================================================== */

/**
 * Đăng nhập người dùng
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ token: string, user: { id: number, full_name: string, email: string, role: string, status: string } }>}
 */
async function login(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (USE_MOCK) {
    await mockDelay(300);
    const found = getMockUsers().find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );

    if (!found) {
      throw new Error('Email hoặc mật khẩu không đúng');
    }

    // TODO: xác nhận format với Dân
    return {
      token: `mock-jwt-token-${found.id}-${Date.now()}`,
      user: {
        id: found.id,
        full_name: found.full_name,
        email: found.email,
        phone: found.phone,
        role: found.role,
        status: found.status,
      },
    };
  }

  // TODO: xác nhận format với Dân
  // Giả định response login: { token, user: { id, full_name, email, role, status } }
  return api('/auth/login', {
    method: 'POST',
    body: { email: normalizedEmail, password },
  });
}

/**
 * Đăng ký tài khoản mới (Khách hàng hoặc Nhân viên)
 * @param {{ full_name: string, email: string, phone: string, password: string, role: string }} data
 * @returns {Promise<object>}
 */
async function register(data) {
  const payload = {
    full_name: String(data.full_name || '').trim(),
    email: String(data.email || '').trim().toLowerCase(),
    phone: String(data.phone || '').trim(),
    password: data.password,
    role: data.role,
  };

  if (USE_MOCK) {
    await mockDelay(300);
    const existing = getMockUsers().find(
      (u) => u.email.toLowerCase() === payload.email
    );
    if (existing) {
      throw new Error('Email đã được sử dụng');
    }

    const status = payload.role === 'CUSTOMER' ? 'ACTIVE' : 'PENDING';
    const newUser = {
      id: Date.now(),
      ...payload,
      status,
    };
    saveMockRegisteredUser(newUser);

    // TODO: xác nhận format với Dân
    return {
      message:
        status === 'ACTIVE'
          ? 'Đăng ký thành công'
          : 'Đã gửi yêu cầu, vui lòng chờ duyệt',
      user: {
        id: newUser.id,
        full_name: newUser.full_name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        status: newUser.status,
      },
    };
  }

  // TODO: xác nhận format với Dân
  // Giả định body gửi lên: { full_name, email, phone, password, role }
  return api('/auth/register', {
    method: 'POST',
    body: payload,
  });
}
