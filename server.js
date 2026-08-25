const express = require('express');
const axios = require('axios');
const puppeteer = require('puppeteer-core');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Trạng thái hệ thống
let isRunning = false;
let logs = [];

function addLog(message) {
    const timestamp = new Date().toLocaleTimeString();
    const logItem = `[${timestamp}] ${message}`;
    logs.push(logItem);
    console.log(logItem);
}

// 1. Hàm gọi API xoay Proxy (Yêu cầu phải có URL và status === 'success')
async function rotateProxy(apiUrl) {
    if (!apiUrl || !apiUrl.trim()) {
        addLog(`[LỖI DỪNG APP] Không có URL Proxy xoay!`);
        return false;
    }
    try {
        //return true; // Nhớ xóa
        addLog(`Đang gọi API đổi IP Proxy...`);
        const res = await axios.get(apiUrl.trim());
        addLog(`Kết quả đổi IP: ${JSON.stringify(res.data)}`);

        // Kiểm tra trường status trong response
        const status = res.data?.status;
        if (status === 'success' || status === true) {
            addLog(`Đổi IP thành công.`);
            return true;
        } else {
            addLog(`[LỖI DỪNG APP] API Proxy trả về trạng thái không thành công (status = "${status}")`);
            return false;
        }
    } catch (err) {
        addLog(`[LỖI DỪNG APP] Không thể kết nối tới API Proxy: ${err.message}`);
        return false;
    }
}

// 2. Hàm Mở Profile KikiLogin (Thêm cơ chế Retry nếu gặp lỗi)
async function startKikiProfile(profileId, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            addLog(`Đang mở KikiProfile ID: ${profileId} (Lần thử ${attempt}/${retries})...`);

            const config = {
                method: 'post',
                maxBodyLength: Infinity,
                url: 'http://127.0.0.1:19999/api/local-api/profile/start',
                headers: { 
                    'Content-Type': 'application/json'
                },
                data: JSON.stringify({
                    "profileId": profileId,
                    "customParameters": [
                        "--no-sandbox",
                        "--disable-setuid-sandbox"
                    ]
                })
            };

            const response = await axios.request(config);

            if (response.data && response.data.success === false) {
                throw new Error(response.data.reason || JSON.stringify(response.data));
            }

            const resData = response.data;
            const wsUrl = resData?.data?.websocketDebuggerUrl 
                       || resData?.websocketDebuggerUrl 
                       || resData?.data?.browserWS
                       || resData?.browserWS
                       || resData?.data?.ws
                       || resData?.ws;

            if (!wsUrl) {
                addLog(`Chi tiết Response: ${JSON.stringify(resData)}`);
                throw new Error(`Không lấy được WebSocket URL từ KikiLogin API!`);
            }

            return wsUrl; // Thành công

        } catch (err) {
            const errorDetails = err.response?.data ? JSON.stringify(err.response.data) : err.message;
            addLog(`Lần thử ${attempt} mở Profile ${profileId} thất bại: ${errorDetails}`);

            // Nếu còn lượt thử lại, chờ 5 giây rồi thử lại
            if (attempt < retries) {
                addLog(`Chờ 5 giây trước khi thử lại mở Profile...`);
                await new Promise(r => setTimeout(r, 5000));
            }
        }
    }

    return null; // Trả về null nếu sau tất cả lần thử đều thất bại
}

// 3. Kịch bản tương tác Facebook (Newsfeed, Reels, Video Watch) trong 15 phút
async function runAutomationTask(wsUrl) {
    let browserClosedByUser = false;

    try {
        addLog(`Đang kết nối Puppeteer tới WebSocket: ${wsUrl}`);
        
        const browser = await puppeteer.connect({
            browserWSEndpoint: wsUrl,
            defaultViewport: null
        });

        // Bắt sự kiện nếu người dùng ngắt/đóng trình duyệt thủ công
        browser.on('disconnected', () => {
            if (isRunning) {
                browserClosedByUser = true;
                addLog(`[LỖI DỪNG APP] Trình duyệt đã bị người dùng ngắt kết nối hoặc tắt thủ công!`);
            }
        });

        const pages = await browser.pages();
        let page = pages.length > 0 ? pages[0] : await browser.newPage();
        
        addLog(`Đã kết nối thành công. Bắt đầu tương tác Facebook...`);

        // Xử lý an toàn khi vào Facebook (Bắt lỗi ERR_ABORTED)
        const currentUrl = page.url();
        if (!currentUrl.includes('facebook.com')) {
            try {
                await page.goto('https://www.facebook.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
            } catch (navErr) {
                // Nếu là lỗi ERR_ABORTED do tab tự load sẵn thì bỏ qua
                if (!navErr.message.includes('net::ERR_ABORTED')) {
                    throw navErr;
                }
                addLog(`Bỏ qua cảnh báo điều hướng: ${navErr.message}`);
            }
        }

        const duration = 15 * 60 * 1000; // 15 phút (ms)
        const startTime = Date.now();

        // Danh sách các chế độ tương tác
        const modes = ['reels', 'watch', 'newsfeed'];
        let currentMode = modes[Math.floor(Math.random() * modes.length)];

        addLog(`Chế độ ban đầu chọn: [${currentMode.toUpperCase()}]`);

        while (Date.now() - startTime < duration) {
            if (!isRunning || browserClosedByUser) break;

            if (!browser.connected) {
                browserClosedByUser = true;
                addLog(`[LỖI DỪNG APP] Phát hiện trình duyệt đã đóng trong lúc tương tác!`);
                break;
            }

            // 1. KỊCH BẢN XEM REELS
            if (currentMode === 'reels') {
                if (!page.url().includes('/reel')) {
                    addLog(`Đang chuyển sang trang Reels...`);
                    await page.goto('https://www.facebook.com/reel', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
                    await new Promise(r => setTimeout(r, 3000));
                }

                const watchTime = Math.floor(Math.random() * 15000) + 10000;
                addLog(`Đang xem Reel hiện tại (${Math.round(watchTime/1000)}s)...`);
                await new Promise(r => setTimeout(r, watchTime));

                // 20% xác suất thả Like
                if (Math.random() < 0.20) {
                    try {
                        const likeButton = await page.$('div[aria-label="Thích"], div[aria-label="Like"]');
                        if (likeButton) {
                            await likeButton.click();
                            addLog(`[Hành động] Đã thả Like cho Reel.`);
                        }
                    } catch (e) {}
                }

                addLog(`Chuyển sang Reel tiếp theo...`);
                await page.keyboard.press('ArrowDown');
            } 
            
            // 2. KỊCH BẢN XEM VIDEO (WATCH)
            else if (currentMode === 'watch') {
                if (!page.url().includes('/watch')) {
                    addLog(`Đang chuyển sang trang Facebook Watch...`);
                    await page.goto('https://www.facebook.com/watch', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
                    await new Promise(r => setTimeout(r, 3000));
                }

                const watchTime = Math.floor(Math.random() * 15000) + 15000;
                addLog(`Đang xem Video Watch (${Math.round(watchTime/1000)}s)...`);
                await new Promise(r => setTimeout(r, watchTime));

                await page.evaluate(() => {
                    window.scrollBy(0, Math.floor(Math.random() * 400) + 300);
                });
            } 
            
            // 3. KỊCH BẢN LƯỚT NEWSFEED THƯỜNG
            else {
                if (page.url().includes('/reel') || page.url().includes('/watch')) {
                    addLog(`Quay trở lại Newsfeed...`);
                    await page.goto('https://www.facebook.com', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
                    await new Promise(r => setTimeout(r, 3000));
                }

                addLog(`Lướt Newsfeed ngẫu nhiên...`);
                await page.evaluate(() => {
                    window.scrollBy(0, Math.floor(Math.random() * 300) + 150);
                });

                const delay = Math.floor(Math.random() * 5000) + 5000;
                await new Promise(r => setTimeout(r, delay));
            }

            // 15% xác suất ngẫu nhiên đổi chế độ tương tác
            if (Math.random() < 0.15) {
                currentMode = modes[Math.floor(Math.random() * modes.length)];
                addLog(`[Đổi hành động] Chuyển sang kịch bản: [${currentMode.toUpperCase()}]`);
            }
        }

        if (browserClosedByUser) {
            return false;
        }

        addLog(`Hoàn thành 15 phút tương tác đa kịch bản (Reels/Watch/Newsfeed).`);
        await browser.close();
        addLog(`Đã đóng Profile.`);
        return true;

    } catch (err) {
        addLog(`[LỖI DỪNG APP] Lỗi Automation/Trình duyệt đóng: ${err.message}`);
        return false;
    }
}

// Route xử lý bắt đầu Tiến trình
app.post('/api/start', async (req, res) => {
    if (isRunning) {
        return res.json({ success: false, message: 'Hệ thống đang chạy!' });
    }

    const { profileIds, proxyApi } = req.body;
    if (!profileIds || profileIds.length === 0) {
        return res.json({ success: false, message: 'Danh sách Profile trống!' });
    }

    isRunning = true;
    logs = [];
    res.json({ success: true, message: 'Đã bắt đầu tiến trình!' });

    // Chạy vòng lặp bất đồng bộ ở background
    (async () => {
        for (let i = 0; i < profileIds.length; i++) {
            if (!isRunning) break;
            const profileId = profileIds[i].trim();
            if (!profileId) continue;

            addLog(`=== BẮT ĐẦU LUỒNG [${i + 1}/${profileIds.length}]: ${profileId} ===`);

            // Bước 1: Gọi API Xoay IP Proxy
            const proxySuccess = await rotateProxy(proxyApi);
            if (!proxySuccess) {
                addLog(`[DỪNG TIẾN TRÌNH] Hủy bỏ các profile tiếp theo do lỗi Proxy/Thiếu API Proxy.`);
                isRunning = false;
                break;
            }

            // Tăng thời gian chờ lên 10 giây để Proxy thực sự sẵn sàng
            addLog(`Chờ 10 giây cho Proxy cập nhật IP mới và hoạt động ổn định...`);
            await new Promise(r => setTimeout(r, 10000));

            // Bước 2: Mở Profile KikiLogin (có hỗ trợ tự thử lại 3 lần)
            const wsUrl = await startKikiProfile(profileId, 3);

            if (!wsUrl) {
                addLog(`[DỪNG TIẾN TRÌNH] Không thể khởi chạy Profile ${profileId} sau nhiều lần thử.`);
                isRunning = false;
                break;
            }

            // Bước 3: Chạy Automation 15 phút
            const automationSuccess = await runAutomationTask(wsUrl);
            if (!automationSuccess) {
                addLog(`[DỪNG TIẾN TRÌNH] Đã phát hiện tắt trình duyệt hoặc lỗi trong khi chạy Profile. Hủy các profile tiếp theo.`);
                isRunning = false;
                break;
            }

            // Chờ 5 giây trước khi sang Profile tiếp theo
            await new Promise(r => setTimeout(r, 5000));
        }

        if (isRunning) {
            addLog(`=== HOÀN THÀNH TOÀN BỘ DANH SÁCH ===`);
        } else {
            addLog(`=== HỆ THỐNG ĐÃ DỪNG LẠI ===`);
        }
        isRunning = false;
    })();
});

// Route lấy log realtime về giao diện
app.get('/api/logs', (req, res) => {
    res.json({ isRunning, logs });
});

app.listen(3000, () => {
    console.log('Web App đang chạy tại: http://localhost:3000');
});