<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Service Slip - {{ $srv->service_number ?? ('#' . $srv->id) }}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, Helvetica, sans-serif; color: #111; background: #f8fafc; padding: 16px; font-size: 12px; }
        .actions { max-width: 720px; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 8px; }
        .btn { padding: 8px 16px; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 13px; background: #0f172a; color: #fff; }
        .slip { max-width: 720px; margin: 0 auto; border: 1.5px solid #111; padding: 14px 18px; background: #fff; }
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
        @media print {
            body { background: #fff; padding: 4px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .actions { display: none; }
        }
    </style>
</head>
<body>
    <div class="actions">
        <button class="btn" onclick="window.print()">Download PDF / Print</button>
    </div>
    @php
        $cust = $srv->customer;
        $rawLogo = $settings['company_logo'] ?? '/public/uploads/settings/logo_1787751241.png';
        $logoUrl = (str_starts_with($rawLogo, 'http') || str_starts_with($rawLogo, '/')) ? $rawLogo : '/' . $rawLogo;
        $sDate = $srv->service_date ? \Carbon\Carbon::parse($srv->service_date)->format('d M Y') : '';
        $engSig = $srv->technician?->signature ?? $srv->creator?->signature ?? null;
        $fb = is_string($srv->customer_feedback) ? json_decode($srv->customer_feedback, true) : ($srv->customer_feedback ?? []);
        $ratingColors = [
            '1' => 'color:#dc2626;font-weight:800;font-size:15px;',
            '2' => 'color:#ea580c;font-weight:800;font-size:15px;',
            '3' => 'color:#eab308;font-weight:800;font-size:15px;',
            '4' => 'color:#2563eb;font-weight:800;font-size:15px;',
            '5' => 'color:#16a34a;font-weight:800;font-size:15px;',
        ];
    @endphp
    <div class="slip">
        <div class="top-hdr">
            <div class="spacer"></div>
            <div style="text-align:center;">
                <img class="logo" src="{{ $logoUrl }}" alt="Logo">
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
            <div class="field"><span class="lbl">Date :</span><span class="line">{{ $sDate }}</span></div>
            <div class="field"><span class="lbl">Complaint No.:</span><span class="line">{{ $srv->service_number ?? ('#' . $srv->id) }}</span></div>
        </div>
        <div class="row"><div class="field"><span class="lbl">Customer Name :</span><span class="line">{{ $cust->full_name ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Address :</span><span class="line">{{ $cust->address ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">City/Area:</span><span class="line">{{ $cust->city_area ?? $srv->city_area ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Mobile Number :</span><span class="line">{{ $cust->mobile ?? $cust->whatsapp_no ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Service Category :</span><span class="line">{{ $srv->service_type ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Customer Complaint :</span><span class="line">{{ $srv->complaint ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Action Taken by Engineer :</span><span class="line">{{ $srv->work_performed ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Next Maintenance Date :</span><span class="line">{{ $srv->next_service_date ? \Carbon\Carbon::parse($srv->next_service_date)->format('d M Y') : '' }}</span></div></div>

        <div class="row" style="margin-top:10px;"><div class="field"><span class="lbl">Work Type:</span><span class="line">{{ $srv->work_type ?? 'Service / Repair / Installation' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Payment:</span><span class="line">{{ ((float)($srv->total_amount ?? 0)) > 0 ? 'Chargeable' : 'Free' }}</span></div></div>
        <div class="row">
            <div class="field"><span class="lbl">Labor / Service Charge:</span><span class="line">{{ $srv->labor_charge ?? '0.00' }}</span></div>
            <div class="field"><span class="lbl">Spare Parts Charge:</span><span class="line">{{ $srv->parts_charge ?? '0.00' }}</span></div>
        </div>
        <div class="row">
            <div class="field"><span class="lbl">Copper Pipe Foot:</span><span class="line">{{ $srv->copper_pipe_charge ?? '0.00' }}</span></div>
            <div class="field"><span class="lbl">Copper Pipe Foot Price:</span><span class="line">{{ $srv->miter_charge ?? '0.00' }}</span></div>
        </div>
        <div class="row">
            <div class="field"><span class="lbl">Drain Pipe:</span><span class="line">{{ $srv->drain_pipe_foot ?? '0.00' }}</span></div>
            <div class="field"><span class="lbl">Drain Pipe Price:</span><span class="line">{{ $srv->drain_pipe_price ?? '0.00' }}</span></div>
        </div>
        <div class="row"><div class="field"><span class="lbl">Amount:</span><span class="line">{{ $srv->total_amount ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Engineer's Remark:</span><span class="line">{{ $srv->engineer_remark ?? '' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Engineer's Signature:</span>@if($engSig)<img class="sig-img" src="{{ $engSig }}" alt="Engineer Signature">@else<span class="line"></span>@endif</div></div>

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
                @foreach(['behavior' => 'Technician Behavior', 'knowledge' => 'Technician Knowledge', 'quality' => 'Quality of Work', 'overall' => 'Overall Experience'] as $key => $label)
                    @php $val = (string) ($fb[$key] ?? ''); @endphp
                    <tr>
                        <td>{{ $label }}</td>
                        @foreach([1, 2, 3, 4, 5] as $n)
                            <td style="{{ $val === (string)$n ? ($ratingColors[(string)$n] ?? '') : 'color:#cbd5e1;' }}">{{ $n }}</td>
                        @endforeach
                    </tr>
                @endforeach
            </tbody>
        </table>

        <div class="sig-row">
            <span class="lbl">Customer's Signature</span>
            @if($srv->customer_signature)
                <img class="sig-img" src="{{ $srv->customer_signature }}" alt="Signature">
            @else
                <span class="line" style="max-width:240px;"></span>
            @endif
        </div>

        <div class="office-divider"></div>
        <div class="office-title">FOR OFFICE USE</div>
        <div class="row" style="align-items:center;">
            <span class="lbl">Payment Collected:</span>
            <span class="box" style="{{ $srv->payment_status === 'paid' ? 'color:#16a34a;border:2px solid #16a34a;font-weight:800;' : '' }}">YES</span>
            <span class="box" style="{{ $srv->payment_status !== 'paid' ? 'color:#dc2626;border:2px solid #dc2626;font-weight:800;' : '' }}">NO</span>
        </div>
        <div class="row"><div class="field"><span class="lbl">Payment Mode:</span><span class="line">{{ $srv->payment_method ?? 'Cash / Gpay / Cheque' }}</span></div></div>
        <div class="row"><div class="field"><span class="lbl">Actual Amount:</span><span class="line" style="max-width:240px;">{{ $srv->payment_status === 'paid' ? ($srv->total_amount ?? '') : '' }}</span></div></div>
        <div class="row" style="margin-top:12px;">
            <div class="field"><span class="lbl">Service Head Signature:</span><span class="line"></span></div>
            <div class="field"><span class="lbl">Approved Date:</span><span class="line"></span></div>
        </div>
    </div>
    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 400);
        };
    </script>
</body>
</html>
