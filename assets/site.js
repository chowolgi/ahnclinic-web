// 공통: 헤더 스크롤·전체 메뉴·스크롤 등장 효과
(function(){
    var hd=document.getElementById('hd');if(!hd)return;
    var btn=hd.querySelector('.hd-menu');
    function onScroll(){hd.classList.toggle('scrolled',window.scrollY>20)}
    window.addEventListener('scroll',onScroll,{passive:true});onScroll();
    if(btn)btn.addEventListener('click',function(){var o=hd.classList.toggle('open');btn.setAttribute('aria-expanded',o);btn.setAttribute('aria-label',o?'전체 메뉴 닫기':'전체 메뉴 열기')});
})();
window.siteReveal=function(root){
    var els=(root||document).querySelectorAll('.reveal:not(.in)');
    if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
        els.forEach(function(el){io.observe(el)});
    }else{els.forEach(function(el){el.classList.add('in')})}
};
window.CAT={spine:'척추·관절',tinnitus:'이명·난청',diet:'여성·다이어트',traffic:'교통사고 후유증'};
window.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
window.fmtDate=function(s){var d=s?new Date(String(s).replace(' ','T')):new Date();if(isNaN(d))return '';return d.getFullYear()+'. '+String(d.getMonth()+1).padStart(2,'0')+'. '+String(d.getDate()).padStart(2,'0')};
// 목록용 가벼운 데이터(본문 제외). 서버 요약 API가 없으면 전체 목록으로 대체
window.loadPostList=async function(){
    try{var r=await fetch('/api/posts?summary=1');if(r.ok){var j=await r.json();if(Array.isArray(j)&&(!j.length||!('content' in j[0])))return j.map(function(p){p.thumb='/api/thumb?id='+encodeURIComponent(p.id);return p})}}catch(e){}
    var all=await (await fetch('/api/posts')).json();
    return all.filter(function(p){return p.is_published===1}).map(function(p){
        var t=document.createElement('div');t.innerHTML=p.content||'';var img=t.querySelector('img');
        return {id:p.id,category:p.category,title:p.title,created_at:p.created_at,excerpt:(t.textContent||'').replace(/\s+/g,' ').trim().slice(0,140),thumb:img?img.src:'images/main/main_img_01.jpg'};
    });
};
