
function renderAdminUsers() {
    const body = document.getElementById('adminUserTableBody');

    if (allUsers.length === 0) {
        body.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#888;">Chưa có tài khoản nào.</td></tr>';
        return;
    }

    body.innerHTML = allUsers.map(u => {
        const isAdmin = u.email === ADMIN_EMAIL;
        const roleText = isAdmin
            ? '<span style="color: var(--pink-main); font-weight: bold;">Admin</span>'
            : 'Khách hàng';

        const userOrders = allOrders.filter(o => o.userEmail === u.email);
        const totalSpent = userOrders
            .filter(o => isRevenueCountedStatus(o.status))
            .reduce((sum, o) => sum + parsePriceNumber(o.totalNumeric || o.total), 0);

        const contactInfo = `
            <div>${u.phone ? `<b>${escapeHtml(u.phone)}</b>` : '<span style="color:#aaa;">Chưa có SĐT</span>'}</div>
            <div style="font-size:11px; color:#666;">${u.address ? escapeHtml(u.address) : ''}</div>
        `;

        return `
            <tr>
                <td><b>${escapeHtml(u.name)}</b></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${contactInfo}</td>
                <td>${roleText}</td>
                <td>${userOrders.length} đơn</td>
                <td><b>${totalSpent.toLocaleString('vi-VN')}đ</b></td>
            </tr>
        `;
    }).join('');
}
