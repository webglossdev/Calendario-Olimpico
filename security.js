// ═══════════════════════════════════════════════════════════════
// Calendário Olímpico — security.js
// Solução Problema 4: Bloqueio Geográfico, Detecção de VPN e
// Mecanismo de Rastreamento de "Troca de Identidade" (identity_switch)
// com Tratamento Anti-Injustiça para Regiões de Fronteira.
// ═══════════════════════════════════════════════════════════════

(function () {
    'use strict';

    const PENDING_SWITCH_KEY = 'pending_vpn_switch';
    const BORDER_PASS_KEY    = 'calolimpico_border_pass';
    const SIMULATED_GEO_KEY  = 'calolimpico_simulated_geo';
    const PASS_VALIDITY_DAYS = 7;
    const SWITCH_WINDOW_MS   = 15 * 60 * 1000; // 15 minutes correlation window

    // Known Datacenter / VPN ASNs (M247, Choopa, Datacamp, Nord, Proton, Surfshark, AWS, GCP, Tor, Cloudflare WARP)
    const KNOWN_VPN_ASNS = new Set([
        9009,   // M247 Ltd (Proton, Surfshark, etc.)
        20473,  // Choopa / The Constant Company (Vultr)
        209242, // Cloudflare WARP
        60068,  // Datacamp Limited
        16276,  // OVH SAS
        14061,  // DigitalOcean
        16509,  // Amazon AWS
        15169,  // Google Cloud
        13335,  // Cloudflare Datacenter
        396982, // Google Cloud Enterprise
        212238, // Datacamp Europe
        206092, // NordVPN Infrastructure
        51852,  // Private Internet Access
        62240   // Clouvider
    ]);

    // Brazilian Frontier Cities list for instant relief form
    const FRONTIER_CITIES = [
        { city: 'Foz do Iguaçu', uf: 'PR', country_border: 'Paraguai / Argentina' },
        { city: 'Ponta Porã', uf: 'MS', country_border: 'Paraguai' },
        { city: 'Corumbá', uf: 'MS', country_border: 'Bolívia' },
        { city: 'Santana do Livramento', uf: 'RS', country_border: 'Uruguai' },
        { city: 'Uruguaiana', uf: 'RS', country_border: 'Argentina' },
        { city: 'Jaguarão', uf: 'RS', country_border: 'Uruguai' },
        { city: 'Chuí', uf: 'RS', country_border: 'Uruguai' },
        { city: 'Tabatinga', uf: 'AM', country_border: 'Colômbia / Peru' },
        { city: 'Pacaraima', uf: 'RR', country_border: 'Venezuela' },
        { city: 'Epitaciolândia / Brasiléia', uf: 'AC', country_border: 'Bolívia' },
        { city: 'Guajará-Mirim', uf: 'RO', country_border: 'Bolívia' },
        { city: 'Outra Cidade de Fronteira', uf: 'BR', country_border: 'América do Sul' }
    ];

    // Brazilian Timezone validation
    const BRAZIL_TIMEZONES = new Set([
        'America/Sao_Paulo',
        'America/Campo_Grande',
        'America/Cuiaba',
        'America/Manaus',
        'America/Belem',
        'America/Fortaleza',
        'America/Recife',
        'America/Porto_Velho',
        'America/Rio_Branco',
        'America/Boa_Vista',
        'America/Maceio',
        'America/Bahia',
        'America/Noronha',
        'America/Araguaina',
        'America/Santarem'
    ]);

    // ─── Helpers ─────────────────────────────────────────────────
    function getCookie(name) {
        const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
        return match ? decodeURIComponent(match[3]) : null;
    }

    function setCookie(name, value, days) {
        const expires = new Date(Date.now() + days * 864e5).toUTCString();
        document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    }

    // ─── Border Pass Management ──────────────────────────────────
    function getActiveBorderPass() {
        try {
            const raw = localStorage.getItem(BORDER_PASS_KEY) || getCookie(BORDER_PASS_KEY);
            if (!raw) return null;
            const pass = JSON.parse(raw);
            if (pass.expires_at && pass.expires_at > Date.now()) {
                return pass;
            }
            // Expired
            localStorage.removeItem(BORDER_PASS_KEY);
        } catch (_) {}
        return null;
    }

    function issueBorderPass(cityName, uf) {
        const expiresAt = Date.now() + (PASS_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
        const pass = {
            id: 'pass_' + Math.random().toString(36).substring(2, 9),
            issued_at: Date.now(),
            expires_at: expiresAt,
            city: cityName,
            uf: uf,
            reason: 'FRONTIER_VERIFIED'
        };
        const passJson = JSON.stringify(pass);
        try {
            localStorage.setItem(BORDER_PASS_KEY, passJson);
            setCookie(BORDER_PASS_KEY, passJson, PASS_VALIDITY_DAYS);
        } catch (_) {}
        return pass;
    }

    // ─── Geo Probe & Headers Reader ──────────────────────────────
    async function resolveNetworkGeo() {
        // 1. Check for manual developer/admin simulation in localStorage
        const sim = localStorage.getItem(SIMULATED_GEO_KEY);
        if (sim) {
            try { return JSON.parse(sim); } catch (_) {}
        }

        // 2. Check injected Cloudflare/Vercel headers or Vercel Edge route (/api/geo)
        if (window.__CF_GEO) {
            return window.__CF_GEO;
        }

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 1800);
            const resEdge = await fetch('/api/geo', {
                signal: controller.signal,
                headers: { 'Accept': 'application/json' }
            });
            clearTimeout(timeoutId);
            if (resEdge.ok) {
                const dataEdge = await resEdge.json();
                if (dataEdge && dataEdge.country) {
                    return {
                        country: dataEdge.country,
                        region: dataEdge.region || 'SP',
                        city: dataEdge.city || 'São Paulo',
                        asn: dataEdge.asn ? parseInt(String(dataEdge.asn).replace(/\D/g, ''), 10) : 28573,
                        isp: dataEdge.isp || 'Operadora Nacional',
                        ip: 'ANONYMIZED_AT_EDGE'
                    };
                }
            }
        } catch (_) {}

        // 3. Fallback client probe via Cloudflare trace endpoint
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2500);

            const res = await fetch('https://speed.cloudflare.com/meta', {
                signal: controller.signal,
                headers: { 'Accept': 'application/json' }
            });
            clearTimeout(timeoutId);

            if (res.ok) {
                const data = await res.json();
                return {
                    country: data.country || 'BR',
                    region: data.region || 'SP',
                    city: data.city || 'São Paulo',
                    asn: data.asn ? parseInt(data.asn, 10) : 28573,
                    isp: data.asOrganization || 'Operadora Brasileira',
                    ip: 'ANONYMIZED_AT_EDGE'
                };
            }
        } catch (_) {}

        // 4. Fallback inference from browser signals
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        const lang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
        const isLikelyBr = BRAZIL_TIMEZONES.has(tz) || lang.includes('pt');

        return {
            country: isLikelyBr ? 'BR' : 'US',
            region: isLikelyBr ? 'SP' : 'CA',
            city: isLikelyBr ? 'São Paulo' : 'San Francisco',
            asn: isLikelyBr ? 28573 : 15169,
            isp: isLikelyBr ? 'Provedora Residencial Brasil' : 'Datacenter Proxy',
            ip: 'ANONYMIZED_AT_EDGE'
        };
    }

    const GEO_DISMISS_KEY = 'calolimpico_geo_banner_dismissed_v1';

    function escapeSecHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function openSecurityDialog(dialog) {
        if (!dialog) return;
        if (window.CalendarioShell && typeof window.CalendarioShell.openDialog === 'function') {
            window.CalendarioShell.openDialog(dialog);
            return;
        }
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
    }

    function closeSecurityDialog(dialog) {
        if (!dialog) return;
        if (window.CalendarioShell && typeof window.CalendarioShell.closeDialog === 'function') {
            window.CalendarioShell.closeDialog(dialog);
            return;
        }
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
    }

    function openFrontierDialog({ country, asn, isp, isVpn, tz, isTzBrazil, strictMode = false }) {
        const prev = document.getElementById('frontier-pass-dialog');
        if (prev) prev.remove();

        const dialog = document.createElement('dialog');
        dialog.id = 'frontier-pass-dialog';
        dialog.className = 'co-dialog co-dialog--compact';
        dialog.setAttribute('closedby', strictMode ? 'none' : 'any');
        dialog.setAttribute('aria-labelledby', 'geo-dialog-title');

        const safeCountry = escapeSecHtml(country || 'Exterior');
        const safeIsp = escapeSecHtml(isp || (asn ? `AS${asn}` : 'Rede externa'));
        const safeTz = escapeSecHtml(tz);

        dialog.innerHTML = `
            <div class="co-dialog__surface">
                <header class="co-dialog__header">
                    <div class="co-dialog__title-wrap">
                        <span class="badge-pill badge-pill--gold">
                            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-shield"/></svg>
                            ${isVpn ? 'Proxy / VPN detectada' : 'Conexão fora do território'}
                        </span>
                        <h2 id="geo-dialog-title" class="co-dialog__title">Verificação regional da conexão</h2>
                    </div>
                    ${strictMode ? '' : `
                    <button type="button" class="btn-icon-close" data-close-geo aria-label="Fechar janela">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-xmark"/></svg>
                    </button>`}
                </header>

                <div class="co-dialog__body stack-md">
                    <p class="muted-copy">
                        ${isVpn
                            ? `Detectamos tráfego roteado por VPN, proxy ou datacenter (<code>AS${escapeSecHtml(asn)} — ${safeIsp}</code>). Se estiver em cidade brasileira ou rede escolar, você pode revalidar ou emitir um Passe de Fronteira de 7 dias.`
                            : `Seu IP aparenta origem fora do Brasil (<strong>${safeCountry}</strong>). Para proteger a infraestrutura gratuita dedicada a estudantes brasileiros, oferecemos emissão instantânea de Passe de Fronteira caso esteja em território nacional.`
                        }
                    </p>

                    <dl class="geo-meta-list">
                        <div>
                            <dt>Origem detectada</dt>
                            <dd class="tabular">${safeCountry}${isVpn ? ' (VPN / Servidor)' : ''}</dd>
                        </div>
                        <div>
                            <dt>Provedor</dt>
                            <dd>${safeIsp}</dd>
                        </div>
                        <div>
                            <dt>Fuso horário local</dt>
                            <dd class="tabular">${safeTz} · ${isTzBrazil ? 'Compatível com BR' : 'Fuso externo'}</dd>
                        </div>
                    </dl>

                    <div class="frontier-box stack-sm">
                        <div class="field">
                            <label for="frontier-city-select">Cidade brasileira ou região de fronteira</label>
                            <select id="frontier-city-select">
                                ${FRONTIER_CITIES.map(c => `<option value="${escapeSecHtml(c.city)} - ${escapeSecHtml(c.uf)}">${escapeSecHtml(c.city)} (${escapeSecHtml(c.uf)}) — Fronteira ${escapeSecHtml(c.country_border)}</option>`).join('')}
                            </select>
                        </div>
                        <button type="button" id="btn-request-border-pass" class="btn btn--prominent btn--full">
                            Emitir Passe Temporário de Fronteira (7 dias)
                        </button>
                        <button type="button" id="btn-reload-after-vpn" class="btn btn--tinted btn--full">
                            Já desliguei minha VPN / Revalidar conexão
                        </button>
                    </div>
                </div>

                <footer class="co-dialog__footer">
                    <a href="privacidade.html" class="btn-plain">Privacidade e transparência territorial &rarr;</a>
                </footer>
            </div>
        `;

        document.body.appendChild(dialog);
        if (window.CalendarioShell && typeof window.CalendarioShell.bindDialogAccessibility === 'function') {
            window.CalendarioShell.bindDialogAccessibility(dialog);
        }

        const closeBtn = dialog.querySelector('[data-close-geo]');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => closeSecurityDialog(dialog));
        }

        const reloadBtn = dialog.querySelector('#btn-reload-after-vpn');
        if (reloadBtn) {
            reloadBtn.addEventListener('click', () => window.location.reload());
        }

        const borderPassBtn = dialog.querySelector('#btn-request-border-pass');
        const citySelect = dialog.querySelector('#frontier-city-select');
        if (borderPassBtn && citySelect) {
            borderPassBtn.addEventListener('click', () => {
                const [cityName, uf] = citySelect.value.split(' - ');
                issueBorderPass(cityName, uf || 'BR');

                if (window.CalendarioTelemetry) {
                    window.CalendarioTelemetry.trackBorderReport({
                        detected_country: country,
                        detected_isp_asn: `AS${asn} - ${isp}`,
                        user_claimed_city_uf: citySelect.value,
                        temporary_pass_granted: true
                    });
                }

                const banner = document.getElementById('territorial-advisory-banner');
                if (banner) banner.remove();
                closeSecurityDialog(dialog);

                if (window.CalendarioTelemetry && window.CalendarioTelemetry.trackSessionStart) {
                    window.CalendarioTelemetry.trackSessionStart({
                        country: 'BR (Passe Fronteira)',
                        region: uf,
                        city: cityName,
                        isp: isp,
                        asn: asn
                    });
                }

                showWelcomeToast(`Passe de fronteira emitido para ${cityName}. Acesso válido por 7 dias.`);
            });
        }

        openSecurityDialog(dialog);
    }

    // ─── Non-Blocking Territorial Advisory Banner Renderer ──────
    function showRestrictedModal({ country, asn, isp, reason }) {
        const isVpn = reason === 'VPN_ASN_DETECTED';
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Desconhecido';
        const isTzBrazil = BRAZIL_TIMEZONES.has(tz);

        if (window.CALENDARIO_STRICT_GEO === true) {
            openFrontierDialog({ country, asn, isp, isVpn, tz, isTzBrazil, strictMode: true });
            return;
        }

        try {
            if (sessionStorage.getItem(GEO_DISMISS_KEY) === '1') return;
        } catch (_) {}

        const existing = document.getElementById('territorial-advisory-banner');
        if (existing) existing.remove();

        const safeCountry = escapeSecHtml(country || 'Exterior');
        const safeIsp = escapeSecHtml(isp || `AS${asn || 'Externo'}`);

        const banner = document.createElement('aside');
        banner.id = 'territorial-advisory-banner';
        banner.className = 'advisory-banner';
        banner.setAttribute('aria-label', 'Aviso territorial de conexão');
        banner.innerHTML = `
            <div class="wrap advisory-banner__inner">
                <div class="advisory-banner__copy">
                    <svg class="icon icon--sm" aria-hidden="true"><use href="#i-shield"/></svg>
                    <span>
                        ${isVpn
                            ? `Conexão via VPN/Proxy detectada (<strong>${safeIsp}</strong>). A navegação segue liberada.`
                            : `Conexão aparente fora do Brasil (<strong>${safeCountry}</strong>). Se estiver em região de fronteira, emita o passe local.`
                        }
                    </span>
                </div>
                <div class="advisory-banner__actions">
                    <button type="button" id="btn-open-frontier-dialog" class="btn btn--tinted btn--small">Passe de Fronteira</button>
                    <button type="button" id="btn-dismiss-geo-banner" class="btn-plain">Dispensar aviso</button>
                </div>
            </div>
        `;

        const header = document.querySelector('header.site-header, header#navbar, header.navbar--admin');
        if (header && header.parentNode) {
            header.insertAdjacentElement('afterend', banner);
        } else {
            document.body.prepend(banner);
        }

        const openBtn = banner.querySelector('#btn-open-frontier-dialog');
        if (openBtn) {
            openBtn.addEventListener('click', () => {
                openFrontierDialog({ country, asn, isp, isVpn, tz, isTzBrazil, strictMode: false });
            });
        }

        const dismissBtn = banner.querySelector('#btn-dismiss-geo-banner');
        if (dismissBtn) {
            dismissBtn.addEventListener('click', () => {
                try { sessionStorage.setItem(GEO_DISMISS_KEY, '1'); } catch (_) {}
                banner.remove();
            });
        }
    }

    function showWelcomeToast(msg) {
        if (window.CalendarioShell && typeof window.CalendarioShell.toast === 'function') {
            window.CalendarioShell.toast(msg, 'success');
            return;
        }
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toasts';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = 'toast toast--success';
        toast.setAttribute('role', 'status');
        const span = document.createElement('span');
        span.textContent = msg;
        toast.appendChild(span);
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }

    // ─── Identity Switch Check ───────────────────────────────────
    function checkIdentitySwitch(realGeo) {
        let pendingRaw = localStorage.getItem(PENDING_SWITCH_KEY) || getCookie(PENDING_SWITCH_KEY);
        if (!pendingRaw) return;

        try {
            const pending = JSON.parse(pendingRaw);
            const now = Date.now();
            const timeDiff = now - pending.timestamp;

            if (timeDiff <= SWITCH_WINDOW_MS) {
                const timeToDisableVpnSec = Math.max(1, Math.round(timeDiff / 1000));

                // Log the identity_switch event
                if (window.CalendarioTelemetry) {
                    window.CalendarioTelemetry.trackIdentitySwitch({
                        time_to_disable_vpn_sec: timeToDisableVpnSec,
                        fake_country: pending.masked_country,
                        fake_isp_asn: pending.masked_isp_asn,
                        real_country: realGeo.country || 'BR',
                        real_uf: realGeo.region || 'BR',
                        real_city: realGeo.city || 'Brasil',
                        real_isp_asn: `AS${realGeo.asn || '28573'} - ${realGeo.isp || 'Provedor Real'}`
                    });
                }

                showWelcomeToast(`VPN desativada com sucesso! Conexão real reconhecida em ${timeToDisableVpnSec}s.`);
            }

            // Clear pending record
            localStorage.removeItem(PENDING_SWITCH_KEY);
            setCookie(PENDING_SWITCH_KEY, '', -1);
        } catch (e) {
            console.error('Error processing identity_switch:', e);
        }
    }

    // ─── Main Security Pipeline ──────────────────────────────────
    async function enforceTerritorialSecurity() {
        // 1. Check for valid 7-day border pass
        const borderPass = getActiveBorderPass();
        if (borderPass) {
            // User has an active border pass, allow without block
            return;
        }

        // 2. Resolve Geo & Network
        const geo = await resolveNetworkGeo();

        const isForeign = (geo.country || 'BR') !== 'BR';
        const isVpnAsn = geo.asn && KNOWN_VPN_ASNS.has(parseInt(geo.asn, 10));

        if (isForeign || isVpnAsn) {
            const blockReason = isVpnAsn ? 'VPN_ASN_DETECTED' : 'FOREIGN_IP';
            const maskedIspAsn = `AS${geo.asn || 'N/D'} - ${geo.isp || 'Desconhecida'}`;

            // Step 1: Save Pending Switch Package
            const pendingPayload = {
                timestamp: Date.now(),
                masked_country: geo.country || 'EXTERIOR',
                masked_isp_asn: maskedIspAsn,
                block_reason: blockReason
            };

            const payloadStr = JSON.stringify(pendingPayload);
            try {
                localStorage.setItem(PENDING_SWITCH_KEY, payloadStr);
                setCookie(PENDING_SWITCH_KEY, payloadStr, 1);
            } catch (_) {}

            // Track access_blocked in telemetry
            if (window.CalendarioTelemetry) {
                window.CalendarioTelemetry.trackAccessBlocked({
                    blocked_country: geo.country,
                    blocked_region: geo.region,
                    blocked_isp_asn: maskedIspAsn,
                    block_reason: blockReason
                });
            }

            // Step 2: Render Territorial Restriction Page
            showRestrictedModal({
                country: geo.country,
                asn: geo.asn,
                isp: geo.isp,
                reason: blockReason
            });
            return;
        }

        // If not blocked, check if user just switched from VPN to Real Connection (Step 3)
        checkIdentitySwitch(geo);

        // Track session start with real geo
        if (window.CalendarioTelemetry) {
            window.CalendarioTelemetry.trackSessionStart(geo);
        }
    }

    // Expose simulation helper for admin dashboard
    window.CalendarioSecurity = {
        simulateGeo(geoData) {
            try { sessionStorage.removeItem(GEO_DISMISS_KEY); } catch (_) {}
            if (!geoData) {
                localStorage.removeItem(SIMULATED_GEO_KEY);
            } else {
                localStorage.setItem(SIMULATED_GEO_KEY, JSON.stringify(geoData));
            }
            window.location.reload();
        },
        getActiveBorderPass,
        issueBorderPass,
        clearBorderPass() {
            localStorage.removeItem(BORDER_PASS_KEY);
            setCookie(BORDER_PASS_KEY, '', -1);
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enforceTerritorialSecurity);
    } else {
        enforceTerritorialSecurity();
    }
})();
