// 관리자 로그인 공통 기능. 비밀번호는 코드에 적지 않고 Cloudflare Pages의
// 비밀 변수 ADMIN_PASSWORD 에만 저장합니다. 변수가 없으면 관리자 기능은 잠깁니다.
export const COOKIE = "__Host-ahn_admin";
export const HOURS = 12;
const enc = new TextEncoder();

async function hmac(password, text) {
    const raw = await crypto.subtle.digest("SHA-256", enc.encode("ahnclinic-admin|" + password));
    const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
    return [...sig].map(b => b.toString(16).padStart(2, "0")).join("");
}

function same(a, b) {
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
}

export async function checkPassword(env, input) {
    if (!env.ADMIN_PASSWORD) return false;
    return same(await hmac(env.ADMIN_PASSWORD, "p|" + input), await hmac(env.ADMIN_PASSWORD, "p|" + env.ADMIN_PASSWORD));
}

export async function makeCookie(env) {
    const exp = Date.now() + HOURS * 3600e3;
    return `${COOKIE}=${exp}.${await hmac(env.ADMIN_PASSWORD, "s|" + exp)}; Path=/; Max-Age=${HOURS * 3600}; HttpOnly; Secure; SameSite=Strict`;
}

export const clearCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

export async function isAdmin(request, env) {
    if (!env.ADMIN_PASSWORD) return false;
    const m = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=(\\d+)\\.([0-9a-f]{64})(?:;|$)"));
    if (!m || Number(m[1]) < Date.now()) return false;
    return same(m[2], await hmac(env.ADMIN_PASSWORD, "s|" + m[1]));
}
