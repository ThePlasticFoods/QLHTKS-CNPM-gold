/* ==========================================================================
   js/navbar.js - Thanh điều hướng tối mỏng 48px theo vai trò người dùng
   Phụ thuộc: js/api.js (sử dụng getToken, getUser, logout, ROLE_HOME)
   ========================================================================== */

/**
 * Cấu hình menu điều hướng theo từng vai trò (role)
 */
const NAVBAR_MENUS = {
  GUEST: [
    { label: 'Trang chủ', href: 'index.html' },
    { label: 'Đăng nhập', href: 'login.html' },
    { label: 'Đăng ký', href: 'register.html' },
  ],
  CUSTOMER: [
    { label: 'Tìm phòng', href: 'index.html' },
    { label: 'Đơn của tôi', href: 'my-bookings.html' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html' },
  ],
  RECEPTIONIST: [
    { label: 'Sơ đồ phòng', href: 'staff-rooms.html' },
    { label: 'Check-in/out', href: 'staff-bookings.html' },
    { label: 'Hóa đơn', href: 'staff-invoice.html' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html' },
  ],
  HOUSEKEEPING: [
    { label: 'Phòng chờ dọn', href: 'housekeeping.html' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html' },
  ],
  ADMIN: [
    { label: 'Duyệt nhân viên', href: 'admin-users.html' },
    { label: 'Phòng & Dịch vụ', href: 'admin-rooms.html' },
    { label: 'Báo cáo doanh thu', href: 'admin-report.html' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html' },
  ],
};

/**
 * Tên khu vực hiển thị bên cạnh "QLKS / ..."
 */
const ROLE_AREA_NAMES = {
  CUSTOMER: 'Khách hàng',
  RECEPTIONIST: 'Lễ tân',
  HOUSEKEEPING: 'Dọn phòng',
  ADMIN: 'Quản trị',
  GUEST: 'Hệ thống quản lý khách sạn',
};

/**
 * Chống XSS khi render chuỗi dữ liệu vào HTML
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Định dạng ngày hiện tại kiểu "CN 29/11/2026"
 * @returns {string}
 */
function formatTopbarToday() {
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const now = new Date();
  const dow = days[now.getDay()];
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dow} ${dd}/${mm}/${yyyy}`;
}

/**
 * Chèn thanh tối mỏng 48px vào phần tử <div id="navbar"></div> ở đầu trang.
 * Trang login.html / register.html đặt data-minimal="true" để chỉ hiện tiêu đề hệ thống.
 */
function renderNavbar() {
  const container = document.getElementById('navbar');
  if (!container) return;

  const isMinimal = container.dataset.minimal === 'true';
  const token = getToken();
  const user = getUser();
  const isLoggedIn = Boolean(token && user && user.role);

  const roleKey = isLoggedIn && NAVBAR_MENUS[user.role] ? user.role : 'GUEST';
  const areaName = isMinimal ? ROLE_AREA_NAMES.GUEST : (ROLE_AREA_NAMES[roleKey] || ROLE_AREA_NAMES.GUEST);
  const brandHref = isMinimal
    ? 'index.html'
    : (isLoggedIn ? (ROLE_HOME[user.role] || 'index.html') : 'index.html');

  if (isMinimal) {
    container.innerHTML = `
      <header class="topbar">
        <div class="container topbar-inner">
          <div class="topbar-left">
            <a class="topbar-brand" href="${brandHref}">QLKS / ${escapeHtml(areaName)}</a>
          </div>
          <div class="topbar-right">
            <span class="topbar-date">${formatTopbarToday()}</span>
          </div>
        </div>
      </header>
    `;
    return;
  }

  const menuItems = NAVBAR_MENUS[roleKey];
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';

  const navLinksHtml = menuItems
    .map((item) => {
      const isActive = currentPath === item.href;
      return `
        <li>
          <a class="topbar-link ${isActive ? 'active' : ''}" href="${item.href}" ${isActive ? 'aria-current="page"' : ''}>
            ${escapeHtml(item.label)}
          </a>
        </li>
      `;
    })
    .join('');

  let rightUserHtml = '';
  if (isLoggedIn) {
    rightUserHtml = `
      <a class="topbar-user" href="profile.html">${escapeHtml(user.full_name || user.email)}</a>
      <button type="button" id="btnNavbarLogout" class="topbar-logout">Đăng xuất</button>
    `;
  }

  container.innerHTML = `
    <header class="topbar">
      <div class="container topbar-inner">
        <div class="topbar-left">
          <a class="topbar-brand" href="${brandHref}">QLKS / ${escapeHtml(areaName)}</a>
          <ul class="topbar-nav">
            ${navLinksHtml}
          </ul>
        </div>
        <div class="topbar-right">
          <span class="topbar-date">${formatTopbarToday()}</span>
          ${rightUserHtml}
        </div>
      </div>
    </header>
  `;

  const logoutBtn = document.getElementById('btnNavbarLogout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logout(true);
    });
  }
}
