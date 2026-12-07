
let revenueSelectedMonth = "";
let revenueSelectedDate = "";

function initRevenueFilters() {
    const now = new Date();
    if (!revenueSelectedMonth) revenueSelectedMonth = getMonthKey(now);
    if (!revenueSelectedDate) revenueSelectedDate = getDateKey(now);

    const monthInput = document.getElementById('revenueMonthPicker');
    const dateInput = document.getElementById('revenueDatePicker');
    if (monthInput && !monthInput.value) monthInput.value = revenueSelectedMonth;
    if (dateInput && !dateInput.value) dateInput.value = revenueSelectedDate;
}

function onRevenueFilterChange() {
    const monthInput = document.getElementById('revenueMonthPicker');
    const dateInput = document.getElementById('revenueDatePicker');
    if (monthInput && monthInput.value) revenueSelectedMonth = monthInput.value;
    if (dateInput && dateInput.value) revenueSelectedDate = dateInput.value;
    renderAdminRevenue();
}

function renderAdminRevenue() {
    initRevenueFilters();

    const selectedYear = parseInt(revenueSelectedMonth.split("-")[0], 10) || new Date().getFullYear();
    const selectedMonthLabel = revenueSelectedMonth.split("-").reverse().join("/");
    const selectedDateLabel = revenueSelectedDate.split("-").reverse().join("/");

    let totalAllTimeRevenue = 0;
    let monthRevenue = 0;
    let monthConfirmedCount = 0;
    let dayRevenue = 0;
    const dayOrders = [];

    let pendingCount = 0;
    let shippingCount = 0;
    let deliveredCount = 0;
    let cancelledCount = 0;

    // Thống kê từng tháng trong năm được chọn
    const monthlyStats = Array.from({ length: 12 }, (_, idx) => ({
        month: idx + 1,
        key: `${selectedYear}-${String(idx + 1).padStart(2, "0")}`,
        totalOrders: 0,
        confirmedOrders: 0,
        cancelledOrders: 0,
        revenue: 0
    }));

    // Thống kê sản phẩm bán chạy trong tháng được chọn
    const topProductsMap = {};

    allOrders.forEach(o => {
        const amount = parsePriceNumber(o.totalNumeric || o.total);
        const counted = isRevenueCountedStatus(o.status);
        const orderDate = parseOrderDate(o);

        if (counted) totalAllTimeRevenue += amount;

        if (o.status === "Đang chờ xác nhận") pendingCount++;
        else if (o.status === "Giao hàng thành công") deliveredCount++;
        else if (o.status === ORDER_CANCELLED_STATUS) cancelledCount++;
        else if (counted) shippingCount++;

        if (orderDate) {
            const mKey = getMonthKey(orderDate);
            const dKey = getDateKey(orderDate);

            if (orderDate.getFullYear() === selectedYear) {
                const mBucket = monthlyStats[orderDate.getMonth()];
                mBucket.totalOrders++;
                if (counted) {
                    mBucket.confirmedOrders++;
                    mBucket.revenue += amount;
                } else if (o.status === ORDER_CANCELLED_STATUS) {
                    mBucket.cancelledOrders++;
                }
            }

            if (mKey === revenueSelectedMonth && counted) {
                monthRevenue += amount;
                monthConfirmedCount++;

                const items = parseOrderItemsFallback(o);
                items.forEach(it => {
                    if (!topProductsMap[it.name]) {
                        topProductsMap[it.name] = { name: it.name, qty: 0, revenue: 0 };
                    }
                    const prod = allProducts.find(p => p.name === it.name);
                    const unitPrice = it.price || (prod ? prod.price : 0);
                    topProductsMap[it.name].qty += (parseInt(it.quantity, 10) || 1);
                    topProductsMap[it.name].revenue += unitPrice * (parseInt(it.quantity, 10) || 1);
                });
            }

            if (dKey === revenueSelectedDate) {
                dayOrders.push(o);
                if (counted) dayRevenue += amount;
            }
        }
    });

    // 1. Render 4 thẻ KPI
    const kpiEl = document.getElementById('revenueKpiGrid');
    if (kpiEl) {
        kpiEl.innerHTML = `
            <div class="kpi-card green">
                <div class="kpi-title">Doanh thu tháng ${selectedMonthLabel}</div>
                <div class="kpi-value" style="color:#27ae60;">${monthRevenue.toLocaleString('vi-VN')}đ</div>
                <div class="kpi-sub">${monthConfirmedCount} đơn đã xác nhận/giao</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Doanh thu ngày ${selectedDateLabel}</div>
                <div class="kpi-value" style="color:var(--pink-main);">${dayRevenue.toLocaleString('vi-VN')}đ</div>
                <div class="kpi-sub">${dayOrders.length} đơn phát sinh trong ngày</div>
            </div>
            <div class="kpi-card blue">
                <div class="kpi-title">Tổng doanh thu tích lũy</div>
                <div class="kpi-value">${totalAllTimeRevenue.toLocaleString('vi-VN')}đ</div>
                <div class="kpi-sub">Toàn bộ đơn đã xác nhận</div>
            </div>
            <div class="kpi-card orange">
                <div class="kpi-title">Tình trạng đơn (Toàn hệ thống)</div>
                <div class="kpi-value" style="font-size:15px;">Chờ: ${pendingCount} · Giao: ${shippingCount}</div>
                <div class="kpi-sub">Hoàn tất: ${deliveredCount} · Hủy: ${cancelledCount}</div>
            </div>
        `;
    }

    // 2. Render danh sách đơn hàng trong ngày
    const dayTitleEl = document.getElementById('dailyOrdersHeading');
    if (dayTitleEl) {
        dayTitleEl.innerText = `Đơn hàng trong ngày (${selectedDateLabel}) — ${dayOrders.length} đơn`;
    }
    const dayBody = document.getElementById('dailyOrdersTableBody');
    if (dayBody) {
        if (dayOrders.length === 0) {
            dayBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#888; padding:16px;">Chưa có đơn hàng nào trong ngày ${selectedDateLabel}.</td></tr>`;
        } else {
            dayBody.innerHTML = dayOrders.slice().reverse().map(o => `
                <tr>
                    <td>
                        <b>${escapeHtml(o.orderId || "Đơn hàng")}</b>
                        <div style="font-size:11px; color:#666;">${escapeHtml(o.customerName || o.userEmail)}</div>
                    </td>
                    <td>${escapeHtml(o.date)}</td>
                    <td style="font-size:12px; white-space:pre-line;">${escapeHtml(o.details)}</td>
                    <td><b>${escapeHtml(o.total)}</b></td>
                    <td><span class="badge-pill ${getOrderStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
                </tr>
            `).join('');
        }
    }

    // 3. Render biểu đồ cột doanh thu theo tháng + bảng thống kê 12 tháng
    const chartEl = document.getElementById('monthlyRevenueChart');
    const maxRev = Math.max(1, ...monthlyStats.map(m => m.revenue));
    if (chartEl) {
        chartEl.innerHTML = monthlyStats.map(m => {
            const pct = Math.round((m.revenue / maxRev) * 100);
            const barHeight = m.revenue > 0 ? Math.max(8, Math.round((pct / 100) * 115)) : 4;
            const isSelected = m.key === revenueSelectedMonth;
            const shortVal = m.revenue >= 1000000
                ? (m.revenue / 1000000).toFixed(1) + "tr"
                : (m.revenue > 0 ? Math.round(m.revenue / 1000) + "k" : "0");

            return `
                <div class="chart-col" title="Tháng ${m.month}/${selectedYear}: ${m.revenue.toLocaleString('vi-VN')}đ">
                    <div class="chart-bar-value">${shortVal}</div>
                    <div class="chart-bar ${isSelected ? 'selected' : ''}" style="height:${barHeight}px;"></div>
                    <div class="chart-label">T${m.month}</div>
                </div>
            `;
        }).join('');
    }

    const monthlyBody = document.getElementById('monthlyRevenueTableBody');
    if (monthlyBody) {
        const activeMonths = monthlyStats.filter(m => m.totalOrders > 0 || m.key === revenueSelectedMonth);
        monthlyBody.innerHTML = activeMonths.map(m => `
            <tr style="${m.key === revenueSelectedMonth ? 'background:#fdf4f8; font-weight:bold;' : ''}">
                <td>Tháng ${m.month}/${selectedYear}</td>
                <td>${m.totalOrders}</td>
                <td>${m.confirmedOrders}</td>
                <td>${m.cancelledOrders}</td>
                <td style="color:#27ae60;"><b>${m.revenue.toLocaleString('vi-VN')}đ</b></td>
            </tr>
        `).join('');
    }

    // 4. Render Top sản phẩm bán chạy trong tháng & Cảnh báo kho
    const topBody = document.getElementById('topSellingProductsBody');
    if (topBody) {
        const topList = Object.values(topProductsMap).sort((a, b) => b.qty - a.qty).slice(0, 8);
        if (topList.length === 0) {
            topBody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:#888; padding:12px;">Chưa có dữ liệu bán hàng trong tháng ${selectedMonthLabel}.</td></tr>`;
        } else {
            topBody.innerHTML = topList.map(item => `
                <tr>
                    <td>${escapeHtml(item.name)}</td>
                    <td><b>${item.qty} đôi</b></td>
                    <td>${item.revenue.toLocaleString('vi-VN')}đ</td>
                </tr>
            `).join('');
        }
    }

    const lowStockBody = document.getElementById('reportLowStockBody');
    if (lowStockBody) {
        const alertItems = allProducts.filter(p => {
            const st = getWarehouseStatusInfo(p);
            return st.key !== "ok";
        }).slice(0, 10);

        if (alertItems.length === 0) {
            lowStockBody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:#27ae60; padding:12px;">Tất cả sản phẩm đều đủ hàng trong kho.</td></tr>`;
        } else {
            lowStockBody.innerHTML = alertItems.map(p => {
                const st = getWarehouseStatusInfo(p);
                const lowSizes = SHOE_SIZES
                    .filter(s => getSizeStock(p, s) <= LOW_STOCK_THRESHOLD)
                    .map(s => `S${s}(${getSizeStock(p, s)})`)
                    .join(", ");
                return `
                    <tr>
                        <td>${escapeHtml(p.name)}</td>
                        <td style="font-size:12px;">${escapeHtml(lowSizes)}</td>
                        <td><span class="badge-pill ${st.badge}">${st.label}</span></td>
                    </tr>
                `;
            }).join('');
        }
    }
}

function exportRevenueReportCSV() {
    initRevenueFilters();
    const rows = [
        ["Ma Don", "Khach Hang", "Email", "Ngay Dat", "Chi Tiet", "Tong Tien (VND)", "Phuong Thuc", "Trang Thai", "Ma Van Don"]
    ];

    allOrders.forEach(o => {
        const amount = parsePriceNumber(o.totalNumeric || o.total);
        rows.push([
            o.orderId || "",
            o.customerName || "",
            o.userEmail || "",
            o.date || "",
            String(o.details || "").replace(/\r?\n/g, " | "),
            amount,
            o.paymentMethod || "",
            o.status || "",
            o.trackingCode || ""
        ]);
    });

    const csvContent = "\uFEFF" + rows
        .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Bao_Cao_Doanh_Thu_${revenueSelectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function printRevenueReport() {
    window.print();
}
