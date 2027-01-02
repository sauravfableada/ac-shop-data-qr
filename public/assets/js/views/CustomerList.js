window.CustomerList = {
    render: async (container) => {

        let state = {
            search: '',
            filterCustomerId: '',
            filterStaffId: '',
            page: 1,
            perPage: 50,
            customers: [],
            meta: null
        };

        const fetchCustomers = async () => {
            window.CustomerList._filterState = state;
            const query = new URLSearchParams({
                search: state.search,
                page: state.page,
                per_page: state.perPage
            });
            if (state.filterCustomerId) query.append('customer_id', state.filterCustomerId);
            if (state.filterStaffId) query.append('created_by', state.filterStaffId);

            const response = await window.api.get('/customers?' + query.toString());

            if (response.success) {
                state.customers = response.data.data;
                state.meta = response.data.meta;
            } else {
                state.customers = [];
                state.meta = null;
            }
        };

        const renderTable = () => {
            if (!state.customers.length) {
                return `<tr><td colspan="5" style="padding: 16px; text-align: center; color: var(--text-muted);">No customers found</td></tr>`;
            }

            // Calculate starting index
            const startIndex = (state.meta.current_page - 1) * state.meta.per_page;

            return state.customers.map((c, index) => `
                <tr style="border-bottom: 1px solid var(--border-glass);">
                    <td style="padding: 16px; font-size: 14px; font-weight: 600;">${c.full_name}<br><span style="font-size: 12px; color: var(--text-muted); font-weight: 400;">${c.customer_code}</span></td>
                    <td style="padding: 16px; font-size: 14px; font-weight: 500; color: var(--text-main);">${c.mobile}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; color: var(--text-muted); max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${c.address || '--'}">${c.address || '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; font-weight: 500; color: var(--text-main);">${c.creator ? c.creator.name : '--'}</td>
                    <td class="hide-on-mobile" style="padding: 16px; font-size: 14px; font-weight: 600;">${new Date(c.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td style="padding: 16px;">
                        <button class="mobile-expand-btn" data-id="${c.id}"><i class="fa-solid fa-plus"></i></button>
                        <div class="desktop-only" style="display: flex; gap: 8px;">
                            <button onclick="window.router.navigate('/services/add?customer_id=${c.id}')" style="background: #0ea5e9; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;" title="Add Service"><i class="fa-solid fa-plus"></i> Service</button>
                            <button onclick="window.router.navigate('/ac-units/add?customer_id=${c.id}')" style="background: #10b981; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;" title="Add AC Unit"><i class="fa-solid fa-plus"></i> Add AC</button>
                            <button class="view-customer-btn" data-id="${c.id}" style="background: #3b82f6; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;" title="View"><i class="fa-regular fa-eye"></i> View</button>
                            <button class="edit-customer-btn" data-id="${c.id}" style="background: #f59e0b; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;" title="Edit"><i class="fa-solid fa-pencil"></i> Edit</button>
                            <button class="delete-customer-btn" data-id="${c.id}" data-name="${c.full_name}" style="background: #ef4444; border: none; color: white; border-radius: 4px; padding: 6px 10px; cursor: pointer; transition: 0.2s;" title="Delete"><i class="fa-regular fa-trash-can"></i> Delete</button>
                        </div>
                    </td>
                </tr>
                <tr id="mobile-expand-${c.id}" class="mobile-expanded-row">
                    <td colspan="6" style="padding: 16px; background: #f8fafc; border-bottom: 1px solid var(--border-glass);">
                        <div style="background: #ffffff; border-radius: 12px; border-left: 4px solid #0f172a; padding: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-map-marker-alt" style="margin-right: 8px;"></i> ADDRESS :</div>
                                <div style="font-weight: 400; color: #64748b; text-align: right; max-width: 60%;">${c.address || '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-user-plus" style="margin-right: 8px;"></i> CREATED BY :</div>
                                <div style="font-weight: 400; color: #64748b; text-align: right; max-width: 60%;">${c.creator ? c.creator.name : '--'}</div>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 12px; font-weight: 700; color: #0f172a;">
                                <div><i class="fa-solid fa-calendar-days" style="margin-right: 8px;"></i> CREATED :</div>
                                <div style="font-weight: 400; color: #64748b;">${new Date(c.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                            </div>
                            
                            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 16px;">
                            
                            <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; align-items: center;">
                                <button onclick="window.router.navigate('/services/add?customer_id=${c.id}')" style="background: #0ea5e9; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-plus" style="margin-right: 4px;"></i> Service</button>
                                <button onclick="window.router.navigate('/ac-units/add?customer_id=${c.id}')" style="background: #10b981; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-plus" style="margin-right: 4px;"></i> Add AC</button>
                                <button class="view-customer-btn" data-id="${c.id}" style="background: #3b82f6; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-regular fa-eye" style="margin-right: 4px;"></i> View</button>
                                <button class="edit-customer-btn" data-id="${c.id}" style="background: #f59e0b; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-solid fa-pencil" style="margin-right: 4px;"></i> Edit</button>
                                <button class="delete-customer-btn" data-id="${c.id}" data-name="${c.full_name}" style="background: #ef4444; border: none; color: white; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; font-weight: 600;"><i class="fa-regular fa-trash-can" style="margin-right: 4px;"></i> Delete</button>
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
                // Show first, last, current, and +/- 1 pages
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
                            <h1 style="font-size: 24px; margin-bottom: 4px; color: #0f172a;">Manage Customers</h1>
                            
                        </div>
                        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                            ${window.appUser && window.appUser.roles && window.appUser.roles[0].name === 'admin' ? `
                            <button onclick="window.CustomerList.exportExcel()" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #16a34a; color: white; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                                <i class="fa-solid fa-file-excel"></i> Excel
                            </button>
                            <button onclick="window.CustomerList.exportPDF()" style="padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; background: #dc2626; color: white; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                                <i class="fa-solid fa-file-pdf"></i> PDF
                            </button>
                            ` : ''}
                            <button onclick="window.router.navigate('/customers/add')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #ff9f43; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap;">
                                <i class="fa-solid fa-plus"></i> Customer
                            </button>
                        </div>
                    </div>

                    <div>
                        <div class="table-filter-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; gap: 12px; flex-wrap: wrap;">
                            <div style="display: flex; gap: 12px; flex-wrap: wrap; flex: 1;">
                                <!-- Search Input -->
                                <div style="position: relative; flex: 1 1 140px; min-width: 140px;">
                                    <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 14px; pointer-events: none; z-index: 1;"></i>
                                    <input type="text" id="searchInput" value="${state.search}" placeholder="Search by name..." style="width: 100%; padding: 9px 12px 9px 38px !important; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-size: 14px;">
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
                                        <th style="padding: 12px 16px;">Customer Name</th>
                                        <th style="padding: 12px 16px;">Mobile</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Address</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Created By</th>
                                        <th class="hide-on-mobile" style="padding: 12px 16px;">Created At</th>
                                        <th style="padding: 12px 16px;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="customerTableBody">
                                    ${renderTable()}
                                </tbody>
                            </table>
                        </div>
                        
                        <div id="customerPagination">
                            ${renderPagination()}
                        </div>
                    </div>
                </div>
            `;

            container.innerHTML = window.renderLayout(content);
            attachEvents();
        };

        const updateTable = () => {
            document.getElementById('customerTableBody').innerHTML = renderTable();
            document.getElementById('customerPagination').innerHTML = renderPagination();
            attachTableEvents(); // Re-attach edit/view/delete/page events
        };

        const attachTableEvents = () => {
            document.querySelectorAll('.mobile-expand-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.currentTarget.dataset.id;
                    const row = document.getElementById(`mobile-expand-${id}`);
                    const icon = e.currentTarget.querySelector('i');
                    if (row.classList.contains('show')) {
                        row.classList.remove('show');
                        icon.className = 'fa-solid fa-plus';
                    } else {
                        row.classList.add('show');
                        icon.className = 'fa-solid fa-minus';
                    }
                });
            });

            document.querySelectorAll('.edit-customer-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    window.router.navigate('/customers/edit/' + e.currentTarget.dataset.id);
                });
            });

            document.querySelectorAll('.view-customer-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    window.router.navigate('/customers/view/' + e.currentTarget.dataset.id);
                });
            });

            document.querySelectorAll('.delete-customer-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = btn.dataset.id;
                    const customerName = btn.dataset.name || 'Customer';
                    const result = await Swal.fire({
                        title: 'Are you sure?',
                        text: "You want to delete this customer?",
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonColor: '#ef4444',
                        cancelButtonColor: '#64748b',
                        confirmButtonText: 'Yes, delete it!'
                    });

                    if (result.isConfirmed) {
                        const response = await window.api.delete('/customers/' + id);
                        if (response.success) {
                            if (window.addNotification) {
                                window.addNotification(
                                    'Customer Deleted',
                                    `Customer "${customerName}" was successfully deleted.`,
                                    'customer'
                                );
                            }
                            Swal.fire('Deleted!', 'Customer has been deleted.', 'success');
                            await fetchCustomers();
                            updateTable();
                        } else {
                            Swal.fire('Error', response.message || 'Error deleting customer', 'error');
                        }
                    }
                });
            });

            document.querySelectorAll('.page-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const newPage = parseInt(e.currentTarget.dataset.page);
                    if (newPage && newPage !== state.page) {
                        state.page = newPage;
                        await fetchCustomers();
                        updateTable();
                    }
                });
            });
        };

        const attachEvents = () => {
            attachTableEvents();

            // Search Event (Debounced)
            let searchTimeout;
            const searchInput = document.getElementById('searchInput');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    clearTimeout(searchTimeout);
                    searchTimeout = setTimeout(async () => {
                        state.search = e.target.value;
                        state.page = 1; // Reset to page 1 on search
                        await fetchCustomers();
                        updateTable();
                    }, 500);
                });
            }

            // Per Page Event
            const perPageSelect = document.getElementById('perPageSelect');
            if (perPageSelect) {
                perPageSelect.addEventListener('change', async (e) => {
                    state.perPage = parseInt(e.target.value);
                    state.page = 1; // Reset to page 1
                    await fetchCustomers();
                    updateTable();
                });
            }

            // Load filters data
            (async () => {
                try {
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
                        const custChoices = new Choices(custSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });
                        const staffChoices = new Choices(staffSelect, { searchEnabled: true, itemSelectText: '', shouldSort: false });

                        custSelect.addEventListener('change', async (e) => {
                            state.filterCustomerId = e.target.value;
                            state.page = 1;
                            await fetchCustomers();
                            updateTable();
                        });

                        staffSelect.addEventListener('change', async (e) => {
                            state.filterStaffId = e.target.value;
                            state.page = 1;
                            await fetchCustomers();
                            updateTable();
                        });
                    }
                } catch (e) { console.error("Failed to load filter dropdowns", e); }
            })();
        };

        // Initial Load
        await fetchCustomers();
        renderView();
    },

    _fetchAllFiltered: async () => {
        const st = window.CustomerList._filterState || {};
        const query = new URLSearchParams({
            search: st.search || '',
            per_page: 1000
        });
        if (st.filterCustomerId) query.append('customer_id', st.filterCustomerId);
        if (st.filterStaffId) query.append('created_by', st.filterStaffId);
        const res = await window.api.get('/customers?' + query.toString());
        return (res.success && res.data && Array.isArray(res.data.data)) ? res.data.data : [];
    },

    exportExcel: async () => {
        try {
            window.showToast('Preparing Excel export...', 'info');
            const customers = await window.CustomerList._fetchAllFiltered();
            if (!customers.length) {
                window.showToast('No customers to export', 'warning');
                return;
            }
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const rows = [
                ['Customer Code', 'Customer Name', 'Mobile', 'WhatsApp', 'Address', 'Created By', 'Created At'].map(esc).join(',')
            ];
            customers.forEach(c => {
                const createdAt = c.created_at ? new Date(c.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
                rows.push([
                    c.customer_code || '',
                    c.full_name || '',
                    c.mobile || '',
                    c.whatsapp_no || '',
                    c.address || '',
                    c.creator ? c.creator.name : '',
                    createdAt
                ].map(esc).join(','));
            });
            const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Customers_${new Date().toISOString().slice(0, 10)}.csv`;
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
            const [customers, settingsRes] = await Promise.all([
                window.CustomerList._fetchAllFiltered(),
                window.api.get('/settings').catch(() => ({}))
            ]);

            if (!customers.length) {
                printWindow.close();
                window.showToast('No customers to export', 'warning');
                return;
            }

            const s = (settingsRes && settingsRes.success && settingsRes.data) ? settingsRes.data : (window.appSettings || {});
            const logoUrl = s.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
            const companyName = s.company_name || 'MAIMOON SALES';
            const companyAddress = s.address || s.company_address || '';
            const companyPhone = s.company_number || s.company_phone || '';
            const companyGst = s.gst || s.company_gst || '';
            const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

            const tableRows = customers.map((c, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${c.customer_code || '--'}</td>
                    <td>${c.full_name || '--'}</td>
                    <td>${c.mobile || '--'}</td>
                    <td>${c.address || '--'}</td>
                    <td>${c.creator ? c.creator.name : '--'}</td>
                    <td>${c.created_at ? new Date(c.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '--'}</td>
                </tr>
            `).join('');

            printWindow.document.open();
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Manage Customers Report</title>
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
                        <h3>Manage Customers</h3>
                        <span>Report Date: ${reportDate}</span>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Customer Code</th>
                                <th>Customer Name</th>
                                <th>Mobile</th>
                                <th>Address</th>
                                <th>Created By</th>
                                <th>Created At</th>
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
    }
};
