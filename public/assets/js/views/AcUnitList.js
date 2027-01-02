window.AcUnitList = {
    render: async (container) => {

        window.AcUnitList._selectedIds = window.AcUnitList._selectedIds || new Set();

        let state = {
            search: '',
            filterAcUnitId: '',
            filterCustomerId: '',
            filterStaffId: '',
            page: 1,
            perPage: 50,
            acUnits: [],
            meta: null
        };

        const fetchAcUnits = async () => {
            const query = new URLSearchParams({
                search: state.search,
                page: state.page,
                per_page: state.perPage
            });
            if (state.filterAcUnitId) query.append('ac_unit_id', state.filterAcUnitId);
            if (state.filterCustomerId) query.append('customer_id', state.filterCustomerId);
            if (state.filterStaffId) query.append('created_by', state.filterStaffId);

            const response = await window.api.get('/ac-units?' + query.toString());

            if (response.success) {
                state.acUnits = response.data.data;
                window.AcUnitList._acUnits = state.acUnits;
                window.AcUnitList._filterState = state;
                state.meta = response.data.meta;
            } else {
                state.acUnits = [];
                state.meta = null;
            }
        };

        const renderTable = () => {
            const codeType = window.appSettings?.code_type || 'qr';
            const codeText = codeType === 'barcode' ? 'Barcode' : 'QR';

            if (!state.acUnits.length) {
                return `<tr><td colspan="9" style="padding: 16px; text-align: center; color: var(--text-muted);">No AC Units found</td></tr>`;
            }

            return state.acUnits.map(ac => {
                const isPrinted = Boolean(ac.is_qr_printed) || window.AcUnitList.getPrintedIds().has(String(ac.id));
                return `
                <tr style="border-bottom: 1px solid var(--border-glass);">
                    <td style="padding: 16px; width: 40px;"><input type="checkbox" class="ac-row-checkbox" value="${ac.id}" ${window.AcUnitList._selectedIds.has(String(ac.id)) ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;"></td>
                    <td style="padding: 16px; font-size: 14px; font-weight: 700; color: #475569;">#${ac.id}</td>
                    <td style="padding: 16px; font-size: 14px; font-weight: 600; color: var(--text-main);">${ac.ac_code} <span class="qr-print-badge" data-ac-id="${ac.id}" style="margin-left: 6px; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 600; background: ${isPrinted ? '#dcfce7' : '#fef3c7'}; color: ${isPrinted ? '#166534' : '#92400e'};">${isPrinted ? 'Printed' : 'Pending'}</span></td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted);">${ac.brand || '-'} ${ac.model || ''}</td>
                    <td style="padding: 16px; font-size: 14px; color: var(--text-muted);">${ac.customer ? ac.customer.full_name : '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted);">${ac.ac_type || '-'} · ${ac.capacity || '-'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted);">${ac.creator ? ac.creator.name : '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px;">
                        <span style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; background: ${ac.status === 'active' ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)'}; color: ${ac.status === 'active' ? '#10B981' : '#F43F5E'};">${ac.status ? ac.status.toUpperCase() : 'ACTIVE'}</span>
                    </td>
                    <td style="padding: 16px;">
                        <button class="mobile-expand-btn" onclick="window.AcUnitList.toggleMobileRow(${ac.id}, this)"><i class="fa-solid fa-plus"></i></button>
                        <div class="desktop-only" style="display: flex; gap: 8px; justify-content: flex-end;">
                            <button onclick="window.router.navigate('/services/add?ac_id=${ac.id}')" title="Add Service" style="background: #0ea5e9; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-plus"></i> Service</button>
                            <button onclick="window.AcUnitList.downloadQrImage(${ac.id})" title="Save ${codeText}" style="background: #8b5cf6; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-download"></i> Save ${codeText}</button>
                            <button onclick="window.AcUnitList.shareQrWhatsapp(${ac.id})" title="Share WhatsApp" style="background: #25D366; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-brands fa-whatsapp"></i> WhatsApp</button>
                            <button onclick="window.AcUnitList.printAcUnit(${ac.id})" title="Print ${codeText}" style="background: #0f172a; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-print"></i> Print</button>
                            <button onclick="window.router.navigate('/ac-units/view/${ac.id}')" title="View" style="background: #3b82f6; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-eye"></i> View</button>
                            <button onclick="window.router.navigate('/ac-units/edit/${ac.id}')" title="Edit" style="background: #f59e0b; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                            <button onclick="window.AcUnitList.deleteUnit(${ac.id})" title="Delete" style="background: #ef4444; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-trash"></i> Delete</button>
                        </div>
                    </td>
                </tr>
                <tr id="mobile-expand-${ac.id}" class="mobile-expanded-row">
                    <td colspan="7" style="padding: 16px; background: #f8fafc; border-bottom: 1px solid var(--border-glass);">
                        <div style="background: #ffffff; border-radius: 12px; border-left: 4px solid #0f172a; padding: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-user-plus" style="margin-right: 8px;"></i> CREATED BY :</div>
                                <div style="font-weight: 400; color: #64748b; text-align: right; max-width: 60%;">${ac.creator ? ac.creator.name : '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-fan" style="margin-right: 8px;"></i> MODEL :</div>
                                <div style="font-weight: 400; color: #64748b;">${ac.brand || '-'} ${ac.model || ''}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-user" style="margin-right: 8px;"></i> CUSTOMER :</div>
                                <div style="font-weight: 400; color: #64748b;">${ac.customer ? ac.customer.full_name : '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-${codeType === 'barcode' ? 'barcode' : 'qrcode'}" style="margin-right: 8px;"></i> ${codeText.toUpperCase()} :</div>
                                <div style="font-weight: 400; color: #64748b;">${ac.qr_code && ac.qr_code.token ? 'Yes' : 'No'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-circle-check" style="margin-right: 8px;"></i> STATUS :</div>
                                <div style="font-weight: 400; color: #64748b;">${ac.status ? ac.status.toUpperCase() : 'ACTIVE'}</div>
                            </div>
                            
                            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 16px;">
                            
                            <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; align-items: center;">
                                <button onclick="window.router.navigate('/services/add?ac_id=${ac.id}')" style="background: #0ea5e9; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-plus" style="margin-right: 4px;"></i> Service</button>
                                <button onclick="window.AcUnitList.downloadQrImage(${ac.id})" style="background: #8b5cf6; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-download" style="margin-right: 4px;"></i> Save ${codeText}</button>
                                <button onclick="window.AcUnitList.shareQrWhatsapp(${ac.id})" style="background: #25D366; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-brands fa-whatsapp" style="margin-right: 4px;"></i> WhatsApp</button>
                                <button onclick="window.AcUnitList.printAcUnit(${ac.id})" style="background: #0f172a; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-print" style="margin-right: 4px;"></i> Print</button>
                                <button onclick="window.router.navigate('/ac-units/view/${ac.id}')" style="background: #3b82f6; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-regular fa-eye" style="margin-right: 4px;"></i> View</button>
                                <button onclick="window.router.navigate('/ac-units/edit/${ac.id}')" style="background: #f59e0b; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-pencil" style="margin-right: 4px;"></i> Edit</button>
                                <button onclick="window.AcUnitList.deleteUnit(${ac.id})" style="background: #ef4444; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-regular fa-trash-can" style="margin-right: 4px;"></i> Delete</button>
                            </div>
                        </div>
                    </td>
                </tr>
            `;
            }).join('');
        };

        const renderPagination = () => {
            if (!state.meta || state.meta.total === 0) return '';

            const start = (state.meta.current_page - 1) * state.meta.per_page + 1;
            const end = Math.min(state.meta.current_page * state.meta.per_page, state.meta.total);

            let pagesHTML = '';
            for (let i = 1; i <= state.meta.last_page; i++) {
                if (i === 1 || i === state.meta.last_page || (i >= state.meta.current_page - 1 && i <= state.meta.current_page + 1)) {
                    const isActive = i === state.meta.current_page;
                    pagesHTML += `<button class="page-btn" data-page="${i}" style="padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border-glass); background: ${isActive ? '#ff9f43' : 'transparent'}; color: ${isActive ? 'white' : 'var(--text-main)'}; cursor: pointer;">${i}</button>`;
                } else if (i === state.meta.current_page - 2 || i === state.meta.current_page + 2) {
                    pagesHTML += `<span style="padding: 6px 12px; color: var(--text-muted);">...</span>`;
                }
            }

            return `
                <div style="display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; margin-top: 20px; font-size: 14px; color: var(--text-muted);">
                    <div>Showing ${start} to ${end} of ${state.meta.total} results</div>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                        <button class="page-btn" data-page="${state.meta.current_page - 1}" ${state.meta.current_page === 1 ? 'disabled' : ''} style="padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border-glass); background: transparent; color: ${state.meta.current_page === 1 ? 'var(--border-glass)' : 'var(--text-main)'}; cursor: ${state.meta.current_page === 1 ? 'not-allowed' : 'pointer'};">Previous</button>
                        ${pagesHTML}
                        <button class="page-btn" data-page="${state.meta.current_page + 1}" ${state.meta.current_page === state.meta.last_page ? 'disabled' : ''} style="padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border-glass); background: transparent; color: ${state.meta.current_page === state.meta.last_page ? 'var(--border-glass)' : 'var(--text-main)'}; cursor: ${state.meta.current_page === state.meta.last_page ? 'not-allowed' : 'pointer'};">Next</button>
                    </div>
                </div>
            `;
        };

        const renderView = () => {
            const codeType = window.appSettings?.code_type || 'qr';
            const codeIcon = codeType === 'barcode' ? 'fa-barcode' : 'fa-qrcode';

            const content = `
                <div class="glass-panel" style="padding: 24px; background: #ffffff;">
                    <div class="table-header-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px;">
                        <div>
                            <h1 style="font-size: 24px; margin-bottom: 4px; color: #0f172a;">AC Units</h1>
                            
                        </div>
                        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                            ${window.appUser && window.appUser.roles && window.appUser.roles[0].name === 'admin' ? `
                            <button onclick="window.AcUnitList.exportExcel()" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                                <i class="fa-solid fa-file-excel"></i> Excel
                            </button>
                            <button onclick="window.AcUnitList.exportPDF()" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #dc2626; color: white; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                                <i class="fa-solid fa-file-pdf"></i> PDF
                            </button>
                            <button id="downloadSelectedQrBtn" onclick="window.AcUnitList.downloadBulkQr('selected')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #8b5cf6; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap;">
                                <i class="fa-solid fa-download"></i> Download Selected QR
                            </button>
                            <button id="downloadFilteredQrBtn" onclick="window.AcUnitList.downloadBulkQr('filtered')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #0f172a; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap;">
                                <i class="fa-solid fa-filter"></i> Download Filtered QR
                            </button>
                            <button id="printBulkQrBtn" onclick="window.AcUnitList.openBulkPrintModal()" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #2563eb; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap;">
                                <i class="fa-solid fa-print"></i> Print All / Range QR
                            </button>
                            ` : ''}
                            <button class="hide-on-mobile" onclick="window.router.navigate('/scanner')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: transparent; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                                <i class="fa-solid ${codeIcon}"></i> Scan ${codeType === 'barcode' ? 'Barcode' : 'QR'}
                            </button>
                            <button onclick="window.router.navigate('/ac-units/add')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #ff9f43; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap;">
                                <i class="fa-solid fa-plus"></i> Add AC Unit
                            </button>
                        </div>
                    </div>

                    <div>
                        <div class="table-filter-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; gap: 12px; flex-wrap: wrap;">
                            <div style="display: flex; gap: 12px; flex-wrap: wrap; flex: 1;">
                                <!-- Search Input -->
                                <div style="position: relative; flex: 1 1 140px; min-width: 140px;">
                                    <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 14px; pointer-events: none; z-index: 1;"></i>
                                    <input type="text" id="searchInput" value="${state.search}" placeholder="Search Serial No..." style="width: 100%; padding: 9px 12px 9px 38px !important; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-size: 14px;">
                                </div>
                                
                                <!-- Code Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterCodeSelect" class="choices-select" data-placeholder="All Serial Nos">
                                        <option value="">All Serial Nos</option>
                                    </select>
                                </div>
                                
                                <!-- Customer Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterCustomerSelect" class="choices-select" data-placeholder="All Customers">
                                        <option value="">All Customers</option>
                                    </select>
                                </div>
                                
                                <!-- Staff Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterStaffSelect" class="choices-select" data-placeholder="All Staff">
                                        <option value="">All Staff</option>
                                    </select>
                                </div>
                                
                                <!-- Per Page -->
                                <div style="flex: none; display: flex; align-items: center; gap: 8px; color: var(--text-muted); font-size: 14px; white-space: nowrap;">
                                    Show:
                                    <select id="perPageSelect" style="width: auto !important; height: auto !important; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-size: 14px; cursor: pointer;">
                                        <option value="50" ${state.perPage == 50 ? 'selected' : ''}>50</option>
                                        <option value="1000" ${state.perPage == 1000 ? 'selected' : ''}>All</option>
                                    </select>
                                    per page
                                </div>
                            </div>
                        </div>

                        <div style="overflow-x: auto;">
                            <table style="width: 100%; border-collapse: collapse; text-align: left;">
                                <thead>
                                    <tr style="border-bottom: 2px solid var(--border-glass); color: var(--text-muted); font-size: 12px; text-transform: uppercase; font-weight: 700;">
                                        <th style="padding: 12px 16px; width: 40px;"><input type="checkbox" id="selectAllAcCheckbox" title="Select All" style="width: 16px; height: 16px; cursor: pointer;"></th>
                                        <th style="padding: 12px 16px;">ID</th>
                                        <th style="padding: 12px 16px;">Serial No</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Brand/Model</th>
                                        <th style="padding: 12px 16px;">Customer</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">AC Type & Capacity</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Created By</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Status</th>
                                        <th style="padding: 12px 16px; text-align: right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="acTableBody">
                                    ${renderTable()}
                                </tbody>
                            </table>
                        </div>
                        
                        <div id="acPagination">
                            ${renderPagination()}
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML = window.renderLayout(content);
        };

        const syncCheckboxes = () => {
            const selectAllCb = document.getElementById('selectAllAcCheckbox');
            const rowCbs = Array.from(document.querySelectorAll('.ac-row-checkbox'));
            rowCbs.forEach(cb => {
                cb.addEventListener('change', () => {
                    if (cb.checked) {
                        window.AcUnitList._selectedIds.add(String(cb.value));
                    } else {
                        window.AcUnitList._selectedIds.delete(String(cb.value));
                    }
                    if (selectAllCb) {
                        selectAllCb.checked = rowCbs.length > 0 && rowCbs.every(c => c.checked);
                    }
                });
            });
            if (selectAllCb) {
                selectAllCb.checked = rowCbs.length > 0 && rowCbs.every(c => c.checked);
            }
        };

        const attachEventListeners = () => {
            const selectAllCb = document.getElementById('selectAllAcCheckbox');
            if (selectAllCb) {
                selectAllCb.addEventListener('change', (e) => {
                    document.querySelectorAll('.ac-row-checkbox').forEach(cb => {
                        cb.checked = e.target.checked;
                        if (e.target.checked) {
                            window.AcUnitList._selectedIds.add(String(cb.value));
                        } else {
                            window.AcUnitList._selectedIds.delete(String(cb.value));
                        }
                    });
                });
            }
            syncCheckboxes();
            const searchInput = document.getElementById('searchInput');
            let searchTimeout;
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    clearTimeout(searchTimeout);
                    searchTimeout = setTimeout(async () => {
                        state.search = e.target.value;
                        state.page = 1; // Reset to page 1 on search
                        await fetchAcUnits();
                        updateDOM();
                    }, 500);
                });
            }

            const perPageSelect = document.getElementById('perPageSelect');
            if (perPageSelect) {
                perPageSelect.addEventListener('change', async (e) => {
                    state.perPage = parseInt(e.target.value);
                    state.page = 1;
                    await fetchAcUnits();
                    updateDOM();
                });
            }

            // Load filters data
            (async () => {
                try {
                    const acRes = await window.api.get('/ac-units?per_page=1000');
                    const codeSelect = document.getElementById('filterCodeSelect');
                    if (!codeSelect) return;

                    if (acRes.success) {
                        const units = acRes.data?.data || acRes.data || [];
                        units.forEach(u => {
                            const opt = document.createElement('option');
                            opt.value = u.id;
                            opt.textContent = u.ac_code + (u.brand ? ` - ${u.brand}` : '');
                            if (u.id == state.filterAcUnitId) opt.selected = true;
                            codeSelect.appendChild(opt);
                        });
                    }

                    const custRes = await window.api.get('/customers?per_page=1000');
                    const custSelect = document.getElementById('filterCustomerSelect');
                    if (!custSelect) return;

                    if (custRes.success) {
                        const customers = custRes.data?.data || custRes.data || [];
                        customers.forEach(c => {
                            const opt = document.createElement('option');
                            opt.value = c.id;
                            opt.textContent = c.full_name + (c.mobile ? ` (${c.mobile})` : '');
                            if (c.id == state.filterCustomerId) opt.selected = true;
                            custSelect.appendChild(opt);
                        });
                    }

                    const staffRes = await window.api.get('/admin/staff?per_page=1000');
                    const staffSelect = document.getElementById('filterStaffSelect');
                    if (!staffSelect) return;

                    if (staffRes.success) {
                        const staffList = staffRes.data || [];
                        staffList.forEach(s => {
                            const opt = document.createElement('option');
                            opt.value = s.id;
                            opt.textContent = s.name;
                            if (s.id == state.filterStaffId) opt.selected = true;
                            staffSelect.appendChild(opt);
                        });
                    }

                    if (window.Choices) {
                        const codeChoices = new Choices(codeSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });
                        const custChoices = new Choices(custSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });
                        const staffChoices = new Choices(staffSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });

                        codeSelect.addEventListener('change', async (e) => {
                            state.filterAcUnitId = e.target.value;
                            state.page = 1;
                            await fetchAcUnits();
                            updateDOM();
                        });

                        custSelect.addEventListener('change', async (e) => {
                            state.filterCustomerId = e.target.value;
                            state.page = 1;
                            await fetchAcUnits();
                            updateDOM();
                        });

                        staffSelect.addEventListener('change', async (e) => {
                            state.filterStaffId = e.target.value;
                            state.page = 1;
                            await fetchAcUnits();
                            updateDOM();
                        });
                    }
                } catch (e) { console.error("Failed to load filter dropdowns", e); }
            })();

            // Delegation for pagination clicks
            const paginationContainer = document.getElementById('acPagination');
            if (paginationContainer) {
                paginationContainer.addEventListener('click', async (e) => {
                    if (e.target.classList.contains('page-btn') && !e.target.disabled) {
                        state.page = parseInt(e.target.getAttribute('data-page'));
                        await fetchAcUnits();
                        updateDOM();
                    }
                });
            }
        };

        const updateDOM = () => {
            document.getElementById('acTableBody').innerHTML = renderTable();
            syncCheckboxes();
            document.getElementById('acPagination').innerHTML = renderPagination();
            // Need to reattach any row-specific event listeners here if not using inline onclick
        };

        // Initial Load
        await fetchAcUnits();
        renderView();
        attachEventListeners();
    },

    deleteUnit: async (id) => {
        const unit = (window.AcUnitList._acUnits || []).find(u => String(u.id) === String(id));
        const acCode = unit ? unit.ac_code : 'AC Unit';

        const result = await Swal.fire({
            title: 'Are you sure?',
            text: "This will delete the AC Unit and its QR code.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Yes, delete it!'
        });

        if (!result.isConfirmed) return;

        try {
            const res = await window.api.delete(`/ac-units/${id}`);
            if (res.success) {
                if (window.addNotification) {
                    window.addNotification(
                        'AC Unit Deleted',
                        `AC Unit "${acCode}" was successfully deleted.`,
                        'ac-unit'
                    );
                }
                Swal.fire('Deleted!', 'AC Unit deleted successfully.', 'success');
                window.router.navigate('/ac-units');
            } else {
                Swal.fire('Error', 'Failed to delete AC Unit', 'error');
            }
        } catch (err) {
            Swal.fire('Error', 'Error deleting AC Unit', 'error');
        }
    },

    toggleMobileRow: (id, btnElement) => {
        const row = document.getElementById(`mobile-expand-${id}`);
        const icon = btnElement.querySelector('i');
        if (row.classList.contains('show')) {
            row.classList.remove('show');
            icon.className = 'fa-solid fa-plus';
        } else {
            row.classList.add('show');
            icon.className = 'fa-solid fa-minus';
        }
    },

    printAcUnit: async (id) => {
        // Open window synchronously to avoid iOS popup blocker
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            window.showToast('Please allow popups to print', 'error');
            return;
        }

        try {
            const res = await window.api.get(`/ac-units/${id}`);
            if (!res.success) {
                printWindow.close();
                window.showToast('Could not load AC Unit data', 'error');
                return;
            }
            const ac = res.data;
            const token = ac.qr_code ? ac.qr_code.token : null;

            if (!token) {
                printWindow.close();
                window.showToast('No QR code found for this AC Unit', 'error');
                return;
            }

            const codeType = window.appSettings?.code_type || 'qr';
            const qrImgUrl = codeType === 'barcode'
                ? `https://bwipjs-api.metafloor.com/?bcid=code128&text=${ac.ac_code}`
                : `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${token}`;

            printWindow.document.open();
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>QR - ${ac.ac_code}</title>
                    <style>
                        * { margin: 0; padding: 0; box-sizing: border-box; }
                        body {
                            font-family: 'Segoe UI', sans-serif;
                            background: #fff;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                        }
                        .card {
                            text-align: center;
                            border: 2px dashed #e2e8f0;
                            border-radius: 16px;
                            padding: 32px 40px;
                            width: 280px;
                        }
                        .card img {
                            max-width: 100%;
                            height: ${codeType === 'barcode' ? '80px' : '200px'};
                            object-fit: contain;
                            display: block;
                            margin: 0 auto 16px;
                        }
                        .ac-code {
                            font-size: 20px;
                            font-weight: 800;
                            letter-spacing: 1px;
                            color: #0f172a;
                            margin-bottom: 6px;
                        }
                        .customer {
                            font-size: 13px;
                            color: #64748b;
                            margin-bottom: 4px;
                        }
                        .token {
                            font-size: 9px;
                            color: #94a3b8;
                            word-break: break-all;
                            margin-top: 10px;
                        }
                        @media print {
                            body { min-height: auto; }
                            .card { border: 1px dashed #ccc; }
                        }
                    </style>
                </head>
                <body>
                    <div class="card">
                        <img src="${window.appSettings?.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png'}" alt="Logo" style="max-height: 48px; max-width: 180px; object-fit: contain; display: block; margin: 0 auto 16px;">
                        <img src="${qrImgUrl}" alt="QR Code">
                    </div>
                    <script>window.onload = function() { window.print(); }<\/script>
                </body>
                </html>
            `);
            printWindow.document.close();
            Swal.fire({
                title: 'Confirm Print',
                text: 'Did you complete printing this QR code?',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Print Done',
                confirmButtonColor: '#16a34a',
                cancelButtonText: 'Cancel'
            }).then((res) => {
                if (res.isConfirmed) {
                    window.AcUnitList.markQrPrinted(ac.id);
                    window.showToast('Marked as Printed', 'success');
                }
            });
        } catch (err) {
            console.error('Print error:', err);
            if (printWindow) printWindow.close();
            window.showToast('Error generating print view: ' + (err?.message || 'Unknown error'), 'error');
        }
    },

    _fetchAllFiltered: async () => {
        const st = window.AcUnitList._filterState || {};
        const query = new URLSearchParams({
            search: st.search || '',
            per_page: 1000
        });
        if (st.filterAcUnitId) query.append('ac_unit_id', st.filterAcUnitId);
        if (st.filterCustomerId) query.append('customer_id', st.filterCustomerId);
        if (st.filterStaffId) query.append('created_by', st.filterStaffId);
        const res = await window.api.get('/ac-units?' + query.toString());
        return (res.success && res.data && Array.isArray(res.data.data)) ? res.data.data : [];
    },

    exportExcel: async () => {
        try {
            window.showToast('Preparing Excel export...', 'info');
            const units = await window.AcUnitList._fetchAllFiltered();
            if (!units.length) {
                window.showToast('No AC Units to export', 'warning');
                return;
            }
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const rows = [
                ['Serial No', 'Brand/Model', 'Customer', 'AC Type & Capacity', 'Created By', 'Status'].map(esc).join(',')
            ];
            units.forEach(ac => {
                rows.push([
                    ac.ac_code || '',
                    `${ac.brand || ''} ${ac.model || ''}`.trim(),
                    ac.customer ? ac.customer.full_name : '',
                    `${ac.ac_type || '-'} · ${ac.capacity || '-'}`,
                    ac.creator ? ac.creator.name : '',
                    (ac.status || 'active').toUpperCase()
                ].map(esc).join(','));
            });
            const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `AC_Units_${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            window.showToast('Excel exported successfully!', 'success');
        } catch (e) {
            console.error(e);
            window.showToast('Failed to export Excel', 'error');
        }
    },

    exportPDF: async () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            window.showToast('Please allow popups to export PDF', 'error');
            return;
        }
        printWindow.document.write('<p style="font-family:Segoe UI,sans-serif;padding:24px;">Preparing PDF...</p>');

        try {
            const [units, settingsRes] = await Promise.all([
                window.AcUnitList._fetchAllFiltered(),
                window.api.get('/settings').catch(() => ({}))
            ]);

            if (!units.length) {
                printWindow.close();
                window.showToast('No AC Units to export', 'warning');
                return;
            }

            const s = (settingsRes && settingsRes.success && settingsRes.data) ? settingsRes.data : (window.appSettings || {});
            const logoUrl = s.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
            const companyName = s.company_name || 'MAIMOON SALES';
            const companyAddress = s.address || s.company_address || '';
            const companyPhone = s.company_number || s.company_phone || '';
            const companyGst = s.gst || s.company_gst || '';
            const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

            const tableRows = units.map((ac, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${ac.ac_code || '--'}</td>
                    <td>${`${ac.brand || '-'} ${ac.model || ''}`.trim()}</td>
                    <td>${ac.customer ? ac.customer.full_name : '--'}</td>
                    <td>${ac.ac_type || '-'} · ${ac.capacity || '-'}</td>
                    <td>${ac.creator ? ac.creator.name : '--'}</td>
                    <td>${(ac.status || 'active').toUpperCase()}</td>
                </tr>
            `).join('');

            printWindow.document.open();
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>AC Units Report</title>
                    <style>
                        * { margin: 0; padding: 0; box-sizing: border-box; }
                        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #fff; padding: 24px; }
                        .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 16px; border-bottom: 1px solid #cbd5e1; margin-bottom: 16px; }
                        .header img.logo { max-height: 54px; max-width: 180px; object-fit: contain; }
                        .company-info { text-align: right; font-size: 12px; color: #334155; line-height: 1.5; }
                        .company-info h2 { font-size: 18px; font-weight: 800; color: #0f172a; margin-bottom: 2px; text-transform: uppercase; }
                        .title-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
                        .title-bar h3 { font-size: 15px; font-weight: 700; color: #0f172a; border-left: 3px solid #94a3b8; padding-left: 8px; }
                        .title-bar span { font-size: 12px; font-weight: 600; color: #334155; }
                        table { width: 100%; border-collapse: collapse; font-size: 12px; }
                        th { background: #f59e0b; color: #fff; font-weight: 700; padding: 10px 8px; text-align: left; border: 1px solid #e2e8f0; }
                        td { padding: 8px; border: 1px solid #e2e8f0; color: #334155; }
                        tr:nth-child(even) td { background: #f8fafc; }
                        @media print { body { padding: 10px; } }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <img class="logo" src="${logoUrl}" alt="Logo">
                        <div class="company-info">
                            <h2>${companyName}</h2>
                            ${companyAddress ? `<div>${companyAddress}</div>` : ''}
                            ${companyPhone ? `<div>PHONE: ${companyPhone}</div>` : ''}
                            ${companyGst ? `<div>GST: ${companyGst}</div>` : ''}
                        </div>
                    </div>
                    <div class="title-bar">
                        <h3>AC Units</h3>
                        <span>Report Date: ${reportDate}</span>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Serial No</th>
                                <th>Brand/Model</th>
                                <th>Customer</th>
                                <th>AC Type & Capacity</th>
                                <th>Created By</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>${tableRows}</tbody>
                    </table>
                    <script>
                        window.onload = function() {
                            setTimeout(function() { window.print(); }, 400);
                        };
                    <\/script>
                </body>
                </html>
            `);
            printWindow.document.close();
        } catch (e) {
            console.error(e);
            printWindow.close();
            window.showToast('Failed to export PDF', 'error');
        }
    },

    downloadBulkQr: async (mode) => {
        let ids = [];
        if (mode === 'selected') {
            ids = Array.from(window.AcUnitList._selectedIds || []);
            if (!ids.length) {
                window.showToast('Please select at least one AC Unit', 'warning');
                return;
            }
        } else if (mode === 'filtered') {
            const st = window.AcUnitList._filterState || {};
            const params = new URLSearchParams({
                per_page: 1000,
                search: st.search || '',
                ac_code: st.ac_code || '',
                customer_id: st.customer_id || '',
                created_by: st.created_by || ''
            });
            try {
                window.showToast('Fetching filtered AC Units...', 'info');
                const res = await window.api.get(`/ac-units?${params.toString()}`);
                if (res.success && res.data && Array.isArray(res.data.data)) {
                    ids = res.data.data.map(ac => ac.id);
                }
            } catch (e) {
                window.showToast('Failed to fetch filtered AC Units', 'error');
                return;
            }
            if (!ids.length) {
                window.showToast('No AC Units match the current filter', 'warning');
                return;
            }
        }

        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            window.showToast('Please allow popups to download PDF', 'error');
            return;
        }
        printWindow.document.write('<p style="font-family:Segoe UI,sans-serif;padding:24px;">Preparing 3-column QR PDF...</p>');

        let codeType = window.appSettings?.code_type || 'qr';
        try {
            const settingsRes = await window.api.get('/settings');
            if (settingsRes.success && settingsRes.data?.code_type) {
                codeType = settingsRes.data.code_type;
            }
        } catch (e) { }

        const logoUrl = window.appSettings?.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
        const cardsHtml = [];

        for (let i = 0; i < ids.length; i++) {
            try {
                const res = await window.api.get(`/ac-units/${ids[i]}`);
                if (!res.success || !res.data?.qr_code?.token) continue;
                const ac = res.data;
                const qrImgUrl = codeType === 'barcode'
                    ? `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(ac.ac_code)}&includetext&guardwhitespace`
                    : `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${ac.qr_code.token}`;
                cardsHtml.push(`
                    <div class="card">
                        <img class="logo" src="${logoUrl}" alt="Logo">
                        <img class="qr" src="${qrImgUrl}" alt="QR Code">
                    </div>
                `);
            } catch (e) { }
        }

        if (!cardsHtml.length) {
            printWindow.close();
            window.showToast('No QR codes found for selected AC Units', 'warning');
            return;
        }

        printWindow.document.open();
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>QR Codes PDF</title>
                <style>
                    @page {
                        margin: 2mm;
                    }
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: 'Segoe UI', sans-serif; background: #fff; padding: 0; }
                    .grid {
                        display: grid;
                        grid-template-columns: repeat(${cols}, ${cardW}in);
                        gap: 1px;
                        justify-content: center;
                    }
                    .card {
                        border: none;
                        background:
                            linear-gradient(to right, #94a3b8 1px, transparent 1px) 0 0,
                            linear-gradient(to bottom, #94a3b8 1px, transparent 1px) 0 0,
                            linear-gradient(to left, #94a3b8 1px, transparent 1px) 100% 0,
                            linear-gradient(to bottom, #94a3b8 1px, transparent 1px) 100% 0,
                            linear-gradient(to right, #94a3b8 1px, transparent 1px) 0 100%,
                            linear-gradient(to top, #94a3b8 1px, transparent 1px) 0 100%,
                            linear-gradient(to left, #94a3b8 1px, transparent 1px) 100% 100%,
                            linear-gradient(to top, #94a3b8 1px, transparent 1px) 100% 100%;
                        background-repeat: no-repeat;
                        background-size: 8px 8px;
                        padding: 4px;
                        text-align: center;
                        width: ${cardW}in;
                        height: ${cardH}in;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        align-items: center;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .card img.logo {
                        max-height: 16px;
                        max-width: 75px;
                        object-fit: contain;
                        display: block;
                        margin: 0 auto 4px;
                    }
                    .card img.qr {
                        width: ${codeType === 'barcode' ? '100%' : '72px'};
                        height: ${codeType === 'barcode' ? '38px' : '72px'};
                        object-fit: contain;
                        display: block;
                        margin: 0 auto;
                        image-rendering: pixelated;
                        image-rendering: crisp-edges;
                    }
                    .card .qr-svg {
                        width: 72px;
                        height: 72px;
                        margin: 0 auto;
                    }
                    .card .qr-svg svg {
                        width: 100%;
                        height: 100%;
                        display: block;
                        shape-rendering: crispEdges;
                    }
                    @media print {
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="grid">${cardsHtml.join('')}</div>
                <script>
                    window.onload = function() {
                        setTimeout(function() { window.print(); }, 400);
                    };
                <\/script>
            </body>
            </html>
        `);
        printWindow.document.close();
    },

    getPrintedIds: () => {
        try {
            const raw = localStorage.getItem('ac_qr_printed_ids');
            return new Set(raw ? JSON.parse(raw).map(String) : []);
        } catch (e) {
            return new Set();
        }
    },

    markQrPrinted: (ids) => {
        const list = Array.isArray(ids) ? ids : [ids];
        const set = window.AcUnitList.getPrintedIds();
        list.forEach(id => {
            if (id !== undefined && id !== null) set.add(String(id));
        });
        try {
            localStorage.setItem('ac_qr_printed_ids', JSON.stringify(Array.from(set)));
        } catch (e) { }

        list.forEach(id => {
            document.querySelectorAll(`.qr-print-badge[data-ac-id="${id}"]`).forEach(el => {
                el.textContent = 'Printed';
                el.style.background = '#dcfce7';
                el.style.color = '#166534';
            });
        });

        const numericIds = list.map(id => Number(id)).filter(id => !isNaN(id) && id > 0);
        if (numericIds.length) {
            window.api.post('/ac-units/mark-qr-printed', { ids: numericIds }).catch(() => { });
        }
    },

    openBulkCreateModal: () => {
        Swal.fire({
            title: 'Bulk Create QR Entries',
            html: `
                <div style="text-align: left; font-size: 14px; color: #334155;">
                    <label style="display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px;">How many QR entries to create?</label>
                    <input type="number" id="bulkCreateCount" value="100" min="1" max="5000" placeholder="e.g. 100 or 1500" style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; margin-bottom: 10px;">
                    <p style="font-size: 12px; color: #64748b; margin: 0;">
                        Each new entry will get an auto ID and its Serial No will be set to the same ID (up to 5,000 at once).
                    </p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fa-solid fa-print"></i> Create & Print',
            confirmButtonColor: '#0d9488',
            showLoaderOnConfirm: true,
            preConfirm: async () => {
                const count = parseInt(document.getElementById('bulkCreateCount')?.value || '0', 10);
                if (isNaN(count) || count < 1 || count > 5000) {
                    Swal.showValidationMessage('Please enter a number between 1 and 5000.');
                    return false;
                }
                try {
                    const res = await window.api.post('/ac-units/bulk-create', { count });
                    if (!res.success) {
                        Swal.showValidationMessage(res.message || 'Failed to create QR entries.');
                        return false;
                    }
                    return res.data;
                } catch (e) {
                    Swal.showValidationMessage('Failed to create QR entries.');
                    return false;
                }
            },
            allowOutsideClick: () => !Swal.isLoading()
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                const d = result.value;
                window.showToast(`Created ${d.created} QR entries (#${d.from_id} to #${d.to_id})`, 'success');
                if (typeof window.AcUnitList.loadData === 'function') {
                    window.AcUnitList.loadData();
                } else {
                    window.router.navigate('/ac-units');
                }
                window.AcUnitList.printBulkQr('id_range', d.from_id, d.to_id);
            }
        });
    },

    openBulkPrintModal: () => {
        Swal.fire({
            title: 'Print All / Range QR',
            html: `
                <div style="text-align: left; font-size: 14px; color: #334155;">
                    <div style="margin-bottom: 14px;">
                        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; margin-bottom: 8px; font-weight: 600;">
                            <input type="radio" name="bulkPrintMode" value="all" checked onchange="document.getElementById('bulkRangeInputs').style.display='none'; document.getElementById('bulkCreateInlineInput').style.display='none';">
                            Print All QR Codes
                        </label>
                        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; margin-bottom: 8px; font-weight: 600;">
                            <input type="radio" name="bulkPrintMode" value="id_range" onchange="document.getElementById('bulkRangeInputs').style.display='flex'; document.getElementById('bulkCreateInlineInput').style.display='none'; document.getElementById('bulkFromLabel').textContent='From ID'; document.getElementById('bulkToLabel').textContent='To ID'; document.getElementById('bulkPrintFrom').placeholder='e.g. 1'; document.getElementById('bulkPrintTo').placeholder='e.g. 500';">
                            ID Range (e.g. 1 to 500)
                        </label>
                        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 600;">
                            <input type="radio" name="bulkPrintMode" value="bulk_create" onchange="document.getElementById('bulkRangeInputs').style.display='none'; document.getElementById('bulkCreateInlineInput').style.display='block';">
                            Bulk Create & Print New QR
                        </label>
                    </div>
                    <div id="bulkRangeInputs" style="display: none; gap: 10px; align-items: center; margin-bottom: 12px;">
                        <div style="flex: 1;">
                            <label id="bulkFromLabel" style="display: block; font-size: 12px; color: #64748b; margin-bottom: 4px;">From ID</label>
                            <input type="text" id="bulkPrintFrom" placeholder="e.g. 1" style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;">
                        </div>
                        <div style="flex: 1;">
                            <label id="bulkToLabel" style="display: block; font-size: 12px; color: #64748b; margin-bottom: 4px;">To ID</label>
                            <input type="text" id="bulkPrintTo" placeholder="e.g. 500" style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;">
                        </div>
                    </div>
                    <div id="bulkCreateInlineInput" style="display: none; margin-bottom: 12px;">
                        <label style="display: block; font-size: 12px; color: #64748b; margin-bottom: 4px;">How many QR entries to create? (1 to 10,000)</label>
                        <input type="number" id="bulkCreateInlineCount" value="100" min="1" max="10000" placeholder="e.g. 100 or 10000" style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;">
                    </div>
                    <div style="display: flex; gap: 8px; margin-bottom: 12px;">
                        <div style="flex: 1;">
                            <label style="display: block; font-size: 12px; color: #64748b; margin-bottom: 4px;">Columns</label>
                            <input type="number" id="bulkPrintCols" value="7" min="1" max="20" style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;">
                        </div>
                        <div style="flex: 1;">
                            <label style="display: block; font-size: 12px; color: #64748b; margin-bottom: 4px;">Width (in)</label>
                            <input type="number" id="bulkPrintWidth" value="1" min="0.5" max="10" step="0.1" style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;">
                        </div>
                        <div style="flex: 1;">
                            <label style="display: block; font-size: 12px; color: #64748b; margin-bottom: 4px;">Height (in)</label>
                            <input type="number" id="bulkPrintHeight" value="1" min="0.5" max="10" step="0.1" style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;">
                        </div>
                    </div>
                    <p style="font-size: 12px; color: #64748b; margin: 0;">
                        Supports 2000+ QR codes. Cards are generated locally in batches for fast printing.
                    </p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fa-solid fa-print"></i> Print',
            confirmButtonColor: '#2563eb',
            showLoaderOnConfirm: true,
            preConfirm: async () => {
                const mode = document.querySelector('input[name="bulkPrintMode"]:checked')?.value || 'all';
                const cols = Math.max(1, parseInt(document.getElementById('bulkPrintCols')?.value || '7', 10) || 7);
                const cardW = Math.max(0.5, parseFloat(document.getElementById('bulkPrintWidth')?.value || '1') || 1);
                const cardH = Math.max(0.5, parseFloat(document.getElementById('bulkPrintHeight')?.value || '1') || 1);
                const layout = { cols, cardW, cardH };
                if (mode === 'bulk_create') {
                    const count = parseInt(document.getElementById('bulkCreateInlineCount')?.value || '0', 10);
                    if (isNaN(count) || count < 1 || count > 10000) {
                        Swal.showValidationMessage('Please enter a number between 1 and 10000.');
                        return false;
                    }
                    try {
                        const res = await window.api.post('/ac-units/bulk-create', { count });
                        if (!res.success) {
                            Swal.showValidationMessage(res.message || 'Failed to create QR entries.');
                            return false;
                        }
                        return { mode: 'bulk_create', createdData: res.data, layout };
                    } catch (e) {
                        Swal.showValidationMessage('Failed to create QR entries.');
                        return false;
                    }
                }
                const from = (document.getElementById('bulkPrintFrom')?.value || '').trim();
                const to = (document.getElementById('bulkPrintTo')?.value || '').trim();
                if ((mode === 'range' || mode === 'id_range') && (!from || !to)) {
                    Swal.showValidationMessage('Please enter both From and To values.');
                    return false;
                }
                if (mode === 'id_range' && (!/^\d+$/.test(from) || !/^\d+$/.test(to) || Number(to) < Number(from))) {
                    Swal.showValidationMessage('Please enter valid numeric IDs (To ID >= From ID).');
                    return false;
                }
                if (mode === 'range' && /^\d+$/.test(from) && /^\d+$/.test(to) && Number(to) < Number(from)) {
                    Swal.showValidationMessage('To Serial No. must be greater than or equal to From Serial No.');
                    return false;
                }
                return { mode, from, to, layout };
            }
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                if (result.value.mode === 'bulk_create' && result.value.createdData) {
                    const d = result.value.createdData;
                    window.showToast(`Created ${d.created} QR entries (#${d.from_id} to #${d.to_id})`, 'success');
                    if (typeof window.AcUnitList.loadData === 'function') {
                        window.AcUnitList.loadData();
                    }
                    window.AcUnitList.printBulkQr('id_range', d.from_id, d.to_id, result.value.layout);
                } else {
                    window.AcUnitList.printBulkQr(result.value.mode, result.value.from, result.value.to, result.value.layout);
                }
            }
        });
    },

    printBulkQr: async (mode, fromSerial = '', toSerial = '', layout = { cols: 7, cardW: 1, cardH: 1 }) => {
        const cols = layout?.cols || 7;
        const cardW = layout?.cardW || 1;
        const cardH = layout?.cardH || 1;
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            window.showToast('Please allow popups to print', 'error');
            return;
        }
        printWindow.document.write('<p id="prepStatus" style="font-family:Segoe UI,sans-serif;padding:24px;">Preparing QR codes for printing...</p>');

        let codeType = window.appSettings?.code_type || 'qr';
        try {
            const settingsRes = await window.api.get('/settings');
            if (settingsRes.success && settingsRes.data?.code_type) {
                codeType = settingsRes.data.code_type;
            }
        } catch (e) { }

        const allUnits = [];
        const perPage = 500;
        let page = 1;
        let lastPage = 1;

        try {
            do {
                const statusEl = printWindow.document.getElementById('prepStatus');
                if (statusEl) statusEl.textContent = `Fetching AC Units (page ${page}${lastPage > 1 ? ' of ' + lastPage : ''})...`;

                const res = await window.api.get(`/ac-units?per_page=${perPage}&page=${page}`);
                if (!res.success || !res.data || !Array.isArray(res.data.data)) break;

                allUnits.push(...res.data.data);
                lastPage = res.data.meta?.last_page || res.data.last_page || 1;
                page++;
            } while (page <= lastPage);
        } catch (e) {
            printWindow.close();
            window.showToast('Failed to fetch AC Units for printing', 'error');
            return;
        }

        let targetUnits = allUnits;
        if (mode === 'id_range') {
            const fromId = Number(fromSerial);
            const toId = Number(toSerial);
            targetUnits = allUnits.filter(ac => Number(ac.id) >= fromId && Number(ac.id) <= toId);
        } else if (mode === 'range') {
            const isNumericRange = /^\d+$/.test(fromSerial) && /^\d+$/.test(toSerial);
            const fromNum = Number(fromSerial);
            const toNum = Number(toSerial);
            targetUnits = allUnits.filter(ac => {
                const code = String(ac.ac_code || '').trim();
                if (!code) return false;
                if (isNumericRange) {
                    const match = code.match(/(\d+)$/);
                    if (!match) return false;
                    const num = Number(match[1]);
                    return num >= fromNum && num <= toNum;
                }
                return code >= fromSerial && code <= toSerial;
            });
        }

        if (!targetUnits.length) {
            printWindow.close();
            window.showToast('No AC Units found in the selected range', 'warning');
            return;
        }

        const logoUrl = window.appSettings?.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
        const cardsHtml = [];
        const printedIds = [];

        for (let i = 0; i < targetUnits.length; i++) {
            const ac = targetUnits[i];
            const token = ac.qr_code?.token;
            if (!token) continue;
            printedIds.push(ac.id);

            let qrHtml = '';
            if (codeType === 'barcode') {
                const qrImgSrc = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(ac.ac_code)}&includetext&guardwhitespace`;
                qrHtml = `<img class="qr" src="${qrImgSrc}" alt="QR Code">`;
            } else if (typeof window.qrcode === 'function') {
                try {
                    const qr = window.qrcode(0, 'M');
                    qr.addData(token);
                    qr.make();
                    qrHtml = `<div class="qr-svg">${qr.createSvgTag({ scalable: true, margin: 1 })}</div>`;
                } catch (e) {
                    const qrImgSrc = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${token}`;
                    qrHtml = `<img class="qr" src="${qrImgSrc}" alt="QR Code">`;
                }
            } else {
                const qrImgSrc = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${token}`;
                qrHtml = `<img class="qr" src="${qrImgSrc}" alt="QR Code">`;
            }

            cardsHtml.push(`
                <div class="card">
                    <img class="logo" src="${logoUrl}" alt="Logo">
                    ${qrHtml}
                </div>
            `);
        }

        if (!cardsHtml.length) {
            printWindow.close();
            window.showToast('No QR codes found for selected AC Units', 'warning');
            return;
        }

        printWindow.document.open();
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Bulk QR Print (${cardsHtml.length} Codes)</title>
                <style>
                    @page {
                        margin: 2mm;
                    }
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: 'Segoe UI', sans-serif; background: #fff; padding: 0; }
                    .grid {
                        display: grid;
                        grid-template-columns: repeat(${cols}, ${cardW}in);
                        gap: 1px;
                        justify-content: center;
                    }
                    .card {
                        border: none;
                        background:
                            linear-gradient(to right, #94a3b8 1px, transparent 1px) 0 0,
                            linear-gradient(to bottom, #94a3b8 1px, transparent 1px) 0 0,
                            linear-gradient(to left, #94a3b8 1px, transparent 1px) 100% 0,
                            linear-gradient(to bottom, #94a3b8 1px, transparent 1px) 100% 0,
                            linear-gradient(to right, #94a3b8 1px, transparent 1px) 0 100%,
                            linear-gradient(to top, #94a3b8 1px, transparent 1px) 0 100%,
                            linear-gradient(to left, #94a3b8 1px, transparent 1px) 100% 100%,
                            linear-gradient(to top, #94a3b8 1px, transparent 1px) 100% 100%;
                        background-repeat: no-repeat;
                        background-size: 8px 8px;
                        padding: 4px;
                        text-align: center;
                        width: ${cardW}in;
                        height: ${cardH}in;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        align-items: center;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .card img.logo {
                        max-height: 16px;
                        max-width: 75px;
                        object-fit: contain;
                        display: block;
                        margin: 0 auto 4px;
                    }
                    .card img.qr {
                        width: ${codeType === 'barcode' ? '100%' : '72px'};
                        height: ${codeType === 'barcode' ? '38px' : '72px'};
                        object-fit: contain;
                        display: block;
                        margin: 0 auto;
                        image-rendering: pixelated;
                        image-rendering: crisp-edges;
                    }
                    .card .qr-svg {
                        width: 72px;
                        height: 72px;
                        margin: 0 auto;
                    }
                    .card .qr-svg svg {
                        width: 100%;
                        height: 100%;
                        display: block;
                        shape-rendering: crispEdges;
                    }
                    @media print {
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="grid">${cardsHtml.join('')}</div>
                <script>
                    window.onload = function() {
                        setTimeout(function() { window.print(); }, 500);
                    };
                <\/script>
            </body>
            </html>
        `);
        printWindow.document.close();
        setTimeout(() => {
            Swal.fire({
                title: 'Confirm Print',
                text: `Did you complete printing ${printedIds.length} QR code(s)?`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Print Done',
                confirmButtonColor: '#16a34a',
                cancelButtonText: 'Cancel'
            }).then((res) => {
                if (res.isConfirmed) {
                    window.AcUnitList.markQrPrinted(printedIds);
                    window.showToast(`Marked ${printedIds.length} QR code(s) as Printed`, 'success');
                }
            });
        }, 300);
    },

    downloadQrImage: async (id) => {
        try {
            const res = await window.api.get(`/ac-units/${id}`);
            if (!res.success) { window.showToast('Could not load AC Unit data', 'error'); return; }
            const ac = res.data;
            const token = ac.qr_code ? ac.qr_code.token : null;
            if (!token) { window.showToast('No QR code found', 'error'); return; }

            // Always fetch fresh settings to get latest code_type selection
            let codeType = 'qr';
            try {
                const settingsRes = await window.api.get('/settings');
                if (settingsRes.success && settingsRes.data) {
                    codeType = settingsRes.data.code_type || window.appSettings?.code_type || 'qr';
                } else {
                    codeType = window.appSettings?.code_type || 'qr';
                }
            } catch (e) {
                codeType = window.appSettings?.code_type || 'qr';
            }

            const qrImgUrl = codeType === 'barcode'
                ? `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(ac.ac_code)}&includetext&guardwhitespace`
                : `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${token}`;

            // Fetch image as blob to bypass CORS canvas taint
            let blobUrl;
            try {
                const imgFetch = await fetch(qrImgUrl);
                const imgBlob = await imgFetch.blob();
                blobUrl = URL.createObjectURL(imgBlob);
            } catch (e) {
                window.showToast('Could not load image. Check internet connection.', 'error');
                return;
            }

            // Create canvas for the card
            const canvas = document.createElement('canvas');
            canvas.width = 340;
            canvas.height = 480;
            const ctx = canvas.getContext('2d');

            // White background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Dashed border
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.roundRect(10, 10, 320, 460, 16);
            ctx.stroke();
            ctx.setLineDash([]);

            // Load image from blob URL
            const img = new Image();
            img.src = blobUrl;
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });
            URL.revokeObjectURL(blobUrl);

            // Draw Logo at top
            try {
                const logoUrl = window.appSettings?.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
                const logoImg = new Image();
                logoImg.crossOrigin = 'anonymous';
                logoImg.src = logoUrl;
                await new Promise((resolve, reject) => {
                    logoImg.onload = resolve;
                    logoImg.onerror = reject;
                });
                const maxLogoW = 160;
                const maxLogoH = 44;
                const ratio = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height, 1);
                const drawW = logoImg.width * ratio;
                const drawH = logoImg.height * ratio;
                ctx.drawImage(logoImg, (340 - drawW) / 2, 24, drawW, drawH);
            } catch (e) { }

            // Draw Code
            if (codeType === 'barcode') {
                ctx.drawImage(img, 20, 90, 300, 120);
            } else {
                ctx.drawImage(img, 60, 84, 220, 220);
            }

            const dataUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = dataUrl;
            a.download = `${codeType === 'barcode' ? 'Barcode' : 'QR'}_${ac.ac_code}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.showToast('Downloaded successfully!', 'success');
        } catch (err) {
            console.error(err);
            window.showToast('Error downloading image', 'error');
        }
    },

    shareQrWhatsapp: async (id) => {
        try {
            const res = await window.api.get(`/ac-units/${id}`);
            if (!res.success) { window.showToast('Could not load AC Unit data', 'error'); return; }
            const ac = res.data;
            const token = ac.qr_code ? ac.qr_code.token : null;
            if (!token) { window.showToast('No QR code found', 'error'); return; }

            // Always fetch fresh settings to get latest code_type selection
            let codeType = 'qr';
            try {
                const settingsRes = await window.api.get('/settings');
                if (settingsRes.success && settingsRes.data) {
                    codeType = settingsRes.data.code_type || window.appSettings?.code_type || 'qr';
                } else {
                    codeType = window.appSettings?.code_type || 'qr';
                }
            } catch (e) {
                codeType = window.appSettings?.code_type || 'qr';
            }

            const qrImgUrl = codeType === 'barcode'
                ? `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(ac.ac_code)}&includetext&guardwhitespace`
                : `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${token}`;

            // Build the share message - always include the card link
            const qrCardUrl = `${window.location.origin}/qr-card/${token}`;
            const messageText = `AC Serial No: ${ac.ac_code}\nCustomer: ${ac.customer ? ac.customer.full_name : 'Unknown'}\nQR Card/Barcode Link: ${qrCardUrl}`;

            let phoneToUse = null;
            if (ac.customer) {
                const phone = ac.customer.whatsapp_no || ac.customer.mobile;
                if (phone) {
                    phoneToUse = phone.replace(/[^\d+]/g, '');
                }
            }

            // Fetch image as blob to bypass CORS canvas taint
            let blobUrl;
            try {
                const imgFetch = await fetch(qrImgUrl);
                const imgBlob = await imgFetch.blob();
                blobUrl = URL.createObjectURL(imgBlob);
            } catch (e) {
                window.showToast('Could not load image. Check internet connection.', 'error');
                return;
            }

            // Always generate the card image
            const canvas = document.createElement('canvas');
            canvas.width = 340;
            canvas.height = 480;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.roundRect(10, 10, 320, 460, 16);
            ctx.stroke();
            ctx.setLineDash([]);

            const img = new Image();
            img.src = blobUrl;
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });
            URL.revokeObjectURL(blobUrl);

            // Draw code image with correct dimensions for barcode vs QR
            if (codeType === 'barcode') {
                ctx.drawImage(img, 20, 60, 300, 120);
            } else {
                ctx.drawImage(img, 60, 40, 220, 220);
            }

            ctx.textAlign = 'center';
            ctx.font = 'bold 22px "Segoe UI", sans-serif';
            ctx.fillStyle = '#0f172a';
            ctx.fillText(ac.ac_code, 170, codeType === 'barcode' ? 210 : 300);

            ctx.font = '14px "Segoe UI", sans-serif';
            ctx.fillStyle = '#64748b';
            if (ac.brand) {
                ctx.fillText(`${ac.brand} ${ac.model || ''}`, 170, codeType === 'barcode' ? 258 : 355);
            }

            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));

            if (phoneToUse) {
                // We have a direct chat. Try to copy image to clipboard so they can paste it.
                if (navigator.clipboard && window.ClipboardItem) {
                    try {
                        const item = new ClipboardItem({ 'image/png': blob });
                        await navigator.clipboard.write([item]);
                        window.showToast('Image copied! Just PASTE it in the chat.', 'success');
                    } catch (clipErr) {
                        console.log('Clipboard write failed', clipErr);
                    }
                }
                const whatsappUrl = `https://wa.me/${phoneToUse}?text=${encodeURIComponent(messageText)}`;
                window.location.href = whatsappUrl;
                return;
            }

            // If no specific phone, fallback to native Web Share API
            const label = codeType === 'barcode' ? 'Barcode' : 'QR';
            const file = new File([blob], `${label}_${ac.ac_code}.png`, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        files: [file],
                        title: `${codeType === 'barcode' ? 'Barcode' : 'QR Code'} - ${ac.ac_code}`,
                        text: messageText
                    });
                    return;
                } catch (shareErr) {
                    if (shareErr.name === 'AbortError') return;
                }
            }

            // Absolute fallback
            const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(messageText)}`;
            window.location.href = whatsappUrl;
        } catch (err) {
            window.showToast('Error sharing QR', 'error');
        }
    }
};
