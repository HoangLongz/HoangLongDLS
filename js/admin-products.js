
function syncCategoriesToFirebase() {
    brandOrder = getOrderedBrands();
    return db.collection("dls_data").doc("categories").set({
        categoryMap: shoeCategories,
        brandOrder: brandOrder
    }).catch(err => alert("Lỗi khi lưu danh mục giày: " + err.message));
}

function ensureCategoryRegistered(brand, modelInput) {
    const cleanBrand = String(brand || "").trim();
    const cleanModel = String(modelInput || "").trim();
    if (!cleanBrand) return false;

    let changed = false;
    if (!shoeCategories[cleanBrand]) {
        shoeCategories[cleanBrand] = [];
        if (!brandOrder.includes(cleanBrand)) brandOrder.push(cleanBrand);
        changed = true;
    }

    if (cleanModel && cleanModel !== "Khác") {
        const exists = shoeCategories[cleanBrand].some(item =>
            item.keyword.toLowerCase() === cleanModel.toLowerCase() ||
            item.label.toLowerCase() === cleanModel.toLowerCase()
        );
        if (!exists) {
            const newItem = buildCategoryItem(cleanBrand, cleanModel);
            if (newItem) {
                shoeCategories[cleanBrand].push(newItem);
                changed = true;
            }
        }
    }

    if (changed) {
        if (typeof renderMegaMenu === "function") renderMegaMenu();
        syncCategoriesToFirebase();
    }
    return changed;
}

function renderAdminProducts() {
    const body = document.getElementById('adminProductTableBody');
    const searchEl = document.getElementById('adminProductSearch');
    const brandFilterEl = document.getElementById('adminProductBrandFilter');

    if (brandFilterEl) {
        const prevVal = brandFilterEl.value || "ALL";
        brandFilterEl.innerHTML = `<option value="ALL">Tất cả thương hiệu</option>` +
            getOrderedBrands().map(brand =>
                `<option value="${escapeHtml(brand)}">${escapeHtml(brand)}</option>`
            ).join('');
        brandFilterEl.value = Array.from(brandFilterEl.options).some(o => o.value === prevVal) ? prevVal : "ALL";
    }

    const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
    const selectedBrand = brandFilterEl ? brandFilterEl.value : "ALL";

    const list = allProducts
        .map((p, index) => ({ p, index }))
        .filter(({ p }) => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q);
            const matchBrand = selectedBrand === "ALL" || p.brand === selectedBrand;
            return matchQ && matchBrand;
        });

    if (list.length === 0) {
        body.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#888; padding:20px;">Không có sản phẩm phù hợp.</td></tr>`;
        return;
    }

    body.innerHTML = list.map(({ p, index }) => {
        const totalStock = getProductTotalStock(p);
        const stockBadgeClass = totalStock === 0 ? "badge-red" : (totalStock <= 15 ? "badge-orange" : "badge-green");

        return `
            <tr>
                <td><img src="${escapeHtml(p.img)}" style="width:44px; height:44px;"></td>
                <td><b>${escapeHtml(p.name)}</b></td>
                <td>
                    <span class="badge-pill badge-pink">${escapeHtml(p.brand)}</span>
                    <div style="font-size:11px; color:#666; margin-top:3px;">${escapeHtml(p.category)}</div>
                </td>
                <td><b>${Number(p.price).toLocaleString()}đ</b></td>
                <td><span class="badge-pill ${stockBadgeClass}">${totalStock} đôi</span></td>
                <td>
                    <button class="btn-edit" onclick="openEditProduct(${index})">Sửa</button>
                    <button class="btn-del" onclick="deleteProduct(${index})">Xóa</button>
                </td>
            </tr>
        `;
    }).join('');
}

function populateAdminBrandSelect(selectedBrand, selectedCategory) {
    const brandSel = document.getElementById('editProductBrand');
    if (!brandSel) return;

    const brands = getOrderedBrands();
    brandSel.innerHTML = brands
        .map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`)
        .join('') + `<option value="__NEW_BRAND__">+ Thêm hãng giày mới...</option>`;

    if (selectedBrand && shoeCategories[selectedBrand]) {
        brandSel.value = selectedBrand;
    } else if (brands.length > 0) {
        brandSel.value = brands[0];
    }

    const newBrandBox = document.getElementById('newBrandInlineBox');
    const newBrandInput = document.getElementById('newBrandNameInput');
    if (newBrandBox) newBrandBox.style.display = 'none';
    if (newBrandInput) newBrandInput.value = '';

    onAdminBrandChange(selectedCategory);
}

function onAdminBrandChange(preferredCategory) {
    const brandSel = document.getElementById('editProductBrand');
    const catSel = document.getElementById('editProductCategory');
    const newBrandBox = document.getElementById('newBrandInlineBox');
    if (!brandSel || !catSel) return;

    const brand = brandSel.value;
    if (brand === "__NEW_BRAND__") {
        if (newBrandBox) newBrandBox.style.display = 'flex';
        catSel.innerHTML = `<option value="__NEW_CAT__">+ Nhập mẫu/dòng giày mới...</option>`;
        onAdminCategorySelectChange();
        return;
    }

    if (newBrandBox) newBrandBox.style.display = 'none';
    const cats = shoeCategories[brand] || [];

    catSel.innerHTML = cats.map(c =>
        `<option value="${escapeHtml(c.keyword)}">${escapeHtml(c.label)}</option>`
    ).join('') + `<option value="__NEW_CAT__">+ Thêm dòng/mục giày mới...</option>`;

    if (preferredCategory && preferredCategory !== "Khác") {
        const matched = cats.find(c =>
            c.keyword.toLowerCase() === preferredCategory.toLowerCase() ||
            c.label.toLowerCase() === preferredCategory.toLowerCase()
        );
        if (matched) {
            catSel.value = matched.keyword;
            onAdminCategorySelectChange();
            return;
        }
    }

    if (cats.length > 0) {
        catSel.value = cats[0].keyword;
    } else {
        catSel.value = "__NEW_CAT__";
    }
    onAdminCategorySelectChange();
}

function onAdminCategorySelectChange() {
    const catSel = document.getElementById('editProductCategory');
    const newCatBox = document.getElementById('newCatInlineBox');
    if (!catSel || !newCatBox) return;

    if (catSel.value === "__NEW_CAT__") {
        newCatBox.style.display = 'flex';
    } else {
        newCatBox.style.display = 'none';
    }
}

function toggleNewBrandInput() {
    const brandSel = document.getElementById('editProductBrand');
    if (brandSel) {
        brandSel.value = "__NEW_BRAND__";
        onAdminBrandChange();
        const inp = document.getElementById('newBrandNameInput');
        if (inp) inp.focus();
    }
}

function toggleNewCategoryInput() {
    const catSel = document.getElementById('editProductCategory');
    if (catSel) {
        catSel.value = "__NEW_CAT__";
        onAdminCategorySelectChange();
        const inp = document.getElementById('newCatNameInput');
        if (inp) inp.focus();
    }
}

function confirmInlineNewBrand() {
    const inp = document.getElementById('newBrandNameInput');
    if (!inp) return;
    const newBrand = inp.value.trim();
    if (!newBrand) return alert("Vui lòng nhập tên hãng giày mới (ví dụ: Lining)!");

    ensureCategoryRegistered(newBrand, "");
    inp.value = "";
    populateAdminBrandSelect(newBrand, "");
}

function confirmInlineNewCategory() {
    const brandSel = document.getElementById('editProductBrand');
    const inp = document.getElementById('newCatNameInput');
    if (!brandSel || !inp) return;

    let brand = brandSel.value;
    if (brand === "__NEW_BRAND__") {
        const brandInp = document.getElementById('newBrandNameInput');
        brand = brandInp ? brandInp.value.trim() : "";
        if (!brand) return alert("Vui lòng nhập tên hãng giày mới trước!");
    }

    const newCat = inp.value.trim();
    if (!newCat) return alert("Vui lòng nhập tên dòng/mục giày mới (ví dụ: Vapor 17 Elite)!");

    ensureCategoryRegistered(brand, newCat);
    inp.value = "";
    populateAdminBrandSelect(brand, newCat);
}

function populatePicQuickSelect() {
    const picSel = document.getElementById('editProductPicPreset');
    if (!picSel) return;
    picSel.innerHTML = `<option value="">-- Chọn ảnh có sẵn trong pic/ --</option>` +
        PIC_IMAGES.map(path => `<option value="${path}">${path.replace('pic/', '')}</option>`).join('');
}

function onPicPresetSelect() {
    const picSel = document.getElementById('editProductPicPreset');
    const imgInput = document.getElementById('editProductImg');
    if (picSel && picSel.value && imgInput) {
        imgInput.value = picSel.value;
        updateProductImgPreview();
    }
}

function updateProductImgPreview() {
    const imgInput = document.getElementById('editProductImg');
    const preview = document.getElementById('editProductImgPreview');
    if (!imgInput || !preview) return;
    const val = imgInput.value.trim();
    if (val) {
        preview.src = val;
        preview.style.display = 'block';
    } else {
        preview.style.display = 'none';
    }
}

async function onProductImageFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
        const compressed = await compressImageFile(file, 420, 0.72);
        document.getElementById('editProductImg').value = compressed;
        updateProductImgPreview();
    } catch (e) {
        alert("Không đọc được file ảnh này. Vui lòng thử ảnh khác!");
    }
}

function renderEditProductSizeInputs(sizesMap) {
    const container = document.getElementById('editProductSizeInputs');
    if (!container) return;

    container.innerHTML = SHOE_SIZES.map(s => {
        const val = sizesMap && sizesMap[String(s)] !== undefined ? sizesMap[String(s)] : DEFAULT_SIZE_STOCK;
        return `
            <div class="admin-size-cell">
                <span>Size ${s}</span>
                <input type="number" min="0" id="editSizeQty-${s}" value="${val}" oninput="updateAdminProductStockTotal()">
            </div>
        `;
    }).join('');
    updateAdminProductStockTotal();
}

function updateAdminProductStockTotal() {
    let total = 0;
    SHOE_SIZES.forEach(s => {
        const el = document.getElementById(`editSizeQty-${s}`);
        total += Math.max(0, parseInt(el ? el.value : 0, 10) || 0);
    });
    const totalEl = document.getElementById('editProductTotalStock');
    if (totalEl) totalEl.innerText = total + " đôi";
}

function applyQuickStockAllSizes() {
    const quickEl = document.getElementById('quickAllSizeQty');
    if (!quickEl) return;
    const val = Math.max(0, parseInt(quickEl.value, 10) || 0);
    SHOE_SIZES.forEach(s => {
        const el = document.getElementById(`editSizeQty-${s}`);
        if (el) el.value = val;
    });
    updateAdminProductStockTotal();
}

function openAddProduct() {
    document.getElementById('editProductTitle').innerText = "THÊM SẢN PHẨM MỚI";
    document.getElementById('editProductIndex').value = "-1";
    document.getElementById('editProductName').value = "";
    document.getElementById('editProductPrice').value = "";
    document.getElementById('editProductImg').value = "";
    const fileInput = document.getElementById('editProductFile');
    if (fileInput) fileInput.value = "";
    const quickEl = document.getElementById('quickAllSizeQty');
    if (quickEl) quickEl.value = DEFAULT_SIZE_STOCK;
    const newCatInput = document.getElementById('newCatNameInput');
    if (newCatInput) newCatInput.value = "";

    populatePicQuickSelect();
    populateAdminBrandSelect("Nike Mercurial", "Vapor 16");
    renderEditProductSizeInputs(createDefaultSizes(DEFAULT_SIZE_STOCK));
    updateProductImgPreview();
    document.getElementById('editProductModal').style.display = 'flex';
}

function openEditProduct(index) {
    const p = normalizeProduct(allProducts[index]);
    document.getElementById('editProductTitle').innerText = "SỬA SẢN PHẨM";
    document.getElementById('editProductIndex').value = index;
    document.getElementById('editProductName').value = p.name;
    document.getElementById('editProductPrice').value = p.price;
    document.getElementById('editProductImg').value = p.img;
    const fileInput = document.getElementById('editProductFile');
    if (fileInput) fileInput.value = "";
    const newCatInput = document.getElementById('newCatNameInput');
    if (newCatInput) newCatInput.value = "";

    populatePicQuickSelect();
    if (!shoeCategories[p.brand]) {
        ensureCategoryRegistered(p.brand, p.category);
    }
    populateAdminBrandSelect(p.brand, p.category);

    // Nếu mẫu giày chưa có sẵn trong danh sách mục của hãng thì tự mở ô nhập sẵn tên mục đó
    const catSel = document.getElementById('editProductCategory');
    if (catSel && catSel.value === "__NEW_CAT__" && newCatInput && p.category) {
        newCatInput.value = p.category;
    }

    renderEditProductSizeInputs(p.sizes);
    updateProductImgPreview();
    document.getElementById('editProductModal').style.display = 'flex';
}

function saveProduct() {
    const index = parseInt(document.getElementById('editProductIndex').value, 10);
    const name = document.getElementById('editProductName').value.trim();
    const price = parseInt(document.getElementById('editProductPrice').value, 10);
    const img = document.getElementById('editProductImg').value.trim();

    let brand = document.getElementById('editProductBrand').value;
    if (brand === "__NEW_BRAND__") {
        const brandInp = document.getElementById('newBrandNameInput');
        brand = brandInp ? brandInp.value.trim() : "";
        if (!brand) return alert("Vui lòng nhập tên hãng giày mới!");
    }

    let category = document.getElementById('editProductCategory').value;
    if (category === "__NEW_CAT__") {
        const catInp = document.getElementById('newCatNameInput');
        category = catInp ? catInp.value.trim() : "";
        if (!category) return alert("Vui lòng nhập tên dòng/mục giày mới (ví dụ: Vapor 17 Elite)!");
    }

    if (!name || !price || price <= 0 || !img) {
        return alert("Vui lòng điền đầy đủ tên giày, giá bán hợp lệ và hình ảnh!");
    }

    // Tự động lưu hãng & mục giày mới lên Mega Menu nếu chưa tồn tại
    ensureCategoryRegistered(brand, category);

    const sizes = {};
    SHOE_SIZES.forEach(s => {
        const el = document.getElementById(`editSizeQty-${s}`);
        sizes[String(s)] = Math.max(0, parseInt(el ? el.value : 0, 10) || 0);
    });

    const newProductObj = { name, price, img, brand, category, sizes };

    if (index === -1) {
        allProducts.unshift(newProductObj);
    } else {
        allProducts[index] = newProductObj;
    }

    db.collection("dls_data").doc("products").set({ productList: allProducts })
        .then(() => {
            alert(index === -1 ? "Đã thêm sản phẩm mới thành công!" : "Đã cập nhật sản phẩm thành công!");
            closeModal('editProductModal');
        })
        .catch((error) => {
            alert("Lỗi khi lưu sản phẩm: " + error.message);
        });
}

function deleteProduct(index) {
    const p = allProducts[index];
    if (!p) return;
    showConfirmDialog(
        `Bạn chắc chắn muốn xóa sản phẩm "${p.name}"?`,
        () => {
            allProducts.splice(index, 1);
            db.collection("dls_data").doc("products").set({ productList: allProducts })
                .catch((error) => {
                    alert("Lỗi khi xóa sản phẩm: " + error.message);
                });
        },
        null,
        "Xóa sản phẩm",
        "Hủy"
    );
}

// --- QUẢN LÝ HÃNG GIÀY & MỤC GIÀY HIỂN THỊ TRÊN MENU ---
function openCategoryManager() {
    renderCategoryManager();
    document.getElementById('categoryMgmtModal').style.display = 'flex';
}

function renderCategoryManager() {
    const targetBrandSel = document.getElementById('catMgrTargetBrand');
    const listArea = document.getElementById('catMgrListArea');
    const brands = getOrderedBrands();

    if (targetBrandSel) {
        const prev = targetBrandSel.value;
        targetBrandSel.innerHTML = brands.map(b =>
            `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`
        ).join('');
        if (prev && shoeCategories[prev]) targetBrandSel.value = prev;
    }

    if (!listArea) return;
    listArea.innerHTML = brands.map((brand, bIdx) => {
        const safeBrand = escapeJsString(brand);
        const items = shoeCategories[brand] || [];
        const itemsHtml = items.length === 0
            ? `<span style="font-size:12px; color:#999;">Chưa có dòng giày con nào</span>`
            : items.map((it, idx) => `
                <span class="stock-chip ok" style="gap:6px; padding:4px 8px;">
                    ${escapeHtml(it.label)}
                    <button type="button" onclick="deleteModelFromManager('${safeBrand}', ${idx})"
                            style="border:none; background:none; color:#c0392b; cursor:pointer; font-weight:bold; padding:0 2px;" title="Xóa dòng này">×</button>
                </span>
            `).join('');

        return `
            <div style="border:1px solid #eee; border-radius:8px; padding:10px 12px; margin-bottom:10px; text-align:left; background:#fafafa;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px;">
                    <b style="color:var(--pink-main); font-size:13px;">${bIdx + 1}. ${escapeHtml(brand)}</b>
                    <div style="display:flex; gap:4px; align-items:center;">
                        <button type="button" class="btn-edit" style="padding:3px 7px; font-size:11px; margin:0;" onclick="moveBrandOrder('${safeBrand}', -1)" ${bIdx === 0 ? 'disabled' : ''} title="Đưa lên trước">▲</button>
                        <button type="button" class="btn-edit" style="padding:3px 7px; font-size:11px; margin:0;" onclick="moveBrandOrder('${safeBrand}', 1)" ${bIdx === brands.length - 1 ? 'disabled' : ''} title="Đưa xuống sau">▼</button>
                        <button type="button" class="btn-del" style="padding:3px 8px; font-size:11px;" onclick="deleteBrandFromManager('${safeBrand}')">Xóa hãng</button>
                    </div>
                </div>
                <div class="stock-chips">${itemsHtml}</div>
            </div>
        `;
    }).join('');
}

function moveBrandOrder(brand, delta) {
    const order = getOrderedBrands();
    const idx = order.indexOf(brand);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= order.length) return;

    [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
    brandOrder = order;
    renderMegaMenu();
    renderCategoryManager();
    syncCategoriesToFirebase();
}

function addBrandFromManager() {
    const inp = document.getElementById('catMgrNewBrandInput');
    if (!inp) return;
    const brand = inp.value.trim();
    if (!brand) return alert("Vui lòng nhập tên hãng giày muốn thêm (ví dụ: Lining, Puma)!");
    if (shoeCategories[brand]) return alert(`Hãng "${brand}" đã có sẵn trong menu!`);

    shoeCategories[brand] = [];
    if (!brandOrder.includes(brand)) brandOrder.push(brand);
    inp.value = "";
    renderMegaMenu();
    renderCategoryManager();
    syncCategoriesToFirebase();
    alert(`Đã thêm hãng "${brand}" lên thanh menu Giày Bóng Đá!`);
}

function addModelFromManager() {
    const brandSel = document.getElementById('catMgrTargetBrand');
    const inp = document.getElementById('catMgrNewModelInput');
    if (!brandSel || !inp) return;

    const brand = brandSel.value;
    const model = inp.value.trim();
    if (!brand) return alert("Vui lòng chọn hãng giày!");
    if (!model) return alert("Vui lòng nhập tên dòng/mẫu giày (ví dụ: Vapor 17 Elite)!");

    const added = ensureCategoryRegistered(brand, model);
    inp.value = "";
    renderCategoryManager();
    if (added) {
        alert(`Đã thêm mục "${model}" vào hãng "${brand}"!`);
    } else {
        alert(`Mục "${model}" đã tồn tại trong "${brand}".`);
    }
}

function deleteModelFromManager(brand, idx) {
    const item = shoeCategories[brand] && shoeCategories[brand][idx];
    if (!item) return;
    showConfirmDialog(
        `Xóa mục "${item.label}" khỏi menu "${brand}"?`,
        () => {
            shoeCategories[brand].splice(idx, 1);
            renderMegaMenu();
            renderCategoryManager();
            syncCategoriesToFirebase();
        },
        null,
        "Xóa mục",
        "Hủy"
    );
}

function deleteBrandFromManager(brand) {
    if (Object.keys(shoeCategories).length <= 1) {
        return alert("Cần giữ lại ít nhất 1 hãng giày trong hệ thống!");
    }
    showConfirmDialog(
        `Xóa hãng "${brand}" khỏi thanh menu? (Các sản phẩm thuộc hãng này vẫn được giữ nguyên trong kho)`,
        () => {
            delete shoeCategories[brand];
            brandOrder = brandOrder.filter(b => b !== brand);
            renderMegaMenu();
            renderCategoryManager();
            syncCategoriesToFirebase();
        },
        null,
        "Xóa hãng",
        "Hủy"
    );
}
