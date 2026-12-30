window.PointSheet = {
    render: async (container) => {
        let selectedDate = new Date().toISOString().slice(0, 10);
        let sheetData = null;

        const loadAndRender = async () => {
            container.innerHTML = window.renderLayout(`
                <div class="glass-panel" style="padding: 24px; background: #fff;">
                    <p style="color: #64748b;">Loading Point Sheet...</p>
                </div>
            `);

            try {
                const res = await window.api.get(`/point-sheet?date=${selectedDate}`);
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
            const { is_admin, repair_types, engineers, entries, monthly } = sheetData;
            const entryMap = {};
            (entries || []).forEach(e => {
                entryMap[`${e.master_id}_${e.user_id}`] = e;
            });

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
                    if (is_admin) {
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
                        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700; background: #fef08a;">${rowSum}</td>
                    </tr>
                `;
            }).join('');

            let grandTotal = 0;
            const totalCells = engineers.map(eng => {
                grandTotal += engTotals[eng.id];
                return `<td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-weight: 700; background: #dbeafe;">${engTotals[eng.id]}</td>`;
            }).join('');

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

            const content = `
                <div class="glass-panel" style="padding: 24px; background: #ffffff; margin-bottom: 24px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 20px;">
                        <div>
                            <h1 style="font-size: 24px; color: #0f172a; margin-bottom: 4px;">Point Sheet</h1>
                            <p style="color: #64748b; font-size: 13px;">${is_admin ? 'Manage daily engineer points and view monthly ratings.' : 'View your daily points and monthly rating (Read-only).'}</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center;">
                            <input type="date" id="psDateInput" value="${selectedDate}" style="padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px;">
                            ${is_admin ? `<button id="savePointSheetBtn" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer;"><i class="fa-solid fa-save"></i> Save</button>` : ''}
                        </div>
                    </div>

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
                                    <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700; background: #fef08a;">${grandTotal}</td>
                                </tr>
                            </tbody>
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
                            <tbody>
                                ${monthlyRowsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

            container.innerHTML = window.renderLayout(content);

            document.getElementById('psDateInput')?.addEventListener('change', (e) => {
                selectedDate = e.target.value;
                loadAndRender();
            });

            document.getElementById('savePointSheetBtn')?.addEventListener('click', async () => {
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
                    const res = await window.api.post('/point-sheet', { date: selectedDate, entries: payload });
                    if (res.success) {
                        window.showToast('Point Sheet saved!', 'success');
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
