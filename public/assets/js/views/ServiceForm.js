window.ServiceForm = {
    createAcChoices: (select) => {
        const choices = new Choices(select, { searchEnabled: true, itemSelectText: '', shouldSort: false });
        const dropdown = select.closest('.choices');
        const addEditLinks = () => {
            dropdown.querySelectorAll('[data-choice][data-value]').forEach(option => {
                const id = option.dataset.value;
                if (!/^\d+$/.test(id) || option.querySelector('.ac-option-edit')) return;
                const edit = document.createElement('button');
                edit.className = 'ac-option-edit';
                edit.type = 'button';
                edit.dataset.acId = id;


                edit.title = 'Edit AC unit';
                edit.setAttribute('aria-label', `Edit ${option.textContent.trim()}`);
                edit.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;margin-left:8px;padding:4px;border:0;background:transparent;cursor:pointer;color:#ff9f43;text-decoration:none;position:relative;z-index:1;';
                edit.innerHTML = '<i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>';
                option.appendChild(edit);
            });
        };
        // Intercept before Choices handles a row click, preserving the current selection.
        const handleEdit = event => {
            if (event.target.closest('.ac-option-edit')) {
                event.stopPropagation();
                event.preventDefault();
                if (event.type === 'pointerdown' || event.type === 'click' || (event.type === 'keydown' && ['Enter', ' '].includes(event.key))) {
                    const id = event.target.closest('.ac-option-edit').dataset.acId;
                    choices.hideDropdown();
                    window.ServiceForm.openEditAc(id);
                }
            }
        };
        ['mousedown', 'pointerdown', 'click', 'keydown'].forEach(type => dropdown.addEventListener(type, handleEdit, true));
        const observer = new MutationObserver(addEditLinks);
        observer.observe(dropdown, { childList: true, subtree: true });
        addEditLinks();
        const destroy = choices.destroy.bind(choices);
        choices.destroy = () => {
            observer.disconnect();
            ['mousedown', 'pointerdown', 'click', 'keydown'].forEach(type => dropdown.removeEventListener(type, handleEdit, true));
            destroy();
        };
        return choices;
    },

    render: async (container) => {
        const urlParams = new URLSearchParams(window.location.search);
        const acIdQuery = urlParams.get('ac_id');
        const customerIdQuery = urlParams.get('customer_id');

        const urlSegments = window.location.pathname.split('/');
        const isEdit = urlSegments.includes('edit');
        const scannedUnitLocked = !isEdit && urlParams.get('from_scan') === '1' && /^\d+$/.test(acIdQuery || '');
        const serviceId = isEdit ? urlSegments[urlSegments.length - 1] : null;

        let service = {};
        let acUnits = [];

        let serviceTypes = [];
        let acTypes = [];
        let inverterTypes = [];

        try {
            const [acRes, stRes, atRes, itRes] = await Promise.all([
                window.api.get('/ac-units?per_page=1000'),
                window.api.get('/masters?type=service_type&status=active'),
                window.api.get('/masters?type=ac_type&status=active'),
                window.api.get('/masters?type=inverter_type&status=active')
            ]);
            
            if (acRes.success) {
                acUnits = acRes.data?.data || acRes.data || [];
                if (customerIdQuery) {
                    acUnits = acUnits.filter(ac => String(ac.customer_id) === String(customerIdQuery));
                }
            }
            
            if (stRes.success) serviceTypes = stRes.data || [];
            if (atRes.success) acTypes = atRes.data || [];
            if (itRes.success) inverterTypes = itRes.data || [];
        } catch (e) {
            console.error("Failed to load AC units or masters", e);
        }

        let customers = [];
        try {
            const custRes = await window.api.get('/customers?per_page=1000');
            if (custRes.success) {
                customers = custRes.data?.data || custRes.data || [];
            }
        } catch (e) {
            console.error("Failed to load customers", e);
        }

        if (isEdit) {
            try {
                const res = await window.api.get(`/services/${serviceId}`);
                if (res.success) {
                    service = res.data;
                }
            } catch (e) {
                window.showToast("Failed to load maintenance record", "error");
            }
        } else if (acIdQuery) {
            service.ac_unit_id = acIdQuery;
        } else if (customerIdQuery && acUnits.length === 1) {
            service.ac_unit_id = acUnits[0].id;
        }

        // A scanned unit may be outside the first page of dropdown options.
        if (service.ac_unit_id && !acUnits.some(ac => String(ac.id) === String(service.ac_unit_id))) {
            const selectedAc = await window.api.get(`/ac-units/${service.ac_unit_id}`);
            if (selectedAc.success) acUnits.push(selectedAc.data);
        }
        if (scannedUnitLocked) {
            acUnits = acUnits.filter(ac => String(ac.id) === acIdQuery);
        }

        const acOptions = acUnits.map(ac =>
            `<option value="${ac.id}" ${(Array.isArray(service.ac_unit_ids) && service.ac_unit_ids.map(String).includes(String(ac.id))) || service.ac_unit_id == ac.id ? 'selected' : ''}>${ac.ac_code} - ${ac.customer ? ac.customer.full_name : ''}</option>`
        ).join('');

        const selectedServiceTypes = (service.service_type || '').split(',').map(s => s.trim()).filter(Boolean);
        const serviceTypeOptions = serviceTypes.map(m =>
            `<option value="${m.name}" ${selectedServiceTypes.includes(m.name) ? 'selected' : ''}>${m.name}</option>`
        ).join('');

        const acTypeOptions = acTypes.map(m =>
            `<option value="${m.name}">${m.name}</option>`
        ).join('');

        const invTypeOptions = inverterTypes.map(m =>
            `<option value="${m.name}">${m.name}</option>`
        ).join('');

        const content = `
            <div>
                <div class="table-header-row" style="display: flex; justify-content: space-between; align-items: center; margin: 0 auto 24px auto;">
                    <div>
                        <h1 style="font-size: 24px; color: #0f172a; margin-bottom: 4px;">${isEdit ? 'Edit Maintenance Record' : 'Add Maintenance'}</h1>
                       
                    </div>
                    <div>
                        <button onclick="window.history.back()" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: transparent; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                            <i class="fa-solid fa-arrow-left"></i> <span class="hide-on-mobile">Back</span>
                        </button>
                    </div>
                </div>

                <div class="glass-panel" style="background: #ffffff;  padding: 32px; border-radius: 12px; margin: 0 auto;">

                <form id="serviceForm" onsubmit="window.ServiceForm.save(event, ${isEdit}, ${serviceId})" novalidate>
                    
                    <!-- STEP 1: Service Details -->
                    <div id="serviceMainStep1" class="grid-2-col">
                        <div style="grid-column: 1 / -1; width: 100%;">
                            <h3 style="font-size: 16px; color: #0f172a; border-bottom: 1px solid var(--border-glass); padding-bottom: 8px; margin-bottom: 16px;">Service Details</h3>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-fan" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>AC Unit <span style="color: red;">*</span></label>
                                ${scannedUnitLocked ? '' : `<button type="button" onclick="document.getElementById('addAcModal').style.display='flex'; window.ServiceForm.loadAcCode();" style="background: #0f172a; color: white; border: none; border-radius: 4px; padding: 4px 8px; font-size: 12px; cursor: pointer;"><i class="fa-solid fa-plus"></i> Add New</button>`}
                            </div>
                            <select id="acSelect" name="ac_unit_id" ${scannedUnitLocked ? 'disabled aria-disabled="true"' : 'multiple'} required style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                ${scannedUnitLocked ? '' : '<option value="">Select AC Unit</option>'}
                                ${acOptions}
                            </select>
                            ${scannedUnitLocked ? `<input type="hidden" name="ac_unit_id" value="${acUnits[0]?.id || ''}">` : ''}
                            <div id="err_ac_unit_id" style="color: #ef4444; font-size: 12px; margin-top: 4px; display: none;"></div>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-calendar-days" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Service Date <span style="color: red;">*</span></label>
                            <input type="date" name="service_date" value="${service.service_date ? service.service_date.split('T')[0] : new Date().toISOString().split('T')[0]}" required style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            <div id="err_service_date" style="color: #ef4444; font-size: 12px; margin-top: 4px; display: none;"></div>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-screwdriver-wrench" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Service Type <span style="color: red;">*</span></label>
                                ${(window.api?.getUser?.()?.role || '').toLowerCase() === 'admin' ? `<button type="button" onclick="window.ServiceForm.openMasterModal('service_type')" style="background: #0f172a; color: white; border: none; border-radius: 4px; padding: 4px 8px; font-size: 12px; cursor: pointer;"><i class="fa-solid fa-plus"></i> Add New</button>` : ''}
                            </div>
                            <select id="serviceTypeSelect" name="service_type" multiple required style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                ${serviceTypeOptions}
                            </select>
                            <div id="err_service_type" style="color: #ef4444; font-size: 12px; margin-top: 4px; display: none;"></div>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-flag" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Status <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                            <select name="status" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                <option value="completed" ${service.status === 'completed' ? 'selected' : ''}>Completed</option>
                                <option value="pending" ${service.status === 'pending' ? 'selected' : ''}>Pending</option>
                                <option value="in-progress" ${service.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                            </select>
                        </div>

                        <div class="grid-2-col" style="grid-column: 1 / -1;">
                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-comment-dots" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Customer Complaint / Issue <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <textarea name="complaint" rows="3" placeholder="What is the issue reported by the customer?" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; resize: vertical;">${service.complaint || ''}</textarea>
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-clipboard-check" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Diagnosis & Work Done <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <textarea name="work_done" rows="3" placeholder="Describe the work performed..." style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; resize: vertical;">${service.work_performed || service.work_done || ''}</textarea>
                            </div>
                        </div>

                        <div class="hide-on-desktop" style="grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: 16px; margin-top: 24px; border-top: 1px solid var(--border-glass); padding-top: 24px;">
                            <button type="button" onclick="window.history.back()" style="padding: 12px 24px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); cursor: pointer; font-weight: 600;">Cancel</button>
                            <button type="button" onclick="window.ServiceForm.nextStep()" style="padding: 12px 24px; border-radius: 8px; border: none; background: #ff9f43; color: white; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px;">Next Step <i class="fa-solid fa-arrow-right"></i></button>
                        </div>
                    </div> <!-- End Step 1 -->

                    <!-- STEP 2: Billing Details -->
                    <div id="serviceMainStep2" style="display: none;">
                        <div class="grid-2-col">
                            <div style="grid-column: 1 / -1; margin-top: 16px; width: 100%;">
                                <h3 style="font-size: 16px; color: #0f172a; border-bottom: 1px solid var(--border-glass); padding-bottom: 8px; margin-bottom: 16px;">Billing Details</h3>
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-indian-rupee-sign" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Labor / Service Charge (₹) <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="number" step="0.01" min="0" name="labor_charge" id="labor_charge" value="${service.labor_charge || '0.00'}" oninput="if(this.value<0)this.value=0; window.ServiceForm.calculateTotal()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-gears" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Spare Parts Charge (₹) <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="number" step="0.01" min="0" name="parts_charge" id="parts_charge" value="${service.parts_charge || '0.00'}" oninput="if(this.value<0)this.value=0; window.ServiceForm.calculateTotal()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-ruler-horizontal" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Copper Pipe Foot <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="number" step="0.01" min="0" name="copper_pipe_charge" id="copper_pipe_charge" value="${service.copper_pipe_charge || '0.00'}" oninput="if(this.value<0)this.value=0; window.ServiceForm.calculateTotal()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-tag" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Copper Pipe Foot Price (₹) <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="number" step="0.01" min="0" name="miter_charge" id="miter_charge" value="${service.miter_charge || '0.00'}" oninput="if(this.value<0)this.value=0; window.ServiceForm.calculateTotal()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-ruler-horizontal" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Drain Pipe <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="number" step="0.01" min="0" name="drain_pipe_foot" id="drain_pipe_foot" value="${service.drain_pipe_foot || '0.00'}" oninput="if(this.value<0)this.value=0; window.ServiceForm.calculateTotal()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-tag" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Drain Pipe Price (₹) <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="number" step="0.01" min="0" name="drain_pipe_price" id="drain_pipe_price" value="${service.drain_pipe_price || '0.00'}" oninput="if(this.value<0)this.value=0; window.ServiceForm.calculateTotal()" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-receipt" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Total Amount (₹)</label>
                                <input type="number" step="0.01" name="total_amount" id="total_amount" value="${service.total_amount || '0.00'}" readonly style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: rgba(0,0,0,0.05); color: var(--text-muted); outline: none; font-family: inherit; font-size: 14px; cursor: not-allowed; font-weight: bold;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-circle-check" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Payment Status <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <select name="payment_status" required style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                    <option value="unpaid" ${service.payment_status === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                                    <option value="paid" ${service.payment_status === 'paid' ? 'selected' : ''}>Paid</option>
                                    <option value="not_applicable" ${service.payment_status === 'not_applicable' ? 'selected' : ''}>Not Applicable</option>
                                </select>
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-credit-card" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Payment Type <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <select name="payment_method" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                    <option value="">Pending</option>
                                    <option value="Cash" ${service.payment_method === 'Cash' ? 'selected' : ''}>Cash</option>
                                    <option value="Online" ${service.payment_method === 'Online' ? 'selected' : ''}>Online</option>
                                    <option value="Not Applicable" ${service.payment_method === 'Not Applicable' ? 'selected' : ''}>Not Applicable</option>
                                </select>
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-calendar-check" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Next Maintenance Date <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="date" name="next_maintenance_date" value="${(service.next_service_date || service.next_maintenance_date) ? (service.next_service_date || service.next_maintenance_date).split('T')[0] : ''}" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-screwdriver-wrench" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Work Type <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <select name="work_type" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                    <option value="">Select Work Type</option>
                                    <option value="Service" ${service.work_type === 'Service' ? 'selected' : ''}>Service</option>
                                    <option value="Repair" ${service.work_type === 'Repair' ? 'selected' : ''}>Repair</option>
                                    <option value="Installation" ${service.work_type === 'Installation' ? 'selected' : ''}>Installation</option>
                                </select>
                            </div>

                            <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                                <label style="font-weight: 500; font-size: 14px; color: var(--text-main);"><i class="fa-solid fa-comment-dots" aria-hidden="true" style="color:#64748b;margin-right:6px;width:14px;text-align:center;"></i>Engineer's Remark <span style="font-size: 12px; font-weight: 700; color: #374151;">(Optional)</span></label>
                                <input type="text" name="engineer_remark" value="${service.engineer_remark || ''}" placeholder="Any additional remark..." style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            </div>

                            <div style="grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: 16px; margin-top: 24px; border-top: 1px solid var(--border-glass); padding-top: 24px;">
                                <button type="button" onclick="window.history.back()" class="hide-on-mobile" style="padding: 12px 24px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); cursor: pointer; font-weight: 600;">Cancel</button>
                                <button type="button" onclick="window.ServiceForm.prevStep()" class="hide-on-desktop" style="padding: 12px 24px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); cursor: pointer; font-weight: 600;"><i class="fa-solid fa-arrow-left"></i> Previous</button>
                                <button type="submit" style="padding: 12px 24px; border-radius: 8px; border: none; background: #ff9f43; color: white; cursor: pointer; font-weight: 600; box-shadow: 0 4px 12px rgba(255,159,67,0.3);">
                                    ${isEdit ? 'Save Changes' : 'Save Maintenance'}
                                </button>
                            </div>
                        </div>
                    </div> <!-- End Step 2 -->
                </form>
            </div>

            <!-- Add AC Modal -->
            <div id="addAcModal" class="service-ac-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); z-index: 2000; align-items: center; justify-content: center;">
                <div style="background: #ffffff; width: 100%; max-width: 700px; border-radius: 16px; padding: 32px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04); position: relative; max-height: 90vh; overflow-y: auto;">
                    <button type="button" onclick="document.getElementById('addAcModal').style.display='none'" style="position: absolute; top: 16px; right: 16px; background: transparent; border: none; font-size: 20px; color: #64748b; cursor: pointer;"><i class="fa-solid fa-xmark"></i></button>
                    <h3 style="font-size: 20px; color: #0f172a; margin-bottom: 24px;">Quick Add AC Unit</h3>
                    
                    <div class="grid-2-col">
                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><label style="font-weight: 500; font-size: 14px; color: #334155;">Customer <span style="color: red;">*</span></label><button type="button" onclick="window.ServiceForm.addModalCustomer()" style="background:#0f172a;color:white;border:0;border-radius:4px;padding:4px 8px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-plus"></i> Add New</button></div>
                            <select id="qaCustomer" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                <option value="">Select Customer</option>
                                ${customers.map(c => `<option value="${c.id}">${c.full_name} (${c.mobile})</option>`).join('')}
                            </select>
                            <div id="err_qaCustomer" style="color: #ef4444; font-size: 12px; margin-top: 4px; display: none;"></div>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">AC Code <span style="color: red;">*</span></label>
                            <input type="text" id="qaAcCode" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            <div id="err_qaAcCode" style="color: #ef4444; font-size: 12px; margin-top: 4px; display: none;"></div>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">Brand</label>
                            <input type="text" id="qaBrand" placeholder="e.g. Daikin, LG" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">Model</label>
                            <input type="text" id="qaModel" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">Serial Number</label>
                            <input type="text" id="qaSerialNumber" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">Capacity</label>
                            <input type="text" id="qaCapacity" placeholder="e.g. 1.5 Ton" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <label style="font-weight: 500; font-size: 14px; color: #334155;">AC Type</label>
                                ${(window.api?.getUser?.()?.role || '').toLowerCase() === 'admin' ? `<button type="button" onclick="window.ServiceForm.openMasterModal('ac_type')" style="background: #0f172a; color: white; border: none; border-radius: 4px; padding: 4px 8px; font-size: 12px; cursor: pointer;"><i class="fa-solid fa-plus"></i> Add New</button>` : ''}
                            </div>
                            <select id="qaAcType" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                <option value="">Select Type</option>
                                ${acTypeOptions}
                            </select>
                        </div>

                        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <label style="font-weight: 500; font-size: 14px; color: #334155;">Inverter Type</label>
                                ${(window.api?.getUser?.()?.role || '').toLowerCase() === 'admin' ? `<button type="button" onclick="window.ServiceForm.openMasterModal('inverter_type')" style="background: #0f172a; color: white; border: none; border-radius: 4px; padding: 4px 8px; font-size: 12px; cursor: pointer;"><i class="fa-solid fa-plus"></i> Add New</button>` : ''}
                            </div>
                            <select id="qaInverterType" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                                <option value="">Select</option>
                                ${invTypeOptions}
                            </select>
                        </div>

                        <div style="grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 12px; margin-top: 8px;">
                            <button type="button" onclick="document.getElementById('addAcModal').style.display='none'" style="padding: 10px 20px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); cursor: pointer; font-weight: 600;">Cancel</button>
                            <button type="button" id="qaSaveAcBtn" onclick="window.ServiceForm.saveAcUnit(event)" style="padding: 10px 20px; border-radius: 8px; border: none; background: var(--primary); color: white; cursor: pointer; font-weight: 600;">Save AC Unit</button>
                        </div>
                    </div>
                </div>
            </div> <!-- End Add AC Modal -->

            <!-- Generic Master Quick Add Modal -->
            <div id="addMasterModal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 2010; align-items: center; justify-content: center; backdrop-filter: blur(4px);">
                <div style="background: #ffffff; padding: 24px; border-radius: 12px; width: 90%; max-width: 400px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                            <h3 id="masterModalTitle" style="margin: 0; font-size: 18px; color: #0f172a;">Add New Option</h3>
                            <button type="button" onclick="document.getElementById('addMasterModal').style.display='none'" style="background: none; border: none; font-size: 20px; cursor: pointer; color: #64748b;">&times;</button>
                        </div>
                        <div class="form-group" style="margin-bottom: 16px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">Option Name <span style="color: red;">*</span></label>
                            <input type="text" id="masterNewName" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                            <div id="err_masterNewName" style="color: #ef4444; font-size: 12px; margin-top: 4px; display: none;"></div>
                        </div>
                        <div id="masterNewPointsGroup" class="form-group" style="margin-bottom: 16px; display: none; flex-direction: column; gap: 6px;">
                            <label style="font-weight: 500; font-size: 14px; color: #334155;">Points <span style="font-size: 12px; color: #64748b;">(Optional)</span></label>
                            <input type="number" id="masterNewPoints" value="0" min="0" style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); outline: none; font-family: inherit; font-size: 14px;">
                        </div>
                        <input type="hidden" id="masterNewType">
                        <div style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px;">
                            <button type="button" onclick="document.getElementById('addMasterModal').style.display='none'" style="padding: 10px 20px; border-radius: 8px; border: 1px solid var(--border-glass); background: transparent; color: var(--text-main); cursor: pointer; font-weight: 600;">Cancel</button>
                            <button type="button" id="qaSaveMasterBtn" onclick="window.ServiceForm.saveMaster()" style="padding: 10px 20px; border-radius: 8px; border: none; background: var(--primary); color: white; cursor: pointer; font-weight: 600;">Save Option</button>
                        </div>
                    </div>
                </div>

            </div>
        `;

        container.innerHTML = window.renderLayout(content);

        // Initialize Engineer Signature Pad
        const engCanvas = document.getElementById('engSignaturePad');
        if (engCanvas) {
            const engCtx = engCanvas.getContext('2d');
            engCtx.lineWidth = 2;
            engCtx.lineCap = 'round';
            engCtx.lineJoin = 'round';
            engCtx.strokeStyle = '#0f172a';
            window.engSigEmpty = true;
            let engDrawing = false, engLastX = 0, engLastY = 0;

            if (service.engineer_signature) {
                const sigImg = new Image();
                sigImg.onload = () => {
                    engCtx.drawImage(sigImg, 0, 0, engCanvas.width, engCanvas.height);
                    window.engSigEmpty = false;
                };
                sigImg.src = service.engineer_signature;
            }

            const getEngPos = (evt) => {
                const rect = engCanvas.getBoundingClientRect();
                const touch = evt.touches ? evt.touches[0] : evt;
                return {
                    x: (touch.clientX - rect.left) * (engCanvas.width / rect.width),
                    y: (touch.clientY - rect.top) * (engCanvas.height / rect.height)
                };
            };
            const startEng = (evt) => { engDrawing = true; const p = getEngPos(evt); engLastX = p.x; engLastY = p.y; };
            const drawEng = (evt) => {
                if (!engDrawing) return;
                evt.preventDefault();
                const p = getEngPos(evt);
                engCtx.beginPath(); engCtx.moveTo(engLastX, engLastY); engCtx.lineTo(p.x, p.y); engCtx.stroke();
                engLastX = p.x; engLastY = p.y; window.engSigEmpty = false;
            };
            const stopEng = () => { engDrawing = false; };

            engCanvas.addEventListener('mousedown', startEng);
            engCanvas.addEventListener('mousemove', drawEng);
            window.addEventListener('mouseup', stopEng);
            engCanvas.addEventListener('touchstart', startEng, { passive: false });
            engCanvas.addEventListener('touchmove', drawEng, { passive: false });
            window.addEventListener('touchend', stopEng);

            const clearBtn = document.getElementById('clearEngSigBtn');
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    engCtx.clearRect(0, 0, engCanvas.width, engCanvas.height);
                    window.engSigEmpty = true;
                });
            }
        }

        setTimeout(() => {
            if (window.Choices) {
                window.acChoices = scannedUnitLocked ? null : window.ServiceForm.createAcChoices(document.getElementById('acSelect'));
                
                window.customerChoices = new Choices(document.getElementById('qaCustomer'), {
                    searchEnabled: true,
                    itemSelectText: '',
                    shouldSort: false
                });
                
                window.serviceTypeChoices = new Choices(document.getElementById('serviceTypeSelect'), {
                    searchEnabled: true,
                    removeItemButton: true,
                    placeholder: true,
                    placeholderValue: 'Select Service Type(s)',
                    itemSelectText: '',
                    shouldSort: false
                });
            }
        }, 100);
    },

    nextStep: () => {
        let valid = true;
        const acEl = document.getElementById('acSelect');
        const dateEl = document.querySelector('input[name="service_date"]');
        const typeEl = document.querySelector('select[name="service_type"]');
        
        ['acSelect', 'service_date', 'service_type'].forEach(id => {
            const errEl = document.getElementById('err_' + (id === 'acSelect' ? 'ac_unit_id' : id));
            if (errEl) errEl.style.display = 'none';
        });
        
        if (acEl.parentElement.querySelector('.choices')) {
            acEl.parentElement.querySelector('.choices').style.border = '1px solid var(--border-glass)';
        } else {
            acEl.style.borderColor = 'var(--border-glass)';
        }
        dateEl.style.borderColor = 'var(--border-glass)';
        typeEl.style.borderColor = 'var(--border-glass)';

        if (!acEl.value) {
            if (acEl.parentElement.querySelector('.choices')) {
                acEl.parentElement.querySelector('.choices').style.border = '1px solid #ef4444';
            } else {
                acEl.style.borderColor = '#ef4444';
            }
            document.getElementById('err_ac_unit_id').innerText = 'AC Unit is required.';
            document.getElementById('err_ac_unit_id').style.display = 'block';
            valid = false;
        }

        if (!dateEl.value) {
            dateEl.style.borderColor = '#ef4444';
            document.getElementById('err_service_date').innerText = 'Service date is required.';
            document.getElementById('err_service_date').style.display = 'block';
            valid = false;
        }

        if (!typeEl || typeEl.selectedOptions.length === 0) {
            if (typeEl && typeEl.parentElement.querySelector('.choices')) {
                typeEl.parentElement.querySelector('.choices').style.border = '1px solid #ef4444';
            } else if (typeEl) {
                typeEl.style.borderColor = '#ef4444';
            }
            document.getElementById('err_service_type').innerText = 'Service type is required.';
            document.getElementById('err_service_type').style.display = 'block';
            valid = false;
        }

        if (!valid) return;

        document.getElementById('serviceMainStep1').style.display = 'none';
        document.getElementById('serviceMainStep2').style.display = 'block';
    },

    prevStep: () => {
        document.getElementById('serviceMainStep2').style.display = 'none';
        document.getElementById('serviceMainStep1').style.display = 'block';
    },

    addModalCustomer: () => {
        if (document.getElementById('acQuickCustomerDialog')) return;
        const dialog = document.createElement('dialog');
        dialog.id = 'acQuickCustomerDialog';
        dialog.style.cssText = 'position:fixed;inset:0;margin:auto;width:calc(100% - 32px);max-width:380px;max-height:90vh;overflow:auto;padding:24px;border:1px solid #e2e8f0;border-radius:14px;background:white;color:#0f172a;';
        dialog.innerHTML = `<form>
            <h3 style="margin-bottom:18px;">Add Customer</h3>
            <label for="acQuickCustomerName">Customer Name</label>
            <input id="acQuickCustomerName" name="full_name" required maxlength="255" autocomplete="name" style="display:block;width:100%;padding:12px;margin:8px 0 16px;border:1px solid #e2e8f0;border-radius:8px;">
            <label for="acQuickCustomerPhone">Phone Number *</label>
            <input id="acQuickCustomerPhone" name="mobile" type="tel" required maxlength="20" autocomplete="tel" style="display:block;width:100%;padding:12px;margin:8px 0 16px;border:1px solid #e2e8f0;border-radius:8px;">
            <label for="acQuickCustomerAddress">Full Address *</label>
            <input id="acQuickCustomerAddress" name="address" required style="display:block;width:100%;padding:12px;margin:8px 0 16px;border:1px solid #e2e8f0;border-radius:8px;">
            <label for="acQuickCustomerCityArea">City / Area *</label>
            <input id="acQuickCustomerCityArea" name="city_area" required placeholder="e.g. Sagrampura, Surat" style="display:block;width:100%;padding:12px;margin:8px 0 16px;border:1px solid #e2e8f0;border-radius:8px;">
            <p role="alert" style="font-size:13px;color:#ef4444;margin-bottom:12px;"></p>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
                <button type="button" style="padding:10px 16px;border:1px solid #e2e8f0;border-radius:8px;background:white;">Cancel</button>
                <button type="submit" style="padding:10px 16px;border:0;border-radius:8px;background:#0f172a;color:white;">Save Customer</button>
            </div>
        </form>`;
        document.getElementById('addAcModal').appendChild(dialog);
        let saving = false;
        const close = () => { dialog.close(); dialog.remove(); };
        dialog.addEventListener('cancel', event => { event.preventDefault(); if (!saving) close(); });
        dialog.querySelector('button[type="button"]').onclick = () => { if (!saving) close(); };
        dialog.querySelector('form').onsubmit = async event => {
            event.preventDefault();
            if (saving) return;
            const form = event.currentTarget;
            const error = form.querySelector('[role="alert"]');
            const full_name = form.elements.full_name.value.trim();
            const mobile = form.elements.mobile.value.trim();
            const address = form.elements.address.value.trim();
            const city_area = form.elements.city_area.value.trim();
            if (!full_name || !mobile || !address || !city_area) { error.textContent = 'Enter customer name, phone number, address, and city/area.'; return; }
            saving = true;
            error.textContent = '';
            form.querySelectorAll('button').forEach(button => button.disabled = true);
            try {
                const code = await window.api.get('/customers/next-code');
                if (!code.success || !code.code) throw new Error('Could not prepare customer. Please try again.');
                const response = await window.api.post('/customers', {full_name, mobile, address, city_area, customer_code:code.code});
                if (!response.success) {
                    error.textContent = Object.values(response.errors || {}).flat().join(' ') || response.message || 'Could not save customer.';
                    return;
                }
                const customer = response.data;
                const value = String(customer.id);
                const label = `${customer.full_name} (${customer.mobile})`;
                if (window.customerChoices) {
                    window.customerChoices.setChoices([{value, label}], 'value', 'label', false);
                    window.customerChoices.setChoiceByValue(value);
                } else {
                    const select = document.getElementById('qaCustomer');
                    select.add(new Option(label, value));
                    select.value = value;
                }
                close();
                window.showToast('Customer added and selected', 'success');
            } catch (err) {
                error.textContent = err.message || 'Could not save customer. Please try again.';
            } finally {
                saving = false;
                form.querySelectorAll('button').forEach(button => button.disabled = false);
            }
        };
        dialog.showModal();
        dialog.querySelector('input').focus();
    },
    openEditAc: async (id) => {
        const modal = document.getElementById('addAcModal');
        if (modal.dataset.loading === 'true') return;
        modal.dataset.loading = 'true';
        const button = document.getElementById('qaSaveAcBtn');
        button.disabled = true;
        try {
            const response = await window.api.get(`/ac-units/${id}`);
            if (!response.success) { window.showToast(response.message || 'Could not load AC unit', 'error'); return; }
            const ac = response.data;
            modal.dataset.editId = ac.id;
            modal.querySelector('h3').textContent = 'Edit AC Unit';
            const fields = {qaAcCode:'ac_code',qaBrand:'brand',qaModel:'model',qaSerialNumber:'serial_number',qaCapacity:'capacity',qaAcType:'ac_type',qaInverterType:'inverter_type'};
            Object.entries(fields).forEach(([field, key]) => {
                const input = document.getElementById(field);
                if (input.tagName === 'SELECT' && ac[key] && !Array.from(input.options).some(option => option.value === ac[key])) input.add(new Option(ac[key], ac[key]));
                input.value = ac[key] || '';
            });
            const customer = document.getElementById('qaCustomer');
            if (window.customerChoices) {
                if (ac.customer_id && !Array.from(customer.options).some(option => option.value === String(ac.customer_id))) {
                    window.customerChoices.setChoices([{value:String(ac.customer_id),label:ac.customer?.full_name || 'Customer'}], 'value', 'label', false);
                }
                window.customerChoices.setChoiceByValue(String(ac.customer_id || ''));
            } else {
                if (ac.customer_id && !Array.from(customer.options).some(option => option.value === String(ac.customer_id))) customer.add(new Option(ac.customer?.full_name || 'Customer', ac.customer_id));
                customer.value = ac.customer_id || '';
            }
            modal.querySelectorAll('[id^="err_"]').forEach(error => error.style.display = 'none');
            modal.style.display = 'flex';
            button.textContent = 'Save Changes';
        } finally {
            modal.dataset.loading = 'false';
            button.disabled = false;
        }
    },
    loadAcCode: async () => {
        const modal = document.getElementById('addAcModal');
        delete modal.dataset.editId;
        modal.querySelector('h3').textContent = 'Quick Add AC Unit';
        modal.querySelectorAll('input').forEach(input => input.value = '');
        modal.querySelectorAll('select').forEach(select => select.value = '');
        window.customerChoices?.setChoiceByValue('');
        document.getElementById('qaSaveAcBtn').textContent = 'Save AC Unit';
        try {
            const res = await window.api.get('/ac-units/next-code');
            if (res.success) {
                document.getElementById('qaAcCode').value = res.code;
            }
        } catch (e) { }
    },

    saveAcUnit: async (e) => {
        e.preventDefault();
        const btn = document.getElementById('qaSaveAcBtn');
        btn.disabled = true;
        btn.innerText = 'Saving...';

        ['qaCustomer', 'qaAcCode'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.style.borderColor = 'var(--border-glass)';
            const errDiv = document.getElementById('err_' + id);
            if (errDiv) {
                errDiv.style.display = 'none';
                errDiv.innerText = '';
            }
        });

        const payload = {
            customer_id: document.getElementById('qaCustomer').value,
            ac_code: document.getElementById('qaAcCode').value,
            brand: document.getElementById('qaBrand').value,
            model: document.getElementById('qaModel').value,
            serial_number: document.getElementById('qaSerialNumber').value,
            capacity: document.getElementById('qaCapacity').value,
            ac_type: document.getElementById('qaAcType').value,
            inverter_type: document.getElementById('qaInverterType').value,
            status: 'active'
        };

        try {
            const editId = document.getElementById('addAcModal').dataset.editId;
            const previousSelection = document.getElementById('acSelect').value;
            if (editId) delete payload.status;
            const res = editId ? await window.api.put(`/ac-units/${editId}`, payload) : await window.api.post('/ac-units', payload);
            if (res.success) {
                const acCode = document.getElementById('qaAcCode').value || '';
                if (window.addNotification && !editId) {
                    window.addNotification('AC Unit Created', `AC Unit "${acCode}" was successfully created.`, 'ac-unit');
                }
                window.showToast(editId ? 'AC Unit updated successfully!' : 'AC Unit created successfully!', 'success');
                document.getElementById('addAcModal').style.display = 'none';

                // Reload AC options
                const acRes = await window.api.get('/ac-units?per_page=1000');
                if (acRes.success) {
                    const acUnits = acRes.data?.data || acRes.data || [];
                    
                    if (window.acChoices) {
                        window.acChoices.destroy();
                    }
                    
                    const select = document.getElementById('acSelect');
                    select.innerHTML = '<option value="">Select AC Unit</option>' + acUnits.map(ac =>
                        `<option value="${ac.id}">${ac.ac_code} - ${ac.customer ? ac.customer.full_name : ''}</option>`
                    ).join('');

                    if (res.data?.id) {
                        select.value = editId ? previousSelection : res.data.id;
                    }
                    
                    if (window.Choices) {
                        window.acChoices = window.ServiceForm.createAcChoices(select);
                    }
                }
            } else {
                if (res.errors) {
                    const fieldMap = {
                        'customer_id': 'qaCustomer',
                        'ac_code': 'qaAcCode'
                    };
                    for (const [key, messages] of Object.entries(res.errors)) {
                        if (fieldMap[key]) {
                            document.getElementById(fieldMap[key]).style.borderColor = '#ef4444';
                            const errDiv = document.getElementById('err_' + fieldMap[key]);
                            if (errDiv) {
                                errDiv.innerText = messages[0];
                                errDiv.style.display = 'block';
                            }
                        }
                    }
                } else {
                    window.showToast(res.message || 'Error saving AC Unit', 'error');
                }
            }
        } catch (err) {
            window.showToast('Failed to save AC Unit', 'error');
        } finally {
            btn.disabled = false;
            btn.innerText = 'Save AC Unit';
        }
    },

    calculateTotal: () => {
        const labor = parseFloat(document.getElementById('labor_charge').value) || 0;
        const parts = parseFloat(document.getElementById('parts_charge').value) || 0;
        const copper_miter = parseFloat(document.getElementById('copper_pipe_charge').value) || 0;
        const miter_price = parseFloat(document.getElementById('miter_charge').value) || 0;
        const drain_pipe = parseFloat(document.getElementById('drain_pipe_foot')?.value) || 0;
        const drain_price = parseFloat(document.getElementById('drain_pipe_price')?.value) || 0;

        const total = labor + parts + (copper_miter * miter_price) + (drain_pipe * drain_price);
        document.getElementById('total_amount').value = Math.max(0, total).toFixed(2);
    },

    save: async (e, isEdit, id) => {
        e.preventDefault();
        const form = e.target;
        const formData = new FormData(form);
        let data = Object.fromEntries(formData.entries());
        const acSelectEl = document.getElementById('acSelect');
        if (acSelectEl) {
            const selectedAcIds = Array.from(acSelectEl.selectedOptions).map(o => parseInt(o.value)).filter(Boolean);
            if (selectedAcIds.length > 0) {
                data.ac_unit_ids = selectedAcIds;
                data.ac_unit_id = selectedAcIds[0];
            }
        }

        const serviceTypeEl = document.getElementById('serviceTypeSelect');
        if (serviceTypeEl) {
            data.service_type = Array.from(serviceTypeEl.selectedOptions).map(o => o.value).filter(Boolean).join(', ');
        }
        form.querySelectorAll('input, select, textarea').forEach(input => {
            input.style.borderColor = 'var(--border-glass)';
        });
        form.querySelectorAll('[id^="err_"]').forEach(el => {
            el.style.display = 'none';
            el.innerText = '';
        });

        // --- SweetAlert Signature (only on Add, preserve original signature & feedback on Edit) ---
        if (!isEdit) {
            const result = await Swal.fire({
            title: 'Customer Approval',
            html: `
                <div style="text-align: left; margin-top: 10px;">
                    <label style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; color: #334155; cursor: pointer; margin-bottom: 16px;">
                        <input type="checkbox" id="swalIsApproved" style="width: 18px; height: 18px; cursor: pointer;">
                        I approve the service details and charges
                    </label>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <label style="font-weight: 500; font-size: 14px; color: #334155;">Customer Signature</label>
                        <button type="button" id="swalClearSig" style="background: transparent; color: #ef4444; border: 1px solid #ef4444; border-radius: 4px; padding: 4px 8px; font-size: 12px; cursor: pointer;"><i class="fa-solid fa-eraser"></i> Clear</button>
                    </div>
                    <div style="border: 1px solid var(--border-glass); border-radius: 8px; background: #f8fafc; overflow: hidden; touch-action: none; margin-bottom: 14px;">
                        <canvas id="swalSignaturePad" width="400" height="150" style="width: 100%; touch-action: none; display: block;"></canvas>
                    </div>
                    <div style="margin-bottom: 10px;">
                        <label style="font-weight: 600; font-size: 13px; color: #0f172a; display: block; margin-bottom: 6px;">Customer Feedback (1 = Poor, 5 = Excellent)</label>
                        <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: center;">
                            <thead>
                                <tr style="background: #f1f5f9;">
                                    <th style="border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left;">Criteria</th>
                                    <th style="border: 1px solid #cbd5e1; padding: 4px;">1</th>
                                    <th style="border: 1px solid #cbd5e1; padding: 4px;">2</th>
                                    <th style="border: 1px solid #cbd5e1; padding: 4px;">3</th>
                                    <th style="border: 1px solid #cbd5e1; padding: 4px;">4</th>
                                    <th style="border: 1px solid #cbd5e1; padding: 4px;">5</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${[
                                    ['behavior', 'Technician Behavior'],
                                    ['knowledge', 'Technician Knowledge'],
                                    ['quality', 'Quality of Work'],
                                    ['overall', 'Overall Experience']
                                ].map(([key, label]) => `
                                    <tr>
                                        <td style="border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left;">${label}</td>
                                        ${[1, 2, 3, 4, 5].map(n => `<td style="border: 1px solid #cbd5e1; padding: 4px;"><input type="radio" name="fb_${key}" value="${n}" style="cursor:pointer;"></td>`).join('')}
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                    <p style="font-size: 12px; color: #64748b; margin-top: 8px;">Please sign in the box above. Both approval and signature are required.</p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Submit Service',
            confirmButtonColor: '#ff9f43',
            didOpen: () => {
                const canvas = document.getElementById('swalSignaturePad');
                const ctx = canvas.getContext('2d');
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#0f172a';
                
                let isDrawing = false;
                let lastX = 0; let lastY = 0;
                window.swalSigEmpty = true;
                
                const getPos = (evt) => {
                    const rect = canvas.getBoundingClientRect();
                    const touch = evt.touches ? evt.touches[0] : evt;
                    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
                };
                
                const startDrawing = (evt) => {
                    isDrawing = true;
                    const pos = getPos(evt);
                    [lastX, lastY] = [pos.x, pos.y];
                    window.swalSigEmpty = false;
                };
                
                const draw = (evt) => {
                    if (!isDrawing) return;
                    evt.preventDefault();
                    const pos = getPos(evt);
                    ctx.beginPath();
                    ctx.moveTo(lastX, lastY);
                    ctx.lineTo(pos.x, pos.y);
                    ctx.stroke();
                    [lastX, lastY] = [pos.x, pos.y];
                };
                
                const stopDrawing = () => { isDrawing = false; };
                
                canvas.addEventListener('mousedown', startDrawing);
                canvas.addEventListener('mousemove', draw);
                canvas.addEventListener('mouseup', stopDrawing);
                canvas.addEventListener('mouseout', stopDrawing);
                canvas.addEventListener('touchstart', startDrawing, {passive: false});
                canvas.addEventListener('touchmove', draw, {passive: false});
                canvas.addEventListener('touchend', stopDrawing);
                
                document.getElementById('swalClearSig').addEventListener('click', () => {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    window.swalSigEmpty = true;
                });
            },
            preConfirm: () => {
                const isApproved = document.getElementById('swalIsApproved').checked;
                if (!isApproved) {
                    Swal.showValidationMessage('You must approve the service details.');
                    return false;
                }
                if (window.swalSigEmpty) {
                    Swal.showValidationMessage('Customer signature is required.');
                    return false;
                }
                return {
                    isApproved: isApproved,
                    signature: document.getElementById('swalSignaturePad').toDataURL('image/png'),
                    feedback: {
                        behavior: document.querySelector('input[name="fb_behavior"]:checked')?.value || null,
                        knowledge: document.querySelector('input[name="fb_knowledge"]:checked')?.value || null,
                        quality: document.querySelector('input[name="fb_quality"]:checked')?.value || null,
                        overall: document.querySelector('input[name="fb_overall"]:checked')?.value || null
                    }
                };
            }
        });

            if (!result.isConfirmed) return;

            data.is_approved = result.value.isApproved ? 1 : 0;
            data.customer_signature = result.value.signature;
            data.customer_feedback = result.value.feedback;
        }

        const btn = form.querySelector('button[type="submit"]');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px;"></i>Saving...';
        }

        try {
            const res = isEdit
                ? await window.api.put(`/services/${id}`, data)
                : await window.api.post('/services', data);

            if (res.success) {
                const serviceType = data.service_type || 'Maintenance';
                if (window.addNotification) {
                    window.addNotification(
                        isEdit ? 'Service Record Updated' : 'Service Record Created',
                        `Service record for "${serviceType}" was successfully ${isEdit ? 'updated' : 'created'}.`,
                        'service'
                    );
                }
                window.showToast(`Maintenance record ${isEdit ? 'updated' : 'added'} successfully!`, 'success');
                if (data.ac_unit_id) {
                    window.router.navigate(`/ac-units/view/${data.ac_unit_id}`);
                } else {
                    window.router.navigate('/services');
                }
            } else {
                if (res.errors) {
                    for (const [key, messages] of Object.entries(res.errors)) {
                        let input = form.querySelector(`[name="${key}"]`);
                        if (input) input.style.borderColor = '#ef4444';

                        let errDiv = document.getElementById('err_' + key);
                        if (errDiv) {
                            errDiv.innerText = messages[0];
                            errDiv.style.display = 'block';
                        }
                    }
                } else {
                    window.showToast(res.message || 'Error saving maintenance record', 'error');
                }
            }
        } catch (err) {
            window.showToast('Failed to save maintenance record', 'error');
            console.error(err);
        }
        if (btn) {
            btn.disabled = false;
            btn.innerText = isEdit ? 'Save Changes' : 'Save Maintenance';
        }
    },

    saveMaster: async () => {
            const type = document.getElementById('masterNewType').value;
            const name = document.getElementById('masterNewName').value.trim();
            const errEl = document.getElementById('err_masterNewName');
            const btn = document.getElementById('qaSaveMasterBtn');

            if (!name) {
                errEl.innerText = "Name is required";
                errEl.style.display = 'block';
                return;
            }
            errEl.style.display = 'none';
            btn.disabled = true;
            btn.innerText = "Saving...";

            try {
                const points = parseInt(document.getElementById('masterNewPoints')?.value || '0', 10) || 0;
                const res = await window.api.post('/masters', { type, name, points, status: 'active' });
                if (res.success) {
                    window.showToast("Option added successfully", "success");
                    document.getElementById('addMasterModal').style.display = 'none';
                    
                    // Add to dropdown and select it
                    // Based on type, the select ID might be different
                    let selectEl;
                    if (type === 'service_type') selectEl = document.querySelector(`select[name="service_type"]`);
                    else if (type === 'ac_type') selectEl = document.getElementById('qaAcType');
                    else if (type === 'inverter_type') selectEl = document.getElementById('qaInverterType');

                    if (selectEl) {
                        const newOption = new Option(name, name, true, true);
                        selectEl.add(newOption);
                        
                        // If it's the Service Type dropdown and has Choices initialized, reinitialize it
                        if (type === 'service_type' && window.serviceTypeChoices) {
                            window.serviceTypeChoices.destroy();
                            window.serviceTypeChoices = new Choices(selectEl, {
                                searchEnabled: true,
                                itemSelectText: '',
                                shouldSort: false
                            });
                        }
                    }
                } else {
                    if (res.errors && res.errors.name) {
                        errEl.innerText = res.errors.name[0];
                        errEl.style.display = 'block';
                    } else {
                        window.showToast(res.message || "Error saving option", "error");
                    }
                }
            } catch (e) {
                window.showToast("An error occurred", "error");
            }
            btn.disabled = false;
            btn.innerText = "Save Option";
        },

        openMasterModal: (type) => {
            try {
                document.getElementById('masterNewType').value = type;
                const ptsGrp = document.getElementById('masterNewPointsGroup');
                if (ptsGrp) ptsGrp.style.display = type === 'service_type' ? 'flex' : 'none';
                if (document.getElementById('masterNewPoints')) document.getElementById('masterNewPoints').value = '0';
                document.getElementById('masterNewName').value = '';
                document.getElementById('err_masterNewName').style.display = 'none';
                let title = 'Add New Option';
                if (type === 'ac_type') title = 'Add AC Type';
                if (type === 'inverter_type') title = 'Add Inverter Type';
                if (type === 'service_type') title = 'Add Service Type';
                document.getElementById('masterModalTitle').innerText = title;
                document.getElementById('addMasterModal').style.display = 'flex';
            } catch (e) {
                alert("Error in openMasterModal: " + e.message);
                console.error(e);
            }
        }
};
