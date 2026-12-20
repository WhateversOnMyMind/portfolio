import { serve } from "../../server/site.mjs";
import { legacy } from "../../server/legacy.mjs";

export default function portfolio(request) {
  return serve(request, legacy(process.env), process.env.ADMIN_PASSWORD);
}

export const config = {
  path: ["/", "/projects", "/projects/:id", "/gallery", "/sitemap.xml", "/api/*"],
  // The repository article has complete HTML. No cold start or database required.
  excludedPath: ["/projects/yut", "/projects/yut/"],
  preferStatic: false,
};
