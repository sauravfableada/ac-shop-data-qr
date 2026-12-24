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
        .top-hdr { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
        .top-hdr td { vertical-align: middle; }
        .top-hdr img.logo { max-height: 50px; max-width: 220px; }
        .top-hdr .phones { width: 150px; text-align: right; font-size: 11px; line-height: 1.4; }
        .sub-hdr { text-align: center; font-size: 11px; border-top: 1px solid #111; border-bottom: 1.5px solid #111; padding: 5px 8px; margin-bottom: 10px; line-height: 1.4; }
        .row-tbl { width: 100%; border-collapse: collapse; margin-bottom: 7px; }
        .row-tbl td { vertical-align: bottom; }
        .lbl { font-weight: 600; white-space: nowrap; padding-right: 6px; width: 1%; }
        .line { border-bottom: 1px solid #333; padding: 0 4px 1px; }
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
    @php
        $cust = $srv->customer;
        $rawLogo = $settings['company_logo'] ?? '/public/uploads/settings/logo_1787751241.png';
        $relLogo = ltrim($rawLogo, '/');
        if (str_starts_with($relLogo, 'public/')) {
            $relLogo = substr($relLogo, 7);
        }
        $localLogoPath = public_path($relLogo);
        $logoUrl = file_exists($localLogoPath) ? $localLogoPath : ((str_starts_with($rawLogo, 'http') || str_starts_with($rawLogo, '/')) ? $rawLogo : '/' . $rawLogo);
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
        <table class="top-hdr">
            <tr>
                <td style="width:150px;"></td>
                <td style="text-align:center;">
                    <img class="logo" src="{{ $logoUrl }}" alt="Logo">
                    <div style="font-size:10px;letter-spacing:0.5px;margin-top:2px;">COOLING AGENT &amp; ELECTRONIC APPLIANCES</div>
                </td>
                <td class="phones">
                    <div>(M): 81407 52752</div>
                    <div>99980 42152</div>
                    <div>0261-2975252</div>
                </td>
            </tr>
        </table>
        <div class="sub-hdr">
            <div>2/3857, Relax Apt., Haladiya Sheri, Nr. Mahavir Hospital,</div>
            <div>Sagrampura, Surat-395 002. <strong>E-mail :</strong> maimoonsales52@gmail.com</div>
        </div>

        <table class="row-tbl"><tr>
            <td class="lbl">Date :</td><td class="line" style="width:42%;">{{ $sDate }}</td>
            <td style="width:12px;"></td>
            <td class="lbl">Complaint No.:</td><td class="line">{{ $srv->service_number ?? ('#' . $srv->id) }}</td>
        </tr></table>
        <table class="row-tbl"><tr><td class="lbl">Customer Name :</td><td class="line">{{ $cust->full_name ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Address :</td><td class="line">{{ $cust->address ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">City/Area:</td><td class="line">{{ $cust->city_area ?? $srv->city_area ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Mobile Number :</td><td class="line">{{ $cust->mobile ?? $cust->whatsapp_no ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Service Category :</td><td class="line">{{ $srv->service_type ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Customer Complaint :</td><td class="line">{{ $srv->complaint ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Action Taken by Engineer :</td><td class="line">{{ $srv->work_performed ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Next Maintenance Date :</td><td class="line">{{ $srv->next_service_date ? \Carbon\Carbon::parse($srv->next_service_date)->format('d M Y') : '' }}</td></tr></table>

        <table class="row-tbl" style="margin-top:8px;"><tr><td class="lbl">Work Type:</td><td class="line">{{ $srv->work_type ?? 'Service / Repair / Installation' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Payment:</td><td class="line">{{ ((float)($srv->total_amount ?? 0)) > 0 ? 'Chargeable' : 'Free' }}</td></tr></table>
        @if((float)($srv->labor_charge ?? 0) > 0 || (float)($srv->parts_charge ?? 0) > 0)
        <table class="row-tbl"><tr>
            @if((float)($srv->labor_charge ?? 0) > 0)<td class="lbl">Labor / Service Charge:</td><td class="line" style="width:28%;">{{ $srv->labor_charge }}</td>@endif
            @if((float)($srv->labor_charge ?? 0) > 0 && (float)($srv->parts_charge ?? 0) > 0)<td style="width:12px;"></td>@endif
            @if((float)($srv->parts_charge ?? 0) > 0)<td class="lbl">Spare Parts Charge:</td><td class="line">{{ $srv->parts_charge }}</td>@endif
        </tr></table>
        @endif
        @if((float)($srv->copper_pipe_charge ?? 0) > 0 || (float)($srv->miter_charge ?? 0) > 0)
        <table class="row-tbl"><tr>
            @if((float)($srv->copper_pipe_charge ?? 0) > 0)<td class="lbl">Copper Pipe Foot:</td><td class="line" style="width:28%;">{{ $srv->copper_pipe_charge }}</td>@endif
            @if((float)($srv->copper_pipe_charge ?? 0) > 0 && (float)($srv->miter_charge ?? 0) > 0)<td style="width:12px;"></td>@endif
            @if((float)($srv->miter_charge ?? 0) > 0)<td class="lbl">Copper Pipe Foot Price:</td><td class="line">{{ $srv->miter_charge }}</td>@endif
        </tr></table>
        @endif
        @if((float)($srv->drain_pipe_foot ?? 0) > 0 || (float)($srv->drain_pipe_price ?? 0) > 0)
        <table class="row-tbl"><tr>
            @if((float)($srv->drain_pipe_foot ?? 0) > 0)<td class="lbl">Drain Pipe:</td><td class="line" style="width:28%;">{{ $srv->drain_pipe_foot }}</td>@endif
            @if((float)($srv->drain_pipe_foot ?? 0) > 0 && (float)($srv->drain_pipe_price ?? 0) > 0)<td style="width:12px;"></td>@endif
            @if((float)($srv->drain_pipe_price ?? 0) > 0)<td class="lbl">Drain Pipe Price:</td><td class="line">{{ $srv->drain_pipe_price }}</td>@endif
        </tr></table>
        @endif
        @if((float)($srv->total_amount ?? 0) > 0)
        <table class="row-tbl"><tr><td class="lbl">Amount:</td><td class="line">{{ $srv->total_amount }}</td></tr></table>
        @endif
        <table class="row-tbl"><tr><td class="lbl">Engineer's Remark:</td><td class="line">{{ $srv->engineer_remark ?? '' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Engineer's Signature:</td><td>@if($engSig)<img class="sig-img" src="{{ $engSig }}" alt="Engineer Signature">@else<div class="line"></div>@endif</td></tr></table>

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

        <table class="row-tbl" style="margin-top:10px;"><tr>
            <td class="lbl">Customer's Signature</td>
            <td>@if($srv->customer_signature)<img class="sig-img" src="{{ $srv->customer_signature }}" alt="Signature">@else<div class="line" style="max-width:240px;"></div>@endif</td>
        </tr></table>

        <div class="office-divider"></div>
        <div class="office-title">FOR OFFICE USE</div>
        <table class="row-tbl"><tr>
            <td class="lbl">Payment Collected:</td>
            <td>
                <span class="box" style="{{ $srv->payment_status === 'paid' ? 'color:#16a34a;border:2px solid #16a34a;font-weight:800;' : '' }}">YES</span>
                <span class="box" style="{{ $srv->payment_status !== 'paid' ? 'color:#dc2626;border:2px solid #dc2626;font-weight:800;' : '' }}">NO</span>
            </td>
        </tr></table>
        <table class="row-tbl"><tr><td class="lbl">Payment Mode:</td><td class="line">{{ $srv->payment_method ?? 'Cash / Gpay / Cheque' }}</td></tr></table>
        <table class="row-tbl"><tr><td class="lbl">Actual Amount:</td><td class="line" style="width:240px;">{{ $srv->payment_status === 'paid' ? ($srv->total_amount ?? '') : '' }}</td><td></td></tr></table>
        <table class="row-tbl" style="margin-top:10px;"><tr>
            <td class="lbl">Service Head Signature:</td><td class="line" style="width:35%;"></td>
            <td style="width:12px;"></td>
            <td class="lbl">Approved Date:</td><td class="line"></td>
        </tr></table>
    </div>
    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 400);
        };
    </script>
</body>
</html>
