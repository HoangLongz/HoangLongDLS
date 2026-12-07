/* =========================================================
   PRODUCTS.JS - HIỂN THỊ, PHÂN TRANG, LỌC DANH MỤC & CHI TIẾT
   ========================================================= */

let detailSelectedSize = null;
let detailQuantity = 1;
let currentDetailProduct = null;

function renderMegaMenu() {
    const container = document.getElementById('megaMenuContainer');
    if (!container) return;

    const mobileHeader = `
        <div class="mega-mobile-header" onclick="showAllShoes(); closeMobileMegaMenu();">
            <span>Xem tất cả Giày Bóng Đá</span>
            <i class="fas fa-arrow-right"></i>
        </div>
    `;

    const brands = getOrderedBrands();
    container.innerHTML = mobileHeader + brands.map(brand => {
        const items = shoeCategories[brand] || [];
        const safeBrand = escapeJsString(brand);
        const listHtml = items.map(item => {
            const safeKw = escapeJsString(item.keyword);
            return `<li onclick="filterByMenu('${safeKw}')">${escapeHtml(item.label)}</li>`;
        }).join('');

        return `
            <div class="mega-col">
                <h4 onclick="filterByMenu('${safeBrand}')">${escapeHtml(brand)}</h4>
                <ul>${listHtml}</ul>
            </div>
        `;
    }).join('');
}

function closeMobileMegaMenu() {
    const menu = document.getElementById('megaMenuContainer');
    if (menu) menu.classList.remove('mobile-open');
}

function handleShoesNavClick(event) {
    if (window.innerWidth <= 768) {
        if (event) event.stopPropagation();
        const menu = document.getElementById('megaMenuContainer');
        if (menu) {
            menu.classList.toggle('mobile-open');
        }
        return;
    }
    showAllShoes();
}

document.addEventListener('click', function (e) {
    const navShoes = document.getElementById('navShoesItem');
    if (navShoes && !navShoes.contains(e.target)) {
        closeMobileMegaMenu();
    }
});

function goHome() {
    isHomePage = true;
    activeMenuFilter = null;
    closeMobileMegaMenu();
    renderMegaMenu();
    showBanner();
    document.getElementById('searchInput').value = '';
    filteredProducts = [...allProducts];
    document.getElementById('result-title').innerText = "Sản phẩm nổi bật";
    renderProducts(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showAllShoes() {
    isHomePage = false;
    activeMenuFilter = null;
    closeMobileMegaMenu();
    hideBanner();
    document.getElementById('searchInput').value = '';
    filteredProducts = [...allProducts];
    document.getElementById('result-title').innerText = "Tất cả Giày Bóng Đá";
    renderProducts(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function matchesKeywordOrCategory(product, rawQuery) {
    const query = String(rawQuery || "").trim().toLowerCase();
    if (!query) return true;
    const normalizedQuery = query.replace(/\s+/g, "");
    const nameLower = String(product.name || "").toLowerCase();
    const nameCompact = nameLower.replace(/\s+/g, "");
    const brandLower = String(product.brand || "").toLowerCase();
    const catLower = String(product.category || "").toLowerCase();
    const catCompact = catLower.replace(/\s+/g, "");

    return (
        nameLower.includes(query) ||
        nameCompact.includes(normalizedQuery) ||
        brandLower.includes(query) ||
        catLower.includes(query) ||
        catCompact.includes(normalizedQuery)
    );
}

function applyActiveProductFilter() {
    const input = document.getElementById('searchInput');
    const query = input ? input.value.trim() : "";

    if (activeMenuFilter) {
        filteredProducts = allProducts.filter(p => matchesKeywordOrCategory(p, activeMenuFilter));
    } else if (query.length > 0) {
        filteredProducts = allProducts.filter(p => matchesKeywordOrCategory(p, query));
    } else {
        filteredProducts = [...allProducts];
    }

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
    const safePage = Math.min(currentPage || 1, totalPages);
    renderProducts(safePage);
}

function filterProducts() {
    const query = document.getElementById('searchInput').value.trim();
    activeMenuFilter = null;
    if (query.length > 0) {
        isHomePage = false;
        hideBanner();
    }
    filteredProducts = allProducts.filter(p => matchesKeywordOrCategory(p, query));
    renderProducts(1);
    document.getElementById('result-title').innerText = query ? `Kết quả cho: "${query}"` : "Sản phẩm nổi bật";
}

function filterByMenu(keyword) {
    isHomePage = false;
    activeMenuFilter = keyword;
    closeMobileMegaMenu();
    hideBanner();
    document.getElementById('searchInput').value = keyword;
    filteredProducts = allProducts.filter(p => matchesKeywordOrCategory(p, keyword));
    renderProducts(1);
    document.getElementById('result-title').innerText = `Danh mục: "${keyword}"`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderProducts(page = 1) {
    currentPage = page;
    const grid = document.getElementById('productGrid');
    const paginationDiv = document.getElementById('pagination');
    const seeAllDiv = document.getElementById('seeAllContainer');
    let pageItems = [];

    if (isHomePage) {
        pageItems = filteredProducts.slice(0, itemsPerPage);
        paginationDiv.style.display = 'none';
        seeAllDiv.style.display = (filteredProducts.length >= itemsPerPage) ? 'flex' : 'none';
    } else {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        pageItems = filteredProducts.slice(start, end);
        seeAllDiv.style.display = 'none';
        renderPagination();
    }

    if (pageItems.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1 / -1; text-align:center; color:#888; padding:40px 0;">Không tìm thấy mẫu giày phù hợp.</p>`;
        return;
    }

    grid.innerHTML = pageItems.map(p => {
        const safeName = escapeJsString(p.name);
        const totalStock = getProductTotalStock(p);
        const stockBadge = totalStock <= 0 ? `<span class="product-stock-tag">Hết hàng</span>` : "";

        return `
            <div class="product-card" onclick="openProductDetail('${safeName}')" style="cursor: pointer;">
                ${stockBadge}
                <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}">
                <h4>${escapeHtml(p.name)}</h4>
                <div class="product-card-category">${escapeHtml(p.brand)} · ${escapeHtml(p.category)}</div>
                <p class="price">${Number(p.price).toLocaleString()}đ</p>
                <button class="btn-buy" ${totalStock <= 0 ? 'disabled' : ''} onclick="event.stopPropagation(); openSizePopup('${safeName}', ${p.price})">
                    ${totalStock <= 0 ? 'TẠM HẾT HÀNG' : 'THÊM VÀO GIỎ'}
                </button>
            </div>
        `;
    }).join('');
}

function renderPagination() {
    const paginationDiv = document.getElementById('pagination');
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    if (totalPages <= 1) {
        paginationDiv.style.display = 'none';
        return;
    }
    paginationDiv.style.display = 'flex';
    let html = `<button class="page-btn" onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>Trước</button>`;
    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    }
    html += `<button class="page-btn" onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>Sau</button>`;
    paginationDiv.innerHTML = html;
}

function changePage(page) {
    renderProducts(page);
    document.getElementById('result-title').scrollIntoView({ behavior: 'smooth' });
}

function showSizeGuide() {
    closeMobileMegaMenu();
    document.getElementById('sizeGuideModal').style.display = 'flex';
}

function showInfo() {
    closeMobileMegaMenu();
    document.getElementById('infoModal').style.display = 'flex';
}

// --- CHI TIẾT SẢN PHẨM ---
function openProductDetail(name) {
    const p = allProducts.find(item => item.name === name);
    if (!p) return;

    currentDetailProduct = p;
    detailSelectedSize = null;
    detailQuantity = 1;

    document.getElementById('detailProductName').innerText = p.name;
    document.getElementById('detailProductPrice').innerText = Number(p.price).toLocaleString() + "đ";
    document.getElementById('detailProductImg').src = p.img;
    document.getElementById('detailQty').innerText = detailQuantity;

    const catEl = document.getElementById('detailProductCategory');
    if (catEl) {
        catEl.innerText = `${p.brand} · ${p.category}`;
    }

    const sizeContainer = document.getElementById('detailSizeSelection');
    let sizeHtml = '';
    SHOE_SIZES.forEach(i => {
        const stock = getSizeStock(p, i);
        const isOut = stock <= 0;
        sizeHtml += `
            <div class="detail-size-node ${isOut ? 'out-of-stock' : ''}" id="detailSize-${i}"
                 ${isOut ? 'aria-disabled="true" title="Hết size này"' : `onclick="selectDetailSize(${i})"`}>
                ${i}
            </div>
        `;
    });
    sizeContainer.innerHTML = sizeHtml;

    document.getElementById('productDetailModal').style.display = 'flex';
}

function selectDetailSize(size) {
    if (!currentDetailProduct) return;
    const stock = getSizeStock(currentDetailProduct, size);
    if (stock <= 0) return;

    detailSelectedSize = size;
    SHOE_SIZES.forEach(i => {
        const node = document.getElementById(`detailSize-${i}`);
        if (node) node.classList.remove('selected');
    });
    const selectedNode = document.getElementById(`detailSize-${size}`);
    if (selectedNode) selectedNode.classList.add('selected');

    if (detailQuantity > stock) {
        detailQuantity = stock;
        document.getElementById('detailQty').innerText = detailQuantity;
    }
}

function changeDetailQty(delta) {
    if (!currentDetailProduct) return;
    const nextQty = detailQuantity + delta;
    if (nextQty < 1) return;

    if (detailSelectedSize) {
        const maxStock = getSizeStock(currentDetailProduct, detailSelectedSize);
        if (nextQty > maxStock) {
            alert(`Size ${detailSelectedSize} hiện không đủ số lượng bạn chọn!`);
            return;
        }
    }
    detailQuantity = nextQty;
    document.getElementById('detailQty').innerText = detailQuantity;
}

function buyNowAction() {
    if (!detailSelectedSize) {
        alert("Vui lòng chọn size trước khi mua!");
        return;
    }
    if (!currentDetailProduct) return;

    const avail = getSizeStock(currentDetailProduct, detailSelectedSize);
    const existingItem = cart.find(item => item.name === currentDetailProduct.name && item.size === detailSelectedSize);
    const currentInCart = existingItem ? existingItem.quantity : 0;

    if (currentInCart + detailQuantity > avail) {
        alert(`Size ${detailSelectedSize} hiện không đủ số lượng trong kho!`);
        return;
    }

    if (existingItem) {
        existingItem.quantity += detailQuantity;
    } else {
        cart.push({
            name: currentDetailProduct.name,
            price: currentDetailProduct.price,
            size: detailSelectedSize,
            quantity: detailQuantity,
            id: Date.now()
        });
    }

    updateCartUI();
    closeModal('productDetailModal');

    if (typeof openCheckout === 'function') {
        openCheckout();
    } else if (document.getElementById('checkoutModal')) {
        document.getElementById('checkoutModal').style.display = 'flex';
    }
}
