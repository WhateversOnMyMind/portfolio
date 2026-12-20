import { useState, useEffect, lazy, Suspense } from "react";
import { api, login } from "./api";
import { pagePath, projectPath, route, pageTitle } from "./routes";
import { THEMES, PAGES, GOOGLE_FONT } from "./constants";
import Nav from "./components/Nav";
import AdminPasswordModal from "./components/AdminPasswordModal";
import PageContent from "./components/PageContent";
import OsciArtPage from "./pages/OsciArtPage";
import yut from "./yut.json";

const AdminPanel = lazy(() => import("./components/AdminPanel"));

export default function App({ path = "/", initialProjects = process.env.NODE_ENV === "development" ? [yut] : [], gallery = [] }) {
    const [location, setLocation] = useState(path);
    const { page, id } = route(location);
    const [theme, setTheme] = useState("black");
    const [prevPage, setPrevPage] = useState(null);
    const [slideDir, setSlideDir] = useState(null);
    const [animating, setAnimating] = useState(false);
    const [adminOpen, setAdminOpen] = useState(false);
    const [adminUnlocked, setAdminUnlocked] = useState(false);
    const [projects, setProjects] = useState(initialProjects);
    const published = projects.filter(p => p.status === "published").sort((a,b) => b.created - a.created);
    const viewingProject = published.find(p => Number(p.id) === id);
    const current = id && !viewingProject ? "missing" : page;
    const [editingProject, setEditingProject] = useState(null);
    const [adminModalPw, setAdminModalPw] = useState("");
    const [adminErr, setAdminErr] = useState(false);
    const [themeTransitioning, setThemeTransitioning] = useState(false);
    const [displayTheme, setDisplayTheme] = useState("black");

    const accent = THEMES[displayTheme].accent;
    const accentDark = THEMES[displayTheme].dark;
    const isDark = !!THEMES[displayTheme].darkMode;
    const pageAccent = THEMES[displayTheme].hl || accent;

    const switchTheme = (t) => {
        if (t === theme) return;
        setThemeTransitioning(true);
        setTimeout(() => { setTheme(t); setDisplayTheme(t); setThemeTransitioning(false); }, 180);
    };

    useEffect(() => {
        const back = () => {
            setLocation(window.location.pathname);
            setAdminOpen(false);
        };
        window.addEventListener("popstate", back);
        return () => window.removeEventListener("popstate", back);
    }, []);

    useEffect(() => { document.title = pageTitle(current, viewingProject); }, [current, viewingProject]);

    useEffect(() => {
        if (adminUnlocked) return;
        let active = true;
        api("projects").then(rows => { if (active) setProjects(rows); }).catch(console.error);
        return () => { active = false; };
    }, [adminUnlocked]);

    const fetchProjects = async () => setProjects(await api("admin/projects"));

    const go = path => {
        setAdminOpen(false);
        if (path === location) return;
        const next = route(path).page;
        if (page !== next && !animating) {
            setPrevPage(page);
            setSlideDir(PAGES.indexOf(next) > PAGES.indexOf(page) ? "left" : "right");
            setAnimating(true);
            setTimeout(() => { setAnimating(false); setPrevPage(null); setSlideDir(null); }, 350);
        }
        window.history.pushState(null, "", path);
        setLocation(path);
        window.scrollTo(0, 0);
    };
    const navigate = to => go(pagePath(to));
    const openProject = id => go(projectPath(id));

    const submitAdminPw = async () => {
        try {
            setProjects(await login(adminModalPw));
            setAdminUnlocked(true);
            setAdminErr(false);
        } catch { setAdminErr(true); }
        setAdminModalPw("");
    };

    const goAdmin = () => {
        setAdminModalPw("");
        setAdminErr(false);
        setAdminOpen(true);
    };

    if (page === "osci-art") return <OsciArtPage />;
    return (
        <div className="min-h-screen" style={{ background: "var(--bg)", fontFamily: "Arial, Helvetica, sans-serif", color: "var(--text)", opacity: themeTransitioning ? 0 : 1, transition: "opacity 0.18s ease" }}>
            <style>{`
                ${GOOGLE_FONT}
                .special-elite { font-family: 'Special Elite', 'Courier New', monospace; }
                * { box-sizing: border-box; }
                :root {
                    --bg:           ${isDark ? "#111111" : "#f5f5f0"};
                    --surface:      ${isDark ? "#1c1c1c" : "#ffffff"};
                    --text:         ${isDark ? "#e0e0e0" : "#111111"};
                    --border:       ${isDark ? "#3a3a3a" : "#222222"};
                    --sub:          ${isDark ? "#999999" : "#555555"};
                    --muted:        ${isDark ? "#666666" : "#999999"};
                    --divider:      ${isDark ? "#2e2e2e" : "#dddddd"};
                    --img-bg:       ${isDark ? "#252525" : "#e0e0e0"};
                    --input-bg:     ${isDark ? "#161616" : "#f5f5f0"};
                    --hover:        ${isDark ? "#252525" : "#f0eded"};
                    --toolbar-bg:   ${isDark ? "#1e1e1e" : "#edf2fa"};
                    --toolbar-bdr:  ${isDark ? "#333333" : "#c7c7c7"};
                    --editor-wrap:  ${isDark ? "#161616" : "#f8f9fa"};
                }
                @keyframes slideInLeft  { from { transform: translateX(100%);  } to { transform: translateX(0); } }
                @keyframes slideInRight { from { transform: translateX(-100%); } to { transform: translateX(0); } }
            `}</style>

            <Nav accent={accent} page={page} adminOpen={adminOpen} adminUnlocked={adminUnlocked}
                 theme={theme} switchTheme={switchTheme} navigate={navigate} goAdmin={goAdmin} />

            {adminOpen && !adminUnlocked && (
                <AdminPasswordModal accent={pageAccent} adminModalPw={adminModalPw} setAdminModalPw={setAdminModalPw}
                                    adminErr={adminErr} onSubmit={submitAdminPw} onCancel={() => setAdminOpen(false)} />
            )}

            <div className="max-w-[1100px] mx-auto px-3 md:px-5 py-5 md:py-8 relative">
                {adminOpen && adminUnlocked ? (
                    <Suspense fallback={<p>Loading editor…</p>}>
                        <AdminPanel accent={pageAccent} projects={projects}
                                    editingProject={editingProject} setEditingProject={setEditingProject} fetchProjects={fetchProjects} />
                    </Suspense>
                ) : (
                    <div className="relative overflow-hidden">
                        {animating && prevPage && (
                            <div className="absolute inset-0" style={{ transform: slideDir === "left" ? "translateX(-100%)" : "translateX(100%)", transition: "transform 0.35s ease" }}>
                                <PageContent page={prevPage} accent={pageAccent} accentDark={accentDark} published={published}
                                             navigate={navigate} openProject={openProject} viewingProject={null} setViewingProject={() => navigate("projects")} />
                            </div>
                        )}
                        <div style={{ animation: animating ? `slideIn${slideDir === "left" ? "Left" : "Right"} 0.35s ease forwards` : "none" }}>
                            <PageContent page={current} gallery={gallery} accent={pageAccent} accentDark={accentDark} published={published}
                                         navigate={navigate} openProject={openProject} viewingProject={viewingProject} setViewingProject={() => navigate("projects")} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
