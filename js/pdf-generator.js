/**
 * PDF Generator — Prescription & Invoice
 * Generates print-ready documents in a new window.
 */

const PDFGenerator = {
    _openPrintWindow(html, title) {
        const win = window.open('', '_blank', 'width=800,height=900');
        if (!win) { showToast('Please allow popups to print documents', 'error'); return; }
        win.document.write(html);
        win.document.close();
        win.document.title = title;
        // Give fonts time to load before printing
        setTimeout(() => { win.focus(); win.print(); }, 600);
    },

    _getClinicHeader(doctor, settings) {
        const clinicName = settings.clinicName || 'Medical Clinic';
        const clinicAddr = settings.clinicAddress || '';
        const clinicPhone = settings.clinicPhone || '';
        const drName = `Dr. ${doctor?.firstName || doctor?.first_name || ''} ${doctor?.lastName || doctor?.last_name || ''}`.trim();
        const spec = settings.specialization || '';
        const regNum = settings.regNumber || '';
        return { clinicName, clinicAddr, clinicPhone, drName, spec, regNum };
    },

    _baseStyles() {
        return `
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap');
            * { margin:0; padding:0; box-sizing:border-box; }
            body { font-family:'Inter','Noto Sans Devanagari',sans-serif; color:#1a1a2e; padding:30px; max-width:800px; margin:0 auto; font-size:14px; line-height:1.6; }
            .header { text-align:center; border-bottom:3px double #1a73e8; padding-bottom:16px; margin-bottom:20px; }
            .header h1 { font-size:22px; color:#1a73e8; margin-bottom:2px; letter-spacing:1px; }
            .header .addr { color:#555; font-size:12px; }
            .header .phone { color:#555; font-size:12px; }
            .doctor-bar { display:flex; justify-content:space-between; padding:10px 0; border-bottom:1px solid #ddd; margin-bottom:16px; }
            .doctor-bar .name { font-weight:600; font-size:15px; }
            .doctor-bar .spec { color:#555; font-size:13px; }
            .doctor-bar .reg { color:#555; font-size:12px; }
            .title-bar { background:linear-gradient(135deg,#1a73e8,#0d47a1); color:#fff; padding:8px 16px; font-size:16px; font-weight:700; letter-spacing:1px; border-radius:4px; margin-bottom:16px; }
            .patient-info { display:grid; grid-template-columns:1fr 1fr; gap:6px 20px; margin-bottom:16px; padding:10px; background:#f5f7fa; border-radius:6px; }
            .patient-info .item { font-size:13px; }
            .patient-info .label { font-weight:600; color:#333; }
            .section { margin-bottom:14px; }
            .section h3 { font-size:13px; font-weight:600; color:#1a73e8; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:6px; border-bottom:1px solid #e0e7ff; padding-bottom:4px; }
            .section p, .section ul { font-size:13px; color:#333; }
            .section ul { padding-left:20px; }
            .section ul li { margin-bottom:3px; }
            .rx-symbol { font-size:24px; font-weight:700; color:#1a73e8; margin-right:8px; }
            .vitals-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:8px; }
            .vital-item { background:#f0f4ff; padding:6px 10px; border-radius:4px; font-size:12px; }
            .vital-item .vl { font-weight:600; color:#333; }
            .signature { margin-top:40px; text-align:right; padding-top:16px; }
            .signature .line { width:200px; border-top:1px solid #333; display:inline-block; margin-bottom:4px; }
            .signature .sig-name { font-weight:600; font-size:14px; }
            .footer { margin-top:30px; text-align:center; font-size:11px; color:#888; border-top:1px solid #ddd; padding-top:10px; }
            table.inv-table { width:100%; border-collapse:collapse; margin:16px 0; }
            table.inv-table th { background:#1a73e8; color:#fff; padding:8px 12px; text-align:left; font-size:13px; }
            table.inv-table td { padding:8px 12px; border-bottom:1px solid #e5e7eb; font-size:13px; }
            table.inv-table tr:last-child td { border-bottom:none; }
            .total-row td { font-weight:700; font-size:15px; background:#f0f4ff; border-top:2px solid #1a73e8 !important; }
            .status-badge { display:inline-block; padding:2px 10px; border-radius:10px; font-size:11px; font-weight:600; }
            .status-paid { background:#dcfce7; color:#166534; }
            .status-pending { background:#fef3c7; color:#92400e; }
            @media print { body { padding:20px; } .no-print { display:none; } }
        `;
    },

    generatePrescription(consultation, patient, doctor, settings) {
        const h = this._getClinicHeader(doctor, settings);
        const age = patient?.dateOfBirth ? Math.floor((Date.now() - new Date(patient.dateOfBirth)) / 31557600000) : '-';
        const gender = patient?.gender === 'M' ? 'Male' : patient?.gender === 'F' ? 'Female' : 'Other';

        let vitals = {};
        try { vitals = typeof consultation.vitals === 'string' ? JSON.parse(consultation.vitals) : (consultation.vitals || {}); } catch(e) { vitals = {}; }

        const medsArr = (consultation.medications || '').split(',').filter(Boolean).map(m => m.trim());
        const sympArr = (consultation.symptoms || '').split(',').filter(Boolean).map(s => s.trim());
        const diagArr = (consultation.diagnosis || '').split(',').filter(Boolean).map(d => d.trim());

        const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${this._baseStyles()}</style></head><body>
            <div class="header">
                <h1>${this._esc(h.clinicName)}</h1>
                ${h.clinicAddr ? `<div class="addr">${this._esc(h.clinicAddr)}</div>` : ''}
                ${h.clinicPhone ? `<div class="phone">Ph: ${this._esc(h.clinicPhone)}</div>` : ''}
            </div>
            <div class="doctor-bar">
                <div><div class="name">${this._esc(h.drName)}</div><div class="spec">${this._esc(h.spec)}</div></div>
                ${h.regNum ? `<div class="reg">Reg: ${this._esc(h.regNum)}</div>` : ''}
            </div>
            <div class="title-bar">${t('rx.prescription')}</div>
            <div class="patient-info">
                <div class="item"><span class="label">${t('rx.patient')}:</span> ${this._esc(patient ? patient.firstName + ' ' + patient.lastName : 'N/A')}</div>
                <div class="item"><span class="label">${t('rx.patientId')}:</span> ${this._esc(patient?.patientId || consultation.consultationId)}</div>
                <div class="item"><span class="label">${t('rx.ageGender')}:</span> ${age} / ${gender}</div>
                <div class="item"><span class="label">${t('rx.date')}:</span> ${new Date(consultation.date).toLocaleDateString('en-IN')}</div>
            </div>
            ${consultation.chiefComplaint ? `<div class="section"><h3>${t('rx.chiefComplaint')}</h3><p>${this._esc(consultation.chiefComplaint)}</p></div>` : ''}
            ${sympArr.length ? `<div class="section"><h3>${t('c.symptoms')}</h3><p>${sympArr.map(s => this._esc(s)).join(', ')}</p></div>` : ''}
            ${diagArr.length ? `<div class="section"><h3>${t('rx.diagnosis')}</h3><p>${diagArr.map(d => this._esc(d)).join(', ')}</p></div>` : ''}
            <div class="section"><h3><span class="rx-symbol">℞</span> ${t('rx.medications')}</h3>
                ${medsArr.length ? `<ul>${medsArr.map((m,i) => `<li><strong>${i+1}.</strong> ${this._esc(m)}</li>`).join('')}</ul>` : '<p>-</p>'}
            </div>
            ${Object.keys(vitals).length ? `<div class="section"><h3>${t('rx.vitals')}</h3><div class="vitals-grid">${Object.entries(vitals).map(([k,v]) => `<div class="vital-item"><span class="vl">${this._esc(k.replace(/_/g,' '))}:</span> ${this._esc(String(v))}</div>`).join('')}</div></div>` : ''}
            ${consultation.consultationSummary ? `<div class="section"><h3>${t('rx.notes')}</h3><p>${this._esc(consultation.consultationSummary)}</p></div>` : ''}
            <div class="signature"><div class="line"></div><br><div class="sig-name">${this._esc(h.drName)}</div><div class="spec">${this._esc(h.spec)}</div>${h.regNum ? `<div style="font-size:11px;color:#666">Reg: ${this._esc(h.regNum)}</div>` : ''}</div>
            <div class="footer">Generated by MedAssist AI — This is a computer-generated prescription</div>
        </body></html>`;

        this._openPrintWindow(html, `Prescription - ${consultation.consultationId}`);
    },

    generateInvoice(invoice, patient, doctor, settings) {
        const h = this._getClinicHeader(doctor, settings);
        const sub = parseFloat(invoice.consultationFee||0) + parseFloat(invoice.medicationCharges||0) + parseFloat(invoice.labCharges||0) + parseFloat(invoice.procedureCharges||0);
        const disc = parseFloat(invoice.discount||0);
        const taxRate = parseFloat(invoice.taxRate||18);
        const taxAmt = (sub - disc) * (taxRate / 100);
        const total = Math.round(sub - disc + taxAmt);
        const statusCls = invoice.status === 'paid' ? 'status-paid' : 'status-pending';

        const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${this._baseStyles()}</style></head><body>
            <div class="header">
                <h1>${this._esc(h.clinicName)}</h1>
                ${h.clinicAddr ? `<div class="addr">${this._esc(h.clinicAddr)}</div>` : ''}
                ${h.clinicPhone ? `<div class="phone">Ph: ${this._esc(h.clinicPhone)}</div>` : ''}
            </div>
            <div class="title-bar">${t('inv.taxInvoice')}</div>
            <div class="patient-info">
                <div class="item"><span class="label">${t('inv.invoice')}:</span> ${this._esc(invoice.invoiceId)}</div>
                <div class="item"><span class="label">${t('inv.date')}:</span> ${new Date(invoice.createdAt).toLocaleDateString('en-IN')}</div>
                <div class="item"><span class="label">${t('inv.patient')}:</span> ${this._esc(patient ? patient.firstName + ' ' + patient.lastName : 'N/A')}</div>
                <div class="item"><span class="label">${t('inv.status')}:</span> <span class="status-badge ${statusCls}">${this._esc(invoice.status?.toUpperCase())}</span></div>
            </div>
            <table class="inv-table">
                <thead><tr><th>${t('inv.description')}</th><th style="text-align:right">${t('inv.amount')}</th></tr></thead>
                <tbody>
                    <tr><td>${t('inv.consultFee')}</td><td style="text-align:right">₹${parseFloat(invoice.consultationFee||0).toLocaleString('en-IN',{minimumFractionDigits:2})}</td></tr>
                    <tr><td>${t('inv.medCharges')}</td><td style="text-align:right">₹${parseFloat(invoice.medicationCharges||0).toLocaleString('en-IN',{minimumFractionDigits:2})}</td></tr>
                    <tr><td>${t('inv.labCharges')}</td><td style="text-align:right">₹${parseFloat(invoice.labCharges||0).toLocaleString('en-IN',{minimumFractionDigits:2})}</td></tr>
                    <tr><td>${t('inv.procCharges')}</td><td style="text-align:right">₹${parseFloat(invoice.procedureCharges||0).toLocaleString('en-IN',{minimumFractionDigits:2})}</td></tr>
                    <tr><td><strong>${t('inv.subtotal')}</strong></td><td style="text-align:right"><strong>₹${sub.toLocaleString('en-IN',{minimumFractionDigits:2})}</strong></td></tr>
                    ${disc > 0 ? `<tr><td>${t('inv.discount')}</td><td style="text-align:right;color:#dc2626">-₹${disc.toLocaleString('en-IN',{minimumFractionDigits:2})}</td></tr>` : ''}
                    <tr><td>${t('inv.tax')} (${taxRate}%)</td><td style="text-align:right">₹${taxAmt.toLocaleString('en-IN',{minimumFractionDigits:2})}</td></tr>
                    <tr class="total-row"><td>${t('inv.total')}</td><td style="text-align:right">₹${total.toLocaleString('en-IN')}</td></tr>
                </tbody>
            </table>
            <div class="patient-info" style="margin-top:20px">
                <div class="item"><span class="label">${t('inv.payment')}:</span> ${this._esc((invoice.paymentMethod||'cash').toUpperCase())}</div>
                <div class="item"><span class="label">${t('inv.status')}:</span> ${this._esc(invoice.status?.toUpperCase())}</div>
            </div>
            <div class="signature"><div class="line"></div><br><div class="sig-name">${this._esc(h.drName)}</div></div>
            <div class="footer">Generated by MedAssist AI — This is a computer-generated invoice</div>
        </body></html>`;

        this._openPrintWindow(html, `Invoice - ${invoice.invoiceId}`);
    },

    _esc(text) {
        if (text === null || text === undefined) return '';
        const d = document.createElement('div');
        d.textContent = String(text);
        return d.innerHTML;
    }
};
