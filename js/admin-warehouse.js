
function getWarehouseStatusInfo(product) {
    const total = getProductTotalStock(product);
    const hasEmptySize = SHOE_SIZES.some(s => getSizeStock(product, s) === 0);
    const hasLowSize = SHOE_SIZES.some(s => {
        const q = getSizeStock(product, s);
        return q > 0 && q <= LOW_STOCK_THRESHOLD;
    });

    if (total === 0) return { key: "empty", label: "Hết toàn bộ", badge: "badge-red" };
    if (hasEmptySize) return { key: "has_empty", label: "Có size hết hàng", badge: "badge-red" };
    if (hasLowSize) return { key: "low", label: "Sắp hết hàng", badge: "badge-orange" };
    return { key: "ok", label: "Đủ hàng", badge: "badge-green" };
}

function renderAdminWarehouse() {
    const body = document.getElementById('adminWarehouseTableBody');
    const kpiEl = document.getElementById('warehouseKpiGrid');
    const searchEl = document.getElementById('warehouseSearch');
    const brandEl = document.getElementById('warehouseBrandFilter');
    const statusEl = document.getElementById('warehouseStatusFilter');

    if (brandEl) {
        const prevVal = brandEl.value || "ALL";
        brandEl.innerHTML = `<option value="ALL">Tất cả thương hiệu</option>` +
            getOrderedBrands().map(brand =>
                `<option value="${escapeHtml(brand)}">${escapeHtml(brand)}</option>`
            ).join('');
        brandEl.value = Array.from(brandEl.options).some(o => o.value === prevVal) ? prevVal : "ALL";
    }

    let totalPairs = 0;
    let lowCount = 0;
    let emptySizeCount = 0;
    allProducts.forEach(p => {
        totalPairs += getProductTotalStock(p);
        const st = getWarehouseStatusInfo(p);
        if (st.key === "low") lowCount++;
        if (st.key === "has_empty" || st.key === "empty") emptySizeCount++;
    });

    if (kpiEl) {
        kpiEl.innerHTML = `
            <div class="kpi-card">
                <div class="kpi-title">Tổng số mẫu giày</div>
                <div class="kpi-value">${allProducts.length}</div>
                <div class="kpi-sub">Đang kinh doanh</div>
            </div>
            <div class="kpi-card green">
                <div class="kpi-title">Tổng đôi tồn kho</div>
                <div class="kpi-value">${totalPairs.toLocaleString()}</div>
                <div class="kpi-sub">Size 38 – 44</div>
            </div>
            <div class="kpi-card orange">
                <div class="kpi-title">Mẫu sắp hết (≤ ${LOW_STOCK_THRESHOLD} đôi/size)</div>
                <div class="kpi-value">${lowCount}</div>
                <div class="kpi-sub">Cần chú ý nhập thêm</div>
            </div>
            <div class="kpi-card red">
                <div class="kpi-title">Mẫu có size hết hàng</div>
                <div class="kpi-value">${emptySizeCount}</div>
                <div class="kpi-sub">Có size tồn = 0</div>
            </div>
        `;
    }

    const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
    const selectedBrand = brandEl ? brandEl.value : "ALL";
    const selectedStatus = statusEl ? statusEl.value : "ALL";

    const list = allProducts
        .map((p, index) => ({ p, index, st: getWarehouseStatusInfo(p) }))
        .filter(({ p, st }) => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q);
            const matchBrand = selectedBrand === "ALL" || p.brand === selectedBrand;
            const matchStatus =
                selectedStatus === "ALL" ||
                (selectedStatus === "ok" && st.key === "ok") ||
                (selectedStatus === "low" && st.key === "low") ||
                (selectedStatus === "empty" && (st.key === "empty" || st.key === "has_empty"));
            return matchQ && matchBrand && matchStatus;
        });

    if (list.length === 0) {
        body.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#888; padding:20px;">Không có mẫu giày nào khớp bộ lọc kho.</td></tr>`;
        return;
    }

    body.innerHTML = list.map(({ p, index, st }) => {
        const total = getProductTotalStock(p);
        const chipsHtml = SHOE_SIZES.map(s => {
            const qty = getSizeStock(p, s);
            const cls = qty === 0 ? "empty" : (qty <= LOW_STOCK_THRESHOLD ? "low" : "ok");
            return `<span class="stock-chip ${cls}">S${s}: <b>${qty}</b></span>`;
        }).join('');

        return `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <img src="${escapeHtml(p.img)}" style="width:42px; height:42px;">
                        <div>
                            <b>${escapeHtml(p.name)}</b>
                            <div style="font-size:11px; color:#777;">${escapeHtml(p.brand)} · ${escapeHtml(p.category)}</div>
                        </div>
                    </div>
                </td>
                <td><div class="stock-chips">${chipsHtml}</div></td>
                <td><b>${total} đôi</b></td>
                <td><span class="badge-pill ${st.badge}">${st.label}</span></td>
                <td>
                    <button class="btn-edit" onclick="openWarehouseStockModal(${index})">
                        <i class="fas fa-boxes-stacked"></i> Nhập / Sửa kho
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function openWarehouseStockModal(index) {
    const p = normalizeProduct(allProducts[index]);
    document.getElementById('warehouseProductIndex').value = index;
    document.getElementById('warehouseProductTitle').innerText = p.name;
    document.getElementById('warehouseProductCat').innerText = `${p.brand} · ${p.category}`;

    const modeEl = document.getElementById('warehouseEditMode');
    if (modeEl) modeEl.value = "set";

    renderWarehouseSizeInputs(p);
    document.getElementById('warehouseStockModal').style.display = 'flex';
}

function renderWarehouseSizeInputs(product) {
    const mode = document.getElementById('warehouseEditMode').value;
    const grid = document.getElementById('warehouseSizeGrid');

    grid.innerHTML = SHOE_SIZES.map(s => {
        const cur = getSizeStock(product, s);
        const inputVal = mode === "add" ? 0 : cur;
        return `
            <div class="admin-size-cell">
                <span>Size ${s} <small style="color:#888;">(Hiện: ${cur})</small></span>
                <input type="number" min="${mode === 'add' ? 0 : 0}" id="whSizeInput-${s}" value="${inputVal}" oninput="updateWarehousePreviewTotal()">
            </div>
        `;
    }).join('');

    updateWarehousePreviewTotal();
}

function onWarehouseModeChange() {
    const idx = parseInt(document.getElementById('warehouseProductIndex').value, 10);
    if (isNaN(idx) || !allProducts[idx]) return;
    renderWarehouseSizeInputs(normalizeProduct(allProducts[idx]));
}

function updateWarehousePreviewTotal() {
    const idx = parseInt(document.getElementById('warehouseProductIndex').value, 10);
    const p = allProducts[idx] ? normalizeProduct(allProducts[idx]) : null;
    if (!p) return;
    const mode = document.getElementById('warehouseEditMode').value;

    let total = 0;
    SHOE_SIZES.forEach(s => {
        const cur = getSizeStock(p, s);
        const val = Math.max(0, parseInt(document.getElementById(`whSizeInput-${s}`).value, 10) || 0);
        total += (mode === "add") ? (cur + val) : val;
    });
    document.getElementById('warehousePreviewTotal').innerText = total + " đôi";
}

function saveWarehouseStock() {
    const idx = parseInt(document.getElementById('warehouseProductIndex').value, 10);
    if (isNaN(idx) || !allProducts[idx]) return;

    const p = normalizeProduct(allProducts[idx]);
    const mode = document.getElementById('warehouseEditMode').value;
    const newSizes = {};

    SHOE_SIZES.forEach(s => {
        const cur = getSizeStock(p, s);
        const val = Math.max(0, parseInt(document.getElementById(`whSizeInput-${s}`).value, 10) || 0);
        newSizes[String(s)] = (mode === "add") ? (cur + val) : val;
    });

    allProducts[idx] = { ...p, sizes: newSizes };

    db.collection("dls_data").doc("products").set({ productList: allProducts })
        .then(() => {
            alert(`Đã cập nhật tồn kho cho "${p.name}" thành công!`);
            closeModal('warehouseStockModal');
        })
        .catch(err => alert("Lỗi cập nhật kho: " + err.message));
}
