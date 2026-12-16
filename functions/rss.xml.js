// /rss.xml — 공개된 건강칼럼 최신 글을 RSS 2.0으로 제공 (네이버 서치어드바이저 RSS 제출용)
const SITE = "https://ahnclinic-web.pages.dev";
const CAT = { spine: "척추·관절", tinnitus: "이명·난청", diet: "여성·다이어트", traffic: "교통사고 후유증" };

export async function onRequestGet(context) {
    try {
        const { results } = await context.env.DB.prepare(
            "SELECT id, category, title, created_at, content FROM posts WHERE is_published = 1 ORDER BY created_at DESC LIMIT 50"
        ).all();

        const items = results.map(p => {
            const link = `${SITE}/column-view?id=${encodeURIComponent(p.id)}`;
            return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <description>${esc(toExcerpt(p.content))}</description>${p.category ? `
      <category>${esc(CAT[p.category] || p.category)}</category>` : ""}
      <pubDate>${toRfc822(p.created_at)}</pubDate>
    </item>`;
        }).join("\n");

        const lastBuild = results.length ? toRfc822(results[0].created_at) : new Date().toUTCString();
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>안준석한의원 건강칼럼</title>
    <link>${SITE}/column.html</link>
    <description>영등포구청역 안준석한의원 건강칼럼</description>
    <language>ko</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

        return new Response(xml, {
            headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
    } catch (error) {
        return new Response(`<?xml version="1.0" encoding="UTF-8"?><error>${esc(error.message)}</error>`, {
            status: 500, headers: { "Content-Type": "application/xml; charset=utf-8" }
        });
    }
}

function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// D1의 created_at(예: "2026-12-16 00:57:49", UTC)을 RFC 822 형식으로
function toRfc822(v) {
    if (!v) return new Date().toUTCString();
    const s = String(v).includes("T") ? String(v) : String(v).replace(" ", "T") + "Z";
    const d = new Date(s);
    return isNaN(d) ? new Date().toUTCString() : d.toUTCString();
}

function toExcerpt(html) {
    return String(html || "")
        .replace(/src="data:[^"]*"/g, "")
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<\/(p|div|li|h\d|blockquote)>/gi, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 200);
}
