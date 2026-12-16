// /column-view?id=N — 칼럼 본문을 서버에서 미리 HTML에 넣어 보냄 (검색로봇이 본문을 바로 읽을 수 있도록)
// /column-view.html?id=N 요청은 Cloudflare Pages가 /column-view?id=N 으로 자동 이동시키므로 이 함수가 처리합니다.
// 화면의 기존 스크립트는 그대로 동작합니다(같은 내용을 다시 채우고 이전·다음 글, 관련 글을 붙임).
const SITE = "https://ahnclinic-web.pages.dev";
const CAT = { spine: "척추·관절", tinnitus: "이명·난청", diet: "여성·다이어트", traffic: "교통사고 후유증" };

export async function onRequestGet(context) {
    const page = await context.next(); // 원래 column-view.html
    const id = new URL(context.request.url).searchParams.get("id");
    if (!id || !/^\d+$/.test(id)) return page;

    let post;
    try {
        post = await context.env.DB.prepare(
            "SELECT id, category, title, content, created_at FROM posts WHERE id = ? AND is_published = 1"
        ).bind(id).first();
    } catch (e) {
        return page; // DB 오류 시 기존 방식(브라우저에서 불러오기)으로
    }
    if (!post) {
        // 없는 글은 검색에 남지 않도록 404
        return new Response(page.body, { status: 404, headers: page.headers });
    }

    const catName = CAT[post.category] || "건강칼럼";
    const url = `${SITE}/column-view?id=${post.id}`;
    const fullTitle = `${post.title} | 안준석한의원 건강칼럼`;
    const desc = plain(post.content).slice(0, 150);
    const date = fmtDate(post.created_at);
    const image = firstImage(post.content);

    const set = (v) => ({ element(el) { el.setAttribute("content", v); } });

    const res = new HTMLRewriter()
        .on("title", { element(el) { el.setInnerContent(fullTitle); } })
        .on('meta[name="description"]', set(desc))
        .on('meta[property="og:type"]', set("article"))
        .on('meta[property="og:title"]', set(fullTitle))
        .on('meta[property="og:description"]', set(desc))
        .on('meta[property="og:image"]', { element(el) { if (image) el.setAttribute("content", image); } })
        .on('link[rel="canonical"]', { element(el) {
            el.setAttribute("href", url);
            el.after(`\n    <meta property="og:url" content="${esc(url)}">\n    <script type="application/ld+json">${ldJson(post, url, desc, image)}</script>`, { html: true });
        } })
        .on("#post-title", { element(el) { el.setInnerContent(post.title); } })
        .on("#post-cat", { element(el) { el.setInnerContent(catName); } })
        .on("#post-date", { element(el) { el.setInnerContent(date); } })
        .on("#crumb-cat", { element(el) {
            el.setInnerContent(catName);
            el.setAttribute("href", "column.html" + (CAT[post.category] ? "?cat=" + post.category : ""));
        } })
        .on("#post-body", { element(el) { el.setInnerContent(post.content || "", { html: true }); } })
        .on("#post-after", { element(el) { el.removeAttribute("hidden"); } })
        .transform(page);

    const headers = new Headers(res.headers);
    headers.set("Cache-Control", "public, max-age=300");
    return new Response(res.body, { status: 200, headers });
}

function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function plain(html) {
    return String(html || "")
        .replace(/src="data:[^"]*"/g, "")
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<\/(p|div|li|h\d|blockquote)>/gi, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

// 본문의 첫 이미지 중 실제 주소(http)만 대표 이미지로 사용 (data: 이미지는 제외)
function firstImage(html) {
    const m = String(html || "").match(/<img[^>]+src="(https?:\/\/[^"]+)"/i);
    return m ? m[1] : "";
}

function fmtDate(s) {
    const d = s ? new Date(String(s).replace(" ", "T")) : new Date();
    if (isNaN(d)) return "";
    return d.getFullYear() + ". " + String(d.getMonth() + 1).padStart(2, "0") + ". " + String(d.getDate()).padStart(2, "0");
}

function isoDate(s) {
    const v = String(s || "");
    const d = new Date(v.includes("T") ? v : v.replace(" ", "T") + "Z");
    return isNaN(d) ? undefined : d.toISOString();
}

function ldJson(post, url, desc, image) {
    const data = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        description: desc,
        datePublished: isoDate(post.created_at),
        mainEntityOfPage: url,
        author: { "@type": "Person", name: "안준석" },
        publisher: { "@type": "Organization", name: "안준석한의원", logo: { "@type": "ImageObject", url: SITE + "/images/logo_ansclinic.png" } }
    };
    if (image) data.image = image;
    return JSON.stringify(data).replace(/</g, "\\u003c");
}
