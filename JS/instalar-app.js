// ======================================================
// PetTok - Instalar aplicativo (APK) na tela de Configurações
// - A opção só aparece quando o usuário está na WEB.
// - Dentro do APK (WebView/TWA/PWA instalado) ela fica oculta.
// ======================================================
(function () {

    // Caminho do APK (coloque o arquivo na pasta APK/)
    const APK_URL = 'APK/pettok.apk';
    const APK_NOME = 'PetTok.apk';

    // ---------- Web ou app? ----------
    function estaNoApp() {
        try {
            const params = new URLSearchParams(location.search);

            // O APK pode abrir o site com ?app=1 (guardamos para as próximas telas)
            if (params.get('app') === '1' || params.get('source') === 'app') {
                sessionStorage.setItem('pettok-is-app', '1');
            }
            if (sessionStorage.getItem('pettok-is-app') === '1') return true;
        } catch (e) { /* storage bloqueado: segue com os outros sinais */ }

        const ua = navigator.userAgent || '';

        // PWA instalado / TWA (Chrome Custom Tab em modo app)
        if (window.matchMedia) {
            if (matchMedia('(display-mode: standalone)').matches ||
                matchMedia('(display-mode: fullscreen)').matches ||
                matchMedia('(display-mode: minimal-ui)').matches) return true;
        }
        if (window.navigator.standalone === true) return true;                 // iOS "Tela de Início"
        if ((document.referrer || '').startsWith('android-app://')) return true; // TWA

        // Pontes de frameworks de app (Capacitor, Cordova, React Native, Flutter, WebView Android)
        if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' &&
            window.Capacitor.isNativePlatform()) return true;
        if (window.cordova || window.ReactNativeWebView || window.flutter_inappwebview ||
            window.AndroidInterface || window.PetTokApp) return true;

        // User-Agent: Android WebView ("; wv)") ou identificador próprio do app
        if (/; wv\)/.test(ua) || /PetTokApp/i.test(ua)) return true;
        if (/Android.*Version\/\d+\.\d+.*Chrome\/[\d.]+ Mobile/.test(ua)) return true; // WebView antigo

        return false;
    }

    function ehIOS() {
        return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    }

    // ---------- Janela "Deseja instalar nosso APP?" ----------
    function abrir() {
        const m = document.getElementById('installModal');
        if (m) m.classList.add('open');
    }

    function fechar() {
        const m = document.getElementById('installModal');
        if (m) m.classList.remove('open');
    }

    async function instalar() {
        fechar();

        if (ehIOS()) {
            toast('O APK é só para Android. No iPhone: Compartilhar › Adicionar à Tela de Início.');
            return;
        }

        // Se o arquivo ainda não foi publicado, avisa em vez de dar erro 404
        try {
            const r = await fetch(APK_URL, { method: 'HEAD' });
            if (!r.ok) { toast('O aplicativo ainda não está disponível para download.'); return; }
        } catch (e) { /* sem como checar (ex.: arquivo local): tenta baixar mesmo assim */ }

        const a = document.createElement('a');
        a.href = APK_URL;
        a.download = APK_NOME;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast('Baixando o aplicativo...');
    }

    document.addEventListener('DOMContentLoaded', () => {
        const row = document.getElementById('installRow');
        const modal = document.getElementById('installModal');
        if (!row || !modal) return;

        // Dentro do APK a opção nem aparece
        if (estaNoApp()) { row.remove(); modal.remove(); return; }

        row.hidden = false;
        row.addEventListener('click', abrir);
        document.getElementById('installYes').addEventListener('click', instalar);
        document.getElementById('installNo').addEventListener('click', fechar);
        modal.addEventListener('click', e => { if (e.target === modal) fechar(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
    });

})();
