import { useEffect } from "react";

export default function YandexAds() {
  useEffect(() => {
    if (document.querySelector("script[data-ya-ads]")) return;
    const s = document.createElement("script");
    s.src = "https://yandex.ru/ads/system/context.js";
    s.async = true;
    s.setAttribute("data-ya-ads", "1");
    document.head.appendChild(s);
  }, []);
  return (
    <div className="ya-ads" style={{ margin: "24px auto", maxWidth: 728 }}>
      {/* @ts-ignore */}
      <ins className="ya-ads-auto" data-page-id="20699895" />
      <script
        data-page-id="20699895"
        src="https://yandex.ru/ads/system/ap-loader.js"
        async
      />
    </div>
  );
}
