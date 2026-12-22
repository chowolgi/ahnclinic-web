// 홈페이지 주소를 www.ansclinic.co.kr 하나로 모읍니다.
// ahnclinic-web.pages.dev나 ansclinic.co.kr(www 없음)로 들어오면
// 같은 페이지의 www.ansclinic.co.kr 주소로 영구 이동(301)시킵니다.
// 미리보기 주소(예: old-site-design.ahnclinic-web.pages.dev)는 그대로 둡니다.
const MAIN_HOST = "www.ansclinic.co.kr";
const MOVE_HOSTS = ["ahnclinic-web.pages.dev", "ansclinic.co.kr"];

export async function onRequest(context) {
    const url = new URL(context.request.url);
    if (MOVE_HOSTS.includes(url.hostname)) {
        url.protocol = "https:";
        url.hostname = MAIN_HOST;
        url.port = "";
        return Response.redirect(url.toString(), 301);
    }
    return context.next();
}
