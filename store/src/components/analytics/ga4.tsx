import Script from "next/script";

export function GoogleAnalytics4() {
  const gaId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
  if (!gaId || gaId.includes("XXXXXXXX")) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="vk-ga4" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}');
        `}
      </Script>
    </>
  );
}
