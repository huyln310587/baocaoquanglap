import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Báo cáo số liệu VNPT Địa bàn Quảng Lập",
  description: "Web báo cáo số liệu Fiber, MyTV, Mesh, Camera, gia hạn và thanh toán cho địa bàn Quảng Lập.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
