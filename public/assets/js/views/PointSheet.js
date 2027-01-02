window.PointSheet = {
    render: async (container) => {
        let selectedDate = new Date().toISOString().slice(0, 10);
        let viewMode = 'list'; // 'list' | 'form'
        let forceReadOnly = false;
        let filterPreset = 'all';
        let fromDate = '';
        let toDate = '';
        let sheetData = null;

        const loadAndRender = async () => {
            container.innerHTML = window.renderLayout(`
                <div class="glass-panel" style="padding: 24px; background: #fff;">
                    <p style="color: #64748b;">Loading Point Sheet...</p>
                </div>
            `);

            try {
                const params = new URLSearchParams({ date: selectedDate || new Date().toISOString().slice(0, 10) });
                if (fromDate && toDate) {
                    params.set('from_date', fromDate);
                    params.set('to_date', toDate);
                }
                const res = await window.api.get(`/point-sheet?${params.toString()}`);
                if (!res.success) {
                    window.showToast(res.message || 'Failed to load Point Sheet', 'error');
                    return;
                }
                sheetData = res.data;
                renderView();
            } catch (e) {
                window.showToast('Failed to load Point Sheet', 'error');
            }
        };

        const renderView = () => {
            const { is_admin, repair_types, engineers, entries, monthly, dates } = sheetData;

            const monthlyRowsHtml = (monthly || []).map(m => {
                const badgeColor = m.performance === 'Excellent' ? '#16a34a' : (m.performance === 'Good' ? '#2563eb' : (m.performance === 'Average' ? '#d97706' : '#dc2626'));
                return `
                    <tr>
                        <td style="padding: 10px 12px; border: 1px solid #e2e8f0; font-weight: 600;">${m.name}</td>
                        <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700;">${m.points}</td>
                        <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">${m.attendance}</td>
                        <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700;">${m.per_day_avg}</td>
                        <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">
                            <span style="padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #fff; background: ${badgeColor};">${m.performance}</span>
                        </td>
                    </tr>
                `;
            }).join('');

            if (viewMode === 'list') {
                const dateRowsHtml = (dates || []).length
                    ? dates.map(d => {
                        const fmtDate = new Date(d.sheet_date + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                        return `
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 14px 16px; font-weight: 600; color: #0f172a;">${fmtDate}</td>
                                <td style="padding: 14px 16px; text-align: center; font-weight: 700;">${d.total_points}</td>
                                <td style="padding: 14px 16px; text-align: center;">${d.engineer_count}</td>
                                <td style="padding: 14px 16px; text-align: right; white-space: nowrap;">
                                    <button class="ps-view-date-btn" data-date="${d.sheet_date}" style="padding: 6px 12px; border-radius: 6px; border: none; background: #3b82f6; color: #fff; font-weight: 600; font-size: 13px; cursor: pointer; margin-right: 4px;">
                                        <i class="fa-solid fa-eye"></i> View
                                    </button>
                                    ${is_admin ? `
                                    <button class="ps-open-date-btn" data-date="${d.sheet_date}" style="padding: 6px 12px; border-radius: 6px; border: none; background: #f59e0b; color: #fff; font-weight: 600; font-size: 13px; cursor: pointer; margin-right: 4px;">
                                        <i class="fa-solid fa-pen-to-square"></i> Edit
                                    </button>
                                    <button class="ps-delete-date-btn" data-date="${d.sheet_date}" style="padding: 6px 12px; border-radius: 6px; border: none; background: #ef4444; color: #fff; font-weight: 600; font-size: 13px; cursor: pointer;">
                                        <i class="fa-solid fa-trash"></i> Delete
                                    </button>
                                    ` : ''}
                                </td>
                            </tr>
                        `;
                    }).join('')
                    : `<tr><td colspan="4" style="padding: 24px; text-align: center; color: #64748b;">No Point Sheet records found.</td></tr>`;

                const listContent = `
                    <div class="glass-panel" style="padding: 24px; background: #ffffff; margin-bottom: 24px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 20px;">
                            <div>
                                <h1 style="font-size: 24px; color: #0f172a; margin-bottom: 4px;">Point Sheet</h1>
                                <p style="color: #64748b; font-size: 13px;">${is_admin ? 'Date-wise engineer point sheets and monthly ratings.' : 'View your date-wise points and monthly rating (Read-only).'}</p>
                            </div>
                            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                                ${is_admin ? `<button id="psListExcelBtn" style="padding: 8px 14px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer;"><i class="fa-solid fa-file-excel"></i> Excel</button>
                                <button id="psListPdfBtn" style="padding: 8px 14px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #dc2626; color: white; cursor: pointer;"><i class="fa-solid fa-file-pdf"></i> PDF</button>
                                <button id="addPointSheetBtn" style="padding: 9px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #ff9f43; color: white; cursor: pointer;"><i class="fa-solid fa-plus"></i> Add Point Sheet</button>` : ''}
                            </div>
                        </div>

                        <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 18px;">
                            <select id="psFilterPreset" style="width: auto !important; min-width: 180px; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; background: #fff;">
                                <option value="all" ${filterPreset === 'all' ? 'selected' : ''}>All Dates</option>
                                <option value="this_week" ${filterPreset === 'this_week' ? 'selected' : ''}>This Week</option>
                                <option value="this_month" ${filterPreset === 'this_month' ? 'selected' : ''}>This Month</option>
                                <option value="last_6_months" ${filterPreset === 'last_6_months' ? 'selected' : ''}>Last 6 Months</option>
                                <option value="custom" ${filterPreset === 'custom' ? 'selected' : ''}>Custom Date Range</option>
                            </select>
                            <div id="psCustomRangeBox" style="display: ${filterPreset === 'custom' ? 'flex' : 'none'}; gap: 8px; align-items: center;">
                                <input type="date" id="psFilterFrom" value="${fromDate}" style="padding: 7px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px;">
                                <span style="color: #64748b; font-size: 13px;">to</span>
                                <input type="date" id="psFilterTo" value="${toDate}" style="padding: 7px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px;">
                                <button id="psApplyRangeBtn" style="padding: 7px 14px; border-radius: 8px; border: none; background: #2563eb; color: #fff; font-weight: 600; font-size: 13px; cursor: pointer;">Apply</button>
                            </div>
                        </div>

                        <div style="overflow-x: auto; margin-bottom: 28px;">
                            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                                <thead>
                                    <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; text-align: left;">
                                        <th style="padding: 12px 16px; color: #475569;">DATE</th>
                                        <th style="padding: 12px 16px; color: #475569; text-align: center;">TOTAL POINTS</th>
                                        <th style="padding: 12px 16px; color: #475569; text-align: center;">ENGINEERS</th>
                                        <th style="padding: 12px 16px; color: #475569; text-align: right;">ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody>${dateRowsHtml}</tbody>
                            </table>
                        </div>

                        <h2 style="font-size: 18px; color: #0f172a; margin-bottom: 12px;">Monthly Summary & Rating</h2>
                        <div style="overflow-x: auto;">
                            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                                <thead>
                                    <tr style="background: #f1f5f9;">
                                        <th style="padding: 10px 12px; border: 1px solid #e2e8f0; text-align: left;">Engineer Name</th>
                                        <th style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">Total Points</th>
                                        <th style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">Attendance (Days)</th>
                                        <th style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">Per Day Avg</th>
                                        <th style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">Performance</th>
                                    </tr>
                                </thead>
                                <tbody>${monthlyRowsHtml}</tbody>
                            </table>
                        </div>
                    </div>
                `;

                container.innerHTML = window.renderLayout(listContent);

                const getExportUrl = () => {
                    const p = new URLSearchParams();
                    if (fromDate && toDate) {
                        p.set('from_date', fromDate);
                        p.set('to_date', toDate);
                    }
                    const qs = p.toString();
                    return `/point-sheet/export-all${qs ? '?' + qs : ''}`;
                };

                document.getElementById('psFilterPreset')?.addEventListener('change', (e) => {
                    filterPreset = e.target.value;
                    const now = new Date();
                    const fmt = (d) => d.toISOString().slice(0, 10);
                    if (filterPreset === 'all') {
                        fromDate = '';
                        toDate = '';
                        loadAndRender();
                    } else if (filterPreset === 'this_week') {
                        const day = now.getDay();
                        const diff = now.getDate() - day + (day === 0 ? -6 : 1);
                        const start = new Date(now.getFullYear(), now.getMonth(), diff);
                        fromDate = fmt(start);
                        toDate = fmt(now);
                        loadAndRender();
                    } else if (filterPreset === 'this_month') {
                        fromDate = fmt(new Date(now.getFullYear(), now.getMonth(), 1));
                        toDate = fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0));
                        loadAndRender();
                    } else if (filterPreset === 'last_6_months') {
                        const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
                        fromDate = fmt(start);
                        toDate = fmt(now);
                        loadAndRender();
                    } else if (filterPreset === 'custom') {
                        const box = document.getElementById('psCustomRangeBox');
                        if (box) box.style.display = 'flex';
                    }
                });

                document.getElementById('psApplyRangeBtn')?.addEventListener('click', () => {
                    fromDate = document.getElementById('psFilterFrom')?.value || '';
                    toDate = document.getElementById('psFilterTo')?.value || '';
                    if (!fromDate || !toDate) {
                        window.showToast('Please select both From and To dates', 'warning');
                        return;
                    }
                    loadAndRender();
                });

                document.getElementById('psListExcelBtn')?.addEventListener('click', async () => {
                    try {
                        window.showToast('Preparing Excel...', 'info');
                        const res = await window.api.get(getExportUrl());
                        if (!res.success) { window.showToast('Failed to export', 'error'); return; }
                        const { repair_types: rts, engineers: engs, entries: allEnt } = res.data;
                        const byDate = {};
                        (allEnt || []).forEach(e => {
                            if (!byDate[e.sheet_date]) byDate[e.sheet_date] = {};
                            byDate[e.sheet_date][`${e.master_id}_${e.user_id}`] = e;
                        });
                        const dateKeys = Object.keys(byDate).sort().reverse();
                        if (!dateKeys.length) { window.showToast('No records to export', 'warning'); return; }

                        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
                        const rows = [];
                        dateKeys.forEach(dt => {
                            rows.push(['Repair', 'Date', 'Points', ...engs.map(e => e.name), 'Total Call'].map(esc).join(','));
                            const engTots = {};
                            engs.forEach(e => { engTots[e.id] = 0; });
                            let gTot = 0;
                            rts.forEach((rt, idx) => {
                                let rSum = 0;
                                const vals = engs.map(eng => {
                                    const ent = byDate[dt][`${rt.id}_${eng.id}`];
                                    const v = ent ? (ent.is_absent ? 'ABSENT' : (ent.points ?? '')) : '';
                                    if (ent && !ent.is_absent && ent.points !== null) {
                                        const n = Number(ent.points) || 0;
                                        rSum += n;
                                        engTots[eng.id] += n;
                                    }
                                    return v;
                                });
                                gTot += rSum;
                                rows.push([rt.name, idx === 0 ? dt : '', rt.points ?? 0, ...vals, rSum].map(esc).join(','));
                            });
                            rows.push(['Total', '', '', ...engs.map(e => engTots[e.id]), gTot].map(esc).join(','));
                            rows.push('');
                        });

                        const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `Point_Sheet_All_${new Date().toISOString().slice(0, 10)}.csv`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                    } catch (e) {
                        window.showToast('Failed to export Excel', 'error');
                    }
                });

                document.getElementById('psListPdfBtn')?.addEventListener('click', async () => {
                    const w = window.open('', '_blank');
                    if (!w) { window.showToast('Please allow popups', 'error'); return; }
                    w.document.write('<p style="font-family:Segoe UI,sans-serif;padding:24px;">Preparing PDF...</p>');
                    try {
                        const res = await window.api.get(getExportUrl());
                        if (!res.success) { w.close(); window.showToast('Failed to export', 'error'); return; }
                        const { repair_types: rts, engineers: engs, entries: allEnt } = res.data;
                        const byDate = {};
                        (allEnt || []).forEach(e => {
                            if (!byDate[e.sheet_date]) byDate[e.sheet_date] = {};
                            byDate[e.sheet_date][`${e.master_id}_${e.user_id}`] = e;
                        });
                        const dateKeys = Object.keys(byDate).sort().reverse();
                        if (!dateKeys.length) { w.close(); window.showToast('No records to export', 'warning'); return; }

                        const tablesHtml = dateKeys.map(dt => {
                            const engTots = {};
                            engs.forEach(e => { engTots[e.id] = 0; });
                            let gTot = 0;
                            const bodyRows = rts.map((rt, idx) => {
                                let rSum = 0;
                                const cells = engs.map(eng => {
                                    const ent = byDate[dt][`${rt.id}_${eng.id}`];
                                    const v = ent ? (ent.is_absent ? 'ABSENT' : (ent.points ?? '')) : '';
                                    if (ent && !ent.is_absent && ent.points !== null) {
                                        const n = Number(ent.points) || 0;
                                        rSum += n;
                                        engTots[eng.id] += n;
                                    }
                                    return `<td>${v}</td>`;
                                }).join('');
                                gTot += rSum;
                                return `<tr><td style="text-align:left;background:#fff7ed;">${rt.name}</td>${idx === 0 ? `<td rowspan="${rts.length}" style="background:#fff7ed;font-weight:700;">${dt}</td>` : ''}<td style="background:#fff7ed;font-weight:700;">${rt.points ?? 0}</td>${cells}<td style="background:#fef08a;font-weight:700;">${rSum}</td></tr>`;
                            }).join('');
                            return `<table style="margin-bottom:18px;page-break-inside:avoid;"><thead><tr><th style="text-align:left;">Repair</th><th>Date</th><th>Points</th>${engs.map(e => `<th>${e.name}</th>`).join('')}<th>Total Call</th></tr></thead><tbody>${bodyRows}<tr><td colspan="3" style="text-align:left;font-weight:700;background:#dbeafe;">Total</td>${engs.map(e => `<td style="background:#dbeafe;font-weight:700;">${engTots[e.id]}</td>`).join('')}<td style="background:#fef08a;font-weight:700;">${gTot}</td></tr></tbody></table>`;
                        }).join('');

                        const s = window.appSettings || {};
                        const logoUrl = s.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
                        const companyName = s.company_name || 'MAIMOON SALES';
                        const companyAddress = s.address || s.company_address || '';
                        const companyPhone = s.company_number || s.company_phone || '';
                        const companyGst = s.gst || s.company_gst || '';
                        const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                        const headerHtml = `
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px;border-bottom:1px solid #cbd5e1;margin-bottom:12px;">
                                <img src="${logoUrl}" alt="Logo" style="max-height:48px;max-width:160px;object-fit:contain;">
                                <div style="text-align:right;font-size:11px;color:#334155;line-height:1.4;">
                                    <h2 style="font-size:16px;font-weight:800;color:#0f172a;margin:0 0 2px 0;text-transform:uppercase;">${companyName}</h2>
                                    ${companyAddress ? `<div>${companyAddress}</div>` : ''}
                                    ${companyPhone ? `<div>PHONE: ${companyPhone}</div>` : ''}
                                    ${companyGst ? `<div>GST: ${companyGst}</div>` : ''}
                                </div>
                            </div>
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                                <h3 style="font-size:14px;font-weight:700;color:#0f172a;border-left:3px solid #94a3b8;padding-left:8px;margin:0;">Point Sheet</h3>
                                <span style="font-size:11px;font-weight:600;color:#334155;">Report Date: ${reportDate}</span>
                            </div>
                        `;

                        w.document.open();
                        w.document.write(`<!DOCTYPE html><html><head><title>All Point Sheets</title><style>@page{size:A4 landscape;margin:6mm;}body{font-family:'Segoe UI',sans-serif;padding:8px;}table{width:100%;border-collapse:collapse;font-size:10px;}th,td{border:1px solid #94a3b8;padding:3px 4px;text-align:center;}th{background:#d9d9d9;}</style></head><body>${headerHtml}${tablesHtml}<script>window.onload=function(){setTimeout(function(){window.print();},400);}<\/script></body></html>`);
                        w.document.close();
                    } catch (e) {
                        w.close();
                        window.showToast('Failed to export PDF', 'error');
                    }
                });

                document.getElementById('addPointSheetBtn')?.addEventListener('click', () => {
                    selectedDate = '';
                    forceReadOnly = false;
                    viewMode = 'form';
                    renderView();
                });

                document.querySelectorAll('.ps-view-date-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        selectedDate = btn.dataset.date;
                        forceReadOnly = true;
                        viewMode = 'form';
                        loadAndRender();
                    });
                });

                document.querySelectorAll('.ps-open-date-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        selectedDate = btn.dataset.date;
                        forceReadOnly = false;
                        viewMode = 'form';
                        loadAndRender();
                    });
                });

                document.querySelectorAll('.ps-delete-date-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const targetDate = btn.dataset.date;
                        Swal.fire({
                            title: 'Delete Point Sheet?',
                            text: `This will delete all entries for ${targetDate}.`,
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#ef4444',
                            confirmButtonText: 'Yes, Delete'
                        }).then(async (res) => {
                            if (res.isConfirmed) {
                                try {
                                    const delRes = await window.api.delete(`/point-sheet?date=${targetDate}`);
                                    if (delRes.success) {
                                        window.showToast('Point Sheet deleted', 'success');
                                        loadAndRender();
                                    } else {
                                        window.showToast(delRes.message || 'Failed to delete', 'error');
                                    }
                                } catch (e) {
                                    window.showToast('Failed to delete Point Sheet', 'error');
                                }
                            }
                        });
                    });
                });
                return;
            }

            const canEdit = is_admin && !forceReadOnly;

            // Form / Matrix View
            const entryMap = {};
            if (selectedDate) {
                (entries || []).forEach(e => {
                    entryMap[`${e.master_id}_${e.user_id}`] = e;
                });
            }

            const engTotals = {};
            engineers.forEach(eng => { engTotals[eng.id] = 0; });

            const dailyRowsHtml = repair_types.map(rt => {
                let rowSum = 0;
                const cells = engineers.map(eng => {
                    const key = `${rt.id}_${eng.id}`;
                    const ent = entryMap[key];
                    const val = ent ? (ent.is_absent ? 'ABSENT' : (ent.points ?? '')) : '';
                    if (ent && !ent.is_absent && ent.points !== null) {
                        const n = Number(ent.points) || 0;
                        rowSum += n;
                        engTotals[eng.id] += n;
                    }
                    if (canEdit) {
                        return `<td style="padding: 4px; border: 1px solid #e2e8f0; text-align: center;">
                            <input type="text" class="ps-cell-input" data-master-id="${rt.id}" data-user-id="${eng.id}" value="${val}" placeholder="-" style="width: 56px; text-align: center; padding: 4px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;">
                        </td>`;
                    }
                    return `<td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px;">${val === '' ? '-' : val}</td>`;
                }).join('');

                return `
                    <tr>
                        <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-weight: 500; background: #fff7ed;">${rt.name}</td>
                        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700; background: #fff7ed;">${rt.points ?? 0}</td>
                        ${cells}
                        <td class="ps-row-total" data-master-id="${rt.id}" style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700; background: #fef08a;">${rowSum}</td>
                    </tr>
                `;
            }).join('');

            let grandTotal = 0;
            const totalCells = engineers.map(eng => {
                grandTotal += engTotals[eng.id];
                return `<td class="ps-col-total" data-user-id="${eng.id}" style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700; background: #dbeafe;">${engTotals[eng.id]}</td>`;
            }).join('');

            const content = `
                <div class="glass-panel" style="padding: 24px; background: #ffffff; margin-bottom: 24px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 20px;">
                        <div>
                            <h1 style="font-size: 24px; color: #0f172a; margin-bottom: 4px;">Point Sheet</h1>
                            <p style="color: #64748b; font-size: 13px;">${is_admin ? 'Manage daily engineer points and view monthly ratings.' : 'View your daily points and monthly rating (Read-only).'}</p>
                        </div>
                        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                            <button id="psBackBtn" style="padding: 8px 14px; border-radius: 8px; font-weight: 600; font-size: 14px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer;"><i class="fa-solid fa-arrow-left"></i> Back</button>
                            ${!canEdit && is_admin ? `
                            <button id="psFormExcelBtn" style="padding: 8px 14px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer;"><i class="fa-solid fa-file-excel"></i> Excel</button>
                            <button id="psFormPdfBtn" style="padding: 8px 14px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #dc2626; color: white; cursor: pointer;"><i class="fa-solid fa-file-pdf"></i> PDF</button>
                            ` : ''}
                            <input type="date" id="psDateInput" value="${selectedDate}" ${canEdit ? '' : 'disabled'} style="padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px;">
                            ${canEdit ? `<button id="savePointSheetBtn" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer;"><i class="fa-solid fa-save"></i> Save</button>` : ''}
                        </div>
                    </div>

                    ${canEdit ? `
                    <div style="margin-bottom: 12px; display: flex; gap: 8px; align-items: center;">
                        <button id="psAddMasterBtn" style="padding: 6px 12px; border-radius: 6px; font-weight: 600; font-size: 13px; border: none; background: #0f172a; color: white; cursor: pointer;">
                            <i class="fa-solid fa-plus"></i> Add Service Type
                        </button>
                        <button onclick="window.router.navigate('/masters/service_type')" style="padding: 6px 12px; border-radius: 6px; font-weight: 600; font-size: 13px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer;">
                            <i class="fa-solid fa-sliders"></i> Manage Masters
                        </button>
                    </div>
                    ` : ''}

                    <div style="overflow-x: auto; margin-bottom: 28px;">
                        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                            <thead>
                                <tr style="background: #e2e8f0;">
                                    <th style="padding: 10px 12px; border: 1px solid #cbd5e1; text-align: left;">Repair</th>
                                    <th style="padding: 10px; border: 1px solid #cbd5e1; text-align: center;">Points</th>
                                    ${engineers.map(e => `<th style="padding: 10px; border: 1px solid #cbd5e1; text-align: center;">${e.name}</th>`).join('')}
                                    <th style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; background: #fef08a;">Total Call</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${dailyRowsHtml || '<tr><td colspan="100" style="padding: 16px; text-align: center;">No Repair Types found.</td></tr>'}
                                <tr>
                                    <td colspan="2" style="padding: 10px 12px; border: 1px solid #cbd5e1; font-weight: 700; background: #dbeafe;">Total</td>
                                    ${totalCells}
                                    <td id="psGrandTotal" style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700; background: #fef08a;">${grandTotal}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

            container.innerHTML = window.renderLayout(content);

            const recalcTotals = () => {
                const rowSums = {};
                const colSums = {};
                let grand = 0;
                document.querySelectorAll('.ps-cell-input').forEach(inp => {
                    const mId = inp.dataset.masterId;
                    const uId = inp.dataset.userId;
                    const raw = inp.value.trim();
                    const val = (raw !== '' && !isNaN(Number(raw))) ? Number(raw) : 0;
                    rowSums[mId] = (rowSums[mId] || 0) + val;
                    colSums[uId] = (colSums[uId] || 0) + val;
                    grand += val;
                });
                document.querySelectorAll('.ps-row-total').forEach(el => {
                    el.textContent = rowSums[el.dataset.masterId] || 0;
                });
                document.querySelectorAll('.ps-col-total').forEach(el => {
                    el.textContent = colSums[el.dataset.userId] || 0;
                });
                const gtEl = document.getElementById('psGrandTotal');
                if (gtEl) gtEl.textContent = grand;
            };

            document.querySelectorAll('.ps-cell-input').forEach(inp => {
                inp.addEventListener('input', recalcTotals);
            });

            document.getElementById('psAddMasterBtn')?.addEventListener('click', () => {
                Swal.fire({
                    title: 'Add Service Type',
                    html: `
                        <div style="text-align: left;">
                            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Name</label>
                            <input type="text" id="psNewMasterName" placeholder="e.g. Gas Refill" style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:12px;">
                            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Points</label>
                            <input type="number" id="psNewMasterPoints" value="0" min="0" style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;">
                        </div>
                    `,
                    showCancelButton: true,
                    confirmButtonText: 'Add',
                    confirmButtonColor: '#0f172a',
                    preConfirm: async () => {
                        const name = (document.getElementById('psNewMasterName')?.value || '').trim();
                        const points = parseInt(document.getElementById('psNewMasterPoints')?.value || '0', 10) || 0;
                        if (!name) {
                            Swal.showValidationMessage('Name is required.');
                            return false;
                        }
                        const res = await window.api.post('/masters', { type: 'service_type', name, points, status: 'active' });
                        if (!res.success) {
                            Swal.showValidationMessage(res.message || 'Failed to add.');
                            return false;
                        }
                        return true;
                    }
                }).then((r) => {
                    if (r.isConfirmed) {
                        window.showToast('Repair Type added!', 'success');
                        loadAndRender();
                    }
                });
            });

            document.getElementById('psFormExcelBtn')?.addEventListener('click', () => {
                const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
                const header = ['Repair', 'Points', ...engineers.map(e => e.name), 'Total Call'];
                const rows = [header.map(esc).join(',')];
                repair_types.forEach(rt => {
                    let rowSum = 0;
                    const vals = engineers.map(eng => {
                        const ent = entryMap[`${rt.id}_${eng.id}`];
                        const v = ent ? (ent.is_absent ? 'ABSENT' : (ent.points ?? '')) : '';
                        if (ent && !ent.is_absent && ent.points !== null) rowSum += Number(ent.points) || 0;
                        return v;
                    });
                    rows.push([rt.name, rt.points ?? 0, ...vals, rowSum].map(esc).join(','));
                });
                rows.push(['Total', '', ...engineers.map(e => engTotals[e.id] || 0), grandTotal].map(esc).join(','));
                const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Point_Sheet_${selectedDate}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            });

            document.getElementById('psFormPdfBtn')?.addEventListener('click', () => {
                const w = window.open('', '_blank');
                if (!w) { window.showToast('Please allow popups', 'error'); return; }
                const bodyRows = repair_types.map(rt => {
                    let rowSum = 0;
                    const cells = engineers.map(eng => {
                        const ent = entryMap[`${rt.id}_${eng.id}`];
                        const v = ent ? (ent.is_absent ? 'ABSENT' : (ent.points ?? '-')) : '-';
                        if (ent && !ent.is_absent && ent.points !== null) rowSum += Number(ent.points) || 0;
                        return `<td>${v}</td>`;
                    }).join('');
                    return `<tr><td style="text-align:left;font-weight:600;">${rt.name}</td><td>${rt.points ?? 0}</td>${cells}<td style="background:#fef08a;font-weight:700;">${rowSum}</td></tr>`;
                }).join('');
                const s = window.appSettings || {};
                const logoUrl = s.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
                const companyName = s.company_name || 'MAIMOON SALES';
                const companyAddress = s.address || s.company_address || '';
                const companyPhone = s.company_number || s.company_phone || '';
                const companyGst = s.gst || s.company_gst || '';
                const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                const headerHtml = `
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px;border-bottom:1px solid #cbd5e1;margin-bottom:12px;">
                        <img src="${logoUrl}" alt="Logo" style="max-height:48px;max-width:160px;object-fit:contain;">
                        <div style="text-align:right;font-size:11px;color:#334155;line-height:1.4;">
                            <h2 style="font-size:16px;font-weight:800;color:#0f172a;margin:0 0 2px 0;text-transform:uppercase;">${companyName}</h2>
                            ${companyAddress ? `<div>${companyAddress}</div>` : ''}
                            ${companyPhone ? `<div>PHONE: ${companyPhone}</div>` : ''}
                            ${companyGst ? `<div>GST: ${companyGst}</div>` : ''}
                        </div>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                        <h3 style="font-size:14px;font-weight:700;color:#0f172a;border-left:3px solid #94a3b8;padding-left:8px;margin:0;">Point Sheet (${selectedDate})</h3>
                        <span style="font-size:11px;font-weight:600;color:#334155;">Report Date: ${reportDate}</span>
                    </div>
                `;
                w.document.write(`<!DOCTYPE html><html><head><title>Point Sheet - ${selectedDate}</title><style>@page{size:A4 landscape;margin:8mm;}body{font-family:'Segoe UI',sans-serif;padding:12px;}table{width:100%;border-collapse:collapse;font-size:11px;}th,td{border:1px solid #cbd5e1;padding:5px;text-align:center;}th{background:#e2e8f0;}</style></head><body>${headerHtml}<table><thead><tr><th style="text-align:left;">Repair</th><th>Points</th>${engineers.map(e => `<th>${e.name}</th>`).join('')}<th>Total Call</th></tr></thead><tbody>${bodyRows}<tr><td colspan="2" style="text-align:left;font-weight:700;background:#dbeafe;">Total</td>${engineers.map(e => `<td style="background:#dbeafe;font-weight:700;">${engTotals[e.id] || 0}</td>`).join('')}<td style="background:#fef08a;font-weight:700;">${grandTotal}</td></tr></tbody></table><script>window.onload=function(){setTimeout(function(){window.print();},300);}<\/script></body></html>`);
                w.document.close();
            });

            document.getElementById('psBackBtn')?.addEventListener('click', () => {
                viewMode = 'list';
                loadAndRender();
            });

            document.getElementById('savePointSheetBtn')?.addEventListener('click', async () => {
                const targetDate = document.getElementById('psDateInput')?.value || '';
                if (!targetDate) {
                    window.showToast('Please select a date', 'warning');
                    return;
                }
                const payload = [];
                document.querySelectorAll('.ps-cell-input').forEach(inp => {
                    const raw = inp.value.trim().toUpperCase();
                    const isAbsent = raw === 'ABSENT' || raw === 'A';
                    const pts = (!isAbsent && raw !== '' && !isNaN(Number(raw))) ? parseInt(raw, 10) : null;
                    if (isAbsent || pts !== null) {
                        payload.push({
                            master_id: parseInt(inp.dataset.masterId, 10),
                            user_id: parseInt(inp.dataset.userId, 10),
                            points: pts,
                            is_absent: isAbsent
                        });
                    }
                });

                try {
                    const res = await window.api.post('/point-sheet', { date: targetDate, entries: payload });
                    if (res.success) {
                        window.showToast('Point Sheet saved!', 'success');
                        viewMode = 'list';
                        loadAndRender();
                    } else {
                        window.showToast(res.message || 'Failed to save', 'error');
                    }
                } catch (e) {
                    window.showToast('Failed to save Point Sheet', 'error');
                }
            });
        };

        await loadAndRender();
    }
};
