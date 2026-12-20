export default function Btn({ href, onClick, children, outline, style = {} }) {
    const Tag = href ? "a" : "button";
    return (
        <Tag href={href} onClick={onClick}
                className="special-elite uppercase text-xs tracking-widest px-4 py-2 cursor-pointer"
                style={{ border: "2px solid var(--border)", background: outline ? "transparent" : undefined, color: outline ? "var(--text)" : "#fff", letterSpacing: "2px", ...style }}>
            {children}
        </Tag>
    );
}
