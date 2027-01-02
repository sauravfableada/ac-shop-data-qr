window.ServiceList = {
    render: async (container) => {

        let state = {
            search: '',
            filterServiceId: '',
            filterCustomerId: '',
            filterAcUnitId: '',
            filterStaffId: '',
            page: 1,
            perPage: 50,
            services: [],
            meta: null
        };

        const fetchServices = async () => {
            window.ServiceList._filterState = state;
            const query = new URLSearchParams({
                search: state.search,
                page: state.page,
                per_page: state.perPage
            });
            if (state.filterServiceId) query.append('service_id', state.filterServiceId);
            if (state.filterCustomerId) query.append('customer_id', state.filterCustomerId);
            if (state.filterAcUnitId) query.append('ac_unit_id', state.filterAcUnitId);
            if (state.filterStaffId) query.append('created_by', state.filterStaffId);

            const response = await window.api.get('/services?' + query.toString());

            if (response.success) {
                state.services = response.data.data;
                state.meta = response.data.meta;
            } else {
                state.services = [];
                state.meta = null;
            }
        };

        const renderTable = () => {
            if (!state.services.length) {
                return `<tr><td colspan="6" style="padding: 16px; text-align: center; color: var(--text-muted);">No services found</td></tr>`;
            }

            return state.services.map(s => `
                <tr style="border-bottom: 1px solid var(--border-glass);">
                    <td style="padding: 16px; font-size: 14px; font-weight: 600; color: var(--text-main);">${s.service_number}</td>
                    <td style="padding: 16px; font-size: 14px; color: var(--text-muted);">${s.customer ? s.customer.full_name : '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted);">${s.ac_unit ? s.ac_unit.ac_code : '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted);">${s.creator ? s.creator.name : '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted);">${new Date(s.service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td class="hide-on-mobile" style="padding: 16px;">
                        <select onchange="window.ServiceList.changeStatusDirect(${s.id}, this.value)" style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; background: ${s.status === 'completed' ? 'rgba(16,185,129,0.1)' : (s.status === 'in_progress' ? 'rgba(59,130,246,0.1)' : 'rgba(244,63,94,0.1)')}; color: ${s.status === 'completed' ? '#10B981' : (s.status === 'in_progress' ? '#3B82F6' : '#F43F5E')}; border: 1px solid transparent; outline: none; cursor: pointer;">
                            <option value="pending" ${(!s.status || s.status === 'pending') ? 'selected' : ''} style="color: #0f172a;">PENDING</option>
                            <option value="in_progress" ${s.status === 'in_progress' ? 'selected' : ''} style="color: #0f172a;">IN PROGRESS</option>
                            <option value="completed" ${s.status === 'completed' ? 'selected' : ''} style="color: #0f172a;">COMPLETED</option>
                        </select>
                    </td>
                    <td style="padding: 16px;">
                        <button class="mobile-expand-btn" onclick="window.ServiceList.toggleMobileRow(${s.id}, this)"><i class="fa-solid fa-plus"></i></button>
                        <div class="desktop-only" style="display: flex; gap: 8px; justify-content: flex-end;">
                            <button onclick="window.ServiceList.shareWhatsapp(${s.id})" title="Share WhatsApp" style="background: #25D366; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-brands fa-whatsapp"></i> WhatsApp</button>
                            <button onclick="window.ServiceList.printSlip(${s.id})" title="Print" style="background: #0f172a; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-print"></i> Print</button>
                            <button onclick="window.router.navigate('/services/view/${s.id}')" title="View" style="background: #3b82f6; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-eye"></i> View</button>
                            <button onclick="window.router.navigate('/services/edit/${s.id}')" title="Edit" style="background: #f59e0b; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                        </div>
                    </td>
                </tr>
                <tr id="mobile-expand-${s.id}" class="mobile-expanded-row">
                    <td colspan="7" style="padding: 16px; background: #f8fafc; border-bottom: 1px solid var(--border-glass);">
                        <div style="background: #ffffff; border-radius: 12px; border-left: 4px solid #0f172a; padding: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
                            <div style="display: flex; justify-content: space-between; gap: 12px; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div style="flex-shrink: 0;"><i class="fa-solid fa-user-plus" style="margin-right: 8px;"></i> CREATED BY :</div>
                                <div style="font-weight: 400; color: #64748b; text-align: right;">${s.creator ? s.creator.name : '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; gap: 12px; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div style="flex-shrink: 0;"><i class="fa-solid fa-user" style="margin-right: 8px;"></i> CUSTOMER :</div>
                                <div style="font-weight: 400; color: #64748b; text-align: right; word-break: break-word;">${s.customer ? s.customer.full_name : '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-fan" style="margin-right: 8px;"></i> AC CODE :</div>
                                <div style="font-weight: 400; color: #64748b;">${s.ac_unit ? s.ac_unit.ac_code : '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-calendar-days" style="margin-right: 8px;"></i> DATE :</div>
                                <div style="font-weight: 400; color: #64748b;">${new Date(s.service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-circle-check" style="margin-right: 8px;"></i> STATUS :</div>
                                <div style="font-weight: 400; color: #64748b;">
                                    <select onchange="window.ServiceList.changeStatusDirect(${s.id}, this.value)" style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; background: ${s.status === 'completed' ? 'rgba(16,185,129,0.1)' : (s.status === 'in_progress' ? 'rgba(59,130,246,0.1)' : 'rgba(244,63,94,0.1)')}; color: ${s.status === 'completed' ? '#10B981' : (s.status === 'in_progress' ? '#3B82F6' : '#F43F5E')}; border: 1px solid transparent; outline: none; cursor: pointer;">
                                        <option value="pending" ${(!s.status || s.status === 'pending') ? 'selected' : ''} style="color: #0f172a;">PENDING</option>
                                        <option value="in_progress" ${s.status === 'in_progress' ? 'selected' : ''} style="color: #0f172a;">IN PROGRESS</option>
                                        <option value="completed" ${s.status === 'completed' ? 'selected' : ''} style="color: #0f172a;">COMPLETED</option>
                                    </select>
                                </div>
                            </div>
                            
                            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 16px;">
                            
                            <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; align-items: center;">
                                <button onclick="window.ServiceList.shareWhatsapp(${s.id})" style="background: #25D366; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-brands fa-whatsapp" style="margin-right: 4px;"></i> WhatsApp</button>
                                <button onclick="window.ServiceList.printSlip(${s.id})" style="background: #0f172a; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-print" style="margin-right: 4px;"></i> Print</button>
                                <button onclick="window.router.navigate('/services/view/${s.id}')" style="background: #3b82f6; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-eye" style="margin-right: 4px;"></i> View</button>
                                <button onclick="window.router.navigate('/services/edit/${s.id}')" style="background: #f59e0b; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-pencil" style="margin-right: 4px;"></i> Edit</button>
                            </div>
                        </div>
                    </td>
                </tr>
            `).join('');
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
            const content = `
                <div class="glass-panel" style="padding: 24px; background: #ffffff;">
                    <div class="table-header-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                        <div>
                            <h1 style="font-size: 24px; margin-bottom: 4px; color: #0f172a;">Service Record</h1>
                        </div>
                        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                            ${window.appUser && window.appUser.roles && window.appUser.roles[0].name === 'admin' ? `
                            <button onclick="window.ServiceList.exportExcel()" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                                <i class="fa-solid fa-file-excel"></i> Excel
                            </button>
                            <button onclick="window.ServiceList.exportPDF()" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #dc2626; color: white; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                                <i class="fa-solid fa-file-pdf"></i> PDF
                            </button>
                            ` : ''}
                            <button onclick="window.router.navigate('/services/add')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #ff9f43; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap;">
                                <i class="fa-solid fa-plus"></i> Add Service
                            </button>
                        </div>
                    </div>

                    <div>
                        <div class="table-filter-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; gap: 12px; flex-wrap: wrap;">
                            <div style="display: flex; gap: 12px; flex-wrap: wrap; flex: 1;">
                                <!-- Search Input -->
                                <div style="position: relative; flex: 1 1 140px; min-width: 140px;">
                                    <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 14px; pointer-events: none; z-index: 1;"></i>
                                    <input type="text" id="searchInput" value="${state.search}" placeholder="Search service #..." style="width: 100%; padding: 9px 12px 9px 38px !important; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-size: 14px;">
                                </div>
                                
                                <!-- Service Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterServiceSelect" class="choices-select" data-placeholder="All Services">
                                        <option value="">All Services</option>
                                    </select>
                                </div>
                                
                                <!-- Customer Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterCustomerSelect" class="choices-select" data-placeholder="All Customers">
                                        <option value="">All Customers</option>
                                    </select>
                                </div>
                                
                                <!-- AC Unit Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterAcUnitSelect" class="choices-select" data-placeholder="All AC Units">
                                        <option value="">All AC Units</option>
                                    </select>
                                </div>
                                
                                <!-- Staff Filter -->
                                <div style="flex: 1 1 140px; min-width: 140px;">
                                    <select id="filterStaffSelect" class="choices-select" data-placeholder="All Staff">
                                        <option value="">All Staff</option>
                                    </select>
                                </div>
                                
                                <!-- Per Page -->
                                <div style="flex: none; display: flex; align-items: center; gap: 0px; color: var(--text-muted); font-size: 11px; white-space: nowrap;">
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
                                        <th style="padding: 12px 16px;">Service #</th>
                                        <th style="padding: 12px 16px;">Customer</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">AC Code</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Created By</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Date</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Status</th>
                                        <th style="padding: 12px 16px; text-align: right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="serviceTableBody">
                                    ${renderTable()}
                                </tbody>
                            </table>
                        </div>
                        
                        <div id="servicePagination">
                            ${renderPagination()}
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML = window.renderLayout(content);
        };

        const attachEventListeners = () => {
            const searchInput = document.getElementById('searchInput');
            let searchTimeout;
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    clearTimeout(searchTimeout);
                    searchTimeout = setTimeout(async () => {
                        state.search = e.target.value;
                        state.page = 1;
                        await fetchServices();
                        updateDOM();
                    }, 500);
                });
            }

            const perPageSelect = document.getElementById('perPageSelect');
            if (perPageSelect) {
                perPageSelect.addEventListener('change', async (e) => {
                    state.perPage = parseInt(e.target.value);
                    state.page = 1;
                    await fetchServices();
                    updateDOM();
                });
            }

            // Load filters data
            (async () => {
                try {
                    // Services Filter (using same endpoint just to list service numbers, or we can just let users type it)
                    // Wait, listing all services in a dropdown might be huge, but for consistency with others:
                    const srvRes = await window.api.get('/services?per_page=1000');
                    const srvSelect = document.getElementById('filterServiceSelect');
                    if (!srvSelect) return; // Prevent error if user navigated away

                    if (srvRes.success) {
                        const services = srvRes.data?.data || srvRes.data || [];
                        services.forEach(s => {
                            const opt = document.createElement('option');
                            opt.value = s.id;
                            opt.textContent = s.service_number;
                            if (s.id == state.filterServiceId) opt.selected = true;
                            srvSelect.appendChild(opt);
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

                    const acRes = await window.api.get('/ac-units?per_page=1000');
                    const acSelect = document.getElementById('filterAcUnitSelect');
                    if (!acSelect) return;

                    if (acRes.success) {
                        const units = acRes.data?.data || acRes.data || [];
                        units.forEach(u => {
                            const opt = document.createElement('option');
                            opt.value = u.id;
                            opt.textContent = u.ac_code + (u.brand ? ` - ${u.brand}` : '');
                            if (u.id == state.filterAcUnitId) opt.selected = true;
                            acSelect.appendChild(opt);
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
                        const srvChoices = new Choices(srvSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });
                        const custChoices = new Choices(custSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });
                        const acChoices = new Choices(acSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });
                        const staffChoices = new Choices(staffSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });

                        srvSelect.addEventListener('change', async (e) => {
                            state.filterServiceId = e.target.value;
                            state.page = 1;
                            await fetchServices();
                            updateDOM();
                        });

                        custSelect.addEventListener('change', async (e) => {
                            state.filterCustomerId = e.target.value;
                            state.page = 1;
                            await fetchServices();
                            updateDOM();
                        });

                        acSelect.addEventListener('change', async (e) => {
                            state.filterAcUnitId = e.target.value;
                            state.page = 1;
                            await fetchServices();
                            updateDOM();
                        });

                        staffSelect.addEventListener('change', async (e) => {
                            state.filterStaffId = e.target.value;
                            state.page = 1;
                            await fetchServices();
                            updateDOM();
                        });
                    }
                } catch (e) { console.error("Failed to load filter dropdowns", e); }
            })();

            // Delegation for pagination clicks
            const paginationContainer = document.getElementById('servicePagination');
            if (paginationContainer) {
                paginationContainer.addEventListener('click', async (e) => {
                    if (e.target.classList.contains('page-btn') && !e.target.disabled) {
                        state.page = parseInt(e.target.getAttribute('data-page'));
                        await fetchServices();
                        updateDOM();
                    }
                });
            }
        };

        const updateDOM = () => {
            document.getElementById('serviceTableBody').innerHTML = renderTable();
            document.getElementById('servicePagination').innerHTML = renderPagination();
        };

        // Store refresh function for use by changeStatusDirect
        window.ServiceList._refresh = async () => {
            await fetchServices();
            updateDOM();
        };

        // Initial Load
        await fetchServices();
        renderView();
        attachEventListeners();
    },

    shareWhatsapp: async (id) => {
        try {
            const cloudRes = await window.api.post(`/services/${id}/send-whatsapp`, {});
            if (cloudRes && cloudRes.success) {
                window.showToast('Service Slip PDF sent to customer on WhatsApp!', 'success');
                return;
            }
        } catch (e) {}

        try {
            const res = await window.api.get(`/services/${id}`);
            if (!res.success || !res.data) {
                window.showToast('Could not load service record', 'error');
                return;
            }
            const srv = res.data;
            const cust = srv.customer || {};
            const sDate = srv.service_date ? new Date(srv.service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
            const shortCode = btoa(String(srv.id)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            const pdfUrl = `${window.location.origin}/s/${shortCode}`;
            const text = `*MAIMOON SALES - Service Slip*\nComplaint No: ${srv.service_number || ('#' + srv.id)}\nDate: ${sDate}\nCustomer: ${cust.full_name || '--'}\nService: ${srv.service_type || '--'}\nAmount: ₹${srv.total_amount ?? '0.00'}\nStatus: ${(srv.status || '').toUpperCase()}\nDownload Slip PDF: ${pdfUrl}`;

            let phone = String(cust.whatsapp_no || cust.mobile || '').replace(/[^0-9]/g, '');
            if (phone.length === 10) phone = '91' + phone;
            const waUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(waUrl, '_blank');
        } catch (e) {
            window.showToast('Error sharing on WhatsApp', 'error');
        }
    },

    printSlip: async (id) => {
        try {
            const res = await window.api.get(`/services/${id}`);
            if (res.success && res.data && window.ServiceView?.printSlip) {
                window.ServiceView._currentService = res.data;
                await window.ServiceView.printSlip();
            } else {
                window.showToast('Could not load service record', 'error');
            }
        } catch (e) {
            window.showToast('Error loading service slip', 'error');
        }
    },

    _fetchAllFiltered: async () => {
        const st = window.ServiceList._filterState || {};
        const query = new URLSearchParams({
            search: st.search || '',
            per_page: 1000
        });
        if (st.filterServiceType) query.append('service_type', st.filterServiceType);
        if (st.filterCustomerId) query.append('customer_id', st.filterCustomerId);
        if (st.filterStatus) query.append('status', st.filterStatus);
        if (st.filterStaffId) query.append('created_by', st.filterStaffId);
        const res = await window.api.get('/services?' + query.toString());
        return (res.success && res.data && Array.isArray(res.data.data)) ? res.data.data : [];
    },

    exportExcel: async () => {
        try {
            window.showToast('Preparing Excel export...', 'info');
            const services = await window.ServiceList._fetchAllFiltered();
            if (!services.length) {
                window.showToast('No service records to export', 'warning');
                return;
            }
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const rows = [
                ['Service #', 'Date', 'Customer', 'Address', 'Area', 'City', 'AC Unit', 'Service Type', 'Engineer name', 'Total Amount (₹)', 'Payment Type', 'Payment Status', 'Complaint Status'].map(esc).join(',')
            ];
            services.forEach(s => {
                const sDate = s.service_date ? new Date(s.service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
                const engName = s.technician ? s.technician.name : (s.creator ? s.creator.name : '');
                const payType = s.payment_type || s.payment_mode || (Number(s.total_amount || 0) > 0 ? 'Chargeable' : 'Free');
                rows.push([
                    s.service_number || ('#' + s.id),
                    sDate,
                    s.customer ? s.customer.full_name : '',
                    s.customer ? (s.customer.address || '') : '',
                    s.customer ? (s.customer.area || '') : '',
                    s.customer ? (s.customer.city || '') : '',
                    s.ac_unit ? s.ac_unit.ac_code : '',
                    s.service_type || '',
                    engName,
                    s.total_amount ?? '0.00',
                    payType,
                    s.payment_status || '',
                    s.status || ''
                ].map(esc).join(','));
            });
            const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Service_Records_${new Date().toISOString().slice(0, 10)}.csv`;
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
            const [services, settingsRes] = await Promise.all([
                window.ServiceList._fetchAllFiltered(),
                window.api.get('/settings').catch(() => ({}))
            ]);

            if (!services.length) {
                printWindow.close();
                window.showToast('No service records to export', 'warning');
                return;
            }

            const s = (settingsRes && settingsRes.success && settingsRes.data) ? settingsRes.data : (window.appSettings || {});
            const logoUrl = s.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
            const companyName = s.company_name || 'MAIMOON SALES';
            const companyAddress = s.address || s.company_address || '';
            const companyPhone = s.company_number || s.company_phone || '';
            const companyGst = s.gst || s.company_gst || '';
            const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

            const tableRows = services.map((srv, idx) => {
                const engName = srv.technician ? srv.technician.name : (srv.creator ? srv.creator.name : '--');
                const payType = srv.payment_type || srv.payment_mode || (Number(srv.total_amount || 0) > 0 ? 'Chargeable' : 'Free');
                return `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${srv.service_number || ('#' + srv.id)}</td>
                    <td>${srv.service_date ? new Date(srv.service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '--'}</td>
                    <td>${srv.customer ? srv.customer.full_name : '--'}</td>
                    <td>${srv.customer && srv.customer.address ? srv.customer.address : '--'}</td>
                    <td>${srv.customer && srv.customer.area ? srv.customer.area : '--'}</td>
                    <td>${srv.customer && srv.customer.city ? srv.customer.city : '--'}</td>
                    <td>${srv.ac_unit ? srv.ac_unit.ac_code : '--'}</td>
                    <td>${srv.service_type || '--'}</td>
                    <td>${engName}</td>
                    <td>${srv.total_amount ?? '0.00'}</td>
                    <td>${payType}</td>
                    <td>${(srv.payment_status || '--').toUpperCase()}</td>
                    <td>${(srv.status || '--').toUpperCase()}</td>
                </tr>
                `;
            }).join('');

            printWindow.document.open();
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Service Record Report</title>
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
                        <h3>Service Record</h3>
                        <span>Report Date: ${reportDate}</span>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Service #</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Address</th>
                                <th>Area</th>
                                <th>City</th>
                                <th>AC Unit</th>
                                <th>Service Type</th>
                                <th>Engineer name</th>
                                <th>Total Amount (₹)</th>
                                <th>Payment Type</th>
                                <th>Payment Status</th>
                                <th>Complaint Status</th>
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

    changeStatusDirect: async (id, newStatus) => {
        const service = state.services.find(s => String(s.id) === String(id));
        const serviceNumber = service ? service.service_number : 'Service';
        try {
            const res = await window.api.patch(`/services/${id}/status`, { status: newStatus });
            if (res.success) {
                if (window.addNotification) {
                    window.addNotification(
                        'Service Status Updated',
                        `Service #${serviceNumber} status was changed to "${newStatus.toUpperCase()}".`,
                        'service'
                    );
                }
                window.showToast('Status updated successfully', 'success');
                if (window.ServiceList._refresh) {
                    await window.ServiceList._refresh();
                }
            } else {
                window.showToast('Failed to update status', 'error');
                if (window.ServiceList._refresh) {
                    await window.ServiceList._refresh();
                }
            }
        } catch (e) {
            window.showToast('Failed to update status', 'error');
        }
    }
};

// Auto-init if not SPA
if (!window.router) {
    document.addEventListener('DOMContentLoaded', window.ServiceList.init);
}
