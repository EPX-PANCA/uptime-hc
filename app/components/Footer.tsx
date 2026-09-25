export default function Footer() {
    return (
        <footer className="footer">
            <div>
                © {new Date().getFullYear()} Uptime HC ·
                <span style={{ marginLeft: '0.4rem' }}>
                    Built by{' '}
                    <a href="https://github.com/EPX-PANCA" target="_blank" rel="noopener noreferrer">
                        EPX-PANCA
                    </a>
                </span>
            </div>
        </footer>
    );
}
