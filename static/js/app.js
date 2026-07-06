(() => {
    const DEFAULT_CENTER = [40.7128, -74.006];
    const DEFAULT_ZOOM = 12;

    const CRIME_PIN_SVGS = {
        Theft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 10H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><circle cx="12" cy="13" r="1.5" fill="currentColor" stroke="none"/></svg>`,
        Vandalism: `<svg class="spray-can-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g class="spray-mist"><circle class="spray-particle" cx="3.3" cy="7.9" r="0.38" fill="#ff9ec4" stroke="none"/><circle class="spray-particle" cx="2.6" cy="7.3" r="0.35" fill="#7ee8ff" stroke="none"/><circle class="spray-particle" cx="2.6" cy="8.5" r="0.35" fill="#ffd166" stroke="none"/><circle class="spray-particle" cx="1.9" cy="6.7" r="0.34" fill="#c9ff7e" stroke="none"/><circle class="spray-particle" cx="1.9" cy="7.9" r="0.36" fill="#ff9ec4" stroke="none"/><circle class="spray-particle" cx="1.9" cy="9.1" r="0.34" fill="#7ee8ff" stroke="none"/><circle class="spray-particle" cx="1.2" cy="6.1" r="0.32" fill="#ffd166" stroke="none"/><circle class="spray-particle" cx="1.2" cy="7.1" r="0.33" fill="#c9ff7e" stroke="none"/><circle class="spray-particle" cx="1.2" cy="8.7" r="0.33" fill="#ff9ec4" stroke="none"/><circle class="spray-particle" cx="1.2" cy="9.7" r="0.32" fill="#7ee8ff" stroke="none"/><circle class="spray-particle" cx="0.5" cy="5.6" r="0.3" fill="#c9ff7e" stroke="none"/><circle class="spray-particle" cx="0.5" cy="6.6" r="0.3" fill="#ff9ec4" stroke="none"/><circle class="spray-particle" cx="0.5" cy="7.6" r="0.32" fill="#ffd166" stroke="none"/><circle class="spray-particle" cx="0.5" cy="8.6" r="0.3" fill="#7ee8ff" stroke="none"/><circle class="spray-particle" cx="0.5" cy="9.6" r="0.3" fill="#c9ff7e" stroke="none"/><circle class="spray-particle" cx="0.5" cy="10.2" r="0.28" fill="#ff9ec4" stroke="none"/></g><rect x="5.2" y="6.8" width="5.8" height="2.2" rx="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="7.9" r="1" fill="currentColor" stroke="none"/><rect x="11" y="7" width="7.5" height="12.5" rx="2" fill="currentColor" stroke="none"/><rect x="12" y="3.5" width="5.5" height="3.5" rx="1.2" fill="currentColor" stroke="none"/><circle cx="14.8" cy="4.8" r="0.9" fill="#ffd6de" stroke="none"/></svg>`,
        "Vehicle break-in": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16l-1.5 5H5.5L4 12z"/><path d="M5 12l2-4h10l2 4"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/></svg>`,
        "Stolen package": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8l8-4 8 4v8l-8 4-8-4V8z"/><path d="M12 4v16"/><path d="M4 8l8 4 8-4"/></svg>`,
        Trespassing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10l8-6 8 6v10"/><path d="M10 20v-6h4v6"/><rect x="9" y="12" width="6" height="4" rx="0.5"/></svg>`,
        Other: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="3"/><path d="M8 20v-1a4 4 0 0 1 8 0v1"/><path d="M9 14h6"/><path d="M10 11h4"/></svg>`,
    };

    const LANTERN_INSTAGRAM_URL = "https://www.instagram.com/lantern";
    const LANTERN_FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61591387514995";

    const CRIME_LEGEND_ORDER = ["Theft", "Trespassing", "Vehicle break-in", "Stolen package", "Vandalism", "Other"];

    const CRIME_LABELS = {
        Theft: "Theft",
        Vandalism: "Vandalism",
        "Vehicle break-in": "Vehicle break-in",
        "Stolen package": "Stolen package",
        Trespassing: "House",
        Other: "Other",
    };

    const CRIME_LEGEND_LABELS = {
        Theft: "Theft",
        Trespassing: "Trespassing",
        "Vehicle break-in": "Vehicle break-in",
        "Stolen package": "Stolen package",
        Vandalism: "Vandalism",
        Other: "Other",
    };

    const CRIME_FULL_LABELS = {
        Theft: "Theft / Pickpocketing",
        Vandalism: "Vandalism / Graffiti",
        "Vehicle break-in": "Vehicle break-in",
        "Stolen package": "Stolen package",
        Trespassing: "Trespassing",
        Other: "Other",
    };

    const HOTSPOT_GRID_DEG = 0.009;
    const GEOLOCATE_LABEL = "Use My Current Location";
    const GEO_TARGET_ACCURACY_M = 25;
    const GEO_GOOD_ENOUGH_ACCURACY_M = 60;
    const GEO_MIN_WAIT_MS = 400;
    const GEO_GOOD_ENOUGH_WAIT_MS = 1500;
    const GEO_MAX_WAIT_MS = 12000;
    const GEO_FAST_OPTIONS = {
        enableHighAccuracy: false,
        maximumAge: 30000,
        timeout: 5000,
    };
    const GEO_REFINE_OPTIONS = {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: GEO_MAX_WAIT_MS,
    };

    let map, userMarker, userAccuracyCircle, reportMarkersLayer, hotspotLayer;
    let geoWatchId = null;
    let reportMarkersById = {};
    let mapAnalyticsMode = false;
    let userLat = null;
    let userLng = null;
    let userLocationName = "";
    let userPostalCode = null;
    let loadedReports = [];
    let reportsPostalFilter = "";
    let pendingShareReportId = getSharedReportId();
    let hasFocusedSharedReport = false;

    const THEME_STORAGE_KEY = "lantern-theme";
    const ALERTS_STORAGE_KEY = "lantern-alert-subs";

    const els = {
        geolocate: document.getElementById("btn-geolocate"),
        search: document.getElementById("btn-search"),
        searchInput: document.getElementById("location-search"),
        selectedLocation: document.getElementById("selected-location"),
        locationLabel: document.getElementById("location-label"),
        form: document.getElementById("report-form"),
        crimeType: document.getElementById("crime-type"),
        description: document.getElementById("description"),
        incidentDate: document.getElementById("incident-date"),
        incidentDateDisplay: document.getElementById("incident-date-display"),
        incidentDateTrigger: document.getElementById("incident-date-trigger"),
        incidentDateCalendar: document.getElementById("incident-date-calendar"),
        calMonthYear: document.getElementById("cal-month-year"),
        calDays: document.getElementById("cal-days"),
        incidentTime: document.getElementById("incident-time"),
        incidentTimeDisplay: document.getElementById("incident-time-display"),
        incidentTimeTrigger: document.getElementById("incident-time-trigger"),
        incidentTimeClock: document.getElementById("incident-time-clock"),
        clockHour: document.getElementById("clock-hour"),
        clockMinute: document.getElementById("clock-minute"),
        clockAmpm: document.getElementById("clock-ampm"),
        reportLocation: document.getElementById("report-location"),
        hasPhotoRef: document.getElementById("has-photo-ref"),
        hasVideoRef: document.getElementById("has-video-ref"),
        formMessage: document.getElementById("form-message"),
        reportsList: document.getElementById("reports-list"),
        reportsHint: document.getElementById("reports-filter-hint"),
        reportsPostalSearch: document.getElementById("reports-postal-search"),
        btnReportsSearch: document.getElementById("btn-reports-search"),
        btnReportsClearSearch: document.getElementById("btn-reports-clear-search"),
        shareMessage: document.getElementById("share-message"),
        refresh: document.getElementById("btn-refresh"),
        mapLegendItems: document.getElementById("map-legend-items"),
        mapLegendCrime: document.getElementById("map-legend-crime"),
        mapLegendHeat: document.getElementById("map-legend-heat"),
        mapAnalytics: document.getElementById("btn-map-analytics"),
        mapModeHint: document.getElementById("map-mode-hint"),
        themeDay: document.getElementById("btn-theme-day"),
        themeNight: document.getElementById("btn-theme-night"),
        alertSubscribeForm: document.getElementById("alert-subscribe-form"),
        alertPostalCode: document.getElementById("alert-postal-code"),
        alertDistance: document.getElementById("alert-distance"),
        alertEmail: document.getElementById("alert-email"),
        alertMessage: document.getElementById("alert-message"),
        alertSubscriptions: document.getElementById("alert-subscriptions"),
        alertSubscriptionsList: document.getElementById("alert-subscriptions-list"),
        btnAlertSubscribe: document.getElementById("btn-alert-subscribe"),
        feedbackForm: document.getElementById("feedback-form"),
        feedbackPanel: document.getElementById("feedback-panel"),
        feedbackReportId: document.getElementById("feedback-report-id"),
        feedbackEmail: document.getElementById("feedback-email"),
        feedbackMessage: document.getElementById("feedback-message"),
        feedbackStatus: document.getElementById("feedback-status"),
        btnFeedbackSubmit: document.getElementById("btn-feedback-submit"),
    };

    function applyTheme(theme) {
        const night = theme === "night";
        document.documentElement.classList.toggle("theme-night", night);
        document.documentElement.classList.toggle("theme-day", !night);
        document.body.dataset.theme = theme;
        localStorage.setItem(THEME_STORAGE_KEY, theme);

        els.themeDay?.classList.toggle("active", !night);
        els.themeNight?.classList.toggle("active", night);
        els.themeDay?.setAttribute("aria-pressed", String(!night));
        els.themeNight?.setAttribute("aria-pressed", String(night));

        refreshMapSize();
    }

    function updateTimeThemeBadge() {
        const badge = document.getElementById("time-theme-badge");
        if (!badge) return;
        const hour = new Date().getHours();
        const isNight = hour >= 20 || hour < 7;
        badge.textContent = isNight ? "Night watch" : "Daylight mode";
    }

    function initTheme() {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        const hour = new Date().getHours();
        const autoNight = hour >= 20 || hour < 7;
        const theme = stored === "day" || stored === "night"
            ? stored
            : (autoNight ? "night" : "day");
        applyTheme(theme);
        updateTimeThemeBadge();

        els.themeDay?.addEventListener("click", () => applyTheme("day"));
        els.themeNight?.addEventListener("click", () => applyTheme("night"));
    }

    function normalizeCrimeType(crimeType) {
        if (crimeType === "Vehicle") return "Vehicle break-in";
        if (crimeType === "Package" || crimeType === "Package theft" || crimeType === "Package stolen") {
            return "Stolen package";
        }
        return CRIME_PIN_SVGS[crimeType] ? crimeType : "Other";
    }

    function getCrimeMarkerSlug(crimeType) {
        const type = normalizeCrimeType(crimeType);
        if (type === "Vehicle break-in") return "vehicle";
        if (type === "Stolen package") return "package";
        return type.toLowerCase();
    }

    function buildCrimeMarkerHtml(crimeType) {
        const type = normalizeCrimeType(crimeType);
        const svg = CRIME_PIN_SVGS[type];
        const slug = getCrimeMarkerSlug(type);
        return `<div class="crime-marker crime-marker-${slug}"><div class="crime-marker-icon">${svg}</div><div class="crime-marker-point"></div></div>`;
    }

    function renderMapLegend() {
        if (!els.mapLegendItems) return;
        els.mapLegendItems.innerHTML = CRIME_LEGEND_ORDER.map((type) => `
            <div class="legend-item">
                ${buildCrimeMarkerHtml(type)}
                <span class="legend-label">${CRIME_LEGEND_LABELS[type]}</span>
            </div>
        `).join("");
    }

    function refreshMapSize() {
        if (!map) return;
        requestAnimationFrame(() => {
            map.invalidateSize({ pan: false });
        });
    }

    function initMap() {
        const mapEl = document.getElementById("map");
        if (!mapEl || typeof L === "undefined") return;

        map = L.map(mapEl, { scrollWheelZoom: true }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19,
        }).addTo(map);

        reportMarkersLayer = L.layerGroup().addTo(map);
        hotspotLayer = L.layerGroup();
        map.on("click", (e) => setLocation(e.latlng.lat, e.latlng.lng, null));

        refreshMapSize();
        setTimeout(refreshMapSize, 200);
        window.addEventListener("resize", refreshMapSize);
    }

    function createUserIcon() {
        return L.divIcon({
            className: "user-marker-wrap",
            html: `<div class="user-marker"><span class="user-marker-dot"></span><span class="user-marker-pulse"></span></div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
        });
    }

    function createCrimeIcon(crimeType) {
        const type = normalizeCrimeType(crimeType);
        return L.divIcon({
            className: "crime-marker-wrap",
            html: buildCrimeMarkerHtml(type),
            iconSize: [36, 44],
            iconAnchor: [18, 44],
            popupAnchor: [0, -40],
        });
    }

    function clearUserAccuracyCircle() {
        if (userAccuracyCircle && map) {
            map.removeLayer(userAccuracyCircle);
            userAccuracyCircle = null;
        }
    }

    function updateUserAccuracyCircle(lat, lng, accuracyMeters) {
        if (!map || !Number.isFinite(accuracyMeters)) return;
        if (accuracyMeters <= 12) {
            clearUserAccuracyCircle();
            return;
        }

        if (userAccuracyCircle) {
            userAccuracyCircle.setLatLng([lat, lng]);
            userAccuracyCircle.setRadius(accuracyMeters);
            return;
        }

        userAccuracyCircle = L.circle([lat, lng], {
            radius: accuracyMeters,
            color: "#f5c842",
            weight: 1,
            fillColor: "#f5c842",
            fillOpacity: 0.12,
            interactive: false,
        }).addTo(map);
    }

    function throttle(fn, waitMs) {
        let lastCall = 0;
        let timer = null;
        return (...args) => {
            const now = Date.now();
            const remaining = waitMs - (now - lastCall);
            if (remaining <= 0) {
                lastCall = now;
                fn(...args);
                return;
            }
            clearTimeout(timer);
            timer = setTimeout(() => {
                lastCall = Date.now();
                fn(...args);
            }, remaining);
        };
    }

    function ensureUserMarker() {
        if (!map) return null;
        if (!userMarker) {
            userMarker = L.marker([0, 0], { icon: createUserIcon(), zIndexOffset: 1000 }).addTo(map);
        }
        return userMarker;
    }

    function setUserMarker(lat, lng, zoomLevel, options = {}) {
        if (!map) return;
        const marker = ensureUserMarker();
        marker.setLatLng([lat, lng]);
        const zoom = zoomLevel ?? (map.getZoom() || DEFAULT_ZOOM);
        const animate = options.animate !== false;
        map.setView([lat, lng], zoom, { animate });
        if (animate) refreshMapSize();
    }

    function clearGeoWatch() {
        if (geoWatchId !== null) {
            navigator.geolocation.clearWatch(geoWatchId);
            geoWatchId = null;
        }
    }

    function getGeoErrorMessage(error) {
        if (!error) {
            return "Could not get your location. Try searching instead.";
        }
        if (error.code === 1) {
            return "Location permission denied. Allow location access for this site in your browser settings, then try again.";
        }
        if (error.code === 2) {
            return "Location unavailable. Check that location services are turned on, then try again.";
        }
        if (error.code === 3 || error.message === "Location timed out") {
            return "Location timed out. Try again or search for your area instead.";
        }
        return "Could not get your location. Try searching instead.";
    }

    function getAccuratePosition(onProgress) {
        clearGeoWatch();

        let best = null;
        const startedAt = Date.now();
        let settled = false;
        let maxTimer = null;

        return new Promise((resolve, reject) => {
            const finish = (position) => {
                if (settled) return;
                settled = true;
                clearGeoWatch();
                if (maxTimer) clearTimeout(maxTimer);
                resolve(position);
            };

            const fail = (error) => {
                if (settled) return;
                if (best && Date.now() - startedAt >= GEO_MIN_WAIT_MS) {
                    finish(best);
                    return;
                }
                settled = true;
                clearGeoWatch();
                if (maxTimer) clearTimeout(maxTimer);
                reject(error);
            };

            const considerPosition = (position) => {
                const accuracy = position.coords.accuracy;
                if (!best || accuracy < best.coords.accuracy) {
                    best = position;
                }
                onProgress?.(position, best);

                const elapsed = Date.now() - startedAt;
                const bestAccuracy = best.coords.accuracy;
                if (bestAccuracy <= GEO_TARGET_ACCURACY_M && elapsed >= GEO_MIN_WAIT_MS) {
                    finish(best);
                    return true;
                }
                if (bestAccuracy <= GEO_GOOD_ENOUGH_ACCURACY_M && elapsed >= GEO_GOOD_ENOUGH_WAIT_MS) {
                    finish(best);
                    return true;
                }
                return false;
            };

            maxTimer = setTimeout(() => {
                if (best) {
                    finish(best);
                    return;
                }
                fail({ code: 3, message: "Location timed out" });
            }, GEO_MAX_WAIT_MS);

            // Chrome on Android requires geolocation calls in the same user gesture.
            // Start both APIs synchronously here instead of after async/await.
            navigator.geolocation.getCurrentPosition(
                (position) => { considerPosition(position); },
                () => {},
                GEO_FAST_OPTIONS
            );

            geoWatchId = navigator.geolocation.watchPosition(
                (position) => { considerPosition(position); },
                fail,
                GEO_REFINE_OPTIONS
            );
        });
    }

    function zoomForGeoAccuracy(accuracyMeters) {
        if (!Number.isFinite(accuracyMeters)) return 17;
        if (accuracyMeters <= 12) return 18;
        if (accuracyMeters <= 25) return 17;
        return 16;
    }

    function formatRadiusKm(km) {
        if (!Number.isFinite(km)) return "—";
        if (km < 1) return `${Math.round(km * 1000)} m`;
        if (km >= 10) return `${Math.round(km)} km`;
        const rounded = Math.round(km * 10) / 10;
        return Number.isInteger(rounded) ? `${rounded} km` : `${rounded.toFixed(1)} km`;
    }

    function formatAlertAreaLabel(sub) {
        const radiusText = formatRadiusKm(sub.radius_km);
        const postal = (sub.postal_code || "").trim();
        if (postal) return `${radiusText} of ${postal}`;
        const label = (sub.location_label || "").trim();
        if (label) return `${radiusText} around ${label}`;
        return `${radiusText} around your area`;
    }

    function prefillAlertPostalCode() {
        if (!els.alertPostalCode || els.alertPostalCode.value.trim() || !userPostalCode) return;
        els.alertPostalCode.value = userPostalCode;
    }

    function buildReportPopup(report) {
        const label = CRIME_FULL_LABELS[report.crime_type] || report.crime_type;
        const desc = escapeHtml(report.description);
        const loc = escapeHtml(report.location_name);
        const date = formatDate(report.incident_date);
        const time = formatTime(report.incident_time);
        const refs = renderMediaRefs(report);
        return `
            <div class="crime-popup">
                <strong class="crime-popup-type">${escapeHtml(label)}</strong>
                <p class="crime-popup-desc">${desc}</p>
                ${refs}
                <div class="crime-popup-meta">
                    <span>📍 ${loc}</span>
                    <span>📅 ${date} · ${time}</span>
                </div>
            </div>
        `;
    }

    function getMappableReports(reports) {
        return reports.filter((r) => r.latitude != null && r.longitude != null);
    }

    function buildHotspotCells(reports) {
        const cells = new Map();

        getMappableReports(reports).forEach((report) => {
            const gridLat = Math.floor(report.latitude / HOTSPOT_GRID_DEG);
            const gridLng = Math.floor(report.longitude / HOTSPOT_GRID_DEG);
            const key = `${gridLat},${gridLng}`;

            if (!cells.has(key)) {
                cells.set(key, {
                    count: 0,
                    latSum: 0,
                    lngSum: 0,
                    reports: [],
                });
            }

            const cell = cells.get(key);
            cell.count += 1;
            cell.latSum += report.latitude;
            cell.lngSum += report.longitude;
            cell.reports.push(report);
        });

        return Array.from(cells.values()).map((cell) => ({
            count: cell.count,
            lat: cell.latSum / cell.count,
            lng: cell.lngSum / cell.count,
            reports: cell.reports,
        }));
    }

    function getHotspotStyle(count, maxCount) {
        const ratio = maxCount > 1 ? count / maxCount : 1;

        if (count >= 4 || ratio >= 0.85) {
            return {
                level: "high",
                fill: "rgba(185, 28, 28, 0.58)",
                stroke: "#991b1b",
                radius: 520,
            };
        }
        if (count >= 3 || ratio >= 0.6) {
            return {
                level: "high",
                fill: "rgba(220, 38, 38, 0.5)",
                stroke: "#dc2626",
                radius: 440,
            };
        }
        if (count >= 2 || ratio >= 0.35) {
            return {
                level: "medium",
                fill: "rgba(249, 115, 22, 0.42)",
                stroke: "#ea580c",
                radius: 360,
            };
        }
        return {
            level: "low",
            fill: "rgba(250, 204, 21, 0.32)",
            stroke: "#ca8a04",
            radius: 280,
        };
    }

    function buildHotspotPopup(cell) {
        const types = {};
        cell.reports.forEach((report) => {
            types[report.crime_type] = (types[report.crime_type] || 0) + 1;
        });
        const breakdown = Object.entries(types)
            .map(([type, total]) => `${escapeHtml(type)}: ${total}`)
            .join(" · ");

        return `
            <div class="hotspot-popup">
                <strong>${cell.count} incident${cell.count === 1 ? "" : "s"} in this area</strong>
                <p>${breakdown}</p>
            </div>
        `;
    }

    function updateHotspotZones(reports) {
        hotspotLayer.clearLayers();
        const cells = buildHotspotCells(reports);
        if (!cells.length) return;

        const maxCount = Math.max(...cells.map((cell) => cell.count), 1);

        cells.forEach((cell) => {
            const style = getHotspotStyle(cell.count, maxCount);
            L.circle([cell.lat, cell.lng], {
                radius: style.radius,
                color: style.stroke,
                weight: 2,
                fillColor: style.fill,
                fillOpacity: 1,
                className: `hotspot-zone hotspot-zone-${style.level}`,
            })
                .bindPopup(buildHotspotPopup(cell), { maxWidth: 260, className: "crime-popup-wrap" })
                .addTo(hotspotLayer);
        });
    }

    function fitMapToReports(reports) {
        const mappable = getMappableReports(reports);
        const bounds = mappable.map((report) => [report.latitude, report.longitude]);

        if (userLat !== null && userLng !== null) {
            bounds.push([userLat, userLng]);
        }

        if (!map || !bounds.length) return;

        if (bounds.length > 1) {
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
        } else {
            map.setView(bounds[0], 14, { animate: true });
        }

        refreshMapSize();
    }

    function updateReportMarkers(reports) {
        reportMarkersLayer.clearLayers();
        reportMarkersById = {};
        const mappable = getMappableReports(reports);
        if (!mappable.length) return;

        mappable.forEach((report) => {
            const latlng = [report.latitude, report.longitude];
            const marker = L.marker(latlng, {
                icon: createCrimeIcon(report.crime_type),
            })
                .bindPopup(buildReportPopup(report), { maxWidth: 260, className: "crime-popup-wrap" })
                .addTo(reportMarkersLayer);
            reportMarkersById[report.id] = marker;
        });
    }

    function applyMapView(reports) {
        if (!map) return;

        const mapEl = document.getElementById("map");
        mapEl?.classList.toggle("map-analytics-mode", mapAnalyticsMode);

        if (mapAnalyticsMode) {
            if (reportMarkersLayer && map.hasLayer(reportMarkersLayer)) {
                map.removeLayer(reportMarkersLayer);
            }
            updateHotspotZones(reports);
            if (!map.hasLayer(hotspotLayer)) {
                hotspotLayer.addTo(map);
            }
        } else {
            if (hotspotLayer && map.hasLayer(hotspotLayer)) {
                map.removeLayer(hotspotLayer);
            }
            hotspotLayer.clearLayers();
            updateReportMarkers(reports);
            if (!map.hasLayer(reportMarkersLayer)) {
                reportMarkersLayer.addTo(map);
            }
        }

        fitMapToReports(reports);
    }

    function setMapAnalyticsMode(enabled) {
        mapAnalyticsMode = enabled;
        els.mapAnalytics?.classList.toggle("active", mapAnalyticsMode);
        els.mapAnalytics?.setAttribute("aria-pressed", String(mapAnalyticsMode));
        els.mapLegendCrime?.classList.toggle("hidden", mapAnalyticsMode);
        els.mapLegendHeat?.classList.toggle("hidden", !mapAnalyticsMode);
        els.mapModeHint?.classList.toggle("hidden", !mapAnalyticsMode);
        applyMapView(loadedReports);
    }

    function extractPostalCode(text) {
        if (!text) return null;
        const zip = text.match(/\b(\d{5})(?:-\d{4})?\b/);
        if (zip) return zip[1];
        const ca = text.match(/\b([A-Za-z]\d[A-Za-z])\s*(\d[A-Za-z]\d)\b/);
        if (ca) return `${ca[1]}${ca[2]}`.toUpperCase();
        return null;
    }

    async function reverseGeocodeDetails(lat, lng) {
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`,
                { headers: { Accept: "application/json" } }
            );
            const data = await res.json();
            const address = data.address || {};
            const postal = address.postcode
                || address.postal_code
                || extractPostalCode(data.display_name);
            return {
                displayName: data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
                postalCode: postal ? postal.replace(/\s+/g, "").toUpperCase() : null,
            };
        } catch {
            return {
                displayName: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
                postalCode: null,
            };
        }
    }

    async function reverseGeocode(lat, lng) {
        const details = await reverseGeocodeDetails(lat, lng);
        return details.displayName;
    }

    async function forwardGeocode(query) {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
            { headers: { Accept: "application/json" } }
        );
        const results = await res.json();
        if (!results.length) throw new Error("Location not found");
        return {
            lat: parseFloat(results[0].lat),
            lng: parseFloat(results[0].lon),
            name: results[0].display_name,
        };
    }

    async function setLocation(lat, lng, name, options = {}) {
        userLat = lat;
        userLng = lng;
        setUserMarker(lat, lng, options.zoom);

        if (options.showAccuracyRing) {
            updateUserAccuracyCircle(lat, lng, options.accuracyMeters);
        } else if (!options.keepAccuracyRing) {
            clearUserAccuracyCircle();
        }

        if (!name) {
            els.locationLabel.textContent = "Looking up address…";
            els.selectedLocation.classList.remove("hidden");
            const details = await reverseGeocodeDetails(lat, lng);
            name = details.displayName;
            userPostalCode = details.postalCode;
        } else {
            userPostalCode = extractPostalCode(name);
        }
        userLocationName = name;

        els.locationLabel.textContent = name;
        els.selectedLocation.classList.remove("hidden");
        els.reportLocation.placeholder = "Defaults to your selected area — edit if incident was elsewhere";

        prefillAlertPostalCode();
        loadReports();
    }

    const updateGeoProgress = throttle((latitude, longitude, accuracy) => {
        setUserMarker(latitude, longitude, zoomForGeoAccuracy(accuracy), { animate: false });
        updateUserAccuracyCircle(latitude, longitude, accuracy);
    }, 250);

    function resetGeolocateButton() {
        els.geolocate.textContent = GEOLOCATE_LABEL;
        els.geolocate.disabled = false;
    }

    function startGeolocate() {
        if (!navigator.geolocation) {
            showMessage("Geolocation is not supported by your browser.", "error");
            return;
        }
        if (!window.isSecureContext) {
            showMessage("Location requires a secure connection (HTTPS).", "error");
            return;
        }
        if (els.geolocate.disabled) return;

        clearGeoWatch();
        els.geolocate.textContent = "Locating…";
        els.geolocate.disabled = true;

        getAccuratePosition((current) => {
            const { latitude, longitude, accuracy } = current.coords;
            els.geolocate.textContent = accuracy > GEO_TARGET_ACCURACY_M
                ? "Refining…"
                : "Locating…";
            updateGeoProgress(latitude, longitude, accuracy);
        })
            .then((position) => {
                const { latitude, longitude, accuracy } = position.coords;
                resetGeolocateButton();

                setUserMarker(latitude, longitude, zoomForGeoAccuracy(accuracy));
                updateUserAccuracyCircle(latitude, longitude, accuracy);

                void setLocation(latitude, longitude, null, {
                    zoom: zoomForGeoAccuracy(accuracy),
                    showAccuracyRing: accuracy > 12,
                    accuracyMeters: accuracy,
                });

                if (accuracy > 25) {
                    showMessage(
                        `Location found (about ±${Math.round(accuracy)} m). Tap the map to fine-tune if it looks off.`,
                        "success"
                    );
                }
            })
            .catch((error) => {
                showMessage(getGeoErrorMessage(error), "error");
                clearUserAccuracyCircle();
                resetGeolocateButton();
            });
    }

    els.geolocate.addEventListener("click", startGeolocate);

    els.search.addEventListener("click", async () => {
        const query = els.searchInput.value.trim();
        if (!query) return;

        els.search.textContent = "Searching…";
        els.search.disabled = true;
        try {
            const result = await forwardGeocode(query);
            await setLocation(result.lat, result.lng, result.name);
        } catch {
            showMessage("Location not found. Try a different search.", "error");
        }
        els.search.textContent = "Search";
        els.search.disabled = false;
    });

    els.searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") els.search.click();
    });

    function showMessage(text, type) {
        els.formMessage.textContent = text;
        els.formMessage.className = `form-message ${type}`;
        els.formMessage.classList.remove("hidden");
        setTimeout(() => els.formMessage.classList.add("hidden"), 5000);
    }

    let shareMessageTimeout = null;

    function showShareMessage(text, type) {
        if (!els.shareMessage) return;
        els.shareMessage.textContent = text;
        els.shareMessage.className = `share-message ${type}`;
        els.shareMessage.classList.remove("hidden");
        clearTimeout(shareMessageTimeout);
        shareMessageTimeout = setTimeout(() => els.shareMessage.classList.add("hidden"), 5000);
    }

    function getSharedReportId() {
        const raw = new URLSearchParams(window.location.search).get("report");
        if (!raw) return null;
        const id = Number.parseInt(raw, 10);
        return Number.isFinite(id) ? id : null;
    }

    function getReportShareUrl(report) {
        const url = new URL(window.location.pathname, window.location.origin);
        url.searchParams.set("report", String(report.id));
        return url.href;
    }

    function focusSharedReport(reportId) {
        const report = loadedReports.find((r) => r.id == reportId);
        if (!report) {
            showShareMessage("This shared report is no longer available.", "error");
            return;
        }

        const card = els.reportsList.querySelector(`[data-report-id="${report.id}"]`);
        if (card) {
            card.classList.add("report-card-highlight");
            card.scrollIntoView({ behavior: "smooth", block: "center" });
            setTimeout(() => card.classList.remove("report-card-highlight"), 4000);
        }

        if (mapAnalyticsMode && report.latitude != null && report.longitude != null) {
            const target = L.latLng(report.latitude, report.longitude);
            map.setView(target, Math.max(map.getZoom(), 14));
            let nearestLayer = null;
            let nearestDistance = Infinity;
            hotspotLayer.eachLayer((layer) => {
                const distance = target.distanceTo(layer.getLatLng());
                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestLayer = layer;
                }
            });
            nearestLayer?.openPopup();
            return;
        }

        const marker = reportMarkersById[report.id];
        if (marker) {
            map.setView(marker.getLatLng(), Math.max(map.getZoom(), 14));
            marker.openPopup();
        }
    }

    async function copyTextToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch {
                /* fall through to legacy copy */
            }
        }

        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(textarea);
        return copied;
    }

    function renderMediaRefs(report) {
        const refs = [];
        if (report.has_photo_reference) {
            refs.push('<span class="media-ref-badge">📷 Photo reference on file</span>');
        }
        if (report.has_video_reference) {
            refs.push('<span class="media-ref-badge">🎬 Video reference on file</span>');
        }
        if (!refs.length) return "";
        return `<div class="media-refs">${refs.join("")}</div>`;
    }

    function formatDate(dateStr) {
        const d = new Date(dateStr + "T00:00:00");
        return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    }

    function formatTime(timeStr) {
        const [h, m] = timeStr.split(":");
        const d = new Date();
        d.setHours(parseInt(h), parseInt(m));
        return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    }

    function renderReports(reports) {
        if (!reports.length) {
            const emptyMessage = reportsPostalFilter
                ? "No reports found for this postal code."
                : "No reports in this area yet. Be the first to share.";
            els.reportsList.innerHTML = `<p class="empty-state">${emptyMessage}</p>`;
            return;
        }

        els.reportsList.innerHTML = reports.map((r) => `
            <article class="report-card" data-report-id="${r.id}">
                <div class="report-card-top">
                    <span class="type-badge">${escapeHtml(CRIME_LABELS[r.crime_type] || r.crime_type)}</span>
                </div>
                <p class="description">${escapeHtml(r.description)}</p>
                ${renderMediaRefs(r)}
                <div class="meta">
                    <span>📍 ${escapeHtml(r.location_name)}</span>
                    <span>📅 ${formatDate(r.incident_date)}</span>
                    <span>🕐 ${formatTime(r.incident_time)}</span>
                </div>
                <div class="report-card-footer">
                    <div class="report-share-actions">
                        <button type="button" class="btn-share-report" title="Share this report" aria-label="Share this report">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/>
                                <polyline points="16 6 12 2 8 6"/>
                                <line x1="12" y1="2" x2="12" y2="15"/>
                            </svg>
                            <span>Share</span>
                        </button>
                        <button type="button" class="btn-share-instagram" title="Share to Instagram" aria-label="Share to Instagram">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                            </svg>
                            <span>Instagram</span>
                        </button>
                        <button type="button" class="btn-send-feedback" title="Send feedback about this report" aria-label="Send feedback about this report">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M21 15a4 4 0 0 1-4 4H7l-4 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>
                            </svg>
                            <span>Feedback</span>
                        </button>
                    </div>
                </div>
            </article>
        `).join("");
    }

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    function buildReportSharePayload(report) {
        const label = CRIME_FULL_LABELS[report.crime_type] || report.crime_type;
        const date = formatDate(report.incident_date);
        const time = formatTime(report.incident_time);
        const url = getReportShareUrl(report);
        const text = [
            `${label} — ${report.location_name}`,
            "",
            report.description,
            "",
            `${date} at ${time}`,
            "",
            "Via Lantern — Lighting up your streets",
            url,
            LANTERN_INSTAGRAM_URL,
            LANTERN_FACEBOOK_URL,
        ].join("\n");

        return {
            title: `Lantern: ${label}`,
            text,
            url,
        };
    }

    function buildInstagramCaption(report) {
        const label = CRIME_FULL_LABELS[report.crime_type] || report.crime_type;
        const date = formatDate(report.incident_date);
        const time = formatTime(report.incident_time);
        const url = getReportShareUrl(report);
        const description = report.description.length > 220
            ? `${report.description.slice(0, 217)}…`
            : report.description;

        return [
            `${label} — ${report.location_name}`,
            "",
            description,
            "",
            `${date} at ${time}`,
            url,
            "",
            `Follow Lantern on Instagram: ${LANTERN_INSTAGRAM_URL}`,
            `Follow Lantern on Facebook: ${LANTERN_FACEBOOK_URL}`,
            "",
            "#Lantern #CommunitySafety #NeighborhoodWatch",
        ].join("\n");
    }

    async function shareReportToInstagram(report) {
        const caption = buildInstagramCaption(report);
        const card = els.reportsList.querySelector(`[data-report-id="${report.id}"]`);
        if (card) {
            card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        if (await copyTextToClipboard(caption)) {
            showShareMessage("Instagram caption copied. Paste it into your post or story.", "success");
            window.open(LANTERN_INSTAGRAM_URL, "_blank", "noopener,noreferrer");
        } else {
            showShareMessage("Could not copy Instagram caption.", "error");
        }
    }

    async function shareReport(report) {
        const payload = buildReportSharePayload(report);
        const card = els.reportsList.querySelector(`[data-report-id="${report.id}"]`);
        if (card) {
            card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        if (navigator.share) {
            const attempts = [
                { title: payload.title, url: payload.url },
                { title: payload.title, text: payload.text },
                { text: payload.text },
            ];

            for (const data of attempts) {
                try {
                    if (navigator.canShare && !navigator.canShare(data)) continue;
                    await navigator.share(data);
                    showShareMessage("Report shared successfully.", "success");
                    return;
                } catch (err) {
                    if (err.name === "AbortError") return;
                }
            }
        }

        if (await copyTextToClipboard(payload.url)) {
            showShareMessage("Report link copied to clipboard.", "success");
        } else if (await copyTextToClipboard(payload.text)) {
            showShareMessage("Report details copied to clipboard.", "success");
        } else {
            showShareMessage("Could not share this report on this device.", "error");
        }
    }

    function updateReportsFilterHint(sharedReportId) {
        if (reportsPostalFilter) {
            els.reportsHint.textContent = `Showing reports within 15 km of ${reportsPostalFilter}.`;
            els.btnReportsClearSearch?.classList.remove("hidden");
            return;
        }

        els.btnReportsClearSearch?.classList.add("hidden");
        const useLocationFilter = userLat !== null && userLng !== null && sharedReportId === null;
        if (useLocationFilter) {
            els.reportsHint.textContent = "Showing reports within 15 km of your location.";
        } else if (sharedReportId !== null) {
            els.reportsHint.textContent = "Showing reports, including the one you opened from a shared link.";
        } else {
            els.reportsHint.textContent = "Showing all recent reports.";
        }
    }

    function applyReportsPostalSearch() {
        reportsPostalFilter = els.reportsPostalSearch?.value.trim() || "";
        loadReports();
    }

    function clearReportsPostalSearch() {
        reportsPostalFilter = "";
        if (els.reportsPostalSearch) {
            els.reportsPostalSearch.value = "";
        }
        loadReports();
    }

    async function loadReports() {
        const sharedReportId = pendingShareReportId ?? getSharedReportId();
        let url = "/api/reports";
        const useLocationFilter = userLat !== null && userLng !== null
            && sharedReportId === null
            && !reportsPostalFilter;

        if (reportsPostalFilter) {
            url += `?postal_code=${encodeURIComponent(reportsPostalFilter)}&radius=15`;
        } else if (useLocationFilter) {
            url += `?lat=${userLat}&lng=${userLng}&radius=15`;
        }

        updateReportsFilterHint(sharedReportId);

        try {
            const res = await fetch(url);
            let reports = await res.json();

            if (sharedReportId !== null && !reports.some((r) => r.id == sharedReportId)) {
                const allRes = await fetch("/api/reports");
                const allReports = await allRes.json();
                const sharedReport = allReports.find((r) => r.id == sharedReportId);
                if (sharedReport) {
                    reports = [sharedReport, ...reports];
                }
            }

            loadedReports = reports;
            renderReports(reports);
            applyMapView(reports);

            if (!hasFocusedSharedReport && sharedReportId !== null) {
                hasFocusedSharedReport = true;
                pendingShareReportId = null;
                requestAnimationFrame(() => focusSharedReport(sharedReportId));
            }
        } catch {
            els.reportsList.innerHTML = '<p class="empty-state">Could not load reports.</p>';
        }
    }

    els.form.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (!els.incidentDate.value) {
            showMessage("Please select a date.", "error");
            openDatePicker();
            return;
        }
        if (!els.incidentTime.value) {
            showMessage("Please select a time.", "error");
            openTimePicker();
            return;
        }

        const locationName = els.reportLocation.value.trim() || userLocationName;
        if (!locationName) {
            showMessage("Please set your location or enter where the incident happened.", "error");
            return;
        }

        let reportLat = userLat;
        let reportLng = userLng;
        if (reportLat === null || reportLng === null) {
            try {
                const geo = await forwardGeocode(locationName);
                reportLat = geo.lat;
                reportLng = geo.lng;
            } catch {
                showMessage("Could not find that location on the map. Set your location or try a more specific address.", "error");
                return;
            }
        }

        const formData = new FormData();
        formData.append("location_name", locationName);
        formData.append("latitude", reportLat);
        formData.append("longitude", reportLng);
        formData.append("crime_type", els.crimeType.value);
        formData.append("description", els.description.value.trim());
        formData.append("incident_date", els.incidentDate.value);
        formData.append("incident_time", els.incidentTime.value);
        const reportPostal = extractPostalCode(els.reportLocation.value.trim())
            || userPostalCode;
        if (reportPostal) {
            formData.append("postal_code", reportPostal);
        }
        formData.append("has_photo_reference", els.hasPhotoRef?.checked ? "true" : "false");
        formData.append("has_video_reference", els.hasVideoRef?.checked ? "true" : "false");

        const btn = document.getElementById("btn-submit");
        btn.textContent = "Submitting…";
        btn.disabled = true;

        try {
            const res = await fetch("/api/reports", {
                method: "POST",
                body: formData,
            });
            const data = await res.json();

            if (!res.ok) {
                showMessage(data.error || "Something went wrong.", "error");
                return;
            }

            showMessage("Report submitted. Thank you for helping your community.", "success");
            loadedReports = [
                data,
                ...loadedReports.filter((r) => r.id !== data.id),
            ];
            renderReports(loadedReports);
            applyMapView(loadedReports);
            els.form.reset();
            loadReports();
        } catch {
            showMessage("Network error. Please try again.", "error");
        } finally {
            btn.textContent = "Submit Report";
            btn.disabled = false;
        }
    });

    els.refresh.addEventListener("click", loadReports);
    els.btnReportsSearch?.addEventListener("click", applyReportsPostalSearch);
    els.btnReportsClearSearch?.addEventListener("click", clearReportsPostalSearch);
    els.reportsPostalSearch?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            applyReportsPostalSearch();
        }
    });

    els.mapAnalytics?.addEventListener("click", () => {
        setMapAnalyticsMode(!mapAnalyticsMode);
    });

    const FEEDBACK_PLACEHOLDER =
        "Share your thoughts — suggestions for the app, concerns about a report, wrong details, or anything else you'd like the admin to know…";

    function showFeedbackStatus(text, type) {
        if (!els.feedbackStatus) return;
        els.feedbackStatus.textContent = text;
        els.feedbackStatus.className = `form-message ${type}`;
        els.feedbackStatus.classList.remove("hidden");
    }

    function openFeedbackForm(report) {
        if (!els.feedbackPanel) return;
        if (els.feedbackReportId) {
            els.feedbackReportId.value = report ? String(report.id) : "";
        }
        if (report && els.feedbackMessage && !els.feedbackMessage.value.trim()) {
            els.feedbackMessage.placeholder =
                `Feedback about report #${report.id} at ${report.location_name}…`;
        }
        els.feedbackPanel.scrollIntoView({ behavior: "smooth", block: "start" });
        els.feedbackMessage?.focus();
    }

    async function submitFeedback(event) {
        event.preventDefault();
        if (!els.feedbackMessage) return;

        const message = els.feedbackMessage.value.trim();
        const email = els.feedbackEmail?.value.trim() || "";
        const reportRaw = els.feedbackReportId?.value.trim();
        const payload = { message };
        if (email) payload.email = email;
        if (reportRaw) payload.report_id = Number.parseInt(reportRaw, 10);

        const btn = els.btnFeedbackSubmit;
        const originalText = btn?.textContent;
        if (btn) {
            btn.textContent = "Sending…";
            btn.disabled = true;
        }

        try {
            const res = await fetch("/api/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
                showFeedbackStatus(data.error || "Could not send your feedback.", "error");
                return;
            }
            showFeedbackStatus(data.message, "success");
            els.feedbackForm?.reset();
            if (els.feedbackMessage) {
                els.feedbackMessage.placeholder = FEEDBACK_PLACEHOLDER;
            }
        } catch {
            showFeedbackStatus("Network error. Please try again.", "error");
        } finally {
            if (btn) {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        }
    }

    els.feedbackForm?.addEventListener("submit", submitFeedback);

    els.reportsList.addEventListener("click", (e) => {
        const feedbackBtn = e.target.closest(".btn-send-feedback");
        if (feedbackBtn) {
            e.preventDefault();
            const card = feedbackBtn.closest(".report-card");
            if (!card) return;
            const id = Number.parseInt(card.dataset.reportId, 10);
            const report = loadedReports.find((r) => r.id == id);
            openFeedbackForm(report || { id });
            return;
        }

        const shareBtn = e.target.closest(".btn-share-report");
        const instagramBtn = e.target.closest(".btn-share-instagram");
        const btn = shareBtn || instagramBtn;
        if (!btn) return;
        e.preventDefault();
        const card = btn.closest(".report-card");
        if (!card) return;
        const id = Number.parseInt(card.dataset.reportId, 10);
        const report = loadedReports.find((r) => r.id == id);
        if (!report) return;
        if (instagramBtn) {
            shareReportToInstagram(report);
        } else {
            shareReport(report);
        }
    });

    const datePickerState = {
        viewYear: new Date().getFullYear(),
        viewMonth: new Date().getMonth(),
        selected: null,
        maxDate: new Date(),
    };

    function formatDisplayDate(dateStr) {
        const d = new Date(dateStr + "T00:00:00");
        return d.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    }

    function toIsoDate(year, month, day) {
        return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    function isFutureDate(year, month, day) {
        const candidate = new Date(year, month, day);
        const max = new Date(
            datePickerState.maxDate.getFullYear(),
            datePickerState.maxDate.getMonth(),
            datePickerState.maxDate.getDate()
        );
        return candidate > max;
    }

    function setSelectedDate(dateStr) {
        datePickerState.selected = dateStr;
        els.incidentDate.value = dateStr;
        els.incidentDateDisplay.textContent = formatDisplayDate(dateStr);
        els.incidentDateDisplay.classList.add("is-set");
    }

    function clearSelectedDate() {
        datePickerState.selected = null;
        els.incidentDate.value = "";
        els.incidentDateDisplay.textContent = "Select a date";
        els.incidentDateDisplay.classList.remove("is-set");
    }

    function openDatePicker() {
        closeTimePicker();
        if (datePickerState.selected) {
            const d = new Date(datePickerState.selected + "T00:00:00");
            datePickerState.viewYear = d.getFullYear();
            datePickerState.viewMonth = d.getMonth();
        } else {
            datePickerState.viewYear = datePickerState.maxDate.getFullYear();
            datePickerState.viewMonth = datePickerState.maxDate.getMonth();
        }
        els.incidentDateCalendar.classList.remove("hidden");
        els.incidentDateTrigger.setAttribute("aria-expanded", "true");
        renderCalendar();
    }

    function closeDatePicker() {
        els.incidentDateCalendar.classList.add("hidden");
        els.incidentDateTrigger.setAttribute("aria-expanded", "false");
    }

    function renderCalendar() {
        const { viewYear, viewMonth } = datePickerState;
        const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
        });
        els.calMonthYear.textContent = monthLabel;

        const firstDay = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const todayIso = toIsoDate(
            datePickerState.maxDate.getFullYear(),
            datePickerState.maxDate.getMonth(),
            datePickerState.maxDate.getDate()
        );

        const prevMonth = new Date(viewYear, viewMonth - 1, 1);
        const nextMonth = new Date(viewYear, viewMonth + 1, 1);
        const maxMonth = new Date(
            datePickerState.maxDate.getFullYear(),
            datePickerState.maxDate.getMonth(),
            1
        );

        els.incidentDateCalendar.querySelector(".cal-prev").disabled = false;
        els.incidentDateCalendar.querySelector(".cal-next").disabled = nextMonth > maxMonth;

        let html = "";
        for (let i = 0; i < firstDay; i++) {
            html += `<button type="button" class="cal-day cal-day-empty" tabindex="-1" aria-hidden="true"></button>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const iso = toIsoDate(viewYear, viewMonth, day);
            const isDisabled = isFutureDate(viewYear, viewMonth, day);
            const isToday = iso === todayIso;
            const isSelected = iso === datePickerState.selected;
            const classes = [
                "cal-day",
                isToday ? "cal-day-today" : "",
                isSelected ? "cal-day-selected" : "",
                isDisabled ? "cal-day-disabled" : "",
            ].filter(Boolean).join(" ");

            html += `<button type="button" class="${classes}" data-date="${iso}" ${isDisabled ? "disabled" : ""}>${day}</button>`;
        }

        els.calDays.innerHTML = html;
    }

    els.incidentDateTrigger.addEventListener("click", () => {
        const isOpen = !els.incidentDateCalendar.classList.contains("hidden");
        if (isOpen) {
            closeDatePicker();
        } else {
            openDatePicker();
        }
    });

    els.incidentDateCalendar.querySelector(".cal-prev").addEventListener("click", () => {
        datePickerState.viewMonth -= 1;
        if (datePickerState.viewMonth < 0) {
            datePickerState.viewMonth = 11;
            datePickerState.viewYear -= 1;
        }
        renderCalendar();
    });

    els.incidentDateCalendar.querySelector(".cal-next").addEventListener("click", () => {
        datePickerState.viewMonth += 1;
        if (datePickerState.viewMonth > 11) {
            datePickerState.viewMonth = 0;
            datePickerState.viewYear += 1;
        }
        renderCalendar();
    });

    els.calDays.addEventListener("click", (e) => {
        const btn = e.target.closest(".cal-day[data-date]");
        if (!btn || btn.disabled) return;
        setSelectedDate(btn.dataset.date);
        closeDatePicker();
    });

    const timePickerState = {
        hour12: 12,
        minute: 0,
        ampm: "PM",
        selected: null,
    };

    function padTwo(n) {
        return String(n).padStart(2, "0");
    }

    function to24Hour(hour12, minute, ampm) {
        let h = hour12 % 12;
        if (ampm === "PM") h += 12;
        return `${padTwo(h)}:${padTwo(minute)}`;
    }

    function from24Hour(timeStr) {
        const [h, m] = timeStr.split(":").map((v) => parseInt(v, 10));
        const ampm = h >= 12 ? "PM" : "AM";
        let hour12 = h % 12;
        if (hour12 === 0) hour12 = 12;
        return { hour12, minute: m, ampm };
    }

    function syncClockDisplay() {
        els.clockHour.textContent = padTwo(timePickerState.hour12);
        els.clockMinute.textContent = padTwo(timePickerState.minute);
        els.clockAmpm.textContent = timePickerState.ampm;
        els.incidentTimeClock.querySelectorAll(".clock-ampm-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.ampm === timePickerState.ampm);
        });
    }

    function setClockFromParts(hour12, minute, ampm) {
        timePickerState.hour12 = ((hour12 - 1 + 12) % 12) + 1;
        timePickerState.minute = ((minute % 60) + 60) % 60;
        timePickerState.ampm = ampm;
        syncClockDisplay();
    }

    function setSelectedTime(timeStr) {
        timePickerState.selected = timeStr;
        els.incidentTime.value = timeStr;
        els.incidentTimeDisplay.textContent = formatTime(timeStr);
        els.incidentTimeDisplay.classList.add("is-set");
    }

    function clearSelectedTime() {
        timePickerState.selected = null;
        els.incidentTime.value = "";
        els.incidentTimeDisplay.textContent = "Select a time";
        els.incidentTimeDisplay.classList.remove("is-set");
    }

    function openTimePicker() {
        closeDatePicker();
        if (timePickerState.selected) {
            const parts = from24Hour(timePickerState.selected);
            setClockFromParts(parts.hour12, parts.minute, parts.ampm);
        } else {
            const now = new Date();
            let hour12 = now.getHours() % 12;
            if (hour12 === 0) hour12 = 12;
            setClockFromParts(hour12, now.getMinutes(), now.getHours() >= 12 ? "PM" : "AM");
        }
        els.incidentTimeClock.classList.remove("hidden");
        els.incidentTimeTrigger.setAttribute("aria-expanded", "true");
    }

    function closeTimePicker() {
        els.incidentTimeClock.classList.add("hidden");
        els.incidentTimeTrigger.setAttribute("aria-expanded", "false");
    }

    function confirmTimeSelection() {
        const timeStr = to24Hour(timePickerState.hour12, timePickerState.minute, timePickerState.ampm);
        setSelectedTime(timeStr);
        closeTimePicker();
    }

    els.incidentTimeTrigger.addEventListener("click", () => {
        const isOpen = !els.incidentTimeClock.classList.contains("hidden");
        if (isOpen) {
            closeTimePicker();
        } else {
            openTimePicker();
        }
    });

    els.incidentTimeClock.querySelectorAll(".clock-step").forEach((btn) => {
        btn.addEventListener("click", () => {
            const step = btn.dataset.step;
            const dir = parseInt(btn.dataset.dir, 10);
            if (step === "hour") {
                let h = timePickerState.hour12 + dir;
                if (h > 12) h = 1;
                if (h < 1) h = 12;
                timePickerState.hour12 = h;
            } else {
                timePickerState.minute = (timePickerState.minute + dir + 60) % 60;
            }
            syncClockDisplay();
        });
    });

    els.incidentTimeClock.querySelectorAll(".clock-ampm-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            timePickerState.ampm = btn.dataset.ampm;
            syncClockDisplay();
        });
    });

    document.getElementById("clock-now-btn").addEventListener("click", () => {
        const now = new Date();
        let hour12 = now.getHours() % 12;
        if (hour12 === 0) hour12 = 12;
        setClockFromParts(hour12, now.getMinutes(), now.getHours() >= 12 ? "PM" : "AM");
    });

    document.getElementById("clock-confirm-btn").addEventListener("click", confirmTimeSelection);

    document.addEventListener("click", (e) => {
        if (!els.incidentDateCalendar.classList.contains("hidden")
            && !e.target.closest("#date-picker")) {
            closeDatePicker();
        }
        if (!els.incidentTimeClock.classList.contains("hidden")
            && !e.target.closest("#time-picker")) {
            closeTimePicker();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeDatePicker();
            closeTimePicker();
        }
    });

    els.form.addEventListener("reset", () => {
        clearSelectedDate();
        clearSelectedTime();
        closeDatePicker();
        closeTimePicker();
    });

    function getStoredAlertSubscriptions() {
        try {
            const raw = localStorage.getItem(ALERTS_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(parsed)) return [];
            return parsed.filter((sub) =>
                sub
                && typeof sub.email === "string"
                && typeof sub.postal_code === "string"
                && Number.isFinite(sub.radius_km)
                && typeof sub.token === "string"
            );
        } catch {
            return [];
        }
    }

    function saveStoredAlertSubscriptions(subs) {
        localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(subs));
    }

    function showAlertMessage(text, type) {
        if (!els.alertMessage) return;
        els.alertMessage.textContent = text;
        els.alertMessage.className = `form-message ${type}`;
        els.alertMessage.classList.remove("hidden");
    }

    function renderAlertSubscriptions() {
        if (!els.alertSubscriptionsList || !els.alertSubscriptions) return;
        const email = els.alertEmail?.value.trim().toLowerCase();
        const subs = getStoredAlertSubscriptions().filter((s) => s.email === email);

        if (!email || !subs.length) {
            els.alertSubscriptions.classList.add("hidden");
            els.alertSubscriptionsList.innerHTML = "";
            return;
        }

        els.alertSubscriptions.classList.remove("hidden");
        els.alertSubscriptionsList.innerHTML = subs.map((sub) => `
            <li class="alert-subscription-item">
                <span class="alert-subscription-code">${escapeHtml(formatAlertAreaLabel(sub))}</span>
                <button type="button" class="btn btn-ghost btn-alert-unsubscribe"
                    data-token="${escapeHtml(sub.token)}"
                    aria-label="Unfollow ${escapeHtml(formatAlertAreaLabel(sub))}">
                    Unfollow
                </button>
            </li>
        `).join("");
    }

    function subscriptionKey(sub) {
        return `${sub.email}|${sub.postal_code}|${sub.radius_km}`;
    }

    async function subscribeAreaAlert(event) {
        event.preventDefault();
        const email = els.alertEmail?.value.trim().toLowerCase();
        const postalCode = els.alertPostalCode?.value.trim() || "";
        const radiusKm = parseFloat(els.alertDistance?.value || "5");

        if (!postalCode) {
            showAlertMessage("Enter a postal code.", "error");
            return;
        }
        if (!email) {
            showAlertMessage("Enter your email address.", "error");
            return;
        }

        const btn = els.btnAlertSubscribe;
        const originalText = btn?.textContent;
        if (btn) {
            btn.textContent = "Saving…";
            btn.disabled = true;
        }

        try {
            const res = await fetch("/api/alerts/subscribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email,
                    postal_code: postalCode,
                    radius_km: radiusKm,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                showAlertMessage(data.error || "Could not save subscription.", "error");
                return;
            }

            const newSub = {
                email: data.email,
                postal_code: data.postal_code,
                radius_km: data.radius_km,
                token: data.unsubscribe_token,
            };
            const subs = getStoredAlertSubscriptions().filter(
                (s) => subscriptionKey(s) !== subscriptionKey(newSub)
            );
            subs.push(newSub);
            saveStoredAlertSubscriptions(subs);
            localStorage.setItem("lantern-alert-email", data.email);

            showAlertMessage(data.message, "success");
            renderAlertSubscriptions();
        } catch {
            showAlertMessage("Network error. Please try again.", "error");
        } finally {
            if (btn) {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        }
    }

    async function unsubscribeAreaAlert(token) {
        try {
            const res = await fetch("/api/alerts/unsubscribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token }),
            });
            const data = await res.json();
            if (!res.ok) {
                showAlertMessage(data.error || "Could not unsubscribe.", "error");
                return false;
            }

            const subs = getStoredAlertSubscriptions().filter((s) => s.token !== token);
            saveStoredAlertSubscriptions(subs);
            showAlertMessage(data.message, "success");
            renderAlertSubscriptions();
            return true;
        } catch {
            showAlertMessage("Network error. Please try again.", "error");
            return false;
        }
    }

    function initAlertSubscriptions() {
        const savedEmail = localStorage.getItem("lantern-alert-email");
        if (savedEmail && els.alertEmail && !els.alertEmail.value) {
            els.alertEmail.value = savedEmail;
        }

        els.alertSubscribeForm?.addEventListener("submit", subscribeAreaAlert);
        els.alertEmail?.addEventListener("input", renderAlertSubscriptions);
        els.alertSubscriptionsList?.addEventListener("click", async (e) => {
            const btn = e.target.closest(".btn-alert-unsubscribe");
            if (!btn) return;
            await unsubscribeAreaAlert(btn.dataset.token);
        });

        renderAlertSubscriptions();
    }

    initTheme();
    initMap();
    renderMapLegend();
    initAlertSubscriptions();
    loadReports();
})();