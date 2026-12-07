/* =========================================================
   ORDER-TRACKING.JS - THEO DÕI TIẾN TRÌNH ĐƠN HÀNG KHÁCH HÀNG
   ========================================================= */

function showOrderTracking() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) return;
    renderOrderTracking();
    document.getElementById('orderTrackingModal').style.display = 'flex';
}

function getOrderStepIndex(status) {
    if (status === ORDER_CANCELLED_STATUS) return -1;
    const idx = ORDER_STATUS_STEPS.findIndex(s => s.key === status);
    return idx === -1 ? 0 : idx;
}

function getOrderStatusBadgeClass(status) {
    if (status === "Giao hàng thành công") return "badge-green";
    if (status === "Đã hủy") return "badge-red";
    if (status === "Đang chờ xác nhận") return "badge-orange";
    if (status === "Đang vận chuyển" || status === "Đang giao hàng") return "badge-blue";
    return "badge-pink";
}

function formatCustomerTrackingNote(note) {
    const raw = String(note || "");
    if (!raw) return "";
    if (raw.toLowerCase().includes("hoàn về kho") || raw.toLowerCase().includes("hoàn lại kho")) {
        return "Đơn hàng đã bị hủy bởi cửa hàng.";
    }
    return raw;
}

function renderOrderTracking() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) return;

    const area = document.getElementById('orderListArea');
    const userOrders = allOrders
        .map((o, idx) => ({ order: o, originalIdx: idx }))
        .filter(item => item.order.userEmail === session.email)
        .reverse();

    if (userOrders.length === 0) {
        area.innerHTML = "<p style='text-align:center; padding:25px; color:#999;'>Bạn chưa có đơn hàng nào.</p>";
        return;
    }

    area.innerHTML = userOrders.map(({ order: o, originalIdx }) => {
        const currentStepIdx = getOrderStepIndex(o.status);
        const isPending = o.status === "Đang chờ xác nhận";
        const isCancelled = o.status === ORDER_CANCELLED_STATUS;
        const isDelivered = o.status === "Giao hàng thành công";
        const orderCode = o.orderId || `DH-${String(o.date || "").replace(/\D/g, "").slice(0, 8) || "CU"}`;
        const payLabel = o.paymentMethod === "QR" ? "Chuyển khoản QR" : (o.paymentMethod === "COD" ? "COD" : "Thanh toán trực tuyến");

        const cancelBannerText = o.cancelledBy === "Khách hàng"
            ? `Bạn đã hủy đơn hàng này${o.cancelReason ? ` (${o.cancelReason})` : ""}.`
            : "Đơn hàng đã bị hủy. Vui lòng liên hệ Hoàng Long ĐLS nếu bạn cần hỗ trợ thêm.";

        const stepperHtml = isCancelled
            ? `<div class="tracking-status-banner cancelled"><i class="fas fa-circle-xmark"></i> ${escapeHtml(cancelBannerText)}</div>`
            : `
                <div class="tracking-stepper">
                    ${ORDER_STATUS_STEPS.map((step, idx) => {
                        let cls = "";
                        if (idx < currentStepIdx || isDelivered) cls = "done";
                        else if (idx === currentStepIdx) cls = "active";
                        return `
                            <div class="tracking-step ${cls}">
                                <div class="tracking-dot"><i class="fas ${step.icon}"></i></div>
                                <div class="tracking-label">${step.shortLabel}</div>
                            </div>
                        `;
                    }).join("")}
                </div>
                <div class="tracking-status-banner ${isDelivered ? 'delivered' : ''}">
                    <b><i class="fas fa-truck"></i> ${escapeHtml(o.status)}:</b>
                    ${escapeHtml(ORDER_STATUS_STEPS[currentStepIdx]?.description || "Đơn hàng đang được xử lý.")}
                </div>
            `;

        const historyList = Array.isArray(o.trackingHistory) && o.trackingHistory.length > 0
            ? o.trackingHistory.slice().reverse()
            : [{ status: o.status, time: o.date || "", note: "Trạng thái hiện tại của đơn hàng." }];

        const timelineHtml = `
            <div class="tracking-timeline">
                <div style="font-weight:bold; font-size:11px; color:#666; margin-bottom:4px;">
                    <i class="fas fa-route"></i> Hành trình vận đơn:
                </div>
                ${historyList.map(h => {
                    const cleanNote = formatCustomerTrackingNote(h.note);
                    return `
                        <div class="tracking-log-item">
                            <span class="tracking-log-time">${escapeHtml(h.time || "")}</span>
                            <span><b>${escapeHtml(h.status)}</b>${cleanNote ? " — " + escapeHtml(cleanNote) : ""}</span>
                        </div>
                    `;
                }).join("")}
            </div>
        `;

        const shippingInfo = (o.customerAddress || o.customerPhone)
            ? `<div style="font-size:12px; color:#555; margin-bottom:6px;">
                    <i class="fas fa-location-dot" style="color:var(--pink-main);"></i>
                    <b>Giao tới:</b> ${escapeHtml(o.customerName || "")} ${o.customerPhone ? `- ${escapeHtml(o.customerPhone)}` : ""}
                    ${o.customerAddress ? `(${escapeHtml(o.customerAddress)})` : ""}
               </div>`
            : "";

        let customerActionHtml = "";
        if (isPending) {
            customerActionHtml = `
                <button type="button" class="btn-cancel-customer-order" onclick="cancelCustomerOrder(${originalIdx})">
                    <i class="fas fa-xmark"></i> Hủy đơn hàng
                </button>
            `;
        } else if (!isCancelled && !isDelivered) {
            customerActionHtml = `<span style="font-size:11px; color:#888;">Cần hỗ trợ? Nhắn Zalo cửa hàng</span>`;
        }

        return `
            <div class="order-card">
                <div class="order-card-header">
                    <div>
                        <b style="color:#333;">${escapeHtml(orderCode)}</b>
                        ${o.trackingCode ? `<span class="tracking-code-chip" style="margin-left:6px;">MVĐ: ${escapeHtml(o.trackingCode)}</span>` : ""}
                        <div style="font-size:11px; color:#888; margin-top:2px;">Đặt lúc: ${escapeHtml(o.date || "")}</div>
                    </div>
                    <span class="badge-pill ${getOrderStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span>
                </div>

                ${stepperHtml}
                ${shippingInfo}

                <div style="white-space: pre-line; font-size:13px; background:#f9f9f9; padding:8px 10px; border-radius:6px; margin-bottom:8px;">${escapeHtml(o.details || "")}</div>

                ${timelineHtml}

                <div class="order-card-footer">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span class="badge-pill badge-gray">${escapeHtml(payLabel)}</span>
                        ${customerActionHtml}
                    </div>
                    <div style="font-weight:bold; color:var(--pink-main); font-size:15px;">
                        Tổng thanh toán: ${escapeHtml(o.total)}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function cancelCustomerOrder(orderIdx) {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) return;

    const order = allOrders[orderIdx];
    if (!order || order.userEmail !== session.email) {
        alert("Không tìm thấy đơn hàng hợp lệ!");
        return;
    }

    if (order.status !== "Đang chờ xác nhận") {
        alert("Đơn hàng đã được cửa hàng xử lý nên không thể tự hủy. Vui lòng liên hệ Zalo cửa hàng để được hỗ trợ!");
        renderOrderTracking();
        return;
    }

    const orderCode = order.orderId || "";
    showCancelOrderReasonDialog(orderCode, (reason) => {
        const latestOrder = allOrders[orderIdx];
        if (!latestOrder || latestOrder.status !== "Đang chờ xác nhận") {
            alert("Đơn hàng vừa được cập nhật trạng thái, không thể tự hủy!");
            renderOrderTracking();
            return;
        }

        restoreStockForOrder(latestOrder);
        latestOrder.status = ORDER_CANCELLED_STATUS;
        latestOrder.cancelledBy = "Khách hàng";
        latestOrder.cancelReason = reason;
        appendOrderTrackingHistory(
            latestOrder,
            ORDER_CANCELLED_STATUS,
            `Khách hàng đã hủy đơn (${reason}).`
        );

        db.collection("dls_data").doc("orders").set({ orderList: allOrders })
            .then(() => {
                renderOrderTracking();
                alert("Đã hủy đơn hàng thành công!");
            })
            .catch(err => alert("Lỗi khi hủy đơn hàng: " + err.message));
    });
}
