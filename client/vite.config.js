import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './': dist/ chạy được dưới mọi thư mục của static server khi chấm.
// ws: chat trực tiếp ở /api/ws (PA#6).
// xfwd: báo địa chỉ thật của người gọi, server đếm số lần sai mật khẩu theo địa chỉ đó.
const api = { target: 'http://localhost:3001', ws: true, xfwd: true }

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // Front end chỉ gọi /api tương đối; mock (PA#3) và Express (PA#4) cùng nghe cổng 3001.
  server: { proxy: { '/api': api } },
  preview: { proxy: { '/api': api } },
})
