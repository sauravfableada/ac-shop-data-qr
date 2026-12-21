<?php

use Illuminate\Support\Facades\Route;

Route::get('/service-slip/{id}', function ($id) {
    $srv = \App\Models\ServiceRecord::with(['customer', 'acUnit', 'technician', 'creator'])->find($id);
    if (!$srv) abort(404);
    $settings = [
        'company_logo' => \App\Models\Setting::get('company_logo', '/public/assets/logos/E3GM7yErLBb7Iuzpw9EjTUPjaIEcdWahr2GIaI6n.png'),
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
