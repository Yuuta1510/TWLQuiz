const express = require('express');
const fs = require('fs');
const cors = require('cors');
const app = express();

// Cho phép Controller kết nối đến Server
app.use(cors());
// Hỗ trợ nhận dữ liệu JSON
app.use(express.json({ limit: '50mb' })); 

const FILE_PATH = 'config.json';

// Lệnh nhận dữ liệu từ Controller và lưu thành file config.json
app.post('/save', (req, res) => {
    const data = req.body;
    fs.writeFile(FILE_PATH, JSON.stringify(data, null, 2), (err) => {
        if (err) {
            console.error('Lỗi khi ghi file:', err);
            return res.status(500).send('Lỗi lưu file');
        }
        console.log('Đã lưu cấu hình mới vào config.json thành công!');
        res.send('OK');
    });
});

// Lệnh gửi dữ liệu từ file config.json lên lại Controller khi tải trang
app.get('/load', (req, res) => {
    if (fs.existsSync(FILE_PATH)) {
        const data = fs.readFileSync(FILE_PATH);
        res.send(data);
    } else {
        res.json(null); // Trả về rỗng nếu file chưa tồn tại
    }
});

// Khởi động server tại cổng 3000
app.listen(3000, () => {
    console.log('Server Weakest Link đang chạy tại: http://localhost:3000');
    console.log('Hãy giữ nguyên cửa sổ đen này trong suốt quá trình chơi nhé!');
});