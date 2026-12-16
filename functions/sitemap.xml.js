// /sitemap.xml — 기존 sitemap.xml(고정 페이지)에 공개된 칼럼 주소를 자동으로 덧붙여 제공
// 고정 페이지를 추가·수정할 때는 저장소의 sitemap.xml 파일만 고치면 됩니다.
const SITE = "https://ahnclinic-web.pages.dev";

export async function onRequestGet(context) {
    const base = await context.next(); // 저장소의 sitemap.xml
    let xml = await base.text();

    try {
        const { results } = await context.env.DB.prepare(
            "SELECT id, created_at FROM posts WHERE is_published = 1 ORDER BY created_at DESC"
        ).all();

        const urls = results.map(p => {
            const lastmod = day(p.created_at);
            return `  <url>
    <loc>${SITE}/column-view?id=${encodeURIComponent(p.id)}</loc>${lastmod ? `
    <lastmod>${lastmod}</lastmod>` : ""}
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`;
        }).join("\n");

        // 칼럼 목록 페이지의 lastmod를 최신 글 날짜로 갱신
        const latest = results.length ? day(results[0].created_at) : "";
        if (latest) {
            xml = xml.replace(
                /(<loc>[^<]*\/column<\/loc>\s*<lastmod>)[^<]*(<\/lastmod>)/,
                (m, a, b) => a + (latest > m.match(/\d{4}-\d{2}-\d{2}/)?.[0] ? latest : m.match(/\d{4}-\d{2}-\d{2}/)?.[0]) + b
            );
        }

        if (urls) xml = xml.replace("</urlset>", urls + "\n</urlset>");
    } catch (e) {
        // DB 오류 시 고정 페이지만 담긴 사이트맵을 그대로 제공
    }

    return new Response(xml, {
        headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" }
    });
}

// D1의 created_at("YYYY-MM-DD HH:MM:SS", UTC)을 한국 날짜 YYYY-MM-DD로
function day(v) {
    const s = String(v || "");
    const d = new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z");
    if (isNaN(d)) return "";
    return new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}
