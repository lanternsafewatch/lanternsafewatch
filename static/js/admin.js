(function () {
    const configured = window.LANTERN_ADMIN_CONFIGURED === true;
    const authenticated = window.LANTERN_ADMIN_AUTHENTICATED === true;

    const loginPanel = document.getElementById("admin-login-panel");
    const dashboard = document.getElementById("admin-dashboard");
    const loginForm = document.getElementById("admin-login-form");
    const loginMessage = document.getElementById("admin-login-message");
    const logoutBtn = document.getElementById("btn-admin-logout");
    const userLabel = document.getElementById("admin-user-label");
    const refreshBtn = document.getElementById("btn-admin-refresh");
    const reportsList = document.getElementById("admin-reports-list");
    const listMessage = document.getElementById("admin-list-message");
    const listMeta = document.getElementById("admin-list-meta");
    const filterStatus = document.getElementById("filter-status");
    const filterType = document.getElementById("filter-type");
    const filterSearch = document.getElementById("filter-search");
    const refreshFeedbackBtn = document.getElementById("btn-admin-refresh-feedback");
    const feedbackList = document.getElementById("admin-feedback-list");
    const feedbackMessage = document.getElementById("admin-feedback-message");
    const feedbackMeta = document.getElementById("admin-feedback-meta");
    const filterFeedbackStatus = document.getElementById("filter-feedback-status");

    let searchTimer = null;
    let cachedReports = [];
    let editingReportId = null;

    const CRIME_TYPES = [
        "Theft",
        "Vandalism",
        "Vehicle break-in",
        "Stolen package",
        "Trespassing",
        "Other",
    ];

    function showMessage(el, text, type) {
        if (!el) return;
        el.textContent = text;
        el.classList.remove("hidden", "success", "error");
        el.classList.add(type === "success" ? "success" : "error");
    }

    function hideMessage(el) {
        if (!el) return;
        el.classList.add("hidden");
        el.textContent = "";
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function formatDate(dateStr, timeStr) {
        if (!dateStr) return "Unknown date";
        return timeStr ? `${dateStr} at ${timeStr}` : dateStr;
    }

    function redirectToLogin() {
        window.location.replace("/admin");
    }

    async function api(path, options) {
        const response = await fetch(path, {
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            ...options,
        });
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) {
            redirectToLogin();
            const err = new Error(data.error || "Authentication required.");
            err.status = 401;
            throw err;
        }
        if (!response.ok) {
            const err = new Error(data.error || "Request failed");
            err.status = response.status;
            throw err;
        }
        return data;
    }

    async function verifySessionAndLoad() {
        if (!configured || !dashboard) return;
        try {
            const data = await api("/api/admin/session");
            if (!data.authenticated) {
                redirectToLogin();
                return;
            }
            await Promise.all([loadStats(), loadReports(), loadFeedback()]);
        } catch (err) {
            if (err.status !== 401) {
                redirectToLogin();
            }
        }
    }

    async function loadStats() {
        const data = await api("/api/admin/stats");
        document.getElementById("stat-total").textContent = data.total ?? 0;
        document.getElementById("stat-active").textContent = data.active ?? 0;
        document.getElementById("stat-hidden").textContent = data.hidden ?? 0;
        const openFeedback = document.getElementById("stat-open-feedback");
        if (openFeedback) openFeedback.textContent = data.open_feedback ?? 0;
    }

    function renderFeedbackCard(item) {
        const status = item.status || "open";
        const report = item.report;
        const reportBlock = report
            ? `<p class="admin-feedback-report"><strong>Report #${report.id}:</strong> ${escapeHtml(report.crime_type)} — ${escapeHtml(report.location_name)}</p>`
            : (item.report_id
                ? `<p class="admin-feedback-report"><strong>Report #${item.report_id}</strong> (no longer available)</p>`
                : `<p class="admin-feedback-report"><strong>General feedback</strong> (not tied to a report)</p>`);
        const emailBlock = item.email
            ? `<p class="admin-feedback-email">Reply-to: ${escapeHtml(item.email)}</p>`
            : "";
        const replyBlock = item.admin_reply
            ? `<p class="admin-feedback-reply"><strong>Admin note:</strong> ${escapeHtml(item.admin_reply)}</p>`
            : "";
        const resolvedBlock = item.resolved_at
            ? `<p class="admin-moderated-at">Resolved ${escapeHtml(item.resolved_at)}</p>`
            : "";

        const resolveBtn = status === "open"
            ? `<button type="button" class="btn btn-primary btn-resolve-feedback" data-id="${item.id}">Mark resolved</button>`
            : `<button type="button" class="btn btn-secondary btn-reopen-feedback" data-id="${item.id}">Reopen</button>`;

        return `
            <article class="admin-feedback-card status-${status}" data-feedback-id="${item.id}">
                <div class="admin-report-head">
                    <div>
                        <span class="admin-status-pill">${escapeHtml(status)}</span>
                        <span class="admin-feedback-id">#${item.id}</span>
                    </div>
                    <span class="admin-moderated-at">${escapeHtml(item.created_at || "")}</span>
                </div>
                ${reportBlock}
                ${emailBlock}
                <p class="admin-feedback-body">${escapeHtml(item.message)}</p>
                ${replyBlock}
                ${resolvedBlock}
                <label class="admin-reply-label" for="admin-reply-${item.id}">Admin reply / internal note</label>
                <textarea id="admin-reply-${item.id}" class="admin-reply-input" rows="2"
                    placeholder="Optional note about your response or follow-up…">${escapeHtml(item.admin_reply || "")}</textarea>
                <div class="admin-report-actions">
                    <button type="button" class="btn btn-secondary btn-save-reply" data-id="${item.id}">Save note</button>
                    ${resolveBtn}
                </div>
            </article>`;
    }

    async function loadFeedback() {
        if (!feedbackList) return;
        hideMessage(feedbackMessage);
        feedbackList.innerHTML = '<p class="empty-state">Loading feedback…</p>';

        const params = new URLSearchParams();
        if (filterFeedbackStatus && filterFeedbackStatus.value) {
            params.set("status", filterFeedbackStatus.value);
        }

        try {
            const data = await api(`/api/admin/feedback?${params.toString()}`);
            const items = data.feedback || [];

            if (!items.length) {
                feedbackList.innerHTML = '<p class="empty-state">No feedback matches this filter.</p>';
            } else {
                feedbackList.innerHTML = items.map(renderFeedbackCard).join("");
            }

            if (feedbackMeta) {
                const start = data.offset + 1;
                const end = data.offset + items.length;
                feedbackMeta.textContent = items.length
                    ? `Showing ${start}–${end} of ${data.total} feedback items`
                    : `0 of ${data.total} feedback items`;
            }
        } catch (err) {
            feedbackList.innerHTML = '<p class="empty-state">Could not load feedback.</p>';
            showMessage(feedbackMessage, err.message, "error");
        }
    }

    async function updateFeedback(id, payload) {
        return api(`/api/admin/feedback/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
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

    function renderCrimeTypeOptions(selected) {
        return CRIME_TYPES.map((type) => {
            const isSelected = type === selected ? " selected" : "";
            return `<option value="${escapeHtml(type)}"${isSelected}>${escapeHtml(type)}</option>`;
        }).join("");
    }

    function renderReportView(report) {
        const status = report.status || "active";
        const statusClass = status === "hidden" ? "status-hidden" : "status-active";
        const note = report.moderation_note
            ? `<p class="admin-moderation-note"><strong>Note:</strong> ${escapeHtml(report.moderation_note)}</p>`
            : "";
        const moderated = report.moderated_at
            ? `<p class="admin-moderated-at">Moderated ${escapeHtml(report.moderated_at)}</p>`
            : "";

        const hideBtn = status === "active"
            ? `<button type="button" class="btn btn-secondary btn-moderate" data-action="hide" data-id="${report.id}">Hide</button>`
            : `<button type="button" class="btn btn-secondary btn-moderate" data-action="restore" data-id="${report.id}">Restore</button>`;

        return `
            <article class="admin-report-card ${statusClass}" data-report-id="${report.id}">
                <div class="admin-report-head">
                    <div>
                        <span class="type-badge">${escapeHtml(report.crime_type)}</span>
                        <span class="admin-status-pill">${escapeHtml(status)}</span>
                    </div>
                    <span class="admin-report-id">#${report.id}</span>
                </div>
                <p class="admin-report-location">${escapeHtml(report.location_name)}</p>
                <p class="description">${escapeHtml(report.description)}</p>
                <p class="meta">
                    <span>${escapeHtml(formatDate(report.incident_date, report.incident_time))}</span>
                    ${report.postal_code ? `<span>Postal: ${escapeHtml(report.postal_code)}</span>` : ""}
                    <span>Submitted ${escapeHtml(report.created_at || "")}</span>
                </p>
                ${renderMediaRefs(report)}
                ${note}
                ${moderated}
                <div class="admin-report-actions">
                    <button type="button" class="btn btn-primary btn-edit-report" data-id="${report.id}">Edit</button>
                    ${hideBtn}
                    <button type="button" class="btn btn-danger btn-delete" data-id="${report.id}">Delete permanently</button>
                </div>
            </article>`;
    }

    function renderReportEdit(report) {
        const status = report.status || "active";
        const statusClass = status === "hidden" ? "status-hidden" : "status-active";

        return `
            <article class="admin-report-card admin-report-card-editing ${statusClass}" data-report-id="${report.id}">
                <div class="admin-report-head">
                    <div>
                        <span class="type-badge">Editing</span>
                        <span class="admin-status-pill">${escapeHtml(status)}</span>
                    </div>
                    <span class="admin-report-id">#${report.id}</span>
                </div>
                <form class="admin-report-edit-form" data-id="${report.id}">
                    <div class="admin-edit-grid">
                        <label class="admin-edit-field">
                            <span>Incident type</span>
                            <select name="crime_type" required>
                                ${renderCrimeTypeOptions(report.crime_type)}
                            </select>
                        </label>
                        <label class="admin-edit-field">
                            <span>Date</span>
                            <input type="date" name="incident_date" value="${escapeHtml(report.incident_date || "")}" required>
                        </label>
                        <label class="admin-edit-field">
                            <span>Time</span>
                            <input type="time" name="incident_time" value="${escapeHtml(report.incident_time || "")}" required>
                        </label>
                        <label class="admin-edit-field admin-edit-field-wide">
                            <span>Location</span>
                            <input type="text" name="location_name" value="${escapeHtml(report.location_name || "")}" required>
                        </label>
                        <label class="admin-edit-field">
                            <span>Postal code</span>
                            <input type="text" name="postal_code" value="${escapeHtml(report.postal_code || "")}"
                                placeholder="Optional">
                        </label>
                        <label class="admin-edit-field admin-edit-field-wide">
                            <span>Description</span>
                            <textarea name="description" rows="4" required>${escapeHtml(report.description || "")}</textarea>
                        </label>
                    </div>
                    <div class="admin-edit-refs">
                        <label class="media-ref-check">
                            <input type="checkbox" name="has_photo_reference" ${report.has_photo_reference ? "checked" : ""}>
                            <span>Photo reference on file</span>
                        </label>
                        <label class="media-ref-check">
                            <input type="checkbox" name="has_video_reference" ${report.has_video_reference ? "checked" : ""}>
                            <span>Video reference on file</span>
                        </label>
                    </div>
                    <div class="admin-report-actions">
                        <button type="submit" class="btn btn-primary btn-save-report" data-id="${report.id}">Save changes</button>
                        <button type="button" class="btn btn-secondary btn-cancel-edit" data-id="${report.id}">Cancel</button>
                    </div>
                </form>
            </article>`;
    }

    function renderReportCard(report) {
        if (editingReportId === report.id) {
            return renderReportEdit(report);
        }
        return renderReportView(report);
    }

    function renderReportsList() {
        if (!cachedReports.length) {
            reportsList.innerHTML = '<p class="empty-state">No reports match your filters.</p>';
            return;
        }
        reportsList.innerHTML = cachedReports.map(renderReportCard).join("");
    }

    async function loadReports() {
        hideMessage(listMessage);
        reportsList.innerHTML = '<p class="empty-state">Loading reports…</p>';

        const params = new URLSearchParams();
        if (filterStatus && filterStatus.value !== "all") {
            params.set("status", filterStatus.value);
        }
        if (filterType && filterType.value) {
            params.set("crime_type", filterType.value);
        }
        if (filterSearch && filterSearch.value.trim()) {
            params.set("q", filterSearch.value.trim());
        }

        try {
            const data = await api(`/api/admin/reports?${params.toString()}`);
            const reports = data.reports || [];
            cachedReports = reports;

            if (!reports.length) {
                reportsList.innerHTML = '<p class="empty-state">No reports match your filters.</p>';
            } else {
                renderReportsList();
            }

            if (listMeta) {
                const start = data.offset + 1;
                const end = data.offset + reports.length;
                listMeta.textContent = reports.length
                    ? `Showing ${start}–${end} of ${data.total} reports`
                    : `0 of ${data.total} reports`;
            }
        } catch (err) {
            reportsList.innerHTML = '<p class="empty-state">Could not load reports.</p>';
            showMessage(listMessage, err.message, "error");
        }
    }

    async function updateReport(id, payload) {
        return api(`/api/admin/reports/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    }

    async function moderateReport(id, status, note) {
        await updateReport(id, { status, note });
    }

    async function deleteReport(id) {
        await api(`/api/admin/reports/${id}`, { method: "DELETE" });
    }

    function collectReportEditPayload(form) {
        const formData = new FormData(form);
        return {
            crime_type: String(formData.get("crime_type") || "").trim(),
            location_name: String(formData.get("location_name") || "").trim(),
            description: String(formData.get("description") || "").trim(),
            incident_date: String(formData.get("incident_date") || "").trim(),
            incident_time: String(formData.get("incident_time") || "").trim(),
            postal_code: String(formData.get("postal_code") || "").trim(),
            has_photo_reference: form.querySelector('[name="has_photo_reference"]')?.checked || false,
            has_video_reference: form.querySelector('[name="has_video_reference"]')?.checked || false,
        };
    }

    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            hideMessage(loginMessage);
            const username = document.getElementById("admin-username").value.trim();
            const password = document.getElementById("admin-password").value;

            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const originalText = submitBtn?.textContent;
            if (submitBtn) {
                submitBtn.textContent = "Signing in…";
                submitBtn.disabled = true;
            }

            try {
                await api("/api/admin/login", {
                    method: "POST",
                    body: JSON.stringify({ username, password }),
                });
                window.location.replace("/admin");
            } catch (err) {
                showMessage(loginMessage, err.message, "error");
                if (submitBtn) {
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                }
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
            logoutBtn.disabled = true;
            logoutBtn.textContent = "Logging out…";
            try {
                await fetch("/api/admin/logout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "same-origin",
                });
            } finally {
                window.location.replace("/admin");
            }
        });
    }

    if (refreshBtn) {
        refreshBtn.addEventListener("click", async () => {
            await Promise.all([loadStats(), loadReports(), loadFeedback()]);
        });
    }

    if (refreshFeedbackBtn) {
        refreshFeedbackBtn.addEventListener("click", loadFeedback);
    }

    if (filterFeedbackStatus) {
        filterFeedbackStatus.addEventListener("change", loadFeedback);
    }

    if (feedbackList) {
        feedbackList.addEventListener("click", async (event) => {
            const saveBtn = event.target.closest(".btn-save-reply");
            const resolveBtn = event.target.closest(".btn-resolve-feedback");
            const reopenBtn = event.target.closest(".btn-reopen-feedback");
            const btn = saveBtn || resolveBtn || reopenBtn;
            if (!btn) return;

            const id = btn.dataset.id;
            const card = btn.closest(".admin-feedback-card");
            const replyInput = card?.querySelector(".admin-reply-input");
            const adminReply = replyInput ? replyInput.value.trim() : "";

            btn.disabled = true;
            try {
                if (saveBtn) {
                    await updateFeedback(id, { admin_reply: adminReply });
                    showMessage(feedbackMessage, "Note saved.", "success");
                } else if (resolveBtn) {
                    await updateFeedback(id, { status: "resolved", admin_reply: adminReply });
                    showMessage(feedbackMessage, "Feedback marked resolved.", "success");
                } else if (reopenBtn) {
                    await updateFeedback(id, { status: "open" });
                    showMessage(feedbackMessage, "Feedback reopened.", "success");
                }
                await Promise.all([loadStats(), loadFeedback()]);
            } catch (err) {
                showMessage(feedbackMessage, err.message, "error");
            } finally {
                btn.disabled = false;
            }
        });
    }

    [filterStatus, filterType].forEach((el) => {
        if (el) el.addEventListener("change", loadReports);
    });

    if (filterSearch) {
        filterSearch.addEventListener("input", () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(loadReports, 300);
        });
    }

    if (reportsList) {
        reportsList.addEventListener("submit", async (event) => {
            const form = event.target.closest(".admin-report-edit-form");
            if (!form) return;
            event.preventDefault();

            const id = form.dataset.id;
            const saveBtn = form.querySelector(".btn-save-report");
            const originalText = saveBtn?.textContent;
            if (saveBtn) {
                saveBtn.textContent = "Saving…";
                saveBtn.disabled = true;
            }

            try {
                const updated = await updateReport(id, collectReportEditPayload(form));
                editingReportId = null;
                cachedReports = cachedReports.map((report) =>
                    report.id == id ? updated : report
                );
                renderReportsList();
                showMessage(listMessage, "Report updated.", "success");
            } catch (err) {
                showMessage(listMessage, err.message, "error");
            } finally {
                if (saveBtn) {
                    saveBtn.textContent = originalText;
                    saveBtn.disabled = false;
                }
            }
        });

        reportsList.addEventListener("click", async (event) => {
            const editBtn = event.target.closest(".btn-edit-report");
            const cancelBtn = event.target.closest(".btn-cancel-edit");
            const moderateBtn = event.target.closest(".btn-moderate");
            const deleteBtn = event.target.closest(".btn-delete");

            if (editBtn) {
                editingReportId = Number.parseInt(editBtn.dataset.id, 10);
                renderReportsList();
                const card = reportsList.querySelector(`[data-report-id="${editingReportId}"]`);
                card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                card?.querySelector('input[name="location_name"]')?.focus();
                return;
            }

            if (cancelBtn) {
                editingReportId = null;
                renderReportsList();
                return;
            }

            if (moderateBtn) {
                const id = moderateBtn.dataset.id;
                const action = moderateBtn.dataset.action;
                const status = action === "hide" ? "hidden" : "active";
                let note = null;

                if (action === "hide") {
                    note = window.prompt("Optional note for why this report is hidden:");
                    if (note === null) return;
                    note = note.trim() || null;
                }

                moderateBtn.disabled = true;
                try {
                    await moderateReport(id, status, note);
                    showMessage(listMessage, action === "hide" ? "Report hidden." : "Report restored.", "success");
                    await Promise.all([loadStats(), loadReports()]);
                } catch (err) {
                    showMessage(listMessage, err.message, "error");
                } finally {
                    moderateBtn.disabled = false;
                }
                return;
            }

            if (deleteBtn) {
                const id = deleteBtn.dataset.id;
                const confirmed = window.confirm(
                    "Permanently delete this report? This cannot be undone."
                );
                if (!confirmed) return;

                deleteBtn.disabled = true;
                try {
                    await deleteReport(id);
                    if (editingReportId == id) {
                        editingReportId = null;
                    }
                    showMessage(listMessage, "Report deleted.", "success");
                    await Promise.all([loadStats(), loadReports()]);
                } catch (err) {
                    showMessage(listMessage, err.message, "error");
                } finally {
                    deleteBtn.disabled = false;
                }
            }
        });
    }

    if (authenticated && dashboard) {
        verifySessionAndLoad();
    }

    window.addEventListener("pageshow", (event) => {
        if (!event.persisted || !dashboard) return;
        verifySessionAndLoad();
    });
})();