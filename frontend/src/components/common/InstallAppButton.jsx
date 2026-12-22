import { CheckCircle2, Download, ExternalLink, Info, X } from "lucide-react";
import { useEffect, useState } from "react";
import useInstallPrompt from "../../hooks/useInstallPrompt";

const getBrowserInstructions = () => {
  if (typeof navigator === "undefined") return "Open your browser menu and choose Install app or Add to Home screen.";

  const userAgent = navigator.userAgent.toLowerCase();
  const isAppleMobile = /iphone|ipad|ipod/.test(userAgent);
  const isSafari = /safari/.test(userAgent) && !/chrome|crios|android/.test(userAgent);
  const isAndroid = /android/.test(userAgent);
  const isChromium = /chrome|crios|edg\//.test(userAgent);

  if (isAppleMobile && isSafari) {
    return "In Safari, tap Share, choose Add to Home Screen, then tap Add.";
  }
  if (isAndroid && isChromium) {
    return "Open the browser menu (⋮), then choose Install app or Add to Home screen.";
  }
  if (isChromium) {
    return "Use the install icon in the address bar, or open the browser menu and choose Install Drive Monitor.";
  }
  return "Open your browser menu and choose Install app or Add to Home screen, if available.";
};

export default function InstallAppButton() {
  const { canInstall, installed, installing, install } = useInstallPrompt();
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    if (!showInstructions) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setShowInstructions(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showInstructions]);

  if (installed) {
    return (
      <span className="install-app-status" role="status">
        <CheckCircle2 size={16} aria-hidden="true" />
        App installed
      </span>
    );
  }

  const openInstructions = () => setShowInstructions(true);
  const handleClick = () => {
    if (canInstall) {
      void install();
      return;
    }
    openInstructions();
  };

  return (
    <div className="install-app-control">
      <button
        className="button button-ghost install-app-button"
        type="button"
        onClick={handleClick}
        disabled={installing}
        aria-haspopup={canInstall ? undefined : "dialog"}
        aria-expanded={!canInstall && showInstructions}
        title={canInstall ? "Install Danfoss Drive Monitoring" : "View installation instructions"}
      >
        <Download size={16} aria-hidden="true" />
        {installing ? "Installing..." : canInstall ? "Install App" : "Install instructions"}
      </button>
      {showInstructions && (
        <div className="install-app-popover" role="dialog" aria-label="Install app instructions">
          <div className="install-app-popover__header">
            <div><strong>Install Drive Monitor</strong><span>Use your browser’s install option.</span></div>
            <button className="icon-button" type="button" onClick={() => setShowInstructions(false)} aria-label="Close installation instructions">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p><Info size={16} aria-hidden="true" />{getBrowserInstructions()}</p>
          <a href="https://web.dev/learn/pwa/installation" target="_blank" rel="noreferrer">
            Installation help <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
