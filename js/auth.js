
let systemOTP = null;
let pendingUser = null;

function openAuthModal() {
    document.getElementById('authModal').style.display = 'flex';
    injectForgotPassword();
}

function switchAuth(type) {
    const isLogin = type === 'login';
    document.getElementById('loginForm').style.display = isLogin ? 'block' : 'none';
    document.getElementById('registerForm').style.display = isLogin ? 'none' : 'block';
    document.getElementById('tabLogin').classList.toggle('active', isLogin);
    document.getElementById('tabRegister').classList.toggle('active', !isLogin);
}

function toggleUserMenu(e) {
    e.stopPropagation();
    const menu = document.getElementById('userDropdown');
    menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
}

window.addEventListener('click', function () {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.style.display = 'none';
});

function handleLogout() {
    showConfirmDialog(
        "Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?",
        () => {
            localStorage.removeItem('dls_session');
            location.reload();
        },
        null,
        "Đăng xuất",
        "Ở lại"
    );
}

function showAccountMgmt() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) return;

    const latestUser = allUsers.find(u => u.email === session.email) || session;
    const isAdmin = latestUser.email === ADMIN_EMAIL;

    document.getElementById('displayAccEmail').innerText = latestUser.email || "";
    const roleBadge = document.getElementById('accRoleBadge');
    if (roleBadge) {
        roleBadge.innerText = isAdmin ? "Quản trị viên (Admin)" : "Khách hàng";
        roleBadge.className = "badge-pill " + (isAdmin ? "badge-pink" : "badge-blue");
    }

    document.getElementById('accEditName').value = latestUser.name || "";
    document.getElementById('accEditPhone').value = latestUser.phone || "";
    document.getElementById('accEditAddress').value = latestUser.address || "";
    document.getElementById('oldPass').value = "";
    document.getElementById('newPass').value = "";
    document.getElementById('confirmNewPass').value = "";

    document.getElementById('accountMgmtModal').style.display = 'flex';
}

function updateAccount() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (!session) return;

    const newName = document.getElementById('accEditName').value.trim();
    const newPhone = document.getElementById('accEditPhone').value.trim();
    const newAddress = document.getElementById('accEditAddress').value.trim();
    const oldPassInput = document.getElementById('oldPass').value;
    const newPassInput = document.getElementById('newPass').value;
    const confirmNewPass = document.getElementById('confirmNewPass').value;

    if (!newName) {
        alert("Vui lòng nhập họ tên / tên hiển thị!");
        return;
    }

    if (newPhone && !phonePattern.test(newPhone)) {
        alert("Số điện thoại không hợp lệ (phải gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc 02)!");
        return;
    }

    if (allUsers.find(u => u.name === newName && u.email !== session.email)) {
        alert("Tên người dùng này đã được sử dụng bởi tài khoản khác!");
        return;
    }

    const wantsPasswordChange = Boolean(oldPassInput || newPassInput || confirmNewPass);
    let updatedPass = session.pass;

    if (wantsPasswordChange) {
        if (oldPassInput !== session.pass) {
            alert("Mật khẩu cũ không chính xác!");
            return;
        }
        if (!newPassInput.trim()) {
            alert("Vui lòng nhập mật khẩu mới!");
            return;
        }
        if (newPassInput !== confirmNewPass) {
            alert("Mật khẩu mới và xác nhận mật khẩu không khớp!");
            return;
        }
        updatedPass = newPassInput;
    }

    const userIndex = allUsers.findIndex(u => u.email === session.email);
    const updatedUser = {
        ...(userIndex !== -1 ? allUsers[userIndex] : session),
        name: newName,
        email: session.email,
        phone: newPhone,
        address: newAddress,
        pass: updatedPass
    };

    if (userIndex !== -1) {
        allUsers[userIndex] = updatedUser;
    } else {
        allUsers.push(updatedUser);
    }

    db.collection("dls_data").doc("users").set({ userList: allUsers })
        .then(() => {
            localStorage.setItem('dls_session', JSON.stringify(updatedUser));
            checkLoginStatus();
            alert("Cập nhật thông tin cá nhân thành công!");
            document.getElementById('oldPass').value = "";
            document.getElementById('newPass').value = "";
            document.getElementById('confirmNewPass').value = "";
            closeModal('accountMgmtModal');
        })
        .catch(err => alert("Lỗi khi lưu thông tin: " + err.message));
}

function registerAction() {
    const user = document.getElementById('regUser').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;

    if (!user || !email || !pass) return alert("Vui lòng điền đủ thông tin đăng ký!");

    if (!emailPattern.test(email)) {
        alert("Email phải đúng định dạng và có đuôi .com (Ví dụ: example@gmail.com)!");
        return;
    }

    if (allUsers.find(u => u.name === user)) return alert("Tên đăng nhập đã tồn tại!");
    if (allUsers.find(u => u.email === email)) return alert("Email này đã được sử dụng!");

    systemOTP = Math.floor(100000 + Math.random() * 900000).toString();
    pendingUser = { name: user, email: email, pass: pass, phone: "", address: "" };

    const otpParams = {
        cus_name: user,
        to_email: email,
        otp_code: systemOTP
    };

    alert("Đang gửi mã OTP đến email của bạn. Vui lòng chờ trong giây lát...");

    emailjs.send("service_mhj8uh9", "template_t8j1w64", otpParams)
        .then(function () {
            document.getElementById('otpMessage').innerText = "Mã OTP đã được gửi đến " + email;
            document.getElementById('otpModal').style.display = 'flex';
        }, function (error) {
            console.log('Gửi OTP thất bại...', error);
            alert("Không thể gửi email xác thực lúc này.");
        });
}

function confirmOTPAction() {
    const input = document.getElementById('otpUserInput').value.trim();
    if (input === systemOTP) {
        allUsers.push(pendingUser);
        db.collection("dls_data").doc("users").set({ userList: allUsers })
            .catch(error => console.error("Lỗi khi lưu khách hàng:", error));

        localStorage.setItem('dls_session', JSON.stringify(pendingUser));

        alert("Xác thực thành công! Chào mừng bạn đến với Hoàng Long DLS.");
        closeModal('otpModal');
        closeModal('authModal');
        checkLoginStatus();
        checkAdminAccess();
    } else {
        alert("Mã OTP không chính xác, vui lòng kiểm tra lại!");
    }
}

function loginAction() {
    const user = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value;

    const found = allUsers.find(u => (u.name === user || u.email === user) && u.pass === pass);

    if (found) {
        localStorage.setItem('dls_session', JSON.stringify(found));
        checkLoginStatus();
        checkAdminAccess();
        closeModal('authModal');
        alert("Chào mừng " + found.name + " đã quay trở lại!");
        window.location.reload();
    } else {
        alert("Tên đăng nhập hoặc mật khẩu không chính xác!");
    }
}

function checkLoginStatus() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    if (session) {
        document.getElementById('authButtons').style.display = 'none';
        document.getElementById('userInfoDisplay').style.display = 'flex';
        document.getElementById('currentUserName').innerText = session.name;
    } else {
        document.getElementById('authButtons').style.display = 'block';
        document.getElementById('userInfoDisplay').style.display = 'none';
    }
}

function injectForgotPassword() {
    const passwordInput = document.getElementById('loginPass');
    if (passwordInput && !document.getElementById('forgot-link-box')) {
        const forgotBox = document.createElement('div');
        forgotBox.id = 'forgot-link-box';
        forgotBox.style = "text-align: right; margin: 10px 0; width: 100%;";
        forgotBox.innerHTML = `
            <a href="javascript:void(0)" onclick="handleForgotPassword()" 
               style="color: #ed4d8d; font-size: 13px; text-decoration: none; font-weight: bold; cursor: pointer;">
               Quên mật khẩu?
            </a>
        `;
        passwordInput.parentNode.insertBefore(forgotBox, passwordInput.nextSibling);
    }
}

function handleForgotPassword(prefillLoggedInEmail = false) {
    const overlay = document.createElement('div');
    overlay.id = "forgotPasswordModal";
    overlay.style = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.6); z-index: 100000;
        display: flex; justify-content: center; align-items: center;
        backdrop-filter: blur(3px);
    `;

    const session = JSON.parse(localStorage.getItem('dls_session') || "null");
    const defaultEmail = (prefillLoggedInEmail && session && session.email) ? session.email : "";

    const box = document.createElement('div');
    box.style = `
        background: white; padding: 30px; border-radius: 15px;
        width: 380px; max-width: 90vw; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        border-top: 5px solid #ed4d8d; animation: popUp 0.3s ease-out;
    `;

    box.innerHTML = `
        <h3 style="margin: 0 0 15px; color: #333;">KHÔI PHỤC MẬT KHẨU</h3>
        <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Nhập Email bạn đã đăng ký để nhận lại mật khẩu</p>
        <input type="email" id="forgotEmailInput" value="${escapeHtml(defaultEmail)}" placeholder="Địa chỉ Email của bạn" 
               style="width: 90%; padding: 12px; margin-bottom: 20px; border: 1px solid #ddd; border-radius: 5px; outline: none;">
        <div style="display: flex; gap: 10px;">
            <button id="cancelForgot" style="flex: 1; padding: 10px; border: none; border-radius: 5px; cursor: pointer; background: #eee;">Hủy</button>
            <button id="submitForgot" style="flex: 2; padding: 10px; border: none; border-radius: 5px; cursor: pointer; background: #ed4d8d; color: white; font-weight: bold;">GỬI MẬT KHẨU</button>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    document.getElementById('cancelForgot').onclick = () => document.body.removeChild(overlay);

    document.getElementById('submitForgot').onclick = function () {
        const email = document.getElementById('forgotEmailInput').value.trim();

        if (!email) {
            alert("Vui lòng nhập Email!");
            return;
        }

        if (!emailPattern.test(email)) {
            alert("Định dạng Email không chính xác (phải có đuôi .com)!");
            return;
        }

        const localUsers = JSON.parse(localStorage.getItem('dls_users') || "[]");
        const foundUser = allUsers.find(u => u.email === email) || localUsers.find(u => u.email === email);

        if (foundUser) {
            document.body.removeChild(overlay);
            alert("Đang xử lý yêu cầu của bạn...");

            emailjs.send("service_v3cgq5v", "template_ej5bs3g", {
                to_name: foundUser.name,
                to_email: foundUser.email,
                message: `Mật khẩu của bạn là: ${foundUser.pass}`,
                reply_to: "support@hoanglongdls.com"
            }, "MEwA1KlfQoKl_wxq_")
                .then(
                    function () {
                        alert("Mật khẩu đã được gửi về Email của bạn. Hãy kiểm tra hộp thư nhé! 📧");
                    },
                    function () {
                        alert("Gửi email thất bại. Mật khẩu của bạn là: " + foundUser.pass);
                    }
                );
        } else {
            alert("Email này chưa được đăng ký trong hệ thống!");
        }
    };
}

function checkAdminAccess() {
    const session = JSON.parse(localStorage.getItem('dls_session'));
    const dropdown = document.getElementById('userDropdown');
    if (session && session.email === ADMIN_EMAIL && dropdown) {
        if (!document.getElementById('adminMenuLink')) {
            const adminDiv = document.createElement('div');
            adminDiv.id = "adminMenuLink";
            adminDiv.innerHTML = `<i class="fas fa-user-shield"></i> Quản lý hệ thống`;
            adminDiv.style.color = "var(--pink-main)";
            adminDiv.onclick = () => {
                if (typeof openAdminModal === "function") {
                    openAdminModal();
                } else {
                    document.getElementById('adminModal').style.display = 'flex';
                    switchAdminTab('products');
                }
            };
            dropdown.prepend(adminDiv);
        }
    }
}

document.addEventListener('click', function (e) {
    if (e.target.closest('.auth-btn') || e.target.closest('#authButtons')) {
        setTimeout(injectForgotPassword, 150);
    }
});

window.addEventListener('load', function () {
    injectForgotPassword();
    checkLoginStatus();
    checkAdminAccess();
    if (typeof goHome === "function") goHome();
});
