

function openSizePopup(name, price) {
    tempItem = { name, price };
    document.getElementById('sizeProductName').innerText = name;

    const product = allProducts.find(item => item.name === name);
    const container = document.getElementById('sizeSelectionContainer');
    let nodesHtml = '';

    SHOE_SIZES.forEach(i => {
        const stock = product ? getSizeStock(product, i) : DEFAULT_SIZE_STOCK;
        const isOut = stock <= 0;
        nodesHtml += `
            <div class="size-node ${isOut ? 'out-of-stock' : ''}"
                 ${isOut ? 'aria-disabled="true" title="Hết size này"' : `onclick="confirmAddToCart(${i})"`}>
                ${i}
            </div>
        `;
    });
    container.innerHTML = nodesHtml;

    document.getElementById('sizeModal').style.display = 'flex';
}

function confirmAddToCart(size) {
    if (!tempItem) return;
    const product = allProducts.find(item => item.name === tempItem.name);
    const avail = product ? getSizeStock(product, size) : DEFAULT_SIZE_STOCK;

    const existingItem = cart.find(item => item.name === tempItem.name && item.size === size);
    const currentQty = existingItem ? existingItem.quantity : 0;

    if (currentQty + 1 > avail) {
        alert(`Size ${size} của mẫu này hiện không đủ số lượng trong kho!`);
        return;
    }

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...tempItem, size, quantity: 1, id: Date.now() });
    }
    updateCartUI();
    closeModal('sizeModal');
    alert(`Đã thêm ${tempItem.name} (Size ${size}) vào giỏ!`);
}

function updateCartUI() {
    const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
    document.getElementById('cartNum').innerText = totalQty;
    const list = document.getElementById('cartItems');
    const totalText = document.getElementById('cartTotal');
    let sum = 0;

    if (cart.length === 0) {
        list.innerHTML = `<p style="color:#888; padding:15px 0;">Giỏ hàng của bạn đang trống.</p>`;
        totalText.innerText = "Tổng cộng: 0đ";
        return;
    }

    list.innerHTML = cart.map(item => {
        const itemTotal = item.price * item.quantity;
        sum += itemTotal;
        return `
            <div class="cart-item">
                <div style="text-align:left; flex: 1;">
                    <b style="font-size: 14px;">${escapeHtml(item.name)}</b><br>
                    <small>Size: ${item.size} | ${Number(item.price).toLocaleString()}đ</small>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <button onclick="changeQty(${item.id}, -1)" style="width:25px; cursor:pointer;">-</button>
                    <span style="font-weight:bold; min-width:20px; text-align:center;">${item.quantity}</span>
                    <button onclick="changeQty(${item.id}, 1)" style="width:25px; cursor:pointer;">+</button>
                    <button class="btn-delete" onclick="removeItem(${item.id})"><i class="fas fa-trash"></i></button>
                </div>
            </div>`;
    }).join('');
    totalText.innerText = "Tổng cộng: " + sum.toLocaleString() + "đ";
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    if (delta > 0) {
        const product = allProducts.find(p => p.name === item.name);
        const avail = product ? getSizeStock(product, item.size) : DEFAULT_SIZE_STOCK;
        if (item.quantity + delta > avail) {
            alert(`Size ${item.size} của ${item.name} hiện không đủ số lượng trong kho!`);
            return;
        }
    }

    item.quantity += delta;
    if (item.quantity < 1) {
        removeItem(id);
    } else {
        updateCartUI();
    }
}

function removeItem(id) {
    cart = cart.filter(item => item.id !== id);
    updateCartUI();
}

function showCart() {
    updateCartUI();
    document.getElementById('cartModal').style.display = 'flex';
}

function openCheckout() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) {
        alert("Vui lòng đăng nhập để hệ thống xác nhận đơn hàng của bạn!");
        closeModal('cartModal');
        openAuthModal();
        return;
    }
    if (cart.length === 0) {
        alert("Giỏ hàng của bạn đang trống!");
        return;
    }
    closeModal('cartModal');
    if (document.getElementById('cusName')) document.getElementById('cusName').value = session.name || "";
    if (document.getElementById('cusPhone')) document.getElementById('cusPhone').value = session.phone || "";
    if (document.getElementById('cusEmail')) document.getElementById('cusEmail').value = session.email || "";
    if (document.getElementById('cusAddress')) document.getElementById('cusAddress').value = session.address || "";

    let summaryHtml = "<b>Chi tiết đơn hàng:</b><br>";
    let total = 0;
    cart.forEach(item => {
        const subTotal = item.price * item.quantity;
        summaryHtml += `- ${escapeHtml(item.name)} (Size ${item.size}) x${item.quantity}: ${subTotal.toLocaleString()}đ<br>`;
        total += subTotal;
    });
    summaryHtml += `<br><b>Tổng thanh toán: ${total.toLocaleString()}đ</b>`;
    document.getElementById('orderSummary').innerHTML = summaryHtml;

    if (document.querySelector('input[name="paymentMethod"][value="COD"]')) {
        document.querySelector('input[name="paymentMethod"][value="COD"]').checked = true;
        toggleQR(false);
    }
    const confirmTransfer = document.getElementById('confirmTransfer');
    if (confirmTransfer) confirmTransfer.checked = false;

    document.getElementById('checkoutModal').style.display = 'flex';
}

function toggleQR(show) {
    const qrArea = document.getElementById('qrArea');
    if (show) {
        const phone = document.getElementById('cusPhone').value.trim() || "KH";
        const name = document.getElementById('cusName').value.trim() || "DLS";
        let total = 0;
        cart.forEach(item => total += (item.price * item.quantity));

        const MY_BANK_ID = "MB";
        const MY_ACCOUNT_NO = "02311005231120";
        const MY_ACCOUNT_NAME = "VU HOANG LONGLONG";
        const description = encodeURIComponent(`DH ${name} ${phone}`);

        const qrUrl = `https://img.vietqr.io/image/${MY_BANK_ID}-${MY_ACCOUNT_NO}-compact.jpg?amount=${total}&addInfo=${description}&accountName=${encodeURIComponent(MY_ACCOUNT_NAME)}`;

        document.getElementById('mbQrImg').src = qrUrl;
        document.getElementById('qrNote').innerText = `DH ${name} ${phone}`;
        qrArea.style.display = 'block';
    } else {
        qrArea.style.display = 'none';
    }
}

function sendOrder() {
    const name = document.getElementById('cusName').value.trim();
    const phone = document.getElementById('cusPhone').value.trim();
    const email = document.getElementById('cusEmail').value.trim();
    const address = document.getElementById('cusAddress').value.trim();

    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) {
        alert("Vui lòng đăng nhập để đặt hàng và theo dõi đơn!");
        return;
    }

    if (cart.length === 0) {
        alert("Giỏ hàng đang trống!");
        return;
    }

    const payMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    if (payMethod === "QR") {
        const isConfirmed = document.getElementById('confirmTransfer').checked;
        if (!isConfirmed) {
            alert("Vui lòng thực hiện chuyển khoản và tích xác nhận 'Tôi đã chuyển khoản thành công' trước khi đặt hàng!");
            return;
        }
    }

    const payText = payMethod === "COD" ? "Thanh toán khi nhận hàng" : "Chuyển khoản QR";

    if (!name || !phone || !email || !address) {
        alert("Vui lòng nhập đầy đủ thông tin giao hàng!");
        return;
    }

    if (!phonePattern.test(phone)) {
        alert("Số điện thoại không hợp lệ!");
        return;
    }

    if (!emailPattern.test(email)) {
        alert("Địa chỉ email không hợp lệ!");
        return;
    }

    // Kiểm tra tồn kho từng size trước khi trừ kho và tạo đơn
    for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const prod = allProducts.find(p => p.name === item.name);
        if (prod) {
            const avail = getSizeStock(prod, item.size);
            if (item.quantity > avail) {
                alert(`Sản phẩm "${item.name}" (Size ${item.size}) hiện chỉ còn ${avail} đôi trong kho. Vui lòng điều chỉnh lại số lượng!`);
                return;
            }
        }
    }

    let orderDetails = "";
    let total = 0;
    const orderItems = [];
    cart.forEach(item => {
        orderDetails += `${item.name} (Size: ${item.size}) x${item.quantity}\n`;
        total += item.price * item.quantity;
        orderItems.push({
            name: item.name,
            price: item.price,
            size: item.size,
            quantity: item.quantity
        });
    });

    const now = new Date();
    const nowStr = now.toLocaleString('vi-VN');
    const orderId = generateOrderId();

    const templateParams = {
        cus_name: name,
        cus_phone: phone,
        cus_email: email,
        cus_address: address,
        order_details: orderDetails,
        total_price: total.toLocaleString() + "đ"
    };

    const newOrder = {
        orderId: orderId,
        userEmail: session.email,
        customerName: name,
        customerPhone: phone,
        customerAddress: address,
        paymentMethod: payMethod,
        date: nowStr,
        createdAt: now.getTime(),
        isoDate: getDateKey(now),
        items: orderItems,
        details: orderDetails,
        total: total.toLocaleString() + "đ",
        totalNumeric: total,
        status: "Đang chờ xác nhận",
        trackingCode: "",
        trackingHistory: [
            {
                status: "Đang chờ xác nhận",
                time: nowStr,
                note: "Khách hàng đã đặt đơn thành công (" + payText + ")."
            }
        ]
    };

    // Trừ số lượng tồn kho theo từng size của sản phẩm đã đặt
    let stockChanged = false;
    orderItems.forEach(item => {
        const prodIdx = allProducts.findIndex(p => p.name === item.name);
        if (prodIdx !== -1) {
            const sizes = { ...allProducts[prodIdx].sizes };
            const sizeKey = String(item.size);
            const cur = parseInt(sizes[sizeKey], 10) || 0;
            sizes[sizeKey] = Math.max(0, cur - item.quantity);
            allProducts[prodIdx] = { ...allProducts[prodIdx], sizes };
            stockChanged = true;
        }
    });

    if (stockChanged) {
        db.collection("dls_data").doc("products").set({ productList: allProducts })
            .catch(err => console.error("Lỗi cập nhật tồn kho:", err));
    }

    allOrders.push(newOrder);
    db.collection("dls_data").doc("orders").set({ orderList: allOrders })
        .catch(error => console.error("Lỗi khi lưu đơn hàng:", error));

    emailjs.send("service_mhj8uh9", "template_va8nehf", templateParams)
        .then(function () {
            alert("Đặt hàng thành công! Thông tin đơn hàng đã được gửi về email của bạn. Phương thức: " + payText);
            cart = [];
            updateCartUI();
            closeModal('checkoutModal');
        }, function () {
            alert("Đơn hàng đã được ghi nhận trên hệ thống (" + orderId + ")! Phương thức: " + payText);
            cart = [];
            updateCartUI();
            closeModal('checkoutModal');
        });
}
