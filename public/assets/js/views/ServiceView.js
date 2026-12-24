window.ServiceView = {
    render: async (container) => {
        const urlSegments = window.location.pathname.split('/');
        const serviceId = urlSegments[urlSegments.length - 1];

        let service = null;

        try {
            const res = await window.api.get(`/services/${serviceId}`);
            if (res.success) {
                service = res.data;
            } else {
                container.innerHTML = window.renderLayout(`<div class="glass-panel" style="padding: 24px;">Failed to load Service details.</div>`);
                return;
            }
        } catch (e) {
            container.innerHTML = window.renderLayout(`<div class="glass-panel" style="padding: 24px;">Error loading data.</div>`);
            return;
        }

        const getStatusBadge = (status) => {
            const colors = {
                'pending': { bg: 'rgba(245,158,11,0.1)', color: '#F59E0B' },
                'assigned': { bg: 'rgba(59,130,246,0.1)', color: '#3B82F6' },
                'in_progress': { bg: 'rgba(139,92,246,0.1)', color: '#8B5CF6' },
                'completed': { bg: 'rgba(16,185,129,0.1)', color: '#10B981' },
                'cancelled': { bg: 'rgba(244,63,94,0.1)', color: '#F43F5E' }
            };
            const theme = colors[status] || { bg: 'rgba(100,116,139,0.1)', color: '#64748B' };
            return `<span style="padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; background: ${theme.bg}; color: ${theme.color};">${status}</span>`;
        };

        const getPaymentBadge = (status) => {
            const colors = {
                'unpaid': { bg: 'rgba(244,63,94,0.1)', color: '#F43F5E' },
                'partial': { bg: 'rgba(245,158,11,0.1)', color: '#F59E0B' },
                'paid': { bg: 'rgba(16,185,129,0.1)', color: '#10B981' }
            };
            const theme = colors[status] || { bg: 'rgba(100,116,139,0.1)', color: '#64748B' };
            return `<span style="padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; background: ${theme.bg}; color: ${theme.color};">${status}</span>`;
        };

        const content = `
            <div>
                <!-- Header -->
                <div class="table-header-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                    <div>
                        <h1 style="font-size: 24px; margin-bottom: 4px; color: #0f172a;">Service Details: ${service.service_number}</h1>
                        <p style="color: #64748b; font-size: 14px;">Date: ${new Date(service.service_date).toLocaleDateString()}</p>
                    </div>
                    <div style="display: flex; gap: 12px;" class="no-print">
                        <button onclick="window.history.back()" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                            <i class="fa-solid fa-arrow-left"></i> <span class="hide-on-mobile">Back</span>
                        </button>
                        <button onclick="window.ServiceView.printSlip()" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #3b82f6; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                            <i class="fa-solid fa-print"></i> <span class="hide-on-mobile">Print</span>
                        </button>
                        <button onclick="window.router.navigate('/services/edit/${service.id}')" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #f59e0b; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                            <i class="fa-solid fa-pen-to-square"></i> <span class="hide-on-mobile">Edit Service</span>
                        </button>
                        <button onclick="window.ServiceView.delete(${service.id})" style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #ef4444; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                            <i class="fa-solid fa-trash-can"></i> <span class="hide-on-mobile">Delete</span>
                        </button>
                    </div>
                </div>

                <!-- Print Header (Hidden on screen) -->
                <div class="print-only">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <img src="${window.appSettings?.company_logo || '/assets/images/logo.png'}" style="height: 60px; object-fit: contain;">
                        <div style="text-align: right;">
                            <h2 style="margin: 0; font-size: 24px; color: #000; font-weight: 800; text-transform: uppercase;">${window.appSettings?.company_name || 'MAIMOON SALES'}</h2>
                            <div style="font-size: 14px; color: #333; margin-top: 4px;">${window.appSettings?.address || 'Haladiya Sheri, Sagrampura, Surat, Gujarat 395002'}</div>
                            <div style="font-size: 14px; color: #333;">PHONE: ${window.appSettings?.company_number || '98243 92576'}</div>
                            <div style="font-size: 14px; color: #333;">GST: ${window.appSettings?.gst || '24EDSPR0221M1Z8'}</div>
                        </div>
                    </div>
                    <div style="border-bottom: 2px solid #bae6fd; margin-bottom: 24px;"></div>
                </div>

                <style>
                    .print-only { display: none; }
                    @media print {
                        html, body, #app, .dashboard-wrapper, .main-content, .content-area {
                            height: auto !important;
                            min-height: auto !important;
                            overflow: visible !important;
                            position: static !important;
                        }
                        .no-print, .sidebar, .top-header, .bottom-nav, .mobile-scanner-fab, .app-footer { 
                            display: none !important; 
                        }
                        .print-only { display: block; }
                        .glass-panel { box-shadow: none !important; border: 1px solid #ccc !important; break-inside: avoid; }
                        .responsive-grid { display: block !important; }
                        .responsive-grid > div { margin-bottom: 16px; }
                        .glass-panel h3 { margin-top: 0; }
                    }
                </style>

                <!-- Info Cards -->
                <div class="responsive-grid glass-panel" style="padding: 24px; border-radius: 12px; margin-bottom: 24px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px;">
                    <div>
                        <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">Customer Details</div>
                        <div style="font-size: 15px; color: #0f172a; font-weight: 500;">${service.customer ? service.customer.full_name : '-'}</div>
                        <div style="font-size: 14px; color: #64748b;">${service.customer ? service.customer.mobile : ''}</div>
                    </div>
                    <div>
                        <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">AC Unit Code</div>
                        <div style="font-size: 15px; color: #0f172a; font-weight: 500; cursor: pointer;" onclick="window.router.navigate('/ac-units/view/${service.ac_unit_id}')">
                            <span style="color: #3b82f6; text-decoration: underline;">${service.ac_unit ? service.ac_unit.ac_code : '-'}</span>
                        </div>
                        <div style="font-size: 14px; color: #64748b;">${service.ac_unit && (service.ac_unit.brand || service.ac_unit.model) ? [service.ac_unit.brand, service.ac_unit.model].filter(Boolean).join(' ') : '--'}</div>
                    </div>
                    <div>
                        <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">Technician</div>
                        <div style="font-size: 15px; color: #0f172a; font-weight: 500;">${service.technician ? service.technician.name : '<span style="color:#94a3b8;font-style:italic;">Unassigned</span>'}</div>
                    </div>
                </div>

                <div class="responsive-grid">
                    <!-- Left Column -->
                    <div style="display: flex; flex-direction: column; gap: 24px;">
                        <div class="glass-panel" style="padding: 24px; border-radius: 12px;">
                            <h3 style="font-size: 16px; color: #0f172a; border-bottom: 1px solid var(--border-glass); padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between;">
                                <span>Service Information</span>
                                ${getStatusBadge(service.status || 'pending')}
                            </h3>
                            
                            <div style="display: grid; grid-template-columns: 1fr; gap: 16px;">
                                <div>
                                    <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Service Type</div>
                                    <div style="font-size: 14px; color: #0f172a;">${service.service_type || '-'}</div>
                                </div>
                                
                                <div>
                                    <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Customer Complaint</div>
                                    <div style="font-size: 14px; color: #0f172a; background: rgba(0,0,0,0.02); padding: 12px; border-radius: 8px; min-height: 40px;">${service.complaint || '-'}</div>
                                </div>

                                <div>
                                    <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Work Performed</div>
                                    <div style="font-size: 14px; color: #0f172a; background: rgba(0,0,0,0.02); padding: 12px; border-radius: 8px; min-height: 40px;">${service.work_performed || '-'}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Right Column (Billing) -->
                    <div class="glass-panel" style="padding: 24px; border-radius: 12px; height: fit-content;">
                        <h3 style="font-size: 16px; color: #0f172a; border-bottom: 1px solid var(--border-glass); padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between;">
                            <span>Billing</span>
                            ${getPaymentBadge(service.payment_status || 'unpaid')}
                        </h3>

                        <div style="display: flex; flex-direction: column; gap: 12px;">
                            <div style="display: flex; justify-content: space-between; font-size: 14px; color: #475569;">
                                <span>Labor Charge</span>
                                <span>₹${service.labor_charge || '0.00'}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; color: #64748b;">
                                <span>Parts Charge</span>
                                <span>₹${service.parts_charge || '0.00'}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 14px; color: #475569;">
                                <span>Copper Pipe Foot</span>
                                <span>${service.copper_pipe_charge || '0.00'}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 14px; color: #475569;">
                                <span>Copper Pipe Foot Price</span>
                                <span>₹${service.miter_charge || '0.00'}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 14px; color: #475569;">
                                <span>Payment Type</span>
                                <span>${service.payment_method || 'Pending'}</span>
                            </div>
                            
                            <div style="border-top: 1px dashed var(--border-glass); margin: 8px 0;"></div>
                            
                            <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; color: #0f172a;">
                                <span>Total Amount</span>
                                <span>₹${service.total_amount || '0.00'}</span>
                            </div>
                        </div>

                        <div style="margin-top: 24px; border-top: 1px solid var(--border-glass); padding-top: 16px;">
                            <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">Next Service Due</div>
                            <div style="font-size: 15px; color: #0f172a; font-weight: 500;">
                                <i class="fa-regular fa-calendar" style="color: #3b82f6; margin-right: 6px;"></i> 
                                ${service.next_service_date ? new Date(service.next_service_date).toLocaleDateString() : 'Not scheduled'}
                            </div>
                        </div>

                        <!-- Customer Signature block -->
                        <div style="margin-top: 24px; border-top: 1px solid var(--border-glass); padding-top: 16px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                                <div style="font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase;">Customer Approval</div>
                                ${service.is_approved ? '<span style="padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background: rgba(16,185,129,0.1); color: #10B981;">APPROVED</span>' : '<span style="padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background: rgba(244,63,94,0.1); color: #F43F5E;">NOT APPROVED</span>'}
                            </div>
                            
                            <div style="background: #f8fafc; border: 1px solid var(--border-glass); border-radius: 8px; padding: 12px; text-align: center;">
                                <div style="font-size: 12px; color: #64748b; margin-bottom: 8px;">Customer Signature</div>
                                ${service.customer_signature
                ? `<img src="${service.customer_signature}" style="max-width: 100%; max-height: 100px; display: block; margin: 0 auto; mix-blend-mode: multiply;" />`
                : `<div style="padding: 24px 0; color: #94a3b8; font-style: italic; font-size: 13px;">No signature captured</div>`
            }
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        `;

        window.ServiceView._currentService = service;
        container.innerHTML = window.renderLayout(content);
    },

    printSlip: async () => {
        const srv = window.ServiceView._currentService;
        if (!srv) return;

        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            window.showToast('Please allow popups to print', 'error');
            return;
        }
        printWindow.document.write('<p style="font-family:Segoe UI,sans-serif;padding:24px;">Preparing Service Slip...</p>');

        let s = window.appSettings || {};
        try {
            const settingsRes = await window.api.get('/settings');
            if (settingsRes.success && settingsRes.data) s = settingsRes.data;
        } catch (e) { }

        const logoUrl = s.company_logo || '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png';
        const phone = s.company_number || '';
        const address = s.address || '';
        const email = s.company_email || '';
        const sDate = srv.service_date ? new Date(srv.service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
        const cust = srv.customer || {};

        printWindow.document.open();
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Service Slip - ${srv.service_number || ('#' + srv.id)}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: Arial, Helvetica, sans-serif; color: #111; background: #fff; padding: 16px; font-size: 12px; }
                    .slip { max-width: 720px; margin: 0 auto; border: 1.5px solid #111; padding: 14px 18px; }
                    .top-hdr { display: flex; justify-content: space-between; align-items: center; padding-bottom: 6px; }
                    .top-hdr .spacer { width: 120px; }
                    .top-hdr img.logo { max-height: 52px; max-width: 240px; object-fit: contain; display: block; margin: 0 auto; }
                    .top-hdr .phones { width: 150px; text-align: right; font-size: 11px; line-height: 1.4; }
                    .sub-hdr { text-align: center; font-size: 11px; border-top: 1px solid #111; border-bottom: 1.5px solid #111; padding: 5px 8px; margin-bottom: 12px; line-height: 1.4; }
                    .row { display: flex; align-items: flex-end; margin-bottom: 9px; gap: 12px; }
                    .field { display: flex; align-items: flex-end; flex: 1; }
                    .lbl { font-weight: 600; white-space: nowrap; margin-right: 6px; }
                    .line { flex: 1; border-bottom: 1px solid #333; min-height: 16px; padding: 0 4px 1px; }
                    .fb-table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11.5px; }
                    .fb-table th, .fb-table td { border: 1px solid #111; padding: 5px 8px; text-align: center; }
                    .fb-table th:first-child, .fb-table td:first-child { text-align: left; font-weight: 600; width: 34%; }
                    .sig-row { display: flex; align-items: flex-end; margin: 14px 0 10px; }
                    .sig-img { max-height: 40px; margin-left: 10px; }
                    .office-divider { border-top: 1.5px dashed #333; margin: 12px 0 8px; text-align: center; }
                    .office-title { font-weight: 700; font-size: 12px; margin-bottom: 8px; text-align: center; }
                    .box { display: inline-block; border: 1px solid #111; padding: 2px 12px; margin-left: 6px; font-weight: 600; }
                    @media print { body { padding: 4px; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
                </style>
            </head>
            <body>
                <div class="slip">
                    <div class="top-hdr">
                        <div class="spacer"></div>
                        <div style="text-align:center;">
                            <img class="logo" src="${logoUrl}" alt="Logo">
                            <div style="font-size:10px;letter-spacing:0.5px;margin-top:2px;">COOLING AGENT &amp; ELECTRONIC APPLIANCES</div>
                        </div>
                        <div class="phones">
                            <div>(M): 81407 52752</div>
                            <div>99980 42152</div>
                            <div>0261-2975252</div>
                        </div>
                    </div>
                    <div class="sub-hdr">
                        <div>2/3857, Relax Apt., Haladiya Sheri, Nr. Mahavir Hospital,</div>
                        <div>Sagrampura, Surat-395 002. <strong>E-mail :</strong> maimoonsales52@gmail.com</div>
                    </div>

                    <div class="row">
                        <div class="field"><span class="lbl">Date :</span><span class="line">${sDate}</span></div>
                        <div class="field"><span class="lbl">Complaint No.:</span><span class="line">${srv.service_number || ('#' + srv.id)}</span></div>
                    </div>
                    <div class="row"><div class="field"><span class="lbl">Customer Name :</span><span class="line">${cust.full_name || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Address :</span><span class="line">${cust.address || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">City/Area:</span><span class="line">${cust.city_area || srv.city_area || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Mobile Number :</span><span class="line">${cust.mobile || cust.whatsapp_no || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Service Category :</span><span class="line">${srv.service_type || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Customer Complaint :</span><span class="line">${srv.complaint || srv.problem_description || srv.description || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Action Taken by Engineer :</span><span class="line">${srv.work_performed || srv.work_done || srv.notes || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Next Maintenance Date :</span><span class="line">${(srv.next_service_date || srv.next_maintenance_date) ? new Date(srv.next_service_date || srv.next_maintenance_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}</span></div></div>

                    <div class="row" style="margin-top:10px;"><div class="field"><span class="lbl">Work Type:</span><span class="line">${srv.work_type || 'Service / Repair / Installation'}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Payment:</span><span class="line">${Number(srv.total_amount || 0) > 0 ? 'Chargeable' : 'Free'}</span></div></div>
                    ${(Number(srv.labor_charge || 0) > 0 || Number(srv.parts_charge || 0) > 0) ? `
                    <div class="row">
                        ${Number(srv.labor_charge || 0) > 0 ? `<div class="field"><span class="lbl">Labor / Service Charge:</span><span class="line">${srv.labor_charge}</span></div>` : ''}
                        ${Number(srv.parts_charge || 0) > 0 ? `<div class="field"><span class="lbl">Spare Parts Charge:</span><span class="line">${srv.parts_charge}</span></div>` : ''}
                    </div>` : ''}
                    ${(Number(srv.copper_pipe_charge || 0) > 0 || Number(srv.miter_charge || 0) > 0) ? `
                    <div class="row">
                        ${Number(srv.copper_pipe_charge || 0) > 0 ? `<div class="field"><span class="lbl">Copper Pipe Foot:</span><span class="line">${srv.copper_pipe_charge}</span></div>` : ''}
                        ${Number(srv.miter_charge || 0) > 0 ? `<div class="field"><span class="lbl">Copper Pipe Foot Price:</span><span class="line">${srv.miter_charge}</span></div>` : ''}
                    </div>` : ''}
                    ${(Number(srv.drain_pipe_foot || 0) > 0 || Number(srv.drain_pipe_price || 0) > 0) ? `
                    <div class="row">
                        ${Number(srv.drain_pipe_foot || 0) > 0 ? `<div class="field"><span class="lbl">Drain Pipe:</span><span class="line">${srv.drain_pipe_foot}</span></div>` : ''}
                        ${Number(srv.drain_pipe_price || 0) > 0 ? `<div class="field"><span class="lbl">Drain Pipe Price:</span><span class="line">${srv.drain_pipe_price}</span></div>` : ''}
                    </div>` : ''}
                    ${Number(srv.total_amount || 0) > 0 ? `<div class="row"><div class="field"><span class="lbl">Amount:</span><span class="line">${srv.total_amount}</span></div></div>` : ''}
                    <div class="row"><div class="field"><span class="lbl">Engineer's Remark:</span><span class="line">${srv.engineer_remark || srv.notes || ''}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Engineer's Signature:</span>${(srv.technician?.signature || srv.creator?.signature) ? `<img class="sig-img" src="${srv.technician?.signature || srv.creator?.signature}" alt="Engineer Signature">` : '<span class="line"></span>'}</div></div>

                    <table class="fb-table">
                        <thead>
                            <tr>
                                <th>CUSTOMER FEEDBACK</th>
                                <th>Poor</th>
                                <th>Fair</th>
                                <th>Good</th>
                                <th>V.Good</th>
                                <th>Excellent</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${[
                ['behavior', 'Technician Behavior'],
                ['knowledge', 'Technician Knowledge'],
                ['quality', 'Quality of Work'],
                ['overall', 'Overall Experience']
            ].map(([key, label]) => {
                let fb = {};
                try { fb = typeof srv.customer_feedback === 'string' ? JSON.parse(srv.customer_feedback) : (srv.customer_feedback || {}); } catch (e) { }
                const val = fb ? String(fb[key] || '') : '';
                const ratingColors = {
                    '1': 'color:#dc2626;font-weight:800;font-size:15px;',
                    '2': 'color:#ea580c;font-weight:800;font-size:15px;',
                    '3': 'color:#eab308;font-weight:800;font-size:15px;',
                    '4': 'color:#2563eb;font-weight:800;font-size:15px;',
                    '5': 'color:#16a34a;font-weight:800;font-size:15px;'
                };
                return `<tr><td>${label}</td>${[1, 2, 3, 4, 5].map(n => `<td style="${val === String(n) ? (ratingColors[String(n)] || '') : 'color:#cbd5e1;'}">${n}</td>`).join('')}</tr>`;
            }).join('')}
                        </tbody>
                    </table>

                    <div class="sig-row">
                        <span class="lbl">Customer's Signature</span>
                        ${srv.customer_signature ? `<img class="sig-img" src="${srv.customer_signature}" alt="Signature">` : '<span class="line" style="max-width:240px;"></span>'}
                    </div>

                    <div class="office-divider"></div>
                    <div class="office-title">FOR OFFICE USE</div>
                    <div class="row" style="align-items:center;">
                        <span class="lbl">Payment Collected:</span>
                        <span class="box" style="${srv.payment_status === 'paid' ? 'color:#16a34a;border:2px solid #16a34a;font-weight:800;' : ''}">YES</span><span class="box" style="${srv.payment_status !== 'paid' ? 'color:#dc2626;border:2px solid #dc2626;font-weight:800;' : ''}">NO</span>
                    </div>
                    <div class="row"><div class="field"><span class="lbl">Payment Mode:</span><span class="line">${srv.payment_method || (srv.payment_type && srv.payment_type !== 'pending' ? srv.payment_type : '') || 'Cash / Gpay / Cheque'}</span></div></div>
                    <div class="row"><div class="field"><span class="lbl">Actual Amount:</span><span class="line" style="max-width:240px;">${srv.payment_status === 'paid' ? (srv.total_amount ?? '') : ''}</span></div></div>
                    <div class="row" style="margin-top:12px;">
                        <div class="field"><span class="lbl">Service Head Signature:</span><span class="line"></span></div>
                        <div class="field"><span class="lbl">Approved Date:</span><span class="line"></span></div>
                    </div>
                </div>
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

    delete: async (id) => {
        const result = await Swal.fire({
            title: 'Are you sure?',
            text: "You want to delete this maintenance record?",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Yes, delete it!'
        });

        if (!result.isConfirmed) return;

        try {
            const res = await window.api.request(`/services/${id}`, { method: 'DELETE' });
            if (res.success) {
                Swal.fire('Deleted!', 'Maintenance record deleted successfully', 'success');
                window.history.back(); // Go back to history
            } else {
                Swal.fire('Error', res.message || 'Error deleting record', 'error');
            }
        } catch (e) {
            Swal.fire('Error', 'Failed to delete maintenance record', 'error');
        }
    }
};
