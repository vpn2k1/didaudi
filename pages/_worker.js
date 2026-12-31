// didaudi.pages.dev chỉ chuyển tiếp; web thật là Worker didaudi-web-dev (thư mục web/).
export default { fetch: (request, env) => env.WEB.fetch(request) };
