export default function Footer() {
    return (
        <footer style={{
            marginTop: 'auto',
            padding: '2rem 0',
            textAlign: 'center',
            fontSize: '0.875rem',
            color: 'var(--text-muted)',
            borderTop: '1px solid var(--border-color)'
        }}>
            <div className="container">
                &copy; {new Date().getFullYear()} Uptime HC.
                <span style={{ marginLeft: '0.5rem' }}>
                    Developed by <a href="https://github.com/EPX-PANCA" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>EPX-PANCA</a>
                </span>
            </div>
        </footer>
    );
}
