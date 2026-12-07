/* =========================================================
   DATA.JS - DỮ LIỆU GỐC & ĐỒNG BỘ REAL-TIME VỚI FIREBASE
   ========================================================= */

const initialProducts = [
    { name: "Nike Mercurial Vapor 16 Elite Xanh Coban", price: 790000, img: "pic/xanhcobanelite.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Nike Mercurial Vapor 16 Academy Cam Vạch Xanh Biển", price: 530000, img: "pic/camvachxanhaca.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Nike Tiempo 10 Pro Bạc Vạch Đen", price: 680000, img: "pic/tiempo10bac.jpg", brand: "Nike Tiempo", category: "Tiempo 10" },
    { name: "Nike Phantom GX 2 Elite Trắng Vạch Xanh Hồng", price: 750000, img: "pic/phantomgx2.jpg", brand: "Nike PhanTom", category: "PhanTom GX2" },
    { name: "Adidas F50 Elite Lamine Yamal Hồng Nhạt", price: 700000, img: "pic/f50yamal.jpg", brand: "Adidas", category: "F50" },
    { name: "Vapor 16 Elite VN Trắng Vạch Dior", price: 390000, img: "pic/vndior.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Adidas X 19.1 Hồng Neon", price: 560000, img: "pic/x19.1.jpg", brand: "Adidas", category: "X 19.1" },
    { name: "Mizuno Neo 4 Bạc", price: 450000, img: "pic/mizunoneo4.jpg", brand: "Mizuno", category: "Neo" },
    { name: "Nike Mercurial Vapor 16 Academy V2 ViniJR Hồng", price: 430000, img: "pic/viniacav2.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Winbro F50 Pro Cam Xanh", price: 290000, img: "pic/winbrof50cam.jpg", brand: "Hãng VN", category: "Winbro" },
    { name: "Vapor 16 Elite VN Đỏ Vạch Trắng Đen", price: 390000, img: "pic/vndovp.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Nike Mercurial Vapor 16 Elite Dior", price: 790000, img: "pic/vp16dior.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Nike Mercurial Vapor 16 Academy V2 Tím khoai môn", price: 430000, img: "pic/acatimv2.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Nike Mercurial Vic 6 Đỏ Vạch Đen", price: 430000, img: "pic/vic6do.jpg", brand: "Nike Mercurial", category: "Vic 6" },
    { name: "Nike Phantom 6 Pro Đỏ Xám", price: 660000, img: "pic/phantom6do.jpg", brand: "Nike PhanTom", category: "PhanTom 6" },
    { name: "Adidas F50 Elite BAPE Xanh Hồng", price: 850000, img: "pic/bape.jpg", brand: "Adidas", category: "F50" },
    { name: "Adidas F50 Elite Trắng Vạch Đỏ Xanh", price: 720000, img: "pic/f50trang.jpg", brand: "Adidas", category: "F50" },
    { name: "Adidas F50 Elite Laceless Trắng Đỏ", price: 680000, img: "pic/f50leaguetrangdo.jpg", brand: "Adidas", category: "F50" },
    { name: "Mizuno Neo 4 Pro Đỏ Vạch Hồng", price: 740000, img: "pic/mizunoneo4dovachhong.jpg", brand: "Mizuno", category: "Neo" },
    { name: "Nike Mercurial Vapor 14 Pro Euro Xanh Ngọc", price: 650000, img: "pic/vapor14proxanheuro.jpg", brand: "Nike Mercurial", category: "Vapor 14" },
    { name: "Winbro Mercurial Vapor 16 Pro Xanh Lá", price: 290000, img: "pic/winbrovp16xanh.jpg", brand: "Hãng VN", category: "Winbro" },
    { name: "Vapor 16 Elite VN Xanh Ngọc Đế Xanh Ngọc", price: 280000, img: "pic/vp16vnxanhngoc.jpg", brand: "Nike Mercurial", category: "Vapor 16" },
    { name: "Nike Mercurial Vapor 15 Academy Trắng", price: 430000, img: "pic/aca15trang.jpg", brand: "Nike Mercurial", category: "Vapor 15" },
    { name: "Adidas Predator Edge.3", price: 590000, img: "pic/predator.jpg", brand: "Adidas", category: "Predator" },
    { name: "Mizuno Morelia Neo 3", price: 420000, img: "pic/mizuno3.jpg", brand: "Mizuno", category: "Neo" },
    { name: "Nike Mercurial Vapor 16 Elite Gray", price: 790000, img: "pic/gray.jpg", brand: "Nike Mercurial", category: "Vapor 16" }
].map(p => normalizeProduct(p));

// --- TRẠNG THÁI TOÀN CỤC ---
let allProducts = [];
let allOrders = [];
let allUsers = [];
let shoeCategories = cloneCategories(DEFAULT_SHOE_CATEGORIES);
let brandOrder = Object.keys(DEFAULT_SHOE_CATEGORIES);

function computeBrandOrder(categoriesObj, savedOrder) {
    const keys = Object.keys(categoriesObj || {});
    const defaultKeys = Object.keys(DEFAULT_SHOE_CATEGORIES);
    const result = [];

    if (Array.isArray(savedOrder) && savedOrder.length > 0) {
        savedOrder.forEach(b => {
            if (keys.includes(b) && !result.includes(b)) result.push(b);
        });
    } else {
        defaultKeys.forEach(b => {
            if (keys.includes(b) && !result.includes(b)) result.push(b);
        });
    }

    keys.filter(b => !result.includes(b))
        .sort((a, b) => a.localeCompare(b, 'vi'))
        .forEach(b => result.push(b));

    return result;
}

function getOrderedBrands() {
    brandOrder = computeBrandOrder(shoeCategories, brandOrder);
    return brandOrder;
}

let cart = [];
let tempItem = null;
let currentPage = 1;
const itemsPerPage = 30; // 5 hàng x 6 sản phẩm trên máy tính
let filteredProducts = [];
let isHomePage = true;
let activeMenuFilter = null;

// --- LẮNG NGHE DỮ LIỆU DANH MỤC HÃNG & MỤC GIÀY (REAL-TIME) ---
db.collection("dls_data").doc("categories").onSnapshot((doc) => {
    if (doc.exists && doc.data().categoryMap) {
        shoeCategories = normalizeCategories(doc.data().categoryMap);
        const rawOrder = doc.data().brandOrder;
        brandOrder = computeBrandOrder(shoeCategories, rawOrder);

        // Nếu dữ liệu cũ chưa lưu mảng brandOrder thì lưu cố định luôn 1 lần
        if (!Array.isArray(rawOrder) || rawOrder.length !== brandOrder.length) {
            db.collection("dls_data").doc("categories").set({
                categoryMap: shoeCategories,
                brandOrder: brandOrder
            });
        }
    } else {
        shoeCategories = cloneCategories(DEFAULT_SHOE_CATEGORIES);
        brandOrder = Object.keys(DEFAULT_SHOE_CATEGORIES);
        db.collection("dls_data").doc("categories").set({
            categoryMap: shoeCategories,
            brandOrder: brandOrder
        });
    }

    if (typeof renderMegaMenu === "function") renderMegaMenu();

    const adminProductArea = document.getElementById('adminProductArea');
    if (adminProductArea && adminProductArea.style.display === 'block' && typeof renderAdminProducts === "function") {
        renderAdminProducts();
    }
    const adminWarehouseArea = document.getElementById('adminWarehouseArea');
    if (adminWarehouseArea && adminWarehouseArea.style.display === 'block' && typeof renderAdminWarehouse === "function") {
        renderAdminWarehouse();
    }
    const catModal = document.getElementById('categoryMgmtModal');
    if (catModal && catModal.style.display === 'flex' && typeof renderCategoryManager === "function") {
        renderCategoryManager();
    }
});

// --- LẮNG NGHE DỮ LIỆU SẢN PHẨM (REAL-TIME) ---
db.collection("dls_data").doc("products").onSnapshot((doc) => {
    if (doc.exists) {
        const rawList = doc.data().productList || [];
        allProducts = rawList.map(normalizeProduct);
    } else {
        allProducts = initialProducts.map(normalizeProduct);
        db.collection("dls_data").doc("products").set({ productList: allProducts });
    }

    // Giữ nguyên bộ lọc hiện tại nếu người dùng đang tìm kiếm hoặc lọc theo menu
    if (typeof applyActiveProductFilter === "function") {
        applyActiveProductFilter();
    } else {
        filteredProducts = [...allProducts];
        if (typeof renderProducts === "function") renderProducts(currentPage || 1);
    }

    const adminProductArea = document.getElementById('adminProductArea');
    if (adminProductArea && adminProductArea.style.display === 'block' && typeof renderAdminProducts === "function") {
        renderAdminProducts();
    }

    const adminWarehouseArea = document.getElementById('adminWarehouseArea');
    if (adminWarehouseArea && adminWarehouseArea.style.display === 'block' && typeof renderAdminWarehouse === "function") {
        renderAdminWarehouse();
    }
});

// --- LẮNG NGHE DỮ LIỆU ĐƠN HÀNG (REAL-TIME) ---
db.collection("dls_data").doc("orders").onSnapshot((doc) => {
    if (doc.exists) {
        allOrders = doc.data().orderList || [];
    } else {
        allOrders = [];
        db.collection("dls_data").doc("orders").set({ orderList: allOrders });
    }

    const adminOrderArea = document.getElementById('adminOrderArea');
    if (adminOrderArea && adminOrderArea.style.display === 'block' && typeof renderAdminOrders === "function") {
        renderAdminOrders();
    }

    const adminRevenueArea = document.getElementById('adminRevenueArea');
    if (adminRevenueArea && adminRevenueArea.style.display === 'block' && typeof renderAdminRevenue === "function") {
        renderAdminRevenue();
    }

    // Cập nhật tiến trình đơn hàng theo thời gian thực nếu khách đang mở cửa sổ theo dõi
    const trackingModal = document.getElementById('orderTrackingModal');
    if (trackingModal && trackingModal.style.display === 'flex' && typeof renderOrderTracking === "function") {
        renderOrderTracking();
    }
});

// --- LẮNG NGHE DỮ LIỆU KHÁCH HÀNG (REAL-TIME) ---
db.collection("dls_data").doc("users").onSnapshot((doc) => {
    if (doc.exists) {
        allUsers = doc.data().userList || [];
    } else {
        allUsers = [];
        db.collection("dls_data").doc("users").set({ userList: allUsers });
    }

    const adminUserArea = document.getElementById('adminUserArea');
    if (adminUserArea && adminUserArea.style.display === 'block' && typeof renderAdminUsers === "function") {
        renderAdminUsers();
    }
});
