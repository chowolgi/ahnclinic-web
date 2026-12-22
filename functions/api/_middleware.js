// 글 저장·수정·삭제는 로그인한 관리자만 할 수 있습니다. 읽기는 누구나 가능하되,
// 비공개 글은 관리자에게만 보입니다(posts.js의 context.data.admin).
import { isAdmin } from "../_lib/auth.js";

export async function onRequest(context) {
    const { request, env } = context;
    context.data.admin = await isAdmin(request, env);
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && !context.data.admin) {
        return new Response(JSON.stringify({ success: false, error: "로그인이 필요합니다. /admin/ 에서 다시 로그인해 주세요." }), {
            status: 401, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
    }
    return context.next();
}
