// 칼럼 대표 이미지: 본문의 첫 번째 이미지를 그대로 이미지 파일로 돌려줌 (목록에서 본문 전체를 받지 않기 위함)
export async function onRequestGet(context) {
    const url = new URL(context.request.url);
    const id = url.searchParams.get("id");
    const fallback = new URL("/images/main/main_img_01.jpg", url).toString();
    if (!id) return Response.redirect(fallback, 302);

    const post = await context.env.DB.prepare(
        "SELECT content FROM posts WHERE id = ? AND is_published = 1"
    ).bind(id).first();
    const m = post && /<img[^>]+src="([^"]+)"/i.exec(post.content || "");
    if (!m) return Response.redirect(fallback, 302);

    const src = m[1];
    const data = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(src);
    if (data) {
        const bin = atob(data[2]);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, {
            headers: { "Content-Type": data[1], "Cache-Control": "public, max-age=86400" }
        });
    }
    try {
        return Response.redirect(new URL(src, url).toString(), 302);
    } catch (e) {
        return Response.redirect(fallback, 302);
    }
}
