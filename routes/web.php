<?php

use Illuminate\Support\Facades\Route;

Route::get('/s/{code}', function ($code) {
    $id = base64_decode(strtr($code, '-_', '+/'));
    if (!is_numeric($id)) abort(404);
    $srv = \App\Models\ServiceRecord::with(['customer', 'acUnit', 'technician', 'creator'])->find((int) $id);
    if (!$srv) abort(404);
    $settings = [
        'company_logo' => \App\Models\Setting::where('key', 'company_logo')->value('value') ?: '/public/uploads/settings/logo_1787751241.png',
    ];
    $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('service_slip', compact('srv', 'settings'));
    $filename = 'Service_Slip_' . ($srv->service_number ?? $srv->id) . '.pdf';
    return $pdf->download($filename);
});

Route::get('/service-slip/{id}/pdf', function ($id) {
    $srv = \App\Models\ServiceRecord::with(['customer', 'acUnit', 'technician', 'creator'])->find($id);
    if (!$srv) abort(404);
    $settings = [
        'company_logo' => \App\Models\Setting::where('key', 'company_logo')->value('value') ?: '/public/uploads/settings/logo_1787751241.png',
    ];
    $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('service_slip', compact('srv', 'settings'));
    $filename = 'Service_Slip_' . ($srv->service_number ?? $srv->id) . '.pdf';
    return $pdf->download($filename);
});

Route::get('/service-slip/{id}', function ($id) {
    $srv = \App\Models\ServiceRecord::with(['customer', 'acUnit', 'technician', 'creator'])->find($id);
    if (!$srv) abort(404);
    $settings = [
        'company_logo' => \App\Models\Setting::where('key', 'company_logo')->value('value') ?: '/public/uploads/settings/logo_1787751241.png',
    ];
    return view('service_slip', compact('srv', 'settings'));
});

Route::get('/qr-card/{token}', function ($token) {
    $qrCode = \App\Models\AcQrCode::where('token', $token)->first();
    if (!$qrCode) abort(404);
    
    $acUnit = \App\Models\AcUnit::with('customer')->find($qrCode->ac_unit_id);
    if (!$acUnit) abort(404);

    $settings = \App\Models\Setting::pluck('value', 'key')->toArray();
    $codeType = $settings['code_type'] ?? 'qr';

    return view('qr_card', compact('acUnit', 'token', 'codeType'));
});

Route::get('/{any}', function () {
    $settings = \App\Models\Setting::pluck('value', 'key')->toArray();
    if (isset($settings['company_logo']) && strpos($settings['company_logo'], 'http') === false) {
        $settings['company_logo'] = public_asset($settings['company_logo']);
    }
    if (isset($settings['company_favicon']) && strpos($settings['company_favicon'], 'http') === false) {
        $settings['company_favicon'] = public_asset($settings['company_favicon']);
    }
    return view('spa', compact('settings'));
})->where('any', '.*');
