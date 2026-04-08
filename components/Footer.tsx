export default function Footer() {
  return (
    <footer className="py-6 px-4 border-t border-gray-200 relative z-10 bg-white">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center shrink-0 w-5 h-5">
            <img
              src="https://cintrico.com/cintrico-icon.png?v=2"
              alt="Cintrico"
              className="w-full h-full object-contain spin-slow"
            />
          </div>
          <img
            src="https://cintrico.com/cintrico-wordmark.png"
            alt="Cintrico"
            className="h-[18px] object-contain opacity-80"
          />
        </div>

        {/* Links */}
        <div className="flex items-center gap-4 text-[13px] font-medium text-gray-500">
          <a href="https://cintrico.com/privacy" className="hover:text-gray-900 transition-colors">Privacy</a>
          <span className="text-gray-300">|</span>
          <a href="https://cintrico.com/terms" className="hover:text-gray-900 transition-colors">Terms</a>
          <span className="text-gray-300">|</span>
          <span className="text-gray-400">&copy; 2026 Cintrico</span>
        </div>
      </div>
    </footer>
  );
}
