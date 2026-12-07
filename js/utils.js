/* =========================================================
   UTILS.JS - CÁC HÀM TIỆN ÍCH DÙNG CHUNG, CHUẨN HÓA DỮ LIỆU
   ========================================================= */

function hideBanner() {
    const banner = document.getElementById('homeBanner');
    if (banner) banner.style.display = 'none';
}

function showBanner() {
    const banner = document.getElementById('homeBanner');
    if (banner) banner.style.display = 'flex';
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
}

function escapeHtml(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeJsString(text) {
    return String(text || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function formatCurrency(num) {
    const n = Number(num) || 0;
    return n.toLocaleString('vi-VN') + "đ";
}

function parsePriceNumber(val) {
    if (typeof val === "number") return val;
    return parseInt(String(val || "0").replace(/\D/g, ""), 10) || 0;
}

function isRevenueCountedStatus(status) {
    return REVENUE_COUNTED_STATUSES.includes(status);
}

function cloneCategories(catObj) {
    const out = {};
    Object.keys(catObj || {}).forEach(brand => {
        out[brand] = (catObj[brand] || []).map(item =>
            typeof item === "string" ? { label: item, keyword: item } : { label: item.label, keyword: item.keyword }
        );
    });
    return out;
}

function buildCategoryItem(brand, rawModelInput) {
    const cleanModel = String(rawModelInput || "").trim();
    const cleanBrand = String(brand || "").trim();
    if (!cleanModel) return null;

    let label = cleanModel;
    if (cleanBrand && cleanBrand !== "Hãng VN") {
        const lowerModel = cleanModel.toLowerCase();
        const lowerBrand = cleanBrand.toLowerCase();
        const firstWord = lowerBrand.split(" ")[0];
        if (!lowerModel.startsWith(lowerBrand) && !lowerModel.startsWith(firstWord + " ")) {
            label = `${cleanBrand} ${cleanModel}`;
        }
    }
    return { label, keyword: cleanModel };
}

function normalizeCategories(raw) {
    if (!raw || typeof raw !== "object") return cloneCategories(DEFAULT_SHOE_CATEGORIES);
    const out = {};
    Object.keys(raw).forEach(brand => {
        const list = Array.isArray(raw[brand]) ? raw[brand] : [];
        out[brand] = list
            .map(item => {
                if (typeof item === "string") {
                    if (item === "Khác") return null;
                    return buildCategoryItem(brand, item);
                }
                if (item && item.keyword && item.keyword !== "Khác") {
                    return {
                        label: item.label || item.keyword,
                        keyword: item.keyword
                    };
                }
                return null;
            })
            .filter(Boolean);
    });
    return Object.keys(out).length > 0 ? out : cloneCategories(DEFAULT_SHOE_CATEGORIES);
}

// --- NHẬN DIỆN DANH MỤC TỰ ĐỘNG CHO SẢN PHẨM CŨ ---
function inferProductCategory(name) {
    const rawName = String(name || "").trim();
    const lower = rawName.toLowerCase();
    if (lower.includes("winbro")) return { brand: "Hãng VN", category: "Winbro" };
    if (lower.includes("kamito")) return { brand: "Hãng VN", category: "Kamito" };
    if (lower.includes("wika")) return { brand: "Hãng VN", category: "Wika" };
    if (lower.includes("đinh lực") || lower.includes("dinh luc")) return { brand: "Hãng VN", category: "Đinh Lực" };
    if (lower.includes("lining") || lower.includes("li-ning")) return { brand: "Lining", category: rawName };

    if (lower.includes("vic 6")) return { brand: "Nike Mercurial", category: "Vic 6" };
    if (lower.includes("vapor 13")) return { brand: "Nike Mercurial", category: "Vapor 13" };
    if (lower.includes("vapor 14")) return { brand: "Nike Mercurial", category: "Vapor 14" };
    if (lower.includes("vapor 15")) return { brand: "Nike Mercurial", category: "Vapor 15" };
    if (lower.includes("vapor 17")) return { brand: "Nike Mercurial", category: "Vapor 17" };
    if (lower.includes("vapor 16") || lower.includes("vp16") || lower.includes("vp 16")) {
        return { brand: "Nike Mercurial", category: "Vapor 16" };
    }

    if (lower.includes("tiempo 10")) return { brand: "Nike Tiempo", category: "Tiempo 10" };
    if (lower.includes("tiempo 9")) return { brand: "Nike Tiempo", category: "Tiempo 9" };
    if (lower.includes("tiempo 8")) return { brand: "Nike Tiempo", category: "Tiempo 8" };
    if (lower.includes("tiempo")) return { brand: "Nike Tiempo", category: "Tiempo 10" };

    if (lower.includes("phantom gx") || lower.includes("gx2") || lower.includes("gx 2")) {
        return { brand: "Nike PhanTom", category: "PhanTom GX2" };
    }
    if (lower.includes("phantom 6") || lower.includes("phantom")) {
        return { brand: "Nike PhanTom", category: "PhanTom 6" };
    }

    if (lower.includes("f50")) return { brand: "Adidas", category: "F50" };
    if (lower.includes("crazyfast")) return { brand: "Adidas", category: "Crazyfast" };
    if (lower.includes("speedportal")) return { brand: "Adidas", category: "Speedportal" };
    if (lower.includes("predator")) return { brand: "Adidas", category: "Predator" };
    if (lower.includes("x 19.1") || lower.includes("x19.1")) return { brand: "Adidas", category: "X 19.1" };
    if (lower.includes("adidas")) return { brand: "Adidas", category: "F50" };

    if (lower.includes("neo")) return { brand: "Mizuno", category: "Neo" };
    if (lower.includes("sala")) return { brand: "Mizuno", category: "Sala" };
    if (lower.includes("alpha")) return { brand: "Mizuno", category: "Alpha" };
    if (lower.includes("mizuno")) return { brand: "Mizuno", category: "Neo" };

    if (lower.includes("nike")) return { brand: "Nike Mercurial", category: "Vapor 16" };
    return { brand: "Hãng VN", category: "Đinh Lực" };
}

function createDefaultSizes(qty = DEFAULT_SIZE_STOCK) {
    const map = {};
    SHOE_SIZES.forEach(s => {
        map[String(s)] = Math.max(0, parseInt(qty, 10) || 0);
    });
    return map;
}

function normalizeProduct(p) {
    const inferred = inferProductCategory(p.name);
    const brand = (p.brand && p.brand !== "Khác") ? p.brand : inferred.brand;
    let category = (p.category && p.category !== "Khác") ? p.category : "";
    if (!category) {
        category = inferred.category || String(p.name || "").trim();
    }

    const rawSizes = p.sizes && typeof p.sizes === "object" ? p.sizes : null;
    const sizes = {};
    SHOE_SIZES.forEach(s => {
        const key = String(s);
        if (rawSizes && rawSizes[key] !== undefined && rawSizes[key] !== null && rawSizes[key] !== "") {
            sizes[key] = Math.max(0, parseInt(rawSizes[key], 10) || 0);
        } else if (rawSizes && rawSizes[s] !== undefined && rawSizes[s] !== null && rawSizes[s] !== "") {
            sizes[key] = Math.max(0, parseInt(rawSizes[s], 10) || 0);
        } else {
            sizes[key] = rawSizes ? 0 : DEFAULT_SIZE_STOCK;
        }
    });

    return {
        ...p,
        name: String(p.name || "").trim(),
        price: Number(p.price) || 0,
        img: p.img || "pic/xanhcobanelite.jpg",
        brand,
        category,
        sizes
    };
}

function getSizeStock(product, size) {
    if (!product) return 0;
    const sizes = product.sizes || createDefaultSizes(DEFAULT_SIZE_STOCK);
    const val = sizes[String(size)];
    return val === undefined ? DEFAULT_SIZE_STOCK : Math.max(0, parseInt(val, 10) || 0);
}

function getProductTotalStock(product) {
    if (!product) return 0;
    return SHOE_SIZES.reduce((sum, s) => sum + getSizeStock(product, s), 0);
}

// --- XỬ LÝ NGÀY THÁNG ĐƠN HÀNG (TƯƠNG THÍCH CẢ ĐƠN CŨ & ĐƠN MỚI) ---
function parseOrderDate(order) {
    if (!order) return null;
    if (order.createdAt && !isNaN(Number(order.createdAt))) {
        return new Date(Number(order.createdAt));
    }
    if (order.isoDate) {
        const parts = order.isoDate.split("-");
        if (parts.length === 3) {
            return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        }
    }
    const raw = String(order.date || "");
    const dateMatch = raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dateMatch) {
        const day = parseInt(dateMatch[1], 10);
        const month = parseInt(dateMatch[2], 10) - 1;
        const year = parseInt(dateMatch[3], 10);
        const timeMatch = raw.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
        const hour = timeMatch ? parseInt(timeMatch[1], 10) : 0;
        const min = timeMatch ? parseInt(timeMatch[2], 10) : 0;
        const sec = timeMatch && timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
        return new Date(year, month, day, hour, min, sec);
    }
    const parsed = new Date(raw);
    return isNaN(parsed.getTime()) ? null : parsed;
}

function getDateKey(d) {
    if (!d) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function getMonthKey(d) {
    if (!d) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
}

function generateOrderId() {
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `DH-${ymd}-${rand}`;
}

function generateTrackingCode() {
    const now = new Date();
    const md = `${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `DLS${md}${rand}`;
}

function parseOrderItemsFallback(order) {
    if (Array.isArray(order.items) && order.items.length > 0) {
        return order.items;
    }
    const lines = String(order.details || "").split(/\n+/);
    const parsed = [];
    lines.forEach(line => {
        const clean = line.trim();
        if (!clean) return;
        const match = clean.match(/^(.+?)\s*\(Size:\s*(\d+)\)\s*x(\d+)/i);
        if (match) {
            parsed.push({
                name: match[1].trim(),
                size: parseInt(match[2], 10),
                quantity: parseInt(match[3], 10) || 1
            });
        }
    });
    return parsed;
}

// --- NÉN ẢNH KHI ADMIN UPLOAD FILE TỪ MÁY ---
function compressImageFile(file, maxWidth = 420, quality = 0.72) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = new Image();
            img.onload = function () {
                const canvas = document.createElement("canvas");
                let w = img.width;
                let h = img.height;
                if (w > maxWidth) {
                    h = Math.round((h * maxWidth) / w);
                    w = maxWidth;
                }
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL("image/jpeg", quality));
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// --- CUSTOM ALERT & CONFIRM POPUP (ĐỒNG BỘ GIAO DIỆN SÁNG HỒNG DLS) ---
function createDlsPopupShell(overlayId, titleText, message, buttonsHtml) {
    const oldPopup = document.getElementById(overlayId);
    if (oldPopup) oldPopup.remove();

    const overlay = document.createElement('div');
    overlay.id = overlayId;
    overlay.style = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.5); z-index: 200000;
        display: flex; justify-content: center; align-items: center;
        backdrop-filter: blur(2px);
    `;

    const box = document.createElement('div');
    box.style = `
        background: white; padding: 25px; border-radius: 15px;
        width: 370px; max-width: 90vw; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        border-top: 5px solid #ed4d8d; animation: popUp 0.3s ease-out;
    `;

    box.innerHTML = `
        <div style="font-size: 40px; color: #ed4d8d; margin-bottom: 10px;">⚽</div>
        <h3 style="margin: 0 0 12px; color: #333; font-family: Arial;">${escapeHtml(titleText)}</h3>
        <p style="color: #555; line-height: 1.5; margin-bottom: 20px; font-size: 14px;">${escapeHtml(message)}</p>
        ${buttonsHtml}
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    return overlay;
}

window.alert = function (message) {
    const overlay = createDlsPopupShell(
        'custom-alert-overlay',
        'Thông báo',
        message,
        `<button id="btn-close-alert-now" style="
            background: #ed4d8d; color: white; border: none;
            padding: 10px 30px; border-radius: 25px; font-weight: bold;
            cursor: pointer; width: 100%; transition: 0.3s;
        ">OK</button>`
    );

    document.getElementById('btn-close-alert-now').onclick = () => overlay.remove();
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };
};

function showConfirmDialog(message, onConfirm, onCancel, confirmLabel = "Xác nhận", cancelLabel = "Hủy") {
    const overlay = createDlsPopupShell(
        'custom-confirm-overlay',
        'Xác nhận thao tác',
        message,
        `<div style="display:flex; gap:10px;">
            <button id="btn-confirm-cancel" style="
                flex: 1; background: #eee; color: #444; border: none;
                padding: 10px 16px; border-radius: 25px; font-weight: bold;
                cursor: pointer; transition: 0.2s;
            ">${escapeHtml(cancelLabel)}</button>
            <button id="btn-confirm-ok" style="
                flex: 1.2; background: #ed4d8d; color: white; border: none;
                padding: 10px 16px; border-radius: 25px; font-weight: bold;
                cursor: pointer; transition: 0.2s;
            ">${escapeHtml(confirmLabel)}</button>
        </div>`
    );

    const handleCancel = () => {
        overlay.remove();
        if (typeof onCancel === "function") onCancel();
    };

    document.getElementById('btn-confirm-cancel').onclick = handleCancel;
    document.getElementById('btn-confirm-ok').onclick = () => {
        overlay.remove();
        if (typeof onConfirm === "function") onConfirm();
    };
    overlay.onclick = (e) => {
        if (e.target === overlay) handleCancel();
    };
}

function showCancelOrderReasonDialog(orderCode, onConfirm) {
    const overlay = createDlsPopupShell(
        'custom-confirm-overlay',
        'Xác nhận hủy đơn hàng',
        `Bạn có chắc chắn muốn hủy đơn ${orderCode} không?`,
        `<div style="text-align:left; margin-bottom:16px;">
            <label for="customerCancelReason" style="display:block; font-size:12px; font-weight:bold; color:#555; margin-bottom:6px;">
                Lý do hủy đơn:
            </label>
            <select id="customerCancelReason" style="width:100%; padding:9px 10px; border:1px solid #ddd; border-radius:6px; font-size:13px;">
                <option value="Muốn thay đổi size / mẫu giày khác">Muốn thay đổi size / mẫu giày khác</option>
                <option value="Đặt nhầm địa chỉ / số điện thoại">Đặt nhầm địa chỉ / số điện thoại</option>
                <option value="Thay đổi phương thức thanh toán">Thay đổi phương thức thanh toán</option>
                <option value="Không còn nhu cầu mua nữa">Không còn nhu cầu mua nữa</option>
            </select>
        </div>
        <div style="display:flex; gap:10px;">
            <button id="btn-confirm-cancel" style="
                flex: 1; background: #eee; color: #444; border: none;
                padding: 10px 16px; border-radius: 25px; font-weight: bold;
                cursor: pointer; transition: 0.2s;
            ">Quay lại</button>
            <button id="btn-confirm-ok" style="
                flex: 1.2; background: #e74c3c; color: white; border: none;
                padding: 10px 16px; border-radius: 25px; font-weight: bold;
                cursor: pointer; transition: 0.2s;
            ">Xác nhận hủy đơn</button>
        </div>`
    );

    const handleCancel = () => overlay.remove();
    document.getElementById('btn-confirm-cancel').onclick = handleCancel;
    document.getElementById('btn-confirm-ok').onclick = () => {
        const reasonEl = document.getElementById('customerCancelReason');
        const reason = reasonEl ? reasonEl.value : "Khách hàng yêu cầu hủy";
        overlay.remove();
        if (typeof onConfirm === "function") onConfirm(reason);
    };
    overlay.onclick = (e) => {
        if (e.target === overlay) handleCancel();
    };
}

// --- HÀM DÙNG CHUNG CHO LỊCH SỬ & HOÀN KHO ĐƠN HÀNG ---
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
