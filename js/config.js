/* =========================================================
   CONFIG.JS - CẤU HÌNH FIREBASE, EMAILJS, DANH MỤC & TRẠNG THÁI
   ========================================================= */

(function () {
    if (typeof emailjs !== "undefined") {
        emailjs.init("lKdSYzQb7LoXCmxCd");
    }
})();

// Thước đo chuẩn Email và Số điện thoại
const emailPattern = /^[^\s@]+@[^\s@]+\.com$/;
const phonePattern = /^(03|05|07|08|09|02)[0-9]{8}$/;

// --- CẤU HÌNH FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyCENQrOVNwirsGrZz-JXxXiUTbNTWBBtOU",
    authDomain: "hoanglong-dls-e9f38.firebaseapp.com",
    projectId: "hoanglong-dls-e9f38",
    storageBucket: "hoanglong-dls-e9f38.firebasestorage.app",
    messagingSenderId: "181944610474",
    appId: "1:181944610474:web:366a810495e0b6de81ead3"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// --- HẰNG SỐ HỆ THỐNG ---
const ADMIN_EMAIL = "longdragonn005@gmail.com";
const SHOE_SIZES = [38, 39, 40, 41, 42, 43, 44];
const DEFAULT_SIZE_STOCK = 10;
const LOW_STOCK_THRESHOLD = 3;

// Danh mục giày mặc định đồng bộ với thanh Mega Menu (có thể thêm hãng & dòng giày mới từ Admin)
const DEFAULT_SHOE_CATEGORIES = {
    "Nike Mercurial": [
        { label: "Nike Mercurial Vic 6", keyword: "Vic 6" },
        { label: "Nike Mercurial Vapor 13", keyword: "Vapor 13" },
        { label: "Nike Mercurial Vapor 14", keyword: "Vapor 14" },
        { label: "Nike Mercurial Vapor 15", keyword: "Vapor 15" },
        { label: "Nike Mercurial Vapor 16", keyword: "Vapor 16" }
    ],
    "Nike Tiempo": [
        { label: "Nike Tiempo 10", keyword: "Tiempo 10" },
        { label: "Nike Tiempo 9", keyword: "Tiempo 9" },
        { label: "Nike Tiempo 8", keyword: "Tiempo 8" }
    ],
    "Nike PhanTom": [
        { label: "Nike PhanTom GX2", keyword: "PhanTom GX2" },
        { label: "Nike PhanTom 6", keyword: "PhanTom 6" }
    ],
    "Adidas": [
        { label: "Adidas F50", keyword: "F50" },
        { label: "Adidas X Crazyfast", keyword: "Crazyfast" },
        { label: "Adidas Speedportal", keyword: "Speedportal" },
        { label: "Adidas Predator", keyword: "Predator" },
        { label: "Adidas X 19.1", keyword: "X 19.1" }
    ],
    "Mizuno": [
        { label: "Mizuno Neo", keyword: "Neo" },
        { label: "Mizuno Sala", keyword: "Sala" },
        { label: "Mizuno Alpha", keyword: "Alpha" }
    ],
    "Hãng VN": [
        { label: "KAMITO", keyword: "Kamito" },
        { label: "Winbro", keyword: "Winbro" },
        { label: "Wika", keyword: "Wika" },
        { label: "Đinh Lực Soccer", keyword: "Đinh Lực" }
    ]
};

// Danh sách ảnh có sẵn trong thư mục pic/ để chọn nhanh khi thêm sản phẩm
const PIC_IMAGES = [
    "pic/xanhcobanelite.jpg",
    "pic/camvachxanhaca.jpg",
    "pic/tiempo10bac.jpg",
    "pic/phantomgx2.jpg",
    "pic/f50yamal.jpg",
    "pic/vndior.jpg",
    "pic/x19.1.jpg",
    "pic/mizunoneo4.jpg",
    "pic/viniacav2.jpg",
    "pic/winbrof50cam.jpg",
    "pic/vndovp.jpg",
    "pic/vp16dior.jpg",
    "pic/acatimv2.jpg",
    "pic/vic6do.jpg",
    "pic/phantom6do.jpg",
    "pic/bape.jpg",
    "pic/f50trang.jpg",
    "pic/f50leaguetrangdo.jpg",
    "pic/mizunoneo4dovachhong.jpg",
    "pic/vapor14proxanheuro.jpg",
    "pic/winbrovp16xanh.jpg",
    "pic/vp16vnxanhngoc.jpg"
];

// Quy trình trạng thái đơn hàng thực tế
const ORDER_STATUS_STEPS = [
    {
        key: "Đang chờ xác nhận",
        shortLabel: "Đặt hàng",
        icon: "fa-clipboard-list",
        description: "Đơn hàng đã được ghi nhận, đang chờ cửa hàng xác nhận."
    },
    {
        key: "Đã xác nhận",
        shortLabel: "Đã xác nhận",
        icon: "fa-circle-check",
        description: "Hoàng Long ĐLS đã xác nhận đơn hàng và chuẩn bị xuất kho."
    },
    {
        key: "Đang đóng gói hàng",
        shortLabel: "Đóng gói",
        icon: "fa-box-open",
        description: "Kho đang kiểm tra đúng mẫu giày, đúng size và đóng hộp cẩn thận."
    },
    {
        key: "Đang vận chuyển",
        shortLabel: "Vận chuyển",
        icon: "fa-truck-fast",
        description: "Đơn hàng đã rời kho và đang trên đường trung chuyển."
    },
    {
        key: "Đang giao hàng",
        shortLabel: "Đang giao",
        icon: "fa-motorcycle",
        description: "Shipper đang trên đường giao hàng đến bạn. Vui lòng chú ý điện thoại!"
    },
    {
        key: "Giao hàng thành công",
        shortLabel: "Hoàn tất",
        icon: "fa-star",
        description: "Đơn hàng đã giao thành công. Cảm ơn bạn đã ủng hộ Hoàng Long ĐLS!"
    }
];

const ORDER_CANCELLED_STATUS = "Đã hủy";
const REVENUE_COUNTED_STATUSES = [
    "Đã xác nhận",
    "Đang đóng gói hàng",
    "Đang vận chuyển",
    "Đang giao hàng",
    "Giao hàng thành công"
];
