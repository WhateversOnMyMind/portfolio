import { serve } from "../../server/site.mjs";
import { legacy } from "../../server/legacy.mjs";

export default function portfolio(request) {
  const store = legacy(process.env);
  // No database round trip is needed to serve the article stored in this repository.
  if (/^\/projects\/yut\/?$/.test(new URL(request.url).pathname)) {
    return serve(request, legacy({}, {offline:true}), undefined);
  }
  return serve(request, store, process.env.ADMIN_PASSWORD);
}
export const config = {
  path: ["/", "/projects", "/projects/:id", "/gallery", "/sitemap.xml", "/api/*"],
  preferStatic: false,
};
