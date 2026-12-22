// /admin 아래의 모든 화면은 로그인한 뒤에만 열립니다.
import { isAdmin, checkPassword, makeCookie, clearCookie } from "../_lib/auth.js";

export async function onRequest(context) {
    const { request, env } = context;
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");

    if (path === "/admin/logout") return go("/admin/", clearCookie);

    if (path === "/admin/login" && request.method === "POST") {
        const origin = request.headers.get("Origin");
        if (origin && origin !== url.origin) return page("다시 시도해 주세요.", 403);
        if (!env.ADMIN_PASSWORD) return page("", 503, true);
        const form = await request.formData().catch(() => null);
        if (await checkPassword(env, String((form && form.get("password")) || ""))) return go("/admin/", await makeCookie(env));
        await new Promise(r => setTimeout(r, 1000)); // 연속 시도를 늦춤
        return page("비밀번호가 맞지 않습니다.", 401);
    }

    if (!(await isAdmin(request, env))) return page("", env.ADMIN_PASSWORD ? 401 : 503, !env.ADMIN_PASSWORD);
    if (path === "/admin/login") return go("/admin/");

    const res = await context.next();
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "no-store");
    out.headers.set("X-Robots-Tag", "noindex");
    out.headers.set("X-Frame-Options", "DENY");
    return out;
}

function go(to, cookie) {
    const headers = new Headers({ Location: to, "Cache-Control": "no-store" });
    if (cookie) headers.set("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers });
}

function page(message, status, notReady) {
    const body = notReady
        ? `<p class="d">관리자 비밀번호가 아직 설정되지 않아 잠겨 있습니다.<br>Cloudflare에서 ADMIN_PASSWORD를 등록한 뒤 다시 배포해 주세요.</p>`
        : `<form method="post" action="/admin/login"><label for="p">비밀번호</label><input id="p" name="password" type="password" autocomplete="current-password" required autofocus>${message ? `<p class="e" role="alert">${message}</p>` : ""}<button>로그인</button></form>`;
    return new Response(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>관리자 로그인 | 안준석한의원</title><style>*{box-sizing:border-box;margin:0}body{min-height:100vh;display:grid;place-items:center;padding:24px;background:#fff;color:#3c3c3c;font-family:Pretendard,-apple-system,"Malgun Gothic",sans-serif}main{width:100%;max-width:340px}img{height:48px;margin-bottom:40px}h1{font-size:28px;margin-bottom:32px;letter-spacing:-.03em}label{display:block;margin-bottom:8px;font-size:15px}input,button{width:100%;height:52px;border-radius:8px;font:inherit}input{padding:0 16px;border:1px solid #bbb}input:focus{outline:2px solid #a87a3f;border-color:transparent}button{margin-top:16px;border:0;background:#3c3c3c;color:#fff;font-weight:600;cursor:pointer}button:hover{background:#a87a3f}.e{margin-top:10px;color:#c0392b;font-size:15px}.d{line-height:1.7}</style></head><body><main><img src="/images/logo_ansclinic.png" alt="안준석한의원"><h1>관리자 로그인</h1>${body}</main></body></html>`, {
        status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY" }
    });
}
