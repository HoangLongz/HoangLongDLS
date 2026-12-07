
function openAdminModal() {
    document.getElementById('adminModal').style.display = 'flex';
    switchAdminTab('products');
}

function switchAdminTab(tab) {
    const map = {
        products: { area: 'adminProductArea', tabBtn: 'tabAdminPro', render: 'renderAdminProducts' },
        warehouse: { area: 'adminWarehouseArea', tabBtn: 'tabAdminWarehouse', render: 'renderAdminWarehouse' },
        orders: { area: 'adminOrderArea', tabBtn: 'tabAdminOrder', render: 'renderAdminOrders' },
        revenue: { area: 'adminRevenueArea', tabBtn: 'tabAdminRevenue', render: 'renderAdminRevenue' },
        users: { area: 'adminUserArea', tabBtn: 'tabAdminUser', render: 'renderAdminUsers' }
    };

    Object.values(map).forEach(cfg => {
        const a = document.getElementById(cfg.area);
        const t = document.getElementById(cfg.tabBtn);
        if (a) a.style.display = 'none';
        if (t) t.classList.remove('active');
    });

    const target = map[tab];
    if (!target) return;

    const areaEl = document.getElementById(target.area);
    const tabEl = document.getElementById(target.tabBtn);
    if (areaEl) areaEl.style.display = 'block';
    if (tabEl) tabEl.classList.add('active');

    if (typeof window[target.render] === "function") {
        window[target.render]();
    }
}
