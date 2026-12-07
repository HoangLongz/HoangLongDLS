
let adminOrderFilter = "ALL";

function setAdminOrderFilter(filterKey, btnEl) {
    adminOrderFilter = filterKey;
    document.querySelectorAll('#adminOrderFilterPills .filter-pill').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    renderAdminOrders();
}

function getNextOrderStatus(currentStatus) {
    const idx = ORDER_STATUS_STEPS.findIndex(s => s.key === currentStatus);
    if (idx === -1 || idx >= ORDER_STATUS_STEPS.length - 1) return null;
    return ORDER_STATUS_STEPS[idx + 1].key;
}

function renderAdminOrders() {
    const orders = allOrders;
    const body = document.getElementById('adminOrderTableBody');
    const searchEl = document.getElementById('adminOrderSearch');
    const query = searchEl ? searchEl.value.trim().toLowerCase() : "";

    let totalRevenue = 0;
    orders.forEach(o => {
        if (isRevenueCountedStatus(o.status)) {
            totalRevenue += parsePriceNumber(o.totalNumeric || o.total);
        }
    });

    const revenueEl = document.getElementById('adminTotalRevenue');
    if (revenueEl) {
        revenueEl.innerText = totalRevenue.toLocaleString('vi-VN') + "đ";
    }

    const todayKey = getDateKey(new Date());

    const displayOrders = orders
        .map((o, originalIdx) => ({ o, originalIdx }))
        .filter(({ o }) => {
            if (adminOrderFilter === "TODAY") {
                const d = parseOrderDate(o);
                if (!d || getDateKey(d) !== todayKey) return false;
            } else if (adminOrderFilter !== "ALL") {
                if (o.status !== adminOrderFilter) return false;
            }
            if (query) {
                const text = `${o.orderId || ""} ${o.trackingCode || ""} ${o.userEmail || ""} ${o.customerName || ""} ${o.customerPhone || ""} ${o.details || ""}`.toLowerCase();
                if (!text.includes(query)) return false;
            }
            return true;
        })
        .reverse();

    if (displayOrders.length === 0) {
        body.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#888;">Chưa có đơn hàng nào khớp bộ lọc.</td></tr>';
        return;
    }

    body.innerHTML = displayOrders.map(({ o, originalIdx }) => {
        const isPending = o.status === "Đang chờ xác nhận";
        const isCancelled = o.status === ORDER_CANCELLED_STATUS;
        const isDelivered = o.status === "Giao hàng thành công";
        const nextStatus = getNextOrderStatus(o.status);

        const statusOptions = ORDER_STATUS_STEPS.map(step =>
            `<option value="${escapeHtml(step.key)}" ${o.status === step.key ? 'selected' : ''}>${escapeHtml(step.key)}</option>`
        ).join('') + `<option value="${ORDER_CANCELLED_STATUS}" ${isCancelled ? 'selected' : ''}>${ORDER_CANCELLED_STATUS}</option>`;

        const trackingText = o.trackingCode ? `<div style="font-size:11px; color:#555;">MVĐ: <b>${escapeHtml(o.trackingCode)}</b></div>` : "";
        const customerInfo = `
            <div><b>${escapeHtml(o.customerName || o.userEmail)}</b></div>
            <div style="font-size:11px; color:#666;">${escapeHtml(o.userEmail || "")}</div>
            ${o.customerPhone ? `<div style="font-size:11px; color:#666;">SĐT: ${escapeHtml(o.customerPhone)}</div>` : ""}
            ${o.customerAddress ? `<div style="font-size:11px; color:#666;">Đ/c: ${escapeHtml(o.customerAddress)}</div>` : ""}
        `;

        let actionButtons = "";
        if (isPending) {
            actionButtons = `
                <div style="display:flex; gap:5px; margin-top:5px;">
                    <button class="btn-confirm" onclick="confirmOrder(${originalIdx})">Xác nhận đơn</button>
                    <button class="btn-del" onclick="cancelAdminOrder(${originalIdx})">Hủy</button>
                </div>
            `;
        } else if (!isCancelled && !isDelivered && nextStatus) {
            actionButtons = `
                <div style="display:flex; gap:5px; margin-top:5px;">
                    <button class="btn-advance" onclick="advanceOrderStatus(${originalIdx})">→ ${escapeHtml(nextStatus)}</button>
                </div>
            `;
        }

        const selectControl = `
            <select class="order-status-select" onchange="updateOrderStatus(${originalIdx}, this.value)">
                ${statusOptions}
            </select>
        `;

        return `
            <tr>
                <td>
                    ${o.orderId ? `<div style="font-size:11px; font-weight:bold; color:var(--pink-main);">${escapeHtml(o.orderId)}</div>` : ""}
                    ${customerInfo}
                    ${trackingText}
                </td>
                <td>${escapeHtml(o.date)}</td>
                <td style="font-size:12px; white-space: pre-line;">${escapeHtml(o.details)}</td>
                <td>
                    <b>${escapeHtml(o.total)}</b>
                    <div style="font-size:11px; color:#777;">${o.paymentMethod === "QR" ? "Chuyển khoản QR" : (o.paymentMethod === "COD" ? "COD" : "")}</div>
                </td>
                <td style="min-width: 175px;">
                    <span class="badge-pill ${getOrderStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span>
                    ${actionButtons}
                    ${selectControl}
                </td>
            </tr>
        `;
    }).join('');
}

function appendOrderTrackingHistory(order, newStatus, customNote) {
    const nowStr = new Date().toLocaleString('vi-VN');
    if (!Array.isArray(order.trackingHistory)) {
        order.trackingHistory = [
            { status: "Đang chờ xác nhận", time: order.date || nowStr, note: "Đơn hàng đã được tạo." }
        ];
    }
    const stepObj = ORDER_STATUS_STEPS.find(s => s.key === newStatus);
    const note = customNote || (stepObj ? stepObj.description : "Cập nhật trạng thái đơn hàng.");
    order.trackingHistory.push({
        status: newStatus,
        time: nowStr,
        note: note
    });
}

function restoreStockForOrder(order) {
    const items = parseOrderItemsFallback(order);
    if (items.length === 0) return;
    let changed = false;

    items.forEach(item => {
        const prodIdx = allProducts.findIndex(p => p.name === item.name);
        if (prodIdx !== -1) {
            const sizes = { ...allProducts[prodIdx].sizes };
            const sizeKey = String(item.size);
            sizes[sizeKey] = (parseInt(sizes[sizeKey], 10) || 0) + (parseInt(item.quantity, 10) || 0);
            allProducts[prodIdx] = { ...allProducts[prodIdx], sizes };
            changed = true;
        }
    });

    if (changed) {
        db.collection("dls_data").doc("products").set({ productList: allProducts })
            .catch(err => console.error("Lỗi hoàn kho:", err));
    }
}

function confirmOrder(index) {
    const order = allOrders[index];
    if (!order) return;

    order.status = "Đã xác nhận";
    if (!order.trackingCode) {
        order.trackingCode = generateTrackingCode();
    }
    appendOrderTrackingHistory(
        order,
        "Đã xác nhận",
        `Admin đã xác nhận đơn hàng. Mã vận đơn: ${order.trackingCode}.`
    );

    db.collection("dls_data").doc("orders").set({ orderList: allOrders })
        .catch(error => alert("Lỗi khi cập nhật trạng thái: " + error.message));
}

function advanceOrderStatus(index) {
    const order = allOrders[index];
    if (!order) return;
    const nextStatus = getNextOrderStatus(order.status);
    if (!nextStatus) return;
    updateOrderStatus(index, nextStatus);
}

function applyOrderStatusUpdate(index, newStatus) {
    const order = allOrders[index];
    if (!order || order.status === newStatus) return;

    const oldStatus = order.status;
    if (newStatus === ORDER_CANCELLED_STATUS && oldStatus !== ORDER_CANCELLED_STATUS) {
        restoreStockForOrder(order);
    }

    order.status = newStatus;
    if (newStatus !== "Đang chờ xác nhận" && newStatus !== ORDER_CANCELLED_STATUS && !order.trackingCode) {
        order.trackingCode = generateTrackingCode();
    }

    appendOrderTrackingHistory(
        order,
        newStatus,
        newStatus === ORDER_CANCELLED_STATUS ? "Đơn hàng đã bị hủy bởi cửa hàng." : ""
    );

    db.collection("dls_data").doc("orders").set({ orderList: allOrders })
        .catch(error => alert("Lỗi khi cập nhật trạng thái: " + error.message));
}

function updateOrderStatus(index, newStatus) {
    const order = allOrders[index];
    if (!order || order.status === newStatus) return;

    const oldStatus = order.status;
    if (newStatus === ORDER_CANCELLED_STATUS && oldStatus !== ORDER_CANCELLED_STATUS) {
        showConfirmDialog(
            "Bạn chắc chắn muốn hủy đơn này và hoàn lại số lượng giày vào kho?",
            () => applyOrderStatusUpdate(index, newStatus),
            () => renderAdminOrders(),
            "Đồng ý hủy",
            "Quay lại"
        );
        return;
    }

    applyOrderStatusUpdate(index, newStatus);
}

function cancelAdminOrder(index) {
    updateOrderStatus(index, ORDER_CANCELLED_STATUS);
}
