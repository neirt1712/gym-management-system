import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Màn đầu tiên của mỗi file test render chậm (Ant Design nạp lần đầu); trên CI chạy song song nhiều file,
// 5 giây vẫn có lúc không đủ (26/12: LoginPage, Backlog). findBy* xong ngay khi thấy phần tử nên không làm test chậm thêm.
configure({ asyncUtilTimeout: 15_000 });

// Router tách code theo màn (lazy route). Nạp sẵn mọi màn để lazy() lấy module từ bộ nhớ đệm ngay,
// test không phải chờ thêm lượt tải module trên máy yếu. Chỉ ảnh hưởng test, bản build vẫn tách file.
import.meta.glob('../pages/**/*Page.tsx', { eager: true });

// jsdom chưa có matchMedia; Ant Design (Grid, Sider breakpoint) cần hàm này.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  // Các test trong một file dùng chung document. Modal, Drawer của Ant Design gắn style lên body/html và
  // gỡ khi hiệu ứng đóng chạy xong; trên CI tải nặng test sau bắt đầu trước khi gỡ, nút bị chặn bấm
  // (pointer-events: none). Dọn sạch để mỗi test bắt đầu từ trang trắng.
  document.body.removeAttribute('style');
  document.body.removeAttribute('class');
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
  document.documentElement.removeAttribute('class');
});
